// Six-axis two-phase Rubik's Cube solver (rubiks-cube-solver-01-run-20261129).
//
// Strategy (measured on the practice set; see DESIGN.md in the workspace):
//  1. Guaranteed fallback: the kit's two-phase solver, first solution <= 22 moves.
//  2. Six-axis search: solve the cube in 6 orientations (3 rotations about the
//     URF-DBL diagonal x normal/inverse) at a fixed node budget each, map every
//     solution back, verify it solves the cube, keep the shortest.
//  3. Round 2: cubes still at >= 20 moves get one more deepening pass from the
//     leftover global node budget.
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

// Budgets (node counts; deterministic). Tuned on the practice set + 3 random
// drawn sets; see DESIGN.md for the measurement table.
const AXIS_BUDGET = 3000000; // per six-axis variant (6 variants per cube)
const GLOBAL_CAP = 400000000; // total nodes across the whole set
const ROUND2_MIN_LEN = 20; // only cubes this long get a round-2 pass
const ROUND2_BUDGET = 50000000; // per round-2 rerun (single orientation)
const MIN_REMAINING = 10000000; // skip a rerun if less global budget is left

initTables();

const ids = readdirSync(I).sort();
let spent = 0;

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

  // 3. Round 2: one deep single-orientation rerun for still-long cubes,
  // paid from the leftover global budget.
  if (best.length >= ROUND2_MIN_LEN && GLOBAL_CAP - spent >= MIN_REMAINING) {
    const budget = Math.min(ROUND2_BUDGET, GLOBAL_CAP - spent);
    const r = solve(cube, { maxLength: 22, nodes: budget });
    spent += r.nodes;
    if (r.moves && r.moves.length < best.length) {
      best = r.moves;
      write(id, best);
    }
  }
}
