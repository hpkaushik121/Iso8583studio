/**
 * Educational CRYSTALS-Kyber, the EuroS&P 2018 paper version (q = 7681).
 *
 * Follows the paper's algorithms and its hash family: SHA3-256, SHA3-512,
 * SHAKE-128 and SHAKE-256, with G realised as SHAKE-256 giving K̂, r and d.
 * Byte encodings are simplified, so outputs are not interoperable with the
 * official test vectors, and polynomial products are schoolbook rather than
 * NTT so every step stays readable. For learning, not for protecting data.
 *
 * Loaded only by the Kyber post's widgets, never on another page.
 */

export type Poly = number[];
export type Bytes = Uint8Array;

export interface KyberParams {
  name: string;
  k: number;
  eta: number;
  du: number;
  dv: number;
  dt: number;
}

/* ---- Keccak-f[1600], SHA-3 and SHAKE ---------------------------------- */

const M64 = (1n << 64n) - 1n;
const RC = [
  0x1n, 0x8082n, 0x800000000000808An, 0x8000000080008000n, 0x808Bn, 0x80000001n,
  0x8000000080008081n, 0x8000000000008009n, 0x8An, 0x88n, 0x80008009n, 0x8000000An,
  0x8000808Bn, 0x800000000000008Bn, 0x8000000000008089n, 0x8000000000008003n,
  0x8000000000008002n, 0x8000000000000080n, 0x800An, 0x800000008000000An,
  0x8000000080008081n, 0x8000000000008080n, 0x80000001n, 0x8000000080008008n,
];
const RO = [0, 1, 62, 28, 27, 36, 44, 6, 55, 20, 3, 10, 43, 25, 39, 41, 45, 15, 21, 8, 18, 2, 61, 56, 14]
  .map(BigInt);
const rot = (v: bigint, n: bigint) => (n === 0n ? v : ((v << n) | (v >> (64n - n))) & M64);

function keccakF(s: bigint[]): void {
  const C = new Array<bigint>(5);
  const B = new Array<bigint>(25);
  for (let r = 0; r < 24; r++) {
    for (let x = 0; x < 5; x++) C[x] = s[x] ^ s[x + 5] ^ s[x + 10] ^ s[x + 15] ^ s[x + 20];
    for (let x = 0; x < 5; x++) {
      const D = C[(x + 4) % 5] ^ rot(C[(x + 1) % 5], 1n);
      for (let y = 0; y < 25; y += 5) s[x + y] ^= D;
    }
    for (let x = 0; x < 5; x++) {
      for (let y = 0; y < 5; y++) B[y + 5 * ((2 * x + 3 * y) % 5)] = rot(s[x + 5 * y], RO[x + 5 * y]);
    }
    for (let y = 0; y < 25; y += 5) {
      for (let x = 0; x < 5; x++) s[x + y] = B[x + y] ^ ((~B[((x + 1) % 5) + y] & M64) & B[((x + 2) % 5) + y]);
    }
    s[0] ^= RC[r];
  }
}

function sponge(rate: number, ds: number, input: Bytes, outLen: number): Bytes {
  const s = new Array<bigint>(25).fill(0n);
  const absorb = (b: Bytes) => {
    const dv = new DataView(b.buffer, b.byteOffset, rate);
    for (let i = 0; i < rate / 8; i++) s[i] ^= dv.getBigUint64(i * 8, true);
    keccakF(s);
  };
  let off = 0;
  for (; off + rate <= input.length; off += rate) absorb(input.subarray(off, off + rate));
  const last = new Uint8Array(rate);
  last.set(input.subarray(off));
  last[input.length - off] ^= ds;
  last[rate - 1] ^= 0x80;
  absorb(last);

  const out = new Uint8Array(outLen);
  const block = new Uint8Array(rate);
  const view = new DataView(block.buffer);
  for (let o = 0; o < outLen;) {
    for (let i = 0; i < rate / 8; i++) view.setBigUint64(i * 8, s[i], true);
    const n = Math.min(rate, outLen - o);
    out.set(block.subarray(0, n), o);
    o += n;
    if (o < outLen) keccakF(s);
  }
  return out;
}

export const sha3_256 = (m: Bytes) => sponge(136, 0x06, m, 32);
export const sha3_512 = (m: Bytes) => sponge(72, 0x06, m, 64);
export const shake128 = (m: Bytes, n: number) => sponge(168, 0x1f, m, n);
export const shake256 = (m: Bytes, n: number) => sponge(136, 0x1f, m, n);

