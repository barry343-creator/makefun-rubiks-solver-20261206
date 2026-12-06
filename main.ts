import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FACES = 'URFDLB';
const URF = 0, UFL = 1, ULB = 2, UBR = 3, DFR = 4, DLF = 5, DBL = 6, DRB = 7;
const UR = 0, UF = 1, UL = 2, UB = 3, DR = 4, DF = 5, DL = 6, DB = 7, FR = 8, FL = 9, BL = 10, BR = 11;

const fIdx = (face: string, n: number) => 9 * FACES.indexOf(face) + n - 1;
const CF = [
  [fIdx('U', 9), fIdx('R', 1), fIdx('F', 3)], [fIdx('U', 7), fIdx('F', 1), fIdx('L', 3)],
  [fIdx('U', 1), fIdx('L', 1), fIdx('B', 3)], [fIdx('U', 3), fIdx('B', 1), fIdx('R', 3)],
  [fIdx('D', 3), fIdx('F', 9), fIdx('R', 7)], [fIdx('D', 1), fIdx('L', 9), fIdx('F', 7)],
  [fIdx('D', 7), fIdx('B', 9), fIdx('L', 7)], [fIdx('D', 9), fIdx('R', 9), fIdx('B', 7)],
];
const EF = [
  [fIdx('U', 6), fIdx('R', 2)], [fIdx('U', 8), fIdx('F', 2)], [fIdx('U', 4), fIdx('L', 2)], [fIdx('U', 2), fIdx('B', 2)],
  [fIdx('D', 6), fIdx('R', 8)], [fIdx('D', 2), fIdx('F', 8)], [fIdx('D', 4), fIdx('L', 8)], [fIdx('D', 8), fIdx('B', 8)],
  [fIdx('F', 6), fIdx('R', 4)], [fIdx('F', 4), fIdx('L', 6)], [fIdx('B', 6), fIdx('L', 4)], [fIdx('B', 4), fIdx('R', 6)],
];
const CC = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EC = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
const MOVE_NAMES = ['U', 'U2', "U'", 'R', 'R2', "R'", 'F', 'F2', "F'", 'D', 'D2', "D'", 'L', 'L2', "L'", 'B', 'B2', "B'"];

interface Cubie { cp: number[]; co: number[]; ep: number[]; eo: number[]; }

const BASIC: Cubie[] = [
  { cp: [UBR, URF, UFL, ULB, DFR, DLF, DBL, DRB], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [UB, UR, UF, UL, DR, DF, DL, DB, FR, FL, BL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [DFR, UFL, ULB, URF, DRB, DLF, DBL, UBR], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [FR, UF, UL, UB, BR, DF, DL, DB, DR, FL, BL, UR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [UFL, DLF, ULB, UBR, URF, DFR, DBL, DRB], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [UR, FL, UL, UB, DR, FR, DL, DB, UF, DF, BL, BR], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [URF, UFL, ULB, UBR, DLF, DBL, DRB, DFR], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [UR, UF, UL, UB, DF, DL, DB, DR, FR, FL, BL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [URF, ULB, DBL, UBR, DFR, UFL, DLF, DRB], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [UR, UF, BL, UB, DR, DF, FL, DB, FR, UL, DL, BR], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [URF, UFL, UBR, DRB, DFR, DLF, ULB, DBL], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [UR, UF, UL, BR, DR, DF, DL, BL, FR, FL, UB, DB], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
];

function mulCube(a: Cubie, b: Cubie): Cubie {
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) { const f = b.cp[i]; cp[i] = a.cp[f]; co[i] = (a.co[f] + b.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { const f = b.ep[i]; ep[i] = a.ep[f]; eo[i] = (a.eo[f] + b.eo[i]) & 1; }
  return { cp, co, ep, eo };
}
function invCube(a: Cubie): Cubie {
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) cp[a.cp[i]] = i;
  for (let i = 0; i < 8; i++) co[i] = (3 - a.co[cp[i]]) % 3;
  for (let i = 0; i < 12; i++) ep[a.ep[i]] = i;
  for (let i = 0; i < 12; i++) eo[i] = a.eo[ep[i]];
  return { cp, co, ep, eo };
}
function sameCube(a: Cubie, b: Cubie): boolean {
  for (let i = 0; i < 8; i++) if (a.cp[i] !== b.cp[i] || a.co[i] !== b.co[i]) return false;
  for (let i = 0; i < 12; i++) if (a.ep[i] !== b.ep[i] || a.eo[i] !== b.eo[i]) return false;
  return true;
}
function fromFacelets(s: string): Cubie {
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) {
    let ori = 0;
    for (; ori < 3; ori++) if (s[CF[i][ori]] === 'U' || s[CF[i][ori]] === 'D') break;
    const c1 = s[CF[i][(ori + 1) % 3]], c2 = s[CF[i][(ori + 2) % 3]];
    for (let j = 0; j < 8; j++) {
      if (c1 === CC[j][1] && c2 === CC[j][2]) { cp[i] = j; co[i] = ori % 3; break; }
    }
  }
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 12; j++) {
      if (s[EF[i][0]] === EC[j][0] && s[EF[i][1]] === EC[j][1]) { ep[i] = j; eo[i] = 0; break; }
      if (s[EF[i][0]] === EC[j][1] && s[EF[i][1]] === EC[j][0]) { ep[i] = j; eo[i] = 1; break; }
    }
  }
  return { cp, co, ep, eo };
}

const MOVES18: Cubie[] = [];
for (let f = 0; f < 6; f++) {
  let c: Cubie = { cp: [0,1,2,3,4,5,6,7], co: [0,0,0,0,0,0,0,0], ep: [0,1,2,3,4,5,6,7,8,9,10,11], eo: [0,0,0,0,0,0,0,0,0,0,0,0] };
  for (let p = 0; p < 3; p++) { c = mulCube(c, BASIC[f]); MOVES18.push(c); }
}
const MV_CP = new Int8Array(18 * 8);
const MV_CO = new Int8Array(18 * 8);
const MV_EP = new Int8Array(18 * 12);
const MV_EO = new Int8Array(18 * 12);
for (let m = 0; m < 18; m++) {
  const mv = MOVES18[m];
  for (let i = 0; i < 8; i++) { MV_CP[m * 8 + i] = mv.cp[i]; MV_CO[m * 8 + i] = mv.co[i]; }
  for (let i = 0; i < 12; i++) { MV_EP[m * 12 + i] = mv.ep[i]; MV_EO[m * 12 + i] = mv.eo[i]; }
}

const FACE_VEC: Record<string, [number, number, number]> = {
  R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1],
};
const VEC_FACE = (v: number[]) => v[0] > 0 ? 'R' : v[0] < 0 ? 'L' : v[1] > 0 ? 'U' : v[1] < 0 ? 'D' : v[2] > 0 ? 'F' : 'B';
const rotVec = (v: number[]): [number, number, number] => [v[2], v[0], v[1]];

