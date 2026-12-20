---
title: "Hash Functions for Payment Testing: MD5, SHA-1, SHA-256, and SHA-512"
description: "Compare MD5, SHA-1, SHA-256, and SHA-512 for integrity checks and legacy systems—and what to use in new payment designs."
date: "2025-06-25"
updated: "2026-12-17"
tags: [hash, SHA-256, SHA-512, MD5, integrity]
tools: [hash-calculator, hmac]
category: "Cryptography"
author: "Sourabh Kaushik"
read_time: "5 min read"
---

Cryptographic hash functions map input of any length to a fixed-length **digest**. In payment engineering they appear everywhere: inside HMAC, in certificate fingerprints, in EMV offline data authentication (SHA-1 over static data and dynamic data), in file integrity checks, in hash-then-sign signatures and in legacy MDC schemes. Computing a digest is easy. The hard part is choosing a function that matches your **threat model** and your ecosystem's contracts, and making sure both sides hash **the same bytes**.

This guide reproduces the official test vectors, shows the input mistakes that cause most digest mismatches, and compares the algorithms you will meet. **ISO8583Studio** ([iso8583.studio](https://iso8583.studio)) is a free desktop app for Windows, macOS and Linux; its [Hash Calculator](/tools/app/hash-calculator) (MD4, MD5, SHA-1, SHA-2, CRC32, MDC-2) also runs in the browser.

## What a hash gives you, and what it does not

A cryptographic hash provides:

- A compact fingerprint for comparing large data
- A building block for **HMAC** (hash plus secret key)
- A step inside signature schemes: the signer signs the digest, not the message

A hash does **not** provide confidentiality, and on its own it does not provide authenticity. Anyone who can change the message can recompute its SHA-256. If you need to detect deliberate tampering, you need a key (HMAC, CMAC) or a signature.

## Worked example: known answers for "abc"

The three bytes `616263` (ASCII "abc") are the standard first test for every hash. MD5's value comes from the RFC 1321 test suite; the SHA values are the FIPS 180 examples published by NIST.

| Algorithm | Digest of "abc" | Size |
|-----------|-----------------|------|
| MD4 | `a448017aaf21d8525fc10ae87aa6729d` | 128 bits |
| MD5 | `900150983cd24fb0d6963f7d28e17f72` | 128 bits |
| SHA-1 | `a9993e364706816aba3e25717850c26c9cd0d89d` | 160 bits |
| SHA-224 | `23097d223405d8228642a477bda255b32aadbce4bda0b3f7e36c9da7` | 224 bits |
| SHA-256 | `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad` | 256 bits |
| SHA-512 | `ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f` | 512 bits |

Two more reference points: the empty input gives MD5 `d41d8cd98f00b204e9800998ecf8427e` and SHA-256 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`; the 56-byte FIPS message `abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq` gives SHA-256 `248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1`. For CRC32 (not a cryptographic hash), the standard check value is `CBF43926` for the ASCII string `123456789`.

All of these were reproduced with Python's hashlib and pycryptodome and match the published values.

## The same "abc", four different digests

Now the part that causes real incidents. Each line below is SHA-256 of something a person might describe as "abc":

| What was hashed | SHA-256 starts with |
|-----------------|---------------------|
| Bytes `61 62 63` | `ba7816bf8f01cfea...` |
| The text `616263` (six ASCII characters) | `86900f25bd2ee285...` |
| `abc` followed by a newline (`echo abc` in a shell) | `edeaaff3f1774ad2...` |
| `ABC` (upper case) | `b5d4045c3f466fa9...` |

In the Hash Calculator, the input mode switch (ASCII or hex) decides whether `616263` means three bytes or six characters. EMV and HSM work almost always hashes raw bytes: the SHA-1 input for SDA, for example, is the record bytes, not their hex spelling.

## MD5: legacy presence, no security use

MD5 produces a 128-bit digest. Practical collisions have been known since 2004, so it is broken for any purpose where an attacker could choose inputs.

| Use in testing | Use in new designs |
|----------------|--------------------|
| Reproducing legacy traces and file manifests | Avoid |
| Non-adversarial checksums | Prefer SHA-256, or CRC if only accidental corruption matters |

## SHA-1: still in EMV, retired elsewhere

SHA-1 produces 160 bits. A practical collision was published in 2017, and certificate authorities stopped issuing SHA-1 TLS certificates years earlier. In payments it survives because EMV offline data authentication and CA public key checksums were specified with SHA-1, and cards in the field still use it. Test it where the specification requires it; do not choose it for anything new.

## SHA-256 and SHA-512: the modern defaults

SHA-256 is the default for TLS certificate signatures, HMAC-based API authentication and general integrity fingerprints. SHA-512 uses 64-bit words, so it is often as fast or faster than SHA-256 on 64-bit CPUs, and slower on small 32-bit devices. Choose it when your standard says so, not because bigger looks safer. SHA-224 and SHA-384 are truncated variants of SHA-256 and SHA-512 with different initial values, not simply shortened outputs: the first 56 hex digits of SHA-256("abc") are not SHA-224("abc").

| Algorithm | Output | Recommendation |
|-----------|--------|----------------|
| MD5 | 128 bits | Legacy and interop testing only |
| SHA-1 | 160 bits | Only where a spec mandates it (EMV ODA) |
| SHA-256 | 256 bits | Default for most new work |
| SHA-512 | 512 bits | Where specified, or for 64-bit throughput |

## Integrity verification workflow

1. **Canonicalize input**: encoding, line endings, field order, trailing whitespace.
2. **Name the algorithm exactly**: "SHA-2" is a family, not an algorithm.
3. **Compute the digest** on bytes, with input mode recorded.
4. **Compare**: constant-time for secrets such as HMAC tags; a plain compare is fine for public file hashes.
5. **Plan transitions**: when a dependency moves from SHA-1 to SHA-256, run both for a period and keep vectors for each.

## HMAC: when a bare hash is not enough

If an attacker can change the message and recompute the digest, a bare hash only detects accidental corruption. HMAC mixes in a secret key: HMAC-SHA256 with key `Jefe` over `what do ya want for nothing?` gives `5bdcc146...ec3843` (RFC 4231 test case 2). See the [HMAC](/tools/app/hmac) calculator and our HMAC vs CMAC guide for the full walk-through.

## Common mistakes

- **Hashing the hex string instead of the bytes**, or the reverse. Check the input mode before comparing.
- **Hidden newline.** `echo` adds one; use `printf` or `echo -n` when producing test digests in a shell.
- **Upper-case vs lower-case hex in the output treated as different digests.** They are the same value; normalise before comparing strings.
- **Truncating a longer hash and calling it another algorithm.** Truncated SHA-256 is not SHA-224.
- **Text encoding drift.** UTF-8 vs Latin-1 vs EBCDIC changes the bytes for any non-ASCII or mainframe data.
- **Using a hash where a MAC is needed** for API or message authentication.

## FAQ

### Why does my SHA-256 not match the online tool?

Almost always the input differs: hex vs text, a trailing newline, or a different character encoding. Hash `abc` in both and confirm `ba7816bf...` first. If that matches, the problem is your data, not the algorithm.

### Is MD5 acceptable for file checksums?

For detecting accidental corruption, it works, but there is no reason to choose it for new systems: SHA-256 is fast and avoids questions from auditors. Where an attacker could supply files, MD5 is not acceptable.

### Why does EMV still use SHA-1?

The offline data authentication and CA key checksum formats in EMV Book 2 were defined around SHA-1, and changing them requires new cards and terminals. EMV's newer elliptic-curve specifications move to SHA-256 and stronger hashes.

### What is MDC-2?

A hash built from a block cipher (DES) that produces a 128-bit digest. It appears in some legacy banking and HSM contexts. The Hash Calculator and the [MDC Hash](/tools/app/mdc-hash) tool include it for interoperability, not for new designs.

## Conclusion

Use the hash your standard mandates, avoid MD5 and SHA-1 for new cryptographic purposes, and treat a hash as one layer of a larger design. Before blaming the algorithm, confirm the bytes. **Download ISO8583Studio** from [iso8583.studio](https://iso8583.studio), or open the [Hash Calculator](/tools/app/hash-calculator) in your browser, to check digests against the vectors above.
