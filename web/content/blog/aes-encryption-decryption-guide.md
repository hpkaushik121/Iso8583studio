---
title: "AES Encryption and Decryption: Modes, IVs, and Padding for Testers"
description: "Practical AES-128/192/256 guide: ECB, CBC, CTR, IV rules, padding, and how to test encryption flows with ISO8583Studio."
date: "2025-06-15"
updated: "2026-12-17"
tags: [AES, encryption, CBC, CTR, payment testing]
tools: [aes-calculator]
category: "Cryptography"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

Advanced Encryption Standard (AES) is the workhorse symmetric cipher of modern payment platforms: it protects keys at rest, wraps key material in TR-31 version D blocks, encrypts ISO 9564 format 4 PIN blocks, drives AES DUKPT and sits under CMAC. Yet "we use AES" is never enough for a certification binder. Partners want **named modes**, explicit **IV/nonce** rules and unambiguous **padding**.

This guide treats AES the way payment labs need it: as a contract between components that must produce **byte-identical** results under pinned inputs. It reproduces the official FIPS 197 and SP 800-38A vectors, shows both AES KCV methods, and lists the mistakes behind most mismatches. **ISO8583Studio** ([iso8583.studio](https://iso8583.studio)) is a free desktop app for Windows, macOS and Linux; its [AES Calculator](/tools/app/aes-calculator) also runs in the browser.

## AES key sizes: 128, 192 and 256 bits

| Key size | Bytes | Rounds | Typical notes |
|----------|-------|--------|---------------|
| AES-128 | 16 | 10 | Most common; AES DUKPT and PIN format 4 commonly use it |
| AES-192 | 24 | 12 | Rare, but appears in some HSM and TR-31 profiles |
| AES-256 | 32 | 14 | Preferred where policy demands longer keys |

The block size is always 16 bytes, whatever the key size. Name the key size in every test case: "an AES key" without a length invites two incompatible clients.

## Worked example 1: FIPS 197 known answers

FIPS 197 Appendix C gives one plaintext encrypted under three keys. These are the first vectors to run against any AES implementation.

| Item | Value |
|------|-------|
| Plaintext | `00112233445566778899AABBCCDDEEFF` |
| AES-128 key | `000102030405060708090A0B0C0D0E0F` |
| AES-128 ciphertext | `69C4E0D86A7B0430D8CDB78070B4C55A` |
| AES-192 key | `000102...1617` (24 bytes) |
| AES-192 ciphertext | `DDA97CA4864CDFE06EAF70A0EC0D7191` |
| AES-256 key | `000102...1E1F` (32 bytes) |
| AES-256 ciphertext | `8EA2B7CA516745BFEAFC49904B496089` |

FIPS 197 Appendix B adds a second AES-128 example, traced round by round in the standard: key `2B7E151628AED2A6ABF7158809CF4F3C`, plaintext `3243F6A8885A308D313198A2E0370734`, ciphertext `3925841D02DC09FBDC118597196A0B32`. Our pycryptodome script reproduces all four published results.

## Worked example 2: ECB vs CBC on the SP 800-38A data

NIST SP 800-38A Appendix F uses the key `2B7E151628AED2A6ABF7158809CF4F3C` and a four-block test message. Here are its first two blocks:

| Item | Value |
|------|-------|
| P1 | `6BC1BEE22E409F96E93D7E117393172A` |
| P2 | `AE2D8A571E03AC9C9EB76FAC45AF8E51` |
| IV (CBC) | `000102030405060708090A0B0C0D0E0F` |
| ECB C1, C2 (F.1.1) | `3AD77BB40D7A3660A89ECAF32466EF97` `F5D3D58503B9699DE785895A96FDBAAF` |
| CBC C1, C2 (F.2.1) | `7649ABAC8119B246CEE98E9B12E9197D` `5086CB9B507219EE95DB113A917678B2` |

Both rows match the published values. In CBC, the first block is AES(K, P1 XOR IV), and every later block uses the previous ciphertext in place of the IV. That is why a single wrong IV byte corrupts only the first plaintext block on decryption, while a wrong key corrupts all of them.

To see why ECB is unsafe for structured data, encrypt `00112233445566778899AABBCCDDEEFF` twice in a row under the Appendix B key in ECB: both ciphertext blocks are `8DF4E9AAC5C7573A27D8D055D6E4D64B`. Repetition in the plaintext is visible in the ciphertext.

## AES key check values: two methods

DES KCVs are simple: encrypt zeros, keep three bytes. AES has two conventions in use, and they give different answers for the same key.

| Method | Definition | Key `2B7E1516...4F3C` |
|--------|------------|------------------------|
| Encrypt zeros (legacy) | AES-ECB of 16 zero bytes, leftmost bytes | `7DF76B` |
| CMAC | AES-CMAC of 16 zero bytes, leftmost bytes (the method described in ANSI X9.24-1:2017 for AES keys) | `7AD386C376` (first 5 bytes) |

The CMAC-based KCV is what many newer HSM and AES key block workflows display, often as five bytes. Older tools and key forms use the encrypt-zeros method with three bytes. Before you report a "wrong key", confirm which KCV method and length the other side used. As a bonus check, the encrypt-zeros value `7DF76B0C1AB899B33E42F047B91B546F` is also the value L from which CMAC derives its subkeys in SP 800-38B.

## CBC: IV plus chaining

Rules to freeze in documentation:

- The IV is 16 bytes.
- Many threat models require an unpredictable IV; for repeatable tests, pin a fixed IV and record it.
- Define the wire format. Two systems often "match" except that one prepends the IV to the ciphertext and the other sends it separately.

## CTR: the counter is a nonce stream

**CTR** encrypts a counter block sequence and XORs the result with the plaintext. It needs no padding and parallelizes well.

- **Never reuse a nonce/counter value under the same key.** Two messages encrypted with the same counter leak their XOR.
- Define counter width and endianness: whether the whole 16-byte block increments or only the low 32 bits.

## Padding: PKCS#7 vs "no padding"

| Case | PKCS#7 behaviour |
|------|------------------|
| Empty message | One full block of `10` bytes |
| Exact multiple of 16 | A full extra block of `10` bytes is appended (16 bytes become 32) |
| Wrong padding on decrypt | Should fail closed; do not leak which check failed |

Payment key and PIN operations usually use no padding because the data is already block-sized. If your system uses AES-GCM or another AEAD mode, the padding question disappears but the tag length and associated data become part of the contract.

## Practical testing workflow

1. **Run the FIPS 197 vectors** above to prove the primitive.
2. **Pin K, IV/nonce, mode and padding** in hex in the test case.
3. **Encrypt** and capture ciphertext hex.
4. **Decrypt** and confirm the round trip byte for byte.
5. **Negative tests**: flip one ciphertext bit, change one IV bit, use the wrong key, and confirm each is detected under your integrity rules.

## Common mistakes

- **Key size inferred from the wrong field.** A 32-hex-character key is AES-128; 64 hex characters is AES-256. Pasting a 128-bit key into a field that expects 256 bits (and zero-fills) produces a valid but different cipher.
- **Comparing KCVs from different methods.** `7DF76B` and `7AD386` are both correct for the same key.
- **IV prepended on one side only.** Decrypting with the first ciphertext block taken as the IV gives garbage in block 1 and correct text afterwards.
- **PKCS#7 on aligned data forgotten.** The sender adds a full padding block; the receiver that expects "no padding" sees 16 extra bytes.
- **Hex vs text keys.** A password-like string used directly as key bytes is not the hex key your HSM holds.
- **Nonce reuse in CTR or GCM** during load tests that restart counters at zero.

## FAQ

### How do I verify my AES implementation quickly?

Encrypt `00112233445566778899AABBCCDDEEFF` under `000102030405060708090A0B0C0D0E0F` in ECB. The FIPS 197 answer is `69C4E0D86A7B0430D8CDB78070B4C55A`. Then run the SP 800-38A CBC vector above to check chaining and IV handling.

### What is the KCV of an AES key?

It depends on the convention. The legacy method encrypts a zero block and keeps the first three bytes. The CMAC method, used with AES key blocks, computes AES-CMAC over a zero block and usually keeps five bytes. Always state the method next to the value.

### Does AES-256 change the block size?

No. AES always uses 16-byte blocks; only the key length and the number of rounds change. IVs are 16 bytes for every key size.

### Is ECB ever acceptable in payments?

For single-block operations such as encrypting a key or a PIN block, the mode question is mostly moot. For multi-block data, use CBC with a proper IV or an authenticated mode.

## Conclusion

AES is simple in concept and full of traps in practice: mode, IV/nonce discipline, padding, KCV method and wire format must be specified like any protocol field. Start from the published vectors, then pin every parameter. **Get ISO8583Studio** at [iso8583.studio](https://iso8583.studio), or open the [AES Calculator](/tools/app/aes-calculator) in your browser, to run these checks locally.