const S_URF3: Cubie = (() => {
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) {
    const tf = CC[i].split('');
    for (let j = 0; j < 8; j++) {
      const rj = CC[j].split('').map(ch => VEC_FACE(rotVec(FACE_VEC[ch])));
      if (tf.every(f => rj.includes(f))) { cp[i] = j; co[i] = tf.indexOf(rj[0]); break; }
    }
  }
  for (let i = 0; i < 12; i++) {
    const tf = EC[i].split('');
    for (let j = 0; j < 12; j++) {
      const rj = EC[j].split('').map(ch => VEC_FACE(rotVec(FACE_VEC[ch])));
      if (tf.every(f => rj.includes(f))) { ep[i] = j; eo[i] = rj[0] === tf[0] ? 0 : 1; break; }
    }
  }
  return { cp, co, ep, eo };
})();
const S_URF3_INV = mulCube(S_URF3, S_URF3);
const ROT_S: Cubie[] = [
  { cp: [0,1,2,3,4,5,6,7], co: [0,0,0,0,0,0,0,0], ep: [0,1,2,3,4,5,6,7,8,9,10,11], eo: [0,0,0,0,0,0,0,0,0,0,0,0] },
  S_URF3,
  S_URF3_INV,
];
const ROT_S_INV = [ROT_S[0], S_URF3_INV, S_URF3];
const UNROT_MOVE: number[][] = Array.from({ length: 3 }, (_, o) => {
  const arr = new Array(18);
  for (let m = 0; m < 18; m++) {
    const orig = mulCube(mulCube(ROT_S_INV[o], MOVES18[m]), ROT_S[o]);
    arr[m] = MOVES18.findIndex(x => sameCube(orig, x));
  }
  return arr;
});
const INV_MOVE = new Int8Array(18);
for (let f = 0; f < 6; f++) { INV_MOVE[f * 3] = f * 3 + 2; INV_MOVE[f * 3 + 1] = f * 3 + 1; INV_MOVE[f * 3 + 2] = f * 3; }

const N_TWIST = 2187, N_FLIP = 2048, N_SLICE = 495, N_PERM8 = 40320, N_E4 = 11880, N_SLICE2 = 24, N_FS_SYM = 64430;
const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
const CNK: number[][] = Array.from({ length: 13 }, (_, n) =>
  Array.from({ length: 13 }, (_, k) => {
    if (k > n) return 0;
    let s = 1;
    for (let i = 1; i <= k; i++) s = (s * (n - i + 1)) / i;
    return s;
  })
);
const Cnk = (n: number, k: number) => (n < 0 || k < 0 || k > n ? 0 : CNK[n][k]);

function getTwist(c: Cubie): number { let v = 0; for (let i = 0; i < 7; i++) v = 3 * v + c.co[i]; return v; }
function setTwist(c: Cubie, v: number): void {
  let p = 0; for (let i = 6; i >= 0; i--) { const o = v % 3; v = (v / 3) | 0; c.co[i] = o; p += o; }
  c.co[7] = (3 - (p % 3)) % 3;
}
function getFlip(c: Cubie): number { let v = 0; for (let i = 0; i < 11; i++) v = 2 * v + c.eo[i]; return v; }
function setFlip(c: Cubie, v: number): void {
  let p = 0; for (let i = 10; i >= 0; i--) { const o = v & 1; v >>= 1; c.eo[i] = o; p ^= o; }
  c.eo[11] = p;
}
function getSlice(c: Cubie): number {
  let a = 0, x = 0; for (let j = 11; j >= 0; j--) if (c.ep[j] >= 8) { a += CNK[11 - j][x + 1]; x++; } return a;
}
function setSlice(c: Cubie, a: number): void {
  c.ep.fill(-1); let x = 4, se = 8, oe = 0;
  for (let j = 0; j < 12; j++) {
    const k = Cnk(11 - j, x);
    if (a - k >= 0) { c.ep[j] = se++; a -= k; x--; } else c.ep[j] = oe++;
  }
}
function getPerm8(arr: number[]): number {
  let idx = 0;
  for (let i = 0; i < 7; i++) {
    let cnt = 0; for (let j = i + 1; j < 8; j++) if (arr[j] < arr[i]) cnt++;
    idx += cnt * FACT[7 - i];
  }
  return idx;
}
const AVAIL8 = new Int32Array(8);
function setPerm8(arr: number[], idx: number): void {
  for (let i = 0; i < 8; i++) AVAIL8[i] = i;
  for (let i = 0; i < 8; i++) {
    const f = FACT[7 - i]; const q = (idx / f) | 0; idx %= f;
    arr[i] = AVAIL8[q];
    for (let k = q; k < 7 - i; k++) AVAIL8[k] = AVAIL8[k + 1];
  }
}

