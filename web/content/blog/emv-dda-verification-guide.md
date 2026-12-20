---
title: "EMV DDA Verification: A Practical Guide to Dynamic Data Authentication"
description: "Learn how EMV Dynamic Data Authentication works, how ICC dynamic signatures are built, and how to verify DDA with ISO8583Studio."
date: "2025-05-28"
updated: "2026-12-17"
tags: [EMV, DDA, smart card, payment testing, cryptography]
tools: [dda-verification]
category: "EMV Tools"
author: "Sourabh Kaushik"
read_time: "8 min read"
---

Dynamic Data Authentication (DDA) is one of the cornerstones of chip-card security in EMV. Unlike static authentication, DDA proves that the card's chip holds a private key and can sign fresh data supplied by the terminal, so a copy of the card's static data cannot pass a terminal that performs DDA. For engineers building terminals, kernels, certification test suites or issuer data preparation, understanding DDA end to end, at byte level, saves a lot of time.

This guide covers what DDA protects, the three-level key chain, the exact layout of the ICC certificate and the signed dynamic data, and a complete worked example in which every hash is computed. **ISO8583Studio** ([iso8583.studio](https://iso8583.studio)) is a free desktop app for Windows, macOS and Linux, and its [DDA verification tool](/tools/app/dda-verification) also runs in the browser.

## What DDA solves

[Static Data Authentication](/blogs/emv-sda-verification-guide) proves that the card's static records were signed by the issuer, but the signature never changes, so a perfect copy passes. DDA adds a third key pair that belongs to the card itself. The terminal sends an unpredictable number, the card signs it with its private key, and the terminal verifies the signature with the card's public key. A cloned card without the private key cannot produce that signature.

CDA (combined DDA/application cryptogram generation) uses the same keys and certificates but has the card sign the application cryptogram inside the GENERATE AC response. Everything below about certificates applies to CDA too. Only the signed data differs.

## The key chain and data objects

| Level | Key | Certified by | Card tags |
|-------|-----|--------------|-----------|
| 1 | CA (payment system) | Itself; the terminal holds it as a CAPK | Index in 8F |
| 2 | Issuer | CA private key | 90, 92, 9F32 |
| 3 | ICC (the card) | Issuer private key | 9F46, 9F48, 9F47 |

The signed dynamic application data (SDAD) comes back in tag 9F4B, in the response to INTERNAL AUTHENTICATE. The data the terminal sends in that command is defined by the card's DDOL (tag 9F49), or the terminal's default DDOL, which is normally just the unpredictable number: `9F37 04`.

The AIP (tag 82) must have byte 1 bit 6 (`20`) set for DDA support.

## Verification steps

1. **Recover the issuer public key** from tag 90 with the CA public key, exactly as for SDA, and check its hash, issuer identifier and expiry.
2. **Recover the ICC certificate.** Raise tag 9F46 to the issuer exponent modulo the issuer modulus. The result must start `6A 04` and end `BC`.
3. **Check the ICC certificate hash.** SHA-1 over the format byte through the ICC key part, then the ICC remainder (9F48), the ICC exponent (9F47) and the **static data to be authenticated**, must match the hash in the certificate. The PAN in the certificate must match tag 5A, and the expiry must be in the future.
4. **Rebuild the ICC public key** from the key part and the remainder.
5. **Send INTERNAL AUTHENTICATE** with the DDOL data and receive the SDAD.
6. **Recover the SDAD** with the ICC public key. It must start `6A 05` and end `BC`.
7. **Check the SDAD hash.** SHA-1 over the format byte through the padding, followed by the DDOL data the terminal sent, must match the hash in the SDAD.

Note that the static data is checked inside the ICC certificate in step 3. A DDA card does not need tag 93.

EMV uses raw RSA with message recovery: the terminal raises the signature to the public exponent and reads the recovered block directly. There is no PKCS#1 v1.5 padding. Verifying an EMV signature with a PKCS#1 library always fails.

## Worked example with self-generated test keys

To show real numbers, this example uses **RSA keys generated for this article** from a fixed seed, not scheme keys: a 1536-bit CA key, a 1280-bit issuer key and a 1024-bit ICC key, all with exponent 3. The script builds every certificate the way EMV Book 2 lays it out, then verifies it. Long values are shortened; the script prints them in full. The issuer certificate step is identical to the [SDA example](/blogs/emv-sda-verification-guide), so it is not repeated here.

### Static data for this card

The same record as in the SDA example (PAN `4111111111111111`, expiry 2028-12-31, CVM list, 9F4A = `82`), contents only, followed by the AIP. This time the AIP is `3C00`: DDA supported, cardholder verification, terminal risk management and issuer authentication.

```text
5A0841111111111111115F24032812315F25032301015F280208409F0702FF00
8E0C000000000000000042031E039F4A0182 3C00          (52 bytes)
```

### Step 2–4: the ICC public key certificate

```text
tag 9F46 (160 bytes)  0092D5523088CE9D291743A1 ... 943B246FA6CCB048
recovered             6A 04 4111111111111111FFFF 1230 000002 01 01 80 01 <ICC key part, 118 bytes> <hash> BC
```

| Field | Value | Meaning |
|-------|-------|---------|
| Format | `04` | ICC public key certificate |
| Application PAN | `4111111111111111FFFF` | PAN padded with F to 10 bytes |
| Expiry | `1230` | December 2030 |
| Serial number | `000002` | |
| Hash / key algorithm | `01` / `01` | SHA-1 / RSA |
| ICC key length | `80` | 128 bytes |
| Exponent length | `01` | exponent `03` in 9F47 |

The ICC key is 128 bytes, but only 160 − 42 = 118 bytes fit, so tag 9F48 carries the remaining 10.

```text
SHA-1(04 ... ICC key part || 9F48 || 9F47 || static data)
hash in certificate   FE834E3DFA38FDFA8911407C2EB28C5A6324392B
hash computed         FE834E3DFA38FDFA8911407C2EB28C5A6324392B   match
```

### Step 5–7: INTERNAL AUTHENTICATE and the SDAD

The terminal sends `00 88 00 00 04 1A2B3C4D 00`: INTERNAL AUTHENTICATE with the 4-byte unpredictable number from the default DDOL. The card returns the SDAD in tag 9F4B:

```text
tag 9F4B (128 bytes)  9C9E23BC114FF72B1E99EC12 ... 8B554E76FC312FC7
recovered             6A 05 01 09 08 A3F01C2D5E6B7788 BBBB...BB (94 bytes) <hash> BC
```

| Field | Value | Meaning |
|-------|-------|---------|
| Format | `05` | Signed dynamic application data |
| Hash algorithm | `01` | SHA-1 |
| LDD | `09` | Length of ICC dynamic data |
| ICC dynamic data | `08 A3F01C2D5E6B7788` | Length 8, then the ICC dynamic number |
| Padding | `BB` × 94 | Fills the block to the ICC key length |

The ICC dynamic number is a value the card generates per transaction. After a successful DDA the terminal stores it in tag 9F4C.

```text
SHA-1(05 01 09 08A3F01C2D5E6B7788 BB..BB || 1A2B3C4D)
hash in SDAD     872188CE73A6BE5062ACAE4F5E366ACB4E648439
hash computed    872188CE73A6BE5062ACAE4F5E366ACB4E648439   match: DDA successful
```

### The replay test

Suppose an attacker recorded this SDAD and replays it in a new transaction where the terminal sends a different unpredictable number. With UN `00000000`:

```text
hash computed    F8331F1AA9EE4CB5EF926251AF4100FB3CD17E26   mismatch: DDA failed
```

This is the property SDA lacks. The signature only verifies for the UN it was made for, and only a chip holding the ICC private key can make a new one.

## Common mistakes

- **Using PKCS#1 verification.** EMV signatures use message recovery without PKCS#1 padding. Recover the block with the public exponent and parse it yourself.
- **Wrong DDOL data.** The hash covers the exact bytes sent in INTERNAL AUTHENTICATE. If the card has its own DDOL (9F49), use that, not the terminal default. A UN logged after it was regenerated produces a mismatch.
- **Leaving the static data out of the ICC certificate hash.** For DDA the static records and AIP are covered by the ICC certificate hash, not by a separate SSAD.
- **Forgetting 9F48.** If the ICC key does not fit in 9F46, the remainder must be appended both to the key and to the hash input.
- **PAN mismatch.** The PAN in the ICC certificate must match tag 5A, after removing the F padding. Personalisation mix-ups show up here.
- **Mixing contact and contactless rules.** Contactless kernels mostly use CDA or fast DDA (fDDA for Visa) with different signed data. Check the kernel specification for the interface you are testing.

| Symptom | Inspect first |
|---------|---------------|
| ICC certificate recovers but hash fails | Static data build, AIP, 9F48 |
| Recovered block does not start with 6A | Wrong issuer key, or issuer step failed |
| SDAD hash fails | DDOL data actually sent |
| Passes in tool, fails on terminal | Terminal CAPK set or kernel configuration |

## Map the result to the terminal's decision

A DDA failure sets TVR byte 1 bit 4 (`08`). What happens next depends on terminal and issuer action codes: decline offline, go online, or continue. In certification you usually need to show both the success path and controlled failure cases (wrong CAPK, corrupted certificate, wrong UN). Generate those deliberately rather than waiting for them.

## Using ISO8583Studio

The [DDA verification tool](/tools/app/dda-verification) walks the full chain: select the CA public key, paste tags 90, 92 and 9F32 to recover the issuer key, paste 9F46, 9F48 and 9F47 to recover the ICC key, then paste the INTERNAL AUTHENTICATE response and the DDOL data. It shows the recovered fields and the ICC dynamic number, so you can see which step failed. Use the [EMV data parser](/tools/app/emv-data-parser) to pull these tags out of a card trace first. The calculators run locally, in the desktop app or in your browser, so test data does not leave your machine.

## FAQ

### What is the difference between DDA and CDA?

Both use the ICC key pair. DDA signs the terminal's unpredictable number in a separate INTERNAL AUTHENTICATE command. CDA signs the application cryptogram inside the GENERATE AC response, so one signature covers both the card and the cryptogram.

### Why does a DDA card not need tag 93?

The static data is already covered by the hash in the ICC public key certificate, which the issuer signed. That gives the same protection SDA's tag 93 provides.

### What is the ICC dynamic number?

A value the card generates for each DDA, included in the signed data. The terminal stores it in tag 9F4C. It is not the unpredictable number, which comes from the terminal.

### Can I verify DDA without a card?

Yes, if you have the card's certificates, the INTERNAL AUTHENTICATE response, the DDOL data and the right CAPK. That is exactly what the verification tool does with data from a trace.

## Conclusion

DDA verification is deterministic once the inputs are right: recover each key in turn, hash exactly the bytes the specification lists, and use the DDOL data the terminal actually sent. The worked example above gives a full set of hashes to test your implementation against.

**Download ISO8583Studio** from [iso8583.studio](https://iso8583.studio), or open the [DDA verification tool](/tools/app/dda-verification) in your browser.
