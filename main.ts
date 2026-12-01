import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import min2phase from './min2phase.cjs';
import { Cube, moveName } from './cube.mjs';
import { solve } from './twophase.mjs';
import { shorten } from './shorten.mjs';
import { invertCube, invertMoves, rotateFacelets, unrotateMoves } from './rotate.mjs';

const input = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const names = Array.from({ length: 18 }, (_, move) => moveName(move));

min2phase.initFull();

const entries = readdirSync(input).sort().map((id) => {
  const facelets = readFileSync(join(input, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  if (!cube) throw new Error(`Invalid cube in ${id}`);
  mkdirSync(join(output, id), { recursive: true });
  return { id, cube, facelets, best: null };
});

function save(entry, moves) {
  if (entry.best && moves.length >= entry.best.length) return;
  if (!entry.cube.clone().apply(moves).isSolved()) {
    throw new Error(`Search produced an invalid solution for ${entry.id}`);
  }
  entry.best = moves;
  writeFileSync(join(output, entry.id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}

function improve(entry, limit, premoves, phaseFloor, rotation, inverse, settings = {}) {
  const search = new min2phase.Search();
  Object.assign(search, settings);
  search.workLimit = limit;
  search.preLimit = premoves;
  search.preFloor = phaseFloor;
  const facelets = inverse ? invertCube(entry.cube).toFacelets() : entry.facelets;
  const text = search.solution(
    rotateFacelets(facelets, rotation),
    entry.best ? entry.best.length - 1 : 22,
    Infinity,
    settings.firstSolution ? 0 : Infinity,
  );
  if (text.startsWith('Error')) return;
  const parsed = text.trim() ? text.trim().split(/\s+/).map((name) => names.indexOf(name)) : [];
  if (parsed.includes(-1)) throw new Error('Unexpected search move');
  const moves = unrotateMoves(parsed, rotation);
  save(entry, inverse ? invertMoves(moves) : moves);
}

for (const entry of entries) {
  improve(entry, 100_000, 12, 7, 0, false, { firstSolution: true });
  improve(entry, 2_800_000, 12, 7, 0, false);
  if (!entry.best) save(entry, solve(entry.cube, { maxLength: 30, first: true }).moves);
}

// Spend extra search on longer solutions first. Round budgets are independent
// of input order and run speed, and every round retains the shortest valid answer.
for (const [limit, premoves, phaseFloor, rotation, inverse] of [
  [750_000, 3, 7, 1, false],
  [750_000, 6, 5, 2, true],
  [400_000, 5, 9, 1, true],
]) {
  const ordered = entries.slice().sort((a, b) => b.best.length - a.best.length || a.id.localeCompare(b.id));
  for (const entry of ordered) {
    if (entry.best.length >= 17) improve(entry, limit, premoves, phaseFloor, rotation, inverse);
  }
}

// Build the exact short-range table only when long answers justify its cost.
const difficult = entries
  .filter((entry) => entry.best.length >= 18)
  .sort((a, b) => b.best.length - a.best.length || a.id.localeCompare(b.id));
if (difficult.length) {
  min2phase.initG1(7);
  const share = Math.floor(7_000_000 / (difficult.length * 6));
  for (const entry of difficult) {
    for (let view = 0; view < 6; view++) {
      improve(entry, share, 4, 6, 0, false, { depthFloor: 12, viewStart: view, viewEnd: view + 1 });
    }
  }
}

// Replace any local move window for which the meet-in-the-middle search
// found a shorter equivalent, then verify the full answer again.
for (const entry of entries) save(entry, shorten(entry.best));