function getE4Fast(p0: number, p1: number, p2: number, p3: number): number {
  let a = p0, b = p1, c = p2, d = p3, t: number;
  if (a > b) { t = a; a = b; b = t; }
  if (c > d) { t = c; c = d; d = t; }
  if (a > c) { t = a; a = c; c = t; }
  if (b > d) { t = b; b = d; d = t; }
  if (b > c) { t = b; b = c; c = t; }
  const comb = CNK[a][1] + CNK[b][2] + CNK[c][3] + CNK[d][4];
  const rp = ((p1 < p0 ? 1 : 0) + (p2 < p0 ? 1 : 0) + (p3 < p0 ? 1 : 0)) * 6
           + ((p2 < p1 ? 1 : 0) + (p3 < p1 ? 1 : 0)) * 2
           + (p3 < p2 ? 1 : 0);
  return comb * 24 + rp;
}
function setE4(idx: number, pos: number[]): void {
  let comb = (idx / 24) | 0, rp = idx % 24;
  const s = new Array(4);
  for (let i = 3; i >= 0; i--) {
    let v = i;
    while (CNK[v + 1][i + 1] <= comb) v++;
    s[i] = v;
    comb -= CNK[v][i + 1];
  }
  for (let i = 0; i < 4; i++) {
    const f = FACT[3 - i]; const q = (rp / f) | 0; rp %= f;
    pos[i] = s[q];
    s.splice(q, 1);
  }
}

const MOVES2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
const NON_G1 = Int8Array.from([3, 5, 6, 8, 12, 14, 15, 17]);
const IN_MOVES2 = new Uint8Array(18);
for (const m of MOVES2) IN_MOVES2[m] = 1;
const NEXT1 = Array.from({ length: 7 }, (_, last) => {
  const out: number[] = [];
  for (let f = 0; f < 6; f++) if (last === 6 || (f !== last && f !== last - 3)) for (let p = 0; p < 3; p++) out.push(f * 3 + p);
  return Int8Array.from(out);
});
const NEXT2 = Array.from({ length: 7 }, (_, last) => {
  const out: number[] = [];
  for (let mi = 0; mi < 10; mi++) {
    const f = (MOVES2[mi] / 3) | 0;
    if (last === 6 || (f !== last && f !== last - 3)) out.push(mi);
  }
  return Int8Array.from(out);
});

const twistMove = new Uint16Array(N_TWIST * 18);
const flipMove = new Uint16Array(N_FLIP * 18);
const sliceMove = new Uint16Array(N_SLICE * 18);
const sliceDist = new Uint8Array(N_SLICE).fill(255);
const flipDist = new Uint8Array(N_FLIP).fill(255);
const twistDist = new Uint8Array(N_TWIST).fill(255);
const g1SliceMask = new Int32Array(N_SLICE);

const cpermMove18 = new Uint16Array(N_PERM8 * 18);
const cpermMove10 = new Uint16Array(N_PERM8 * 10);
const udepMove10 = new Uint16Array(N_PERM8 * 10);
const slice2Move10 = new Uint8Array(24 * 10);
const e4Move = new Uint16Array(N_E4 * 18);
const mergeUD = new Uint16Array(1680 * 24);
const prunCPermSlice = new Uint8Array(N_PERM8 * N_SLICE2).fill(255);
const prunUDEPSlice = new Uint8Array(N_PERM8 * N_SLICE2).fill(255);

const twistConj = new Uint16Array(N_TWIST * 16);
const sliceConj = new Uint16Array(N_SLICE * 16);
const fsPack = new Uint32Array(N_FLIP * N_SLICE).fill(0xffffffff);
const fsRepFlip = new Uint16Array(N_FS_SYM);
const fsRepSlice = new Uint16Array(N_FS_SYM);
const fsSelfSym = new Uint16Array(N_FS_SYM);
const fsClassMove = new Uint32Array(N_FS_SYM * 18);
const prunFST = new Uint8Array((N_FS_SYM * N_TWIST + 1) >> 1).fill(0x99); // unvisited = 9 (exact 0..8)

