// Rotation / inversion helpers for the six-axis search.
//
// A cube can be solved in 6 orientations: 3 rotations about the URF-DBL
// diagonal (k = 0, 1, 2) x normal / inverse. Each orientation is a different
// two-phase decomposition of the same cube, and the shortest solution over
// the 6 is kept. Rotations are computed from 3D facelet geometry (not
// hand-derived tables): a facelet at position p with normal n moves to
// R120(p), R120(n) where R120(x, y, z) = (z, x, y), and its letter is
// renamed by rho (U->F, F->R, R->U, D->B, B->L, L->D) under the
// fixed-centre convention. Mapping a solution back applies rho^-1 k times
// to every move's face; inverse variants are inverted (reverse order,
// invert each move) after that.
//
// All functions here are pure and deterministic. No clock, no I/O.

import { Cube, FACES } from './cube.mjs';

function faceletPos(face, r, c) {
  switch (face) {
    case 'U': return [c - 1, 1, r - 1];
    case 'D': return [c - 1, -1, 1 - r];
    case 'F': return [c - 1, 1 - r, 1];
    case 'B': return [1 - c, 1 - r, -1];
    case 'R': return [1, 1 - r, 1 - c];
    case 'L': return [-1, 1 - r, c - 1];
  }
}
const posKey = (p, n) => p.join(',') + '|' + n.join(',');
const NORMAL = { U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1], R: [1, 0, 0], L: [-1, 0, 0] };
const R120 = (p) => [p[2], p[0], p[1]];

// perm[i] = target index of facelet i under one R120 rotation.
export const PERM = (() => {
  const posToIdx = new Map();
  for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
    posToIdx.set(posKey(faceletPos(FACES[f], r, c), NORMAL[FACES[f]]), 9 * f + 3 * r + c);
  const perm = new Array(54);
  for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const src = 9 * f + 3 * r + c;
    perm[src] = posToIdx.get(posKey(R120(faceletPos(FACES[f], r, c)), R120(NORMAL[FACES[f]])));
  }
  // Self-check: R120 has order 3.
  for (let i = 0; i < 54; i++) if (perm[perm[perm[i]]] !== i) throw new Error('rotation perm has wrong order');
  return perm;
})();

const RHO = { U: 'F', F: 'R', R: 'U', D: 'B', B: 'L', L: 'D' };
const RHO_INV = { F: 'U', R: 'F', U: 'R', B: 'D', L: 'B', D: 'L' };

/** Facelet string of the cube rotated k times (k = 0, 1, 2) about URF-DBL. */
export function rotateFacelets(s, k) {
  let cur = s;
  for (let t = 0; t < k; t++) {
    const out = new Array(54);
    for (let i = 0; i < 54; i++) out[PERM[i]] = RHO[cur[i]];
    cur = out.join('');
  }
  return cur;
}

/** The inverse cube (solves to the same cube with inverted moves). */
export function invertCube(c) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) { inv.cp[c.cp[i]] = i; inv.co[c.cp[i]] = (3 - c.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { inv.ep[c.ep[i]] = i; inv.eo[c.ep[i]] = (2 - c.eo[i]) % 2; }
  return inv;
}

/** Map a move list back through k inverse rotations (face renamed by rho^-1, power kept). */
export function unrotateMoves(ms, k) {
  let out = ms;
  for (let t = 0; t < k; t++)
    out = out.map((m) => FACES.indexOf(RHO_INV[FACES[(m / 3) | 0]]) * 3 + (m % 3));
  return out;
}

/** Invert a move list: reverse order, invert each move (quarter <-> counter-quarter, half stays). */
export function invertMoves(ms) {
  return ms.slice().reverse().map((m) => {
    const f = (m / 3) | 0, p = m % 3;
    return f * 3 + (p === 1 ? 1 : 2 - p);
  });
}
