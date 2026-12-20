---
title: "DES and Triple DES Encryption: Testing ECB and CBC in Payment Labs"
description: "Test DES and Triple DES in ECB and CBC modes: key parity, IV handling, and practical encryption checks with ISO8583Studio."
date: "2025-06-10"
updated: "2026-12-17"
tags: [DES, 3DES, TDES, encryption, payment testing]
tools: [des-calculator]
category: "Cryptography"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

Data Encryption Standard (DES) and Triple DES (3DES/TDES) remain embedded in payment systems long after general-purpose IT moved to AES. PIN encryption, legacy key wrapping, retail MACs and older HSM interfaces still use DES-family primitives, usually in **ECB** or **CBC** mode with **parity-adjusted keys**.

For testers the goal is **bit-exact reproducibility**: the same key, IV, mode and padding your host and HSM use. This guide works through the official NIST triple-DES example step by step, then covers keying options, modes, KCVs and the mistakes that produce "same key, different ciphertext". **ISO8583Studio** ([iso8583.studio](https://iso8583.studio)) is a free desktop app for Windows, macOS and Linux; its [DES Calculator](/tools/app/des-calculator) also runs in the browser.

## DES vs Triple DES in one paragraph

- **DES** uses an 8-byte key with 56 effective bits (one parity bit per byte) and an 8-byte block.
- **Triple DES** applies DES three times as Encrypt-Decrypt-Encrypt (EDE): `C = E_K3(D_K2(E_K1(P)))`. With a **double-length** key (16 bytes) K3 = K1; with a **triple-length** key (24 bytes) all three are independent. If K1 = K2 = K3, TDES collapses to single DES, which is how backward compatibility was designed.

When a specification says "3DES", confirm which keying option it means. Payment ZMKs, ZPKs, TPKs and BDKs are double-length by convention; some data keys are triple-length.

## Worked example: the NIST SP 800-67 TDEA sample

NIST SP 800-67 (the TDEA recommendation) publishes a three-key ECB example. Reproducing it is the fastest way to prove your library and your key ordering.

| Item | Value |
|------|-------|
| K1 | `0123456789ABCDEF` |
| K2 | `23456789ABCDEF01` |
| K3 | `456789ABCDEF0123` |
| Plaintext (ASCII) | `The qufck brown fox jump` (the typo is in the standard) |
| Plaintext (hex) | `5468652071756663 6B2062726F776E20 666F78206A756D70` |
| Ciphertext (ECB) | `A826FD8CE53B855F CCE21C8112256FE6 68D5C05DD9B6B900` |

Our script reproduces the published ciphertext exactly. Here is the first block through each EDE stage:

| Stage | Operation | Output |
|-------|-----------|--------|
| 1 | Encrypt `5468652071756663` under K1 | `A28E91724C4BBA31` |
| 2 | Decrypt that under K2 | `5A2EA7F983A2F53F` |
| 3 | Encrypt that under K3 | `A826FD8CE53B855F` |

If your stage 1 matches and stage 3 does not, your library is probably treating the 24-byte key in a different order or as a double-length key.

The KCV of the triple-length key `0123456789ABCDEF23456789ABCDEF01456789ABCDEF0123` is `4EBA73` (encrypt eight zero bytes, keep the first three bytes).

### Single DES and double-length checks

Two more reference points, computed with pycryptodome:

- The textbook DES example: key `133457799BBCDFF1`, plaintext `0123456789ABCDEF`, ciphertext `85E813540F0AB405`. This is the example used in most DES teaching material.
- Double-length key `0123456789ABCDEFFEDCBA9876543210`: KCV `08D7B4`, and ECB encryption of `0123456789ABCDEF` gives `1A4D672DCA6CB335`.

## ECB mode: simple, dangerous, still used

**ECB** encrypts each 8-byte block independently, so identical plaintext blocks give identical ciphertext blocks. That leaks structure in bulk data, but ECB is still correct and common for:

- Single-block operations: PIN blocks, KCVs, key wrapping under X9.17-style schemes
- Test vectors like the one above

| Check | Why it matters |
|-------|----------------|
| Block alignment | DES operates on 8-byte blocks |
| Key length | 8, 16 or 24 bytes, and the order of the halves |
| Output length | Must be a multiple of 8 for unpadded ECB |

## CBC mode: the IV is part of the input

**CBC** XORs each plaintext block with the previous ciphertext block before encryption; the first block uses an **IV**. Using the double-length key above with a zero IV on the 16-byte input `4E6F77206973207468652074696D6520` (ASCII "Now is the time "):

| Mode | Ciphertext |
|------|------------|
| ECB | `D80A0D8B2BAE5E4E 6A0094171ABCFC27` |
| CBC, IV = 0 | `D80A0D8B2BAE5E4E 319E5E68C3E8891B` |

The first blocks are identical because CBC with a zero IV starts exactly like ECB. The second block differs because it was XORed with the first ciphertext block before encryption. If you see that pattern when you expected a full match, one side is in ECB and the other in CBC.

| Check | Detail |
|-------|--------|
| IV value | Zero is common in payment MACs and key wrap; random IVs in data encryption |
| IV length | 8 bytes for DES/3DES |
| IV transport | Prepended to ciphertext, sent separately or implied; specify it |

## Key parity: the detail that breaks "identical" keys

Each DES key byte uses seven bits of key and one parity bit, set so the byte has an odd number of one bits. DES itself ignores the parity bits, so `0022446688AACCEE` and `0123456789ABCDEF` encrypt identically and have the same KCV (`D5D44F`). HSMs, however, reject keys with bad parity. Many tools adjust parity silently, which makes two key printouts look different when they are the same key, or makes a corrupted key look valid.

Practical approach:

1. Fix a canonical, parity-adjusted hex key in your test plan.
2. Record whether a tool adjusted parity before use.
3. Compare KCVs, not hex strings, when deciding whether two keys are the same.

## Padding

ECB and CBC need whole blocks. Payment interfaces use one of:

- **None**: data is already aligned (PIN blocks, keys)
- **Zeros**: ambiguous if the data can end in zero bytes
- **ISO 9797-1 method 2**: `80` then zeros
- **PKCS#5/#7**: N bytes of value N; an aligned message gains a full block of `08`

Write the padding rule into every test case.

## Common mistakes

- **Double-length key passed where a triple-length key is expected.** Some libraries accept 16 bytes and build K1‖K2‖K1; others reject it; some HSM interfaces want K1‖K2‖K1 written out as 24 bytes. Results agree only when the expansion matches.
- **Halves swapped.** `FEDCBA9876543210 0123456789ABCDEF` is a different key from the one above. Its KCV will not be `08D7B4`.
- **Degenerate keys accepted silently.** A double-length key whose halves are equal is single DES. Modern libraries (pycryptodome among them) refuse it; older code will happily use it.
- **ASCII vs hex input.** Encrypting the characters `0123456789ABCDEF` (16 bytes) is not the same as encrypting the bytes `01 23 45 67 89 AB CD EF`.
- **CBC where the spec says ECB** (or the reverse). The first block matching and the rest differing is the signature.
- **Character set drift.** An EBCDIC host encrypting numerics produces different bytes from an ASCII terminal. Convert before you encrypt, not after.

## Regression suite shape

A minimal DES/TDES suite for a payment lab:

- The SP 800-67 three-key vector above (proves key order and EDE)
- One double-length ECB vector with its KCV
- One CBC vector with a pinned IV, plus a negative test where the IV changes by one bit
- A parity test: an even-parity key must be rejected or adjusted, as your HSM does

## FAQ

### What is the KCV of a 3DES key?

Encrypt eight zero bytes under the key and keep the leftmost three bytes (six hex digits). For `0123456789ABCDEFFEDCBA9876543210` it is `08D7B4`. Some systems show four hex digits or the full eight bytes; the leading digits are the same.

### Why does pycryptodome refuse my 3DES key?

Because the key degenerates to single DES: K1 = K2 (double-length) or K1 = K2 or K2 = K3 (triple-length). That is intentional. Use single DES explicitly if that is what the interface really needs.

### Does parity affect the ciphertext?

No. DES drops the eighth bit of each key byte, so keys that differ only in parity bits encrypt identically. Parity matters because HSMs check it as a basic integrity test on key entry.

### Is 3DES still allowed in payments?

Double- and triple-length TDES is still widely deployed in PIN and MAC processing, though networks and PCI are moving to AES. NIST disallowed TDEA for new encryption after 2023 and withdrew SP 800-67 Rev. 2 on 1 January 2024, so new designs should use AES. Test DES the way the deployed systems use it.

## Conclusion

DES and Triple DES testing comes down to disciplined parameters: keying option, key order, mode, IV, parity and padding. Reproduce the NIST vector first, then your HSM's outputs. **Download ISO8583Studio** from [iso8583.studio](https://iso8583.studio), or open the [DES Calculator](/tools/app/des-calculator) in your browser, to check each step.