function initTables(): void {
  type Mat3 = number[][];
  const mulMat = (a: Mat3, b: Mat3): Mat3 =>
    a.map(row => [0, 1, 2].map(j => row[0] * b[0][j] + row[1] * b[1][j] + row[2] * b[2][j]));
  const matEq = (a: Mat3, b: Mat3) => a.every((r, i) => r.every((v, j) => v === b[i][j]));
  const MAT_I = [[1,0,0],[0,1,0],[0,0,1]];
  const MAT_F2 = [[-1,0,0],[0,-1,0],[0,0,1]];
  const MAT_U4 = [[0,0,-1],[0,1,0],[1,0,0]];
  const MAT_LR2 = [[-1,0,0],[0,1,0],[0,0,1]];

  const syms: { mat: Mat3; det: number; isU4: number; cMap: Uint8Array; eMap: Uint8Array }[] = [];
  const xform = (mat: Mat3, ch: string): string => {
    const [x, y, z] = FACE_VEC[ch];
    return VEC_FACE([
      mat[0][0] * x + mat[0][1] * y + mat[0][2] * z,
      mat[1][0] * x + mat[1][1] * y + mat[1][2] * z,
      mat[2][0] * x + mat[2][1] * y + mat[2][2] * z,
    ]);
  };
  let mA = MAT_I;
  for (let a = 0; a < 2; a++) {
    let mB = mA;
    for (let b = 0; b < 4; b++) {
      let mC = mB;
      for (let c = 0; c < 2; c++) {
        const det = mC[0][0] * (mC[1][1] * mC[2][2] - mC[1][2] * mC[2][1])
                  - mC[0][1] * (mC[1][0] * mC[2][2] - mC[1][2] * mC[2][0])
                  + mC[0][2] * (mC[1][0] * mC[2][1] - mC[1][1] * mC[2][0]);
        const cMap = new Uint8Array(8);
        const eMap = new Uint8Array(12);
        for (let i = 0; i < 8; i++) {
          const dst = CC[i].split('').map(ch => xform(mC, ch)).sort().join('');
          cMap[i] = CC.findIndex(x => x.split('').sort().join('') === dst);
        }
        for (let i = 0; i < 12; i++) {
          const dst = EC[i].split('').map(ch => xform(mC, ch)).sort().join('');
          eMap[i] = EC.findIndex(x => x.split('').sort().join('') === dst);
        }
        syms.push({ mat: mC, det, isU4: mC[0][0] === 0 ? 1 : 0, cMap, eMap });
        mC = mulMat(mC, MAT_LR2);
      }
      mB = mulMat(mB, MAT_U4);
    }
    mA = mulMat(mA, MAT_F2);
  }
  const symInv = new Uint8Array(16);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
    if (matEq(MAT_I, mulMat(syms[i].mat, syms[j].mat))) symInv[i] = j;
  }

  const tmp: Cubie = { cp: new Array(8), co: new Array(8), ep: new Array(12), eo: new Array(12) };
  const tmp2: Cubie = { cp: new Array(8), co: new Array(8), ep: new Array(12), eo: new Array(12) };

  for (let i = 0; i < N_TWIST; i++) {
    setTwist(tmp, i);
    for (let s = 0; s < 16; s++) {
      const cm = syms[s].cMap, det = syms[s].det;
      for (let j = 0; j < 8; j++) tmp2.co[cm[j]] = det > 0 ? tmp.co[j] : (3 - tmp.co[j]) % 3;
      twistConj[i * 16 + s] = getTwist(tmp2);
    }
  }
  for (let i = 0; i < N_SLICE; i++) {
    setSlice(tmp, i);
    for (let s = 0; s < 16; s++) {
      const em = syms[s].eMap;
      for (let j = 0; j < 12; j++) tmp2.ep[em[j]] = tmp.ep[j];
      sliceConj[i * 16 + s] = getSlice(tmp2);
    }
  }

  const sliceIsE: Uint8Array[] = Array.from({ length: N_SLICE }, (_, sl) => {
    setSlice(tmp, sl);
    const arr = new Uint8Array(12);
    for (let j = 0; j < 12; j++) arr[j] = tmp.ep[j] >= 8 ? 1 : 0;
    return arr;
  });

  let nClasses = 0;
  const nEo = new Uint8Array(12);
  for (let fl = 0; fl < N_FLIP; fl++) {
    setFlip(tmp, fl);
    for (let sl = 0; sl < N_SLICE; sl++) {
      const idx = fl * N_SLICE + sl;
      if (fsPack[idx] !== 0xffffffff) continue;
      const cls = nClasses++;
      fsRepFlip[cls] = fl;
      fsRepSlice[cls] = sl;
      const isE = sliceIsE[sl];
      let self = 0;
      for (let s = 0; s < 16; s++) {
        const em = syms[s].eMap, u4 = syms[s].isU4;
        for (let j = 0; j < 12; j++) nEo[em[j]] = tmp.eo[j] ^ (u4 & ((j >= 8 ? 1 : 0) ^ isE[j]));
        let fl2 = 0; for (let j = 0; j < 11; j++) fl2 = 2 * fl2 + nEo[j];
        const sl2 = sliceConj[sl * 16 + s];
        const idx2 = fl2 * N_SLICE + sl2;
        if (idx2 === idx) self |= (1 << s);
        if (fsPack[idx2] === 0xffffffff) fsPack[idx2] = (cls << 4) | symInv[s];
      }
      fsSelfSym[cls] = self;
    }
  }

  for (let i = 0; i < N_TWIST; i++) {
    setTwist(tmp, i);
    for (let m = 0; m < 18; m++) {
      const bm = MOVES18[m];
      for (let k = 0; k < 8; k++) tmp2.co[k] = (tmp.co[bm.cp[k]] + bm.co[k]) % 3;
      twistMove[i * 18 + m] = getTwist(tmp2);
    }
  }
  for (let i = 0; i < N_FLIP; i++) {
    setFlip(tmp, i);
    for (let m = 0; m < 18; m++) {
      const bm = MOVES18[m];
      for (let k = 0; k < 12; k++) tmp2.eo[k] = (tmp.eo[bm.ep[k]] + bm.eo[k]) & 1;
      flipMove[i * 18 + m] = getFlip(tmp2);
    }
  }
  for (let i = 0; i < N_SLICE; i++) {
    setSlice(tmp, i);
    let mask = 0;
    for (let m = 0; m < 18; m++) {
      const bm = MOVES18[m];
      for (let k = 0; k < 12; k++) tmp2.ep[k] = tmp.ep[bm.ep[k]];
      const nsl = getSlice(tmp2);
      sliceMove[i * 18 + m] = nsl;
      if (nsl === 0 && !IN_MOVES2[m]) mask |= 1 << m;
    }
    g1SliceMask[i] = mask;
  }

  const bfs1D = (dist: Uint8Array, mv: Uint16Array) => {
    const q = new Int32Array(dist.length);
    dist[0] = 0;
    let h = 0, t = 1;
    while (h < t) {
      const u = q[h++];
      const nd = dist[u] + 1;
      const b = u * 18;
      for (let m = 0; m < 18; m++) {
        const v = mv[b + m];
        if (dist[v] === 255) { dist[v] = nd; q[t++] = v; }
      }
    }
  };
  bfs1D(sliceDist, sliceMove);
  bfs1D(flipDist, flipMove);
  bfs1D(twistDist, twistMove);

  for (let cls = 0; cls < N_FS_SYM; cls++) {
    const flB = fsRepFlip[cls] * 18;
    const slB = fsRepSlice[cls] * 18;
    const cB = cls * 18;
    for (let m = 0; m < 18; m++) {
      fsClassMove[cB + m] = fsPack[flipMove[flB + m] * N_SLICE + sliceMove[slB + m]];
    }
  }

  const getP = (idx: number) => (prunFST[idx >> 1] >> ((idx & 1) << 2)) & 15;
  const setP = (idx: number, v: number) => {
    const b = idx >> 1;
    if (idx & 1) prunFST[b] = (prunFST[b] & 0x0f) | (v << 4);
    else prunFST[b] = (prunFST[b] & 0xf0) | v;
  };
  setP(0, 0);
  let cur = new Uint32Array(1); cur[0] = 0;
  for (let d = 0; d < 8; d++) {
    const nd = d + 1;
    const keepQueue = nd < 8;
    const chunks: Uint32Array[] = [];
    let buf = keepQueue ? new Uint32Array(1 << 19) : new Uint32Array(0);
    let bLen = 0;
    for (let i = 0; i < cur.length; i++) {
      const idx = cur[i];
      const cls = (idx / N_TWIST) | 0;
      const tw = idx % N_TWIST;
      const cB = cls * 18, twB = tw * 18;
      for (let m = 0; m < 18; m++) {
        const p = fsClassMove[cB + m];
        const ncls = p >>> 4;
        const ntw = twistConj[twistMove[twB + m] * 16 + (p & 15)];
        const nIdx = ncls * N_TWIST + ntw;
        if (getP(nIdx) === 9) {
          setP(nIdx, nd);
          if (keepQueue) {
            buf[bLen++] = nIdx;
            if (bLen === buf.length) { chunks.push(buf); buf = new Uint32Array(1 << 19); bLen = 0; }
          }
          const self = fsSelfSym[ncls];
          if (self !== 1) {
            const base = ncls * N_TWIST, twR = ntw * 16;
            for (let s2 = 1; s2 < 16; s2++) if ((self >> s2) & 1) {
              const sIdx = base + twistConj[twR + s2];
              if (getP(sIdx) === 9) {
                setP(sIdx, nd);
                if (keepQueue) {
                  buf[bLen++] = sIdx;
                  if (bLen === buf.length) { chunks.push(buf); buf = new Uint32Array(1 << 19); bLen = 0; }
                }
              }
            }
          }
        }
      }
    }
    if (keepQueue) {
      const totalNext = chunks.length * (1 << 19) + bLen;
      cur = new Uint32Array(totalNext);
      let off = 0; for (const ch of chunks) { cur.set(ch, off); off += ch.length; }
      cur.set(buf.subarray(0, bLen), off);
    }
  }

  for (let i = 0; i < N_PERM8; i++) {
    setPerm8(tmp.cp, i);
    for (let m = 0; m < 18; m++) {
      const bm = MOVES18[m];
      for (let k = 0; k < 8; k++) tmp2.cp[k] = tmp.cp[bm.cp[k]];
      cpermMove18[i * 18 + m] = getPerm8(tmp2.cp);
    }
    for (let mi = 0; mi < 10; mi++) cpermMove10[i * 10 + mi] = cpermMove18[i * 18 + MOVES2[mi]];

    setPerm8(tmp.ep, i); for (let k = 8; k < 12; k++) tmp.ep[k] = k;
    for (let mi = 0; mi < 10; mi++) {
      const bm = MOVES18[MOVES2[mi]];
      for (let k = 0; k < 8; k++) tmp2.ep[k] = tmp.ep[bm.ep[k]];
      udepMove10[i * 10 + mi] = getPerm8(tmp2.ep);
    }
  }

  const invMoves = MOVES18.map(mv => {
    const inv = new Int8Array(12);
    for (let j = 0; j < 12; j++) inv[mv.ep[j]] = j;
    return inv;
  });
  const p0 = [0, 0, 0, 0];
  for (let i = 0; i < N_E4; i++) {
    setE4(i, p0);
    for (let m = 0; m < 18; m++) {
      const inv = invMoves[m];
      e4Move[i * 18 + m] = getE4Fast(inv[p0[0]], inv[p0[1]], inv[p0[2]], inv[p0[3]]);
    }
  }

  const uPos = [0, 0, 0, 0], epTmp = new Array(8), rem = new Array(4), av = new Array(4);
  for (let u = 0; u < 1680; u++) {
    setE4(u, uPos);
    const used = new Uint8Array(8);
    for (let k = 0; k < 4; k++) { used[uPos[k]] = 1; epTmp[uPos[k]] = k; }
    let ri = 0;
    for (let j = 0; j < 8; j++) if (!used[j]) rem[ri++] = j;
    for (let drp = 0; drp < 24; drp++) {
      let r = drp;
      av[0] = rem[0]; av[1] = rem[1]; av[2] = rem[2]; av[3] = rem[3];
      for (let k = 0; k < 4; k++) {
        const f = FACT[3 - k], q = (r / f) | 0; r %= f;
        epTmp[av[q]] = 4 + k;
        for (let t = q; t < 3 - k; t++) av[t] = av[t + 1];
      }
      mergeUD[u * 24 + drp] = getPerm8(epTmp);
    }
  }

  for (let sl = 0; sl < 24; sl++) {
    for (let mi = 0; mi < 10; mi++) slice2Move10[sl * 10 + mi] = e4Move[(11856 + sl) * 18 + MOVES2[mi]] - 11856;
  }

  const bfsP2 = (table: Uint8Array, moveA: Uint16Array) => {
    const total = N_PERM8 * 24;
    table[0] = 0;
    let done = 1;
    let curA = new Int32Array(1); curA[0] = 0;
    let curB = new Int32Array(1); curB[0] = 0;
    let curLen = 1, d = 0;
    while (done < total && curLen < total / 8) {
      const cap = Math.min(total - done, curLen * 10);
      const nxtA = new Int32Array(cap), nxtB = new Int32Array(cap);
      let nxtLen = 0;
      const nd = d + 1;
      for (let i = 0; i < curLen; i++) {
        const aB = curA[i] * 10, bB = curB[i] * 10;
        for (let mi = 0; mi < 10; mi++) {
          const na = moveA[aB + mi], nb = slice2Move10[bB + mi], nIdx = na * 24 + nb;
          if (table[nIdx] === 255) { table[nIdx] = nd; nxtA[nxtLen] = na; nxtB[nxtLen] = nb; nxtLen++; done++; }
        }
      }
      curA = nxtA; curB = nxtB; curLen = nxtLen; d = nd;
    }
    while (done < total) {
      const prevD = d++;
      for (let a = 0; a < N_PERM8; a++) {
        const aB = a * 10, row = a * 24;
        for (let b = 0; b < 24; b++) {
          if (table[row + b] !== 255) continue;
          const bB = b * 10;
          for (let mi = 0; mi < 10; mi++) {
            if (table[moveA[aB + mi] * 24 + slice2Move10[bB + mi]] === prevD) {
              table[row + b] = d; done++; break;
            }
          }
        }
      }
    }
  };
  bfsP2(prunCPermSlice, cpermMove10);
  bfsP2(prunUDEPSlice, udepMove10);
}

