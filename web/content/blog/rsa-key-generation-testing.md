---
title: "RSA Key Generation and Testing: Sizes, Formats, and Sign/Verify Flows"
description: "Generate and test RSA key pairs: key sizes, DER vs PEM, and signing workflows for payment and HSM integration with ISO8583Studio."
date: "2025-06-18"
updated: "2026-12-17"
tags: [RSA, public key, PEM, DER, payment testing]
tools: [rsa-calculator, rsa-der-keys]
category: "Cryptography"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

RSA remains central to payment security: TLS certificate chains, EMV offline data authentication and issuer certificates, remote key loading for terminals, and some HSM key exchange schemes all depend on it. A **private key** signs or decrypts; a **public key** verifies or encrypts. For testers, the challenge is rarely what RSA is. It is **whether two systems agree on the same bytes**: integer encoding, container format (PKCS#1, PKCS#8, SubjectPublicKeyInfo), PEM vs DER, padding (raw, PKCS#1 v1.5, PSS, OAEP) and the hash.

This guide works through a complete RSA key with numbers small enough to check by hand, shows how those numbers become DER, and lists the mistakes behind most "invalid signature" reports. **ISO8583Studio** ([iso8583.studio](https://iso8583.studio)) is a free desktop app for Windows, macOS and Linux; its [RSA Calculator](/tools/app/rsa-calculator) and [RSA DER Keys](/tools/app/rsa-der-keys) tools also run in the browser.

## RSA key sizes you will actually see

| Size (bits) | Where |
|-------------|-------|
| 1024 to 1984 | EMV issuer and ICC certificates (bounded by the CA key size), legacy terminal keys |
| 2048 | Baseline for TLS, remote key loading and most new keys |
| 3072 | Longer-term choice in some policies |
| 4096 | Where policy mandates; slower private operations |

Test against your compliance target, not a generic default.

## What a key pair contains

A private key holds:

- Modulus **n** = p × q
- Public exponent **e** (65537 in almost all modern keys; 3 still appears in EMV)
- Private exponent **d**, with e × d ≡ 1 mod φ(n) (or mod λ(n))
- The primes **p**, **q** and the CRT values **dP**, **dQ**, **qInv** for fast private operations

A public key is just **(n, e)**.

## Worked example: a complete RSA key by hand

This is the classic textbook key. It is far too small to be secure; its value is that every step can be checked with a calculator. All numbers were verified in Python.

**Key generation**

| Item | Value |
|------|-------|
| p, q | 61, 53 |
| n = p × q | 3233 (hex `0CA1`) |
| φ(n) = (p−1)(q−1) | 3120 |
| e | 17 |
| d = e⁻¹ mod φ(n) | 2753 (check: 17 × 2753 = 46801 = 15 × 3120 + 1) |
| λ(n) = lcm(60, 52) | 780 |
| d' = e⁻¹ mod λ(n) | 413 (also a valid private exponent) |

Libraries differ on which private exponent they produce. Both 2753 and 413 decrypt correctly; they are not "different keys". Compare n and e, not d, when checking whether two tools generated the same key.

**Encrypt and decrypt (raw RSA)**

- Message m = 65
- c = 65¹⁷ mod 3233 = **2790**
- m = 2790²⁷⁵³ mod 3233 = **65**

**Decrypt with CRT**, the way HSMs and libraries actually do it:

| Item | Value |
|------|-------|
| dP = d mod (p−1) | 53 |
| dQ = d mod (q−1) | 49 |
| qInv = q⁻¹ mod p | 38 |
| m1 = c^dP mod p | 4 |
| m2 = c^dQ mod q | 12 |
| h = qInv × (m1 − m2) mod p | 1 |
| m = m2 + h × q | 12 + 53 = **65** |

**Sign and verify (raw)**: s = 65²⁷⁵³ mod 3233 = **588**; verification computes 588¹⁷ mod 3233 = **65**, which matches the message.

The RSA Calculator accepts raw modulus and exponent values in hex, so you can enter n = `0CA1` with exponent `11` (e) or `0AC1` (d = 2753) and repeat each step. Raw RSA is exactly what EMV certificate recovery uses: the terminal raises the certificate to the issuer's public exponent and checks the recovered header, hash and trailer.

## From integers to DER

The public key (n, e) = (3233, 17) as a PKCS#1 `RSAPublicKey` is nine bytes of DER:

```text
30 07          SEQUENCE, 7 bytes
   02 02 0C A1 INTEGER n = 3233
   02 01 11    INTEGER e = 17
```

DER integers are signed, so a modulus whose top bit is set gets a leading `00`. With p = 211, q = 233, n = 49163 = `C00B`, and the encoding becomes `30 08 02 03 00 C0 0B 02 01 11`. That leading zero is the source of countless "modulus is one byte too long" bugs when a key moves from a DER file into an HSM command or an EMV data element that wants the bare modulus.

For a real 2048-bit key with e = 65537, the PKCS#1 `RSAPublicKey` is 270 bytes and the `SubjectPublicKeyInfo` (the `BEGIN PUBLIC KEY` form) is 294 bytes: the extra 24 bytes are the algorithm identifier and the BIT STRING wrapper. If a partner says your key is "24 bytes too long", they expected PKCS#1 and got SPKI.

## DER vs PEM

**DER** is binary. **PEM** is DER in Base64 with header lines, and the header tells you the container:

| PEM header | Container |
|------------|-----------|
| `BEGIN RSA PUBLIC KEY` | PKCS#1 RSAPublicKey |
| `BEGIN PUBLIC KEY` | SubjectPublicKeyInfo (any algorithm) |
| `BEGIN RSA PRIVATE KEY` | PKCS#1 RSAPrivateKey |
| `BEGIN PRIVATE KEY` | PKCS#8 (any algorithm) |

The RSA DER Keys tool decodes all four and shows n, e and, for private keys, the primes and CRT values, so you can compare the integers rather than the encodings.

## Signing and verification: pin the padding and hash

A real signature is not RSA over the message. It is RSA over a padded **digest**:

- **PKCS#1 v1.5**: deterministic; same key and message always give the same signature
- **PSS**: randomized; two signatures of the same message differ, and both verify

The verifier must use the same hash and padding as the signer.

| Case | Expected |
|------|----------|
| Correct message and key | Verify succeeds |
| One bit flipped in the message | Verify fails |
| Wrong public key | Verify fails |
| Wrong hash (SHA-1 vs SHA-256) | Verify fails |
| PSS signature checked as v1.5 | Verify fails |

## Common mistakes

- **Leading `00` on the modulus** left in or stripped inconsistently between DER and a raw field.
- **PKCS#1 vs SPKI confusion.** Same key, different containers, different lengths and different PEM headers.
- **Comparing d values across tools.** Use n and e (or a fingerprint of the public key) to identify a key.
- **Expecting PSS signatures to repeat.** They should not; v1.5 signatures should.
- **Byte order.** Some HSM interfaces and EMV fields carry the modulus big-endian with fixed length; a little-endian dump from a debugger is not the same number.
- **Raw RSA where padding was required,** or the reverse. EMV recovery is raw; TLS and most APIs are padded.

## A practical workflow

1. **Generate** a key pair at the target size, or load the partner's public key.
2. **Decode** it and record n, e and a SHA-256 fingerprint of the public key DER.
3. **Sign** a canonical test message, recording hash and padding.
4. **Verify** in a second implementation to avoid shared bugs.
5. **Store vectors**: message hex, hash, padding, signature hex, key fingerprint.

## FAQ

### Why does my modulus have 257 bytes instead of 256?

DER added a leading `00` because the top bit of the first byte is set. The number is the same. Strip the zero when a field expects exactly 256 bytes.

### Is e = 3 still used?

Yes, in some EMV CA and issuer keys, because it makes card-side and terminal-side public operations fast. It is safe with proper padding. New general-purpose keys use 65537.

### Can I import a payShield or other HSM private key into a software tool?

No. HSM private keys are returned encrypted under the HSM's master key, which never leaves the device. Software tools work with keys they generated or with public keys you paste.

### What is the difference between PKCS#1 and PKCS#8?

PKCS#1 defines RSA-specific structures. PKCS#8 (private) and SubjectPublicKeyInfo (public) wrap a key of any algorithm with an algorithm identifier. Libraries disagree on which they emit by default, which is why conversion tools exist.

## Conclusion

RSA testing rewards pedantry: key size, container, encoding, padding and hash must be fixed like protocol fields. Check the integers first, then the encodings. **Download ISO8583Studio** from [iso8583.studio](https://iso8583.studio), or open the [RSA Calculator](/tools/app/rsa-calculator) in your browser, to repeat the worked example and then move on to real key sizes.