const cat = (...parts: Bytes[]): Bytes => {
  const out = new Uint8Array(parts.reduce((t, p) => t + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};
const random = (n: number): Bytes => crypto.getRandomValues(new Uint8Array(n));
export const hex = (b: Bytes) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const equal = (a: Bytes, b: Bytes) => a.length === b.length && a.every((v, i) => v === b[i]);

/* ---- Kyber ------------------------------------------------------------ */

export const N = 256;
export const Q = 7681;
export const HALF_Q = (Q + 1) >> 1; // ⌈q/2⌋ = 3841
export const QUARTER_Q = 1920; // the decision bound, ⌊q/4⌋

export const SETS: Record<'light' | 'recommended' | 'paranoid', KyberParams> = {
  light: { name: 'Kyber light (k = 2)', k: 2, eta: 5, du: 11, dv: 3, dt: 11 },
  recommended: { name: 'Kyber recommended (k = 3)', k: 3, eta: 4, du: 11, dv: 3, dt: 11 },
  paranoid: { name: 'Kyber paranoid (k = 4)', k: 4, eta: 3, du: 11, dv: 3, dt: 11 },
};
export type SetId = keyof typeof SETS;

const mod = (x: number) => ((x % Q) + Q) % Q;
/** The representative of x in (−q/2, q/2]. */
export const centre = (x: number) => { const v = mod(x); return v > Q / 2 ? v - Q : v; };
const zero = (): Poly => new Array<number>(N).fill(0);
const add = (a: Poly, b: Poly): Poly => a.map((v, i) => mod(v + b[i]));
const sub = (a: Poly, b: Poly): Poly => a.map((v, i) => mod(v - b[i]));

/** Negacyclic schoolbook product in Z_q[X]/(X^256 + 1). */
function mul(a: Poly, b: Poly): Poly {
  const c = new Array<number>(2 * N).fill(0);
  for (let i = 0; i < N; i++) {
    const ai = a[i];
    if (!ai) continue;
    for (let j = 0; j < N; j++) c[i + j] += ai * b[j];
  }
  const r = zero();
  for (let i = 0; i < N; i++) r[i] = mod(c[i] - c[i + N]);
  return r;
}
const dot = (u: Poly[], v: Poly[]) => u.reduce((t, x, i) => add(t, mul(x, v[i])), zero());

export const compress = (x: number, d: number) => Math.floor((mod(x) * 2 ** d + (Q >> 1)) / Q) % 2 ** d;
export const decompress = (y: number, d: number) => Math.floor((y * Q + 2 ** (d - 1)) / 2 ** d);
const cP = (p: Poly, d: number) => p.map((x) => compress(x, d));
const dP = (p: Poly, d: number) => p.map((y) => decompress(y, d));

/** Little-endian bit packing, `bits` per coefficient. */
function encode(polys: Poly[], bits: number): Bytes {
  const out = new Uint8Array((polys.length * N * bits) / 8);
  let acc = 0, nb = 0, o = 0;
  for (const p of polys) {
    for (const c of p) {
      acc += c * 2 ** nb;
      nb += bits;
      while (nb >= 8) { out[o++] = acc & 255; acc = Math.floor(acc / 256); nb -= 8; }
    }
  }
  return out;
}
function decode(bytes: Bytes, count: number, bits: number): Poly[] {
  const polys: Poly[] = [];
  let acc = 0, nb = 0, i = 0;
  for (let p = 0; p < count; p++) {
    const poly: Poly = [];
    for (let j = 0; j < N; j++) {
      while (nb < bits) { acc += bytes[i++] * 2 ** nb; nb += 8; }
      poly.push(acc % 2 ** bits);
      acc = Math.floor(acc / 2 ** bits);
      nb -= bits;
    }
    polys.push(poly);
  }
  return polys;
}

/** Rejection sampling of 13-bit values below q from SHAKE-128(ρ ‖ j ‖ i). */
function parse(rho: Bytes, i: number, j: number): Poly {
  for (let len = 768; ; len *= 2) {
    const b = shake128(cat(rho, Uint8Array.of(j, i)), len);
    const out: Poly = [];
    for (let p = 0; p + 1 < b.length && out.length < N; p += 2) {
      const v = (b[p] | (b[p + 1] << 8)) & 0x1fff;
      if (v < Q) out.push(v);
    }
    if (out.length === N) return out;
  }
}

/** Centred binomial: the sum of η bits minus the sum of η more. */
function cbd(seed: Bytes, nonce: number, eta: number): Poly {
  const b = shake256(cat(seed, Uint8Array.of(nonce)), 64 * eta);
  const bit = (k: number) => (b[k >> 3] >> (k & 7)) & 1;
  const p = zero();
  for (let i = 0; i < N; i++) {
    let a = 0, c = 0;
    for (let j = 0; j < eta; j++) { a += bit(2 * i * eta + j); c += bit(2 * i * eta + eta + j); }
    p[i] = mod(a - c);
  }
  return p;
}

const genA = (rho: Bytes, k: number, transposed: boolean) =>
  Array.from({ length: k }, (_, i) =>
    Array.from({ length: k }, (_, j) => (transposed ? parse(rho, i, j) : parse(rho, j, i))));

const messagePoly = (m: Bytes): Poly => {
  const p = zero();
  for (let i = 0; i < N; i++) p[i] = ((m[i >> 3] >> (i & 7)) & 1) * HALF_Q;
  return p;
};

function cpaKeyGen(P: KyberParams, seed: Bytes) {
  const g = sha3_512(seed), rho = g.slice(0, 32), sigma = g.slice(32);
  const A = genA(rho, P.k, false);
  let n = 0;
  const s = Array.from({ length: P.k }, () => cbd(sigma, n++, P.eta));
  const e = Array.from({ length: P.k }, () => cbd(sigma, n++, P.eta));
  const tRaw = A.map((row, i) => add(dot(row, s), e[i]));
  const tC = tRaw.map((p) => cP(p, P.dt));
  const pk = cat(encode(tC, P.dt), rho);
  return { rho, sigma, A, s, e, tRaw, tC, pk };
}

function cpaEnc(P: KyberParams, pk: Bytes, m: Bytes, coins: Bytes) {
  const k = P.k;
  const t = decode(pk, k, P.dt).map((p) => dP(p, P.dt));
  const rho = pk.slice(pk.length - 32);
  const AT = genA(rho, k, true);
  let n = 0;
  const r = Array.from({ length: k }, () => cbd(coins, n++, P.eta));
  const e1 = Array.from({ length: k }, () => cbd(coins, n++, P.eta));
  const e2 = cbd(coins, n++, P.eta);
  const uRaw = AT.map((row, i) => add(dot(row, r), e1[i]));
  const mp = messagePoly(m);
  const vRaw = add(add(dot(t, r), e2), mp);
  const uC = uRaw.map((p) => cP(p, P.du));
  const vC = cP(vRaw, P.dv);
  const c = cat(encode(uC, P.du), encode([vC], P.dv));
  return { r, e1, e2, uRaw, vRaw, uC, vC, mp, c };
}

function cpaDec(P: KyberParams, s: Poly[], c: Bytes) {
  const k = P.k, split = (k * N * P.du) / 8;
  const u = decode(c, k, P.du).map((p) => dP(p, P.du));
  const v = dP(decode(c.slice(split), 1, P.dv)[0], P.dv);
  const w = sub(v, dot(s, u));
  const bits = w.map((x) => compress(x, 1));
  const m = new Uint8Array(32);
  bits.forEach((b, i) => { m[i >> 3] |= b << (i & 7); });
  const noise = w.map((x, i) => centre(x - bits[i] * HALF_Q));
  return { u, v, w, bits, m, noise };
}

const G = (x: Bytes) => {
  const o = shake256(x, 96);
  return { Kh: o.slice(0, 32), r: o.slice(32, 64), d: o.slice(64) };
};

export type KeyPair = ReturnType<typeof keygen>;
export type Encapsulation = ReturnType<typeof encaps>;
export type Decapsulation = ReturnType<typeof decaps>;

export function keygen(P: KyberParams) {
  const t0 = performance.now();
  const seed = random(32), z = random(32), kp = cpaKeyGen(P, seed);
  const hpk = sha3_256(kp.pk);
  const sk = cat(encode(kp.s, 13), kp.pk, hpk, z);
  return { ...kp, z, hpk, sk, ms: performance.now() - t0 };
}

export function encaps(P: KyberParams, pk: Bytes) {
  const t0 = performance.now();
  const m = random(32), hpk = sha3_256(pk), g = G(cat(hpk, m));
  const enc = cpaEnc(P, pk, m, g.r);
  const c = cat(enc.c, g.d), K = sha3_256(cat(g.Kh, sha3_256(c)));
  return { m, hpk, ...g, enc, c, K, ms: performance.now() - t0 };
}

export function decaps(P: KyberParams, kp: KeyPair, c: Bytes) {
  const t0 = performance.now();
  const cpaLen = c.length - 32;
  const dec = cpaDec(P, kp.s, c.slice(0, cpaLen));
  const g = G(cat(kp.hpk, dec.m));
  const re = cpaEnc(P, kp.pk, dec.m, g.r);
  const c2 = cat(re.c, g.d), ok = equal(c2, c);
  const K = sha3_256(cat(ok ? g.Kh : kp.z, sha3_256(c)));
  return { dec, ...g, c2, ok, K, ms: performance.now() - t0 };
}
