/**
 * The self-check behind every lab: what a reader pastes is normalised and
 * hashed with SHA-256 in the browser (Web Crypto), and the hash is compared
 * with the one stored in labs.data.ts. The expected answers themselves are in
 * neither the page nor the bundle; they were computed offline and cross-checked
 * against the browser tools' own Kotlin engines.
 *
 * Normalising: hex and text answers are upper-cased with every space removed;
 * a list of field numbers is reduced to its distinct numbers, sorted, joined
 * by commas ("2, 3,4" and "4 3 2" both give "2,3,4").
 *
 * TR-31 is the exception. A version D key block carries random padding, so two
 * correct blocks never match byte for byte. The check unwraps the pasted block
 * with the lab's published test KBPK (key derivation with AES-CMAC, AES-CBC
 * with the MAC as IV, then the MAC itself verified), and hashes what is left
 * that is fixed: the header and the recovered key.
 *
 * Browser-only: every function here is called from a click.
 */
import { LabCheck } from './labs.data';

export type LabVerdict =
  | { ok: true }
  | { ok: false; reason: string };

const enc = new TextEncoder();

/** The canonical form of an answer, before hashing. */
export function normalise(kind: LabCheck['kind'], value: string): string {
  if (kind === 'fields') {
    const nums = [...new Set((value.match(/\d+/g) ?? []).map((n) => parseInt(n, 10)).filter((n) => n >= 1 && n <= 192))];
    return nums.sort((a, b) => a - b).join(',');
  }
  return value.replace(/\s+/g, '').toUpperCase();
}

const toHex = (b: Uint8Array): string => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

function fromHex(h: string): Uint8Array {
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.substr(i * 2, 2), 16);
  return out;
}

export async function sha256Hex(text: string): Promise<string> {
  return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text))));
}

/** Web Crypto is there (it is only exposed on https and localhost). */
export function canCheck(): boolean {
  return typeof crypto !== 'undefined' && !!crypto.subtle;
}

/** Runs one check against what the reader pasted. */
export async function runCheck(check: LabCheck, raw: string): Promise<LabVerdict> {
  const value = normalise(check.kind, raw);
  if (!value) return { ok: false, reason: 'Paste your result first.' };
  const trap = check.traps?.[value];
  if (check.kind === 'tr31') return checkTr31(check, value);
  if ((check.kind === 'hex') && !/^[0-9A-F]+$/.test(value)) return { ok: false, reason: 'That is not hexadecimal: only 0-9 and A-F, spaces are ignored.' };
  if (check.length && value.length !== check.length) {
    return { ok: false, reason: `Expected ${check.length} ${check.kind === 'hex' ? 'hex digits' : 'characters'}, got ${value.length}.` };
  }
  if (await sha256Hex(value) === check.hash) return { ok: true };
  return { ok: false, reason: trap ?? check.hint };
}

// ---- TR-31 version D unwrap (ANSI X9.143), AES via Web Crypto --------------

const BS = 16;

const xor = (a: Uint8Array, b: Uint8Array): Uint8Array => a.map((x, i) => x ^ b[i]);

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/** Copies into a fresh ArrayBuffer-backed array, which is what Web Crypto's BufferSource type asks for. */
const buf = (b: Uint8Array): Uint8Array<ArrayBuffer> => new Uint8Array(b);

const importAes = (raw: Uint8Array): Promise<CryptoKey> =>
  crypto.subtle.importKey('raw', buf(raw), { name: 'AES-CBC' }, false, ['encrypt', 'decrypt']);

/** One raw AES block: CBC with a zero IV over a single block is ECB; the padding block it adds is dropped. */
async function aesBlock(key: CryptoKey, block: Uint8Array): Promise<Uint8Array> {
  const out = await crypto.subtle.encrypt({ name: 'AES-CBC', iv: new Uint8Array(BS) }, key, buf(block));
  return new Uint8Array(out, 0, BS);
}

/**
 * AES-CBC decryption of data that carries no PKCS#7 padding. Web Crypto
 * insists on removing a padding block, so one is forged and appended: a block
 * X with D(X) XOR C_last = 0x10 * 16 decrypts to a full padding block, and
 * X = E(C_last XOR 0x10 * 16) is one raw encryption.
 */
async function cbcDecryptNoPad(key: CryptoKey, iv: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const last = data.slice(data.length - BS);
  const forged = await aesBlock(key, xor(last, new Uint8Array(BS).fill(BS)));
  const out = await crypto.subtle.decrypt({ name: 'AES-CBC', iv: buf(iv) }, key, buf(concat(data, forged)));
  return new Uint8Array(out);
}