initTables();

interface TaskSpec {
  b: number;
  d1Lo: number;
  d1Hi: number;
  capD2: number;
}

const DEEP_TASKS: TaskSpec[] = [
  { b: 5, d1Lo: 0, d1Hi: 7, capD2: 10 },
  { b: 3, d1Lo: 9, d1Hi: 9, capD2: 10 },
  { b: 2, d1Lo: 10, d1Hi: 10, capD2: 10 },
  { b: 1, d1Lo: 11, d1Hi: 11, capD2: 10 },
  { b: 0, d1Lo: 12, d1Hi: 12, capD2: 10 },
  { b: 5, d1Lo: 8, d1Hi: 8, capD2: 10 },
  { b: 4, d1Lo: 9, d1Hi: 9, capD2: 10 },
  { b: 1, d1Lo: 12, d1Hi: 12, capD2: 10 },
  { b: 2, d1Lo: 11, d1Hi: 11, capD2: 10 },
  { b: 3, d1Lo: 10, d1Hi: 10, capD2: 10 },
  { b: 0, d1Lo: 13, d1Hi: 13, capD2: 10 },
];

interface CubeJob {
  id: string;
  orients: { o: number; inv: boolean; cp: Int8Array; co: Int8Array; ep: Int8Array; eo: Int8Array }[];
  bestLen: number;
  bestMoves: number[];
  taskIdx: number;
  oi: number;
  exhausted: boolean;
}

