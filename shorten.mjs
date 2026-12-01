import { Cube } from './cube.mjs';

const radius = 4;
const maxWindow = 2 * radius + 1;
const turnCount = 18;
const cubieCount = 20;
const valueCount = 32;
const noFace = 6;

const turns = Array.from({ length: turnCount }, (_, move) => new Cube().turn(move));
const nextMoves = Array.from({ length: noFace + 1 }, (_, last) =>
  turns.map((_, move) => move).filter((move) => {
    const face = Math.floor(move / 3);
    return last === noFace || (face !== last && face !== last - 3);
  }),
);

// Each packed corner uses three bits for the piece and two for its twist.
// Each packed edge uses four bits for the piece and one for its flip.
const sources = new Uint8Array(turnCount * cubieCount);
const values = new Uint8Array(sources.length * valueCount);
for (let move = 0; move < turnCount; move++) {
  const cube = turns[move];
  for (let i = 0; i < cubieCount; i++) {
    const slot = move * cubieCount + i;
    sources[slot] = i < 8 ? cube.cp[i] : cube.ep[i - 8] + 8;
    for (let value = 0; value < valueCount; value++) {
      values[slot * valueCount + value] = i < 8
        ? (value & 7) + 8 * (((value >> 3) + cube.co[i]) % 3)
        : value ^ (cube.eo[i - 8] << 4);
    }
  }
}

function turn(state, target, move) {
  let slot = move * cubieCount;
  let table = slot * valueCount;
  for (let i = 0; i < cubieCount; i++, slot++, table += valueCount) {
    target[i] = values[table + state[sources[slot]]];
  }
}

const identity = Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
// One character per cubie keeps this exact and avoids iterator allocation in the DFS.
const key = (s) => String.fromCharCode(
  s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], s[8], s[9],
  s[10], s[11], s[12], s[13], s[14], s[15], s[16], s[17], s[18], s[19],
);
const inverse = (move) => move + 2 - 2 * (move % 3);

const table = new Map();
const states = Array.from({ length: radius + 1 }, () => new Uint8Array(cubieCount));
const path = new Int8Array(radius);
states[0].set(identity);

function precompute(level, depth, last) {
  if (level === depth) {
    const stateKey = key(states[level]);
    if (!table.has(stateKey)) table.set(stateKey, Array.from(path.subarray(0, depth)).reverse().map(inverse));
    return;
  }
  for (const move of nextMoves[last]) {
    path[level] = move;
    turn(states[level], states[level + 1], move);
    precompute(level + 1, depth, Math.floor(move / 3));
  }
}
for (let depth = 0; depth <= radius; depth++) precompute(0, depth, noFace);

function findSolution(level, depth, last, maxTail) {
  if (level === depth) {
    const tail = table.get(key(states[level]));
    return tail && tail.length <= maxTail ? [...path.subarray(0, depth), ...tail] : null;
  }
  for (const move of nextMoves[last]) {
    path[level] = move;
    turn(states[level], states[level + 1], move);
    const result = findSolution(level + 1, depth, Math.floor(move / 3), maxTail);
    if (result) return result;
  }
  return null;
}

export function shorten(moves) {
  const best = moves.slice();
  let current = new Uint8Array(cubieCount);
  let next = new Uint8Array(cubieCount);
  for (let start = 0; start + radius + 1 <= best.length; start++) {
    current.set(identity);
    for (let i = start; i < Math.min(start + maxWindow, best.length); i++) {
      turn(current, next, best[i]);
      [current, next] = [next, current];
      const length = i - start + 1;
      if (length <= radius) continue;

      states[0].set(current);
      for (let prefix = 0; prefix <= length - radius - 1; prefix++) {
        const result = findSolution(0, prefix, noFace, length - prefix - 1);
        if (!result) continue;
        // Search maps the window's cube to solved, so invert it to replace the window.
        best.splice(start, length, ...result.reverse().map(inverse));
        i = start - 1;
        current.set(identity);
        break;
      }
    }
  }
  return best;
}
