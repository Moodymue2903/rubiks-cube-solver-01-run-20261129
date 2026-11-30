// Six-axis two-phase Rubik's Cube solver (rubiks-cube-solver-01-run-20261129).
//
// Strategy (measured on the practice set; see DESIGN.md in the workspace):
//  1. Guaranteed fallback: the kit's two-phase solver, first solution <= 22 moves.
//  2. Six-axis search: solve the cube in 6 orientations (3 rotations about the
//     URF-DBL diagonal x normal/inverse) at a fixed node budget each, map every
//     solution back, verify it solves the cube, keep the shortest.
//  (No round 2: the whole node budget goes to the six-axis passes.)
// Everything is budgeted by NODE COUNTS, never by the wall clock: two runs on
// the same set write byte-identical outputs. No clock reads, no network, no
// files outside /input, /output and /bot.
//
// Solver core: kit baseline files cube.mjs / twophase.mjs (Kociemba two-phase
// as cubejs 1.3.2, MIT — see NOTICE). Rotation helpers: rotate.mjs.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { rotateFacelets, invertCube, unrotateMoves, invertMoves } from './rotate.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Budgets (node counts; deterministic). The six-axis schedule saturates at
// 3M nodes/variant (mean 18.5 on practice) but keeps improving in steps:
// 15M -> 18.2, 17M -> 18.0, 100M -> 17.6 (measured on practice; see
// MEASURED.md). 17M is used: it never scores below 15M on any measured set
// and beats it on practice (+12,855) and fresh/set02 (+12,423). Its CPU cost
// is ~49 s on every measured set (user CPU time, contention-free; wall-clock
// readings on this shared VM run 48-73 s because sibling jobs starve it, so
// wall readings here are NOT the grader estimate). 15M costs ~43 s CPU and
// is the safer fallback if the grader CPU proves slower. 100M needs ~5x the
// wall and cannot fit the 60 s limit. No round 2: the node budget is spent on
// the six-axis passes, which is where the measured gain comes from.
const AXIS_BUDGET = 17000000; // per six-axis variant (6 variants per cube)

initTables();

const ids = readdirSync(I).sort();
let spent = 0; // informational only; no round 2 spends from it

const write = (id, moves) => {
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
};

for (const id of ids) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  // 1. Guaranteed fallback (first solution, at most 22 moves).
  const fb = solve(cube, { maxLength: 22, first: true });
  spent += fb.nodes;
  let best = fb.moves;
  write(id, best);

  // 2. Six-axis search.
  const facelets = cube.toFacelets();
  const invFacelets = invertCube(cube).toFacelets();
  for (const [base, isInv] of [[facelets, false], [invFacelets, true]]) {
    for (let k = 0; k < 3; k++) {
      const c2 = Cube.fromFacelets(rotateFacelets(base, k));
      const r = solve(c2, { maxLength: 22, nodes: AXIS_BUDGET });
      spent += r.nodes;
      if (!r.moves) continue;
      let ms = unrotateMoves(r.moves, k);
      if (isInv) ms = invertMoves(ms);
      // Defensive: only adopt a mapped-back solution that really solves the cube.
      if (!cube.clone().apply(ms).isSolved()) continue;
      if (ms.length < best.length) {
        best = ms;
        write(id, best);
      }
    }
  }

}