function makeJob(id: string, orig: Cubie): CubeJob {
  const invOrig = invCube(orig);
  const orients: { o: number; inv: boolean; cp: Int8Array; co: Int8Array; ep: Int8Array; eo: Int8Array }[] = [];
  for (let o = 0; o < 3; o++) {
    for (const isInv of [false, true]) {
      const base = isInv ? invOrig : orig;
      const c = mulCube(mulCube(ROT_S[o], base), ROT_S_INV[o]);
      orients.push({
        o, inv: isInv,
        cp: Int8Array.from(c.cp), co: Int8Array.from(c.co),
        ep: Int8Array.from(c.ep), eo: Int8Array.from(c.eo),
      });
    }
  }
  return { id, orients, bestLen: 99, bestMoves: [], taskIdx: 0, oi: 0, exhausted: false };
}

function simplifyMoves(inMoves: number[]): number[] {
  let cur = inMoves.slice();
  let changed = true;
  while (changed) {
    changed = false;
    // Commute opposite faces into canonical order (U before D, R before L, F before B) so matching faces become adjacent
    for (let i = 0; i + 1 < cur.length; i++) {
      const f1 = (cur[i] / 3) | 0, f2 = (cur[i + 1] / 3) | 0;
      if (f1 === f2 + 3) {
        const tmp = cur[i]; cur[i] = cur[i + 1]; cur[i + 1] = tmp;
        changed = true;
      }
    }
    const out: number[] = [];
    for (let i = 0; i < cur.length; i++) {
      const m = cur[i];
      if (out.length > 0) {
        const prev = out[out.length - 1];
        const f1 = (prev / 3) | 0, f2 = (m / 3) | 0;
        if (f1 === f2) {
          const p = ((prev % 3) + 1 + (m % 3) + 1) & 3;
          if (p === 0) out.pop();
          else out[out.length - 1] = f1 * 3 + (p - 1);
          changed = true;
          continue;
        }
      }
      out.push(m);
    }
    cur = out;
  }
  return cur;
}

// Flat zero-allocation stacks for enumB and phase1/phase2
const bCp = new Int8Array(8 * 8);
const bCo = new Int8Array(8 * 8);
const bEp = new Int8Array(8 * 12);
const bEo = new Int8Array(8 * 12);
const bSeq = new Int8Array(8);

const path = new Int8Array(32);
const cpStk = new Uint16Array(32);
const s4Stk = new Uint16Array(32);
const u4Stk = new Uint16Array(32);
const d4Stk = new Uint16Array(32);
const posBuf = [0, 0, 0, 0];

function leftMulToStack(m: number, d: number): void {
  const m8 = m << 3, sc8 = d << 3, dc8 = (d + 1) << 3;
  for (let i = 0; i < 8; i++) {
    const f = bCp[sc8 + i];
    bCp[dc8 + i] = MV_CP[m8 + f];
    bCo[dc8 + i] = (MV_CO[m8 + f] + bCo[sc8 + i]) % 3;
  }
  const m12 = m * 12, sc12 = d * 12, dc12 = (d + 1) * 12;
  for (let i = 0; i < 12; i++) {
    const f = bEp[sc12 + i];
    bEp[dc12 + i] = MV_EP[m12 + f];
    bEo[dc12 + i] = (MV_EO[m12 + f] + bEo[sc12 + i]) & 1;
  }
}

function getPos4At(epOff: number, base: number): number {
  let k = 0;
  for (let i = 0; i < 12; i++) {
    const v = bEp[epOff + i] - base;
    if (v >= 0 && v < 4) posBuf[v] = i;
  }
  return getE4Fast(posBuf[0], posBuf[1], posBuf[2], posBuf[3]);
}