/** AES-CMAC (NIST SP 800-38B). */
async function cmac(keyRaw: Uint8Array, msg: Uint8Array): Promise<Uint8Array> {
  const key = await importAes(keyRaw);
  const sub = (x: Uint8Array): Uint8Array => {
    const s = new Uint8Array(BS);
    for (let i = 0; i < BS; i++) s[i] = ((x[i] << 1) | (i + 1 < BS ? x[i + 1] >> 7 : 0)) & 0xff;
    if (x[0] & 0x80) s[BS - 1] ^= 0x87;
    return s;
  };
  const k1 = sub(await aesBlock(key, new Uint8Array(BS)));
  const k2 = sub(k1);
  const n = Math.max(1, Math.ceil(msg.length / BS));
  const complete = msg.length > 0 && msg.length % BS === 0;
  const tail = msg.slice((n - 1) * BS);
  const padded = new Uint8Array(BS);
  padded.set(tail);
  if (!complete) padded[tail.length] = 0x80;
  const last = xor(padded, complete ? k1 : k2);
  let x: Uint8Array = new Uint8Array(BS);
  for (let i = 0; i < n - 1; i++) x = await aesBlock(key, xor(x, msg.slice(i * BS, (i + 1) * BS)));
  return aesBlock(key, xor(x, last));
}

/** KBEK (usage 0) or KBAK (usage 1) from the KBPK, as X9.143 derives them for version D. */
async function deriveKey(kbpk: Uint8Array, usage: number): Promise<Uint8Array> {
  const algo = ({ 16: 2, 24: 3, 32: 4 } as Record<number, number>)[kbpk.length];
  const bits = kbpk.length * 8;
  const out = new Uint8Array(kbpk.length);
  for (let counter = 1, at = 0; at < out.length; counter++) {
    const dd = new Uint8Array([counter, 0, usage, 0, 0, algo, bits >> 8, bits & 0xff]);
    const block = await cmac(kbpk, dd);
    out.set(block.slice(0, Math.min(BS, out.length - at)), at);
    at += BS;
  }
  return out;
}

async function checkTr31(check: LabCheck, block: string): Promise<LabVerdict> {
  const kbpk = fromHex(check.kbpk ?? '');
  if (!/^[0-9A-Z]{16}/.test(block)) return { ok: false, reason: 'A key block starts with a 16-character header, such as D0112….' };
  if (block[0] !== 'D') return { ok: false, reason: `Version ${block[0]} is not what this lab asks for: an AES key block protection key means version D.` };
  if (parseInt(block.slice(1, 5), 10) !== block.length) {
    return { ok: false, reason: `The header says the block is ${parseInt(block.slice(1, 5), 10) || 0} characters long, but you pasted ${block.length}. Copy the whole block.` };
  }
  let headerLen = 16;
  const optional = parseInt(block.slice(12, 14), 16) || 0;
  for (let i = 0; i < optional; i++) headerLen += parseInt(block.slice(headerLen + 2, headerLen + 4), 16) || 0;
  const header = block.slice(0, headerLen);
  const payload = block.slice(headerLen);
  if (!/^[0-9A-F]+$/.test(payload) || payload.length < 2 * BS * 2 || payload.length % (2 * BS) !== 0) {
    return { ok: false, reason: 'After the header a version D block is hex in whole 16-byte blocks, ending in a 16-byte MAC.' };
  }
  const mac = fromHex(payload.slice(-2 * BS));
  const encrypted = fromHex(payload.slice(0, -2 * BS));
  const kbek = await importAes(await deriveKey(kbpk, 0));
  const kbak = await deriveKey(kbpk, 1);
  const clear = await cbcDecryptNoPad(kbek, mac, encrypted);
  const expected = await cmac(kbak, concat(enc.encode(header), clear));
  if (toHex(expected) !== toHex(mac)) {
    return { ok: false, reason: 'The MAC does not verify under the lab\'s KBPK: the block was built with another key, or it was changed after it was built.' };
  }
  const keyLen = ((clear[0] << 8) | clear[1]) / 8;
  if (!Number.isInteger(keyLen) || keyLen < 1 || keyLen > clear.length - 2) return { ok: false, reason: 'The block unwraps, but its key length field is not valid.' };
  const key = toHex(clear.slice(2, 2 + keyLen)).toUpperCase();
  if (await sha256Hex(header + key) === check.hash) return { ok: true };
  return { ok: false, reason: check.hint };
}