function runShiftedStage(job: CubeJob, oi: number, targetB: number, d1Lo: number, d1Hi: number, maxD2Cap: number, sliceBudget: number): { spent: number; stopped: boolean } {
  if (targetB + d1Lo >= job.bestLen || job.bestLen <= 14) return { spent: 0, stopped: false };
  const orient = job.orients[oi];
  bCp.set(orient.cp, 0); bCo.set(orient.co, 0);
  bEp.set(orient.ep, 0); bEo.set(orient.eo, 0);

  let spent = 0, stop = false;
  let vCP = 0, vUD = 0, curD1 = 0;

  function phase2(depth: number, togo: number, cp: number, ep: number, sl: number, last: number): boolean {
    if (togo === 1) {
      const next = NEXT2[last];
      const cpB = cp * 10, epB = ep * 10, slB = sl * 10;
      for (let k = 0; k < next.length; k++) {
        const mi = next[k];
        if (cpermMove10[cpB + mi] === 0 && udepMove10[epB + mi] === 0 && slice2Move10[slB + mi] === 0) {
          path[depth] = MOVES2[mi];
          return true;
        }
      }
      return false;
    }
    if (++spent > sliceBudget) { stop = true; return false; }
    const h = Math.max(prunCPermSlice[cp * 24 + sl], prunUDEPSlice[ep * 24 + sl]);
    if (h > togo) return false;
    if (togo === 0) return true;
    const next = NEXT2[last];
    const cpB = cp * 10, epB = ep * 10, slB = sl * 10;
    for (let k = 0; k < next.length; k++) {
      const mi = next[k];
      const m = MOVES2[mi];
      path[depth] = m;
      if (phase2(depth + 1, togo - 1, cpermMove10[cpB + mi], udepMove10[epB + mi], slice2Move10[slB + mi], (m / 3) | 0)) return true;
      if (stop) return false;
    }
    return false;
  }

  function startPhase2(d1Depth: number): void {
    for (let i = vCP; i < d1Depth; i++) {
      const m = path[i];
      cpStk[i + 1] = cpermMove18[cpStk[i] * 18 + m];
      s4Stk[i + 1] = e4Move[s4Stk[i] * 18 + m];
    }
    vCP = d1Depth;
    const cp = cpStk[d1Depth];
    const sl2 = s4Stk[d1Depth] - 11856;
    const d2cp = prunCPermSlice[cp * 24 + sl2];
    const cap = Math.min(maxD2Cap, job.bestLen - 1 - targetB - d1Depth);
    if (d2cp > cap) return;

    for (let i = vUD; i < d1Depth; i++) {
      const m = path[i];
      u4Stk[i + 1] = e4Move[u4Stk[i] * 18 + m];
      d4Stk[i + 1] = e4Move[d4Stk[i] * 18 + m];
    }
    vUD = d1Depth;
    const udep = mergeUD[u4Stk[d1Depth] * 24 + (d4Stk[d1Depth] % 24)];
    const d2min = Math.max(d2cp, prunUDEPSlice[udep * 24 + sl2]);
    if (d2min > cap) return;

    const last = d1Depth === 0 ? 6 : (path[d1Depth - 1] / 3) | 0;
    for (let d2 = d2min; d2 <= cap; d2++) {
      if (phase2(d1Depth, d2, cp, udep, sl2, last)) {
        const rawLen = d1Depth + d2;
        const xUnrot = new Array(rawLen);
        for (let i = 0; i < rawLen; i++) xUnrot[i] = UNROT_MOVE[orient.o][path[i]];
        const bTail = new Array(targetB);
        for (let i = 0; i < targetB; i++) bTail[i] = UNROT_MOVE[orient.o][bSeq[targetB - 1 - i]];
        let full: number[];
        if (orient.inv) {
          const invB = new Array(targetB);
          for (let i = 0; i < targetB; i++) invB[i] = INV_MOVE[bTail[targetB - 1 - i]];
          const invX = new Array(rawLen);
          for (let i = 0; i < rawLen; i++) invX[i] = INV_MOVE[xUnrot[rawLen - 1 - i]];
          full = simplifyMoves(invB.concat(invX));
        } else {
          full = simplifyMoves(xUnrot.concat(bTail));
        }
        if (full.length < job.bestLen) {
          job.bestLen = full.length;
          job.bestMoves = full;
        }
        return;
      }
      if (stop) return;
    }
  }

  function phase1(depth: number, togo: number, flip: number, twist: number, slice: number, last: number): void {
    if (togo === 1) {
      let mask = g1SliceMask[slice];
      if (mask === 0) return;
      const flB = flip * 18, twB = twist * 18;
      while (mask) {
        const bit = mask & -mask;
        const m = 31 - Math.clz32(bit);
        mask ^= bit;
        const f = (m / 3) | 0;
        if (last !== 6 && (f === last || f === last - 3)) continue;
        if (flipMove[flB + m] === 0 && twistMove[twB + m] === 0) {
          path[depth] = m;
          if (vCP > depth) vCP = depth;
          if (vUD > depth) vUD = depth;
          startPhase2(depth + 1);
          if (stop || targetB + curD1 >= job.bestLen) return;
        }
      }
      return;
    }
    if (++spent > sliceBudget) { stop = true; return; }
    if (togo < 9) {
      if (sliceDist[slice] > togo || flipDist[flip] > togo || twistDist[twist] > togo) return;
      const p = fsPack[flip * N_SLICE + slice];
      const idx = (p >>> 4) * N_TWIST + twistConj[twist * 16 + (p & 15)];
      if (((prunFST[idx >> 1] >> ((idx & 1) << 2)) & 15) > togo) return;
    }
    const next = NEXT1[last];
    const flB = flip * 18, twB = twist * 18, slB = slice * 18;
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      const nsl = sliceMove[slB + m];
      if (togo === 2 && g1SliceMask[nsl] === 0) continue;
      path[depth] = m;
      if (vCP > depth) vCP = depth;
      if (vUD > depth) vUD = depth;
      phase1(depth + 1, togo - 1, flipMove[flB + m], twistMove[twB + m], nsl, (m / 3) | 0);
      if (stop || targetB + curD1 >= job.bestLen) return;
    }
  }

  function searchLeaf(): void {
    const off8 = targetB << 3, off12 = targetB * 12;
    let fl = 0; for (let i = 0; i < 11; i++) fl = 2 * fl + bEo[off12 + i];
    let tw = 0; for (let i = 0; i < 7; i++) tw = 3 * tw + bCo[off8 + i];
    let sl = 0, sx = 0; for (let j = 11; j >= 0; j--) if (bEp[off12 + j] >= 8) { sl += CNK[11 - j][sx + 1]; sx++; }

    const effectiveHi = Math.min(d1Hi, job.bestLen - 1 - targetB);
    if (d1Lo > effectiveHi) return;
    if (sliceDist[sl] > effectiveHi || flipDist[fl] > effectiveHi || twistDist[tw] > effectiveHi) return;
    const p = fsPack[fl * N_SLICE + sl];
    const idx = (p >>> 4) * N_TWIST + twistConj[tw * 16 + (p & 15)];
    const h = (prunFST[idx >> 1] >> ((idx & 1) << 2)) & 15;
    if (h > effectiveHi) return;

    let cp0 = 0;
    for (let i = 0; i < 7; i++) {
      let c = 0; const v = bCp[off8 + i];
      for (let j = i + 1; j < 8; j++) if (bCp[off8 + j] < v) c++;
      cp0 += c * FACT[7 - i];
    }
    cpStk[0] = cp0;
    u4Stk[0] = getPos4At(off12, 0);
    d4Stk[0] = getPos4At(off12, 4);
    s4Stk[0] = getPos4At(off12, 8);

    for (let d1 = Math.max(d1Lo, h); d1 <= effectiveHi && targetB + d1 < job.bestLen && job.bestLen > 14 && !stop; d1++) {
      vCP = 0; vUD = 0; curD1 = d1;
      if (d1 === 0) {
        if (fl === 0 && tw === 0 && sl === 0) startPhase2(0);
      } else {
        phase1(0, d1, fl, tw, sl, 6);
      }
    }
  }

  function enumB(depth: number, lastFace: number): void {
    if (stop || targetB + d1Lo >= job.bestLen || job.bestLen <= 14) return;
    if (depth === targetB) {
      searchLeaf();
      return;
    }
    if (depth === targetB - 1) {
      for (let k = 0; k < NON_G1.length; k++) {
        const m = NON_G1[k];
        const f = (m / 3) | 0;
        if (lastFace !== 6 && (f === lastFace || f === lastFace - 3)) continue;
        if (++spent > sliceBudget) { stop = true; return; }
        bSeq[depth] = m;
        leftMulToStack(m, depth);
        enumB(depth + 1, f);
        if (stop || targetB + d1Lo >= job.bestLen || job.bestLen <= 14) return;
      }
    } else {
      const next = NEXT1[lastFace];
      for (let k = 0; k < next.length; k++) {
        const m = next[k];
        if (++spent > sliceBudget) { stop = true; return; }
        bSeq[depth] = m;
        leftMulToStack(m, depth);
        enumB(depth + 1, (m / 3) | 0);
        if (stop || targetB + d1Lo >= job.bestLen || job.bestLen <= 14) return;
      }
    }
  }

  enumB(0, 6);
  return { spent: Math.min(spent, sliceBudget), stopped: stop };
}

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const ids = readdirSync(I).sort();
const jobs = ids.map(id => makeJob(id, fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim())));

// Total deterministic search budget across all 10 cubes (calibrated in 1-CPU Docker for <= 26s)
let remBudget = 78_000_000;

const PASS1_STAGES: TaskSpec[] = [
  { b: 0, d1Lo: 0, d1Hi: 11, capD2: 11 },
  { b: 1, d1Lo: 0, d1Hi: 10, capD2: 10 },
  { b: 2, d1Lo: 0, d1Hi: 9, capD2: 10 },
  { b: 3, d1Lo: 0, d1Hi: 8, capD2: 10 },
  { b: 4, d1Lo: 0, d1Hi: 8, capD2: 10 },
];

for (const job of jobs) {
  let cubeBudget = Math.min(remBudget, 4_000_000);
  for (let si = 0; si < PASS1_STAGES.length && cubeBudget > 0 && job.bestLen > 14; si++) {
    const stg = PASS1_STAGES[si];
    if (stg.b + stg.d1Lo >= job.bestLen) continue;
    for (let oi = 0; oi < 6 && cubeBudget > 0 && job.bestLen > 14 && stg.b + stg.d1Lo < job.bestLen; oi++) {
      const res = runShiftedStage(job, oi, stg.b, stg.d1Lo, stg.d1Hi, stg.capD2, cubeBudget);
      cubeBudget -= res.spent;
      remBudget -= res.spent;
    }
  }
  if (job.bestLen === 99) {
    for (let oi = 0; oi < 6 && job.bestLen === 99; oi++) {
      const res = runShiftedStage(job, oi, 0, 0, 12, 18, Math.max(remBudget, 5_000_000));
      remBudget -= Math.min(remBudget, res.spent);
    }
  }
  if (job.bestLen <= 14) job.exhausted = true;
}

// Pass 2+: worst-first priority loop over DEEP_TASKS (always focuses on highest bestLen > 14)
while (remBudget > 50_000) {
  let pick: CubeJob | null = null;
  for (const job of jobs) {
    if (job.exhausted || job.bestLen <= 14) continue;
    while (job.taskIdx < DEEP_TASKS.length && DEEP_TASKS[job.taskIdx].b + DEEP_TASKS[job.taskIdx].d1Lo >= job.bestLen) {
      job.taskIdx++;
      job.oi = 0;
    }
    if (job.taskIdx >= DEEP_TASKS.length) { job.exhausted = true; continue; }
    if (!pick || job.bestLen > pick.bestLen || (job.bestLen === pick.bestLen && (job.taskIdx < pick.taskIdx || (job.taskIdx === pick.taskIdx && job.oi < pick.oi)))) {
      pick = job;
    }
  }
  if (!pick) break;
  const spec = DEEP_TASKS[pick.taskIdx];
  const sliceCap = Math.min(remBudget, 8_000_000);
  const res = runShiftedStage(pick, pick.oi, spec.b, spec.d1Lo, spec.d1Hi, spec.capD2, sliceCap);
  remBudget -= res.spent;
  pick.oi++;
  if (pick.oi === 6) { pick.oi = 0; pick.taskIdx++; }
  if (pick.bestLen <= 14 || pick.taskIdx >= DEEP_TASKS.length) pick.exhausted = true;
}

for (const job of jobs) {
  mkdirSync(join(O, job.id), { recursive: true });
  writeFileSync(join(O, job.id, 'solution.txt'), job.bestMoves.map(m => MOVE_NAMES[m]).join(' ') + '\n');
}
