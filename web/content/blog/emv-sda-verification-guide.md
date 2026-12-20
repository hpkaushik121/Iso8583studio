---
title: "Static Data Authentication (SDA): Certificates, Hashes, and Verification Steps"
description: "Understand EMV Static Data Authentication: what SDA proves, how issuer PK certificates chain, and how to verify SDA with structured test data."
date: "2025-05-25"
updated: "2026-12-17"
tags: [SDA, EMV, PKI, chip-authentication]
tools: [sda-verification]
category: "EMV Tools"
author: "Sourabh Kaushik"
read_time: "7 min read"
---

Chip cards promise integrity of critical application data offline, without a call to the issuer. **Static Data Authentication (SDA)** is the oldest EMV offline data authentication method. It proves that selected static records were signed by the issuer and have not been altered since personalisation, using a two-level public key chain anchored in the terminal's CA public keys. If you maintain terminals, kernels or issuer data preparation, you need to know what SDA guarantees, what it does not, and how verification works byte by byte.

**ISO8583Studio** is a free desktop app for Windows, macOS and Linux. Its [SDA verification tool](/tools/app/sda-verification) also runs in the browser and performs the full chain described below.

## What SDA proves, and what it does not

SDA proves that the static data the terminal read (PAN, expiry, CVM list, usage control and so on) is exactly what the issuer signed. A criminal who edits the expiry date or the CVM list on a counterfeit card breaks the signature.

SDA does **not** prove the card is genuine. The signature is static, so a perfect copy of the card data, signature included, passes SDA. That is why DDA and CDA, which require the card to sign fresh data with its own private key, replaced SDA. Schemes have been retiring SDA for years, but you still meet it on legacy cards, in kernel certification tests and in data preparation reviews. The [DDA guide](/blogs/emv-dda-verification-guide) covers the dynamic methods.

## The data objects involved

| Tag | Name | Source |
|-----|------|--------|
| 8F | CA public key index | Card |
| 90 | Issuer public key certificate | Card |
| 92 | Issuer public key remainder | Card (when the key does not fit in the certificate) |
| 9F32 | Issuer public key exponent | Card |
| 93 | Signed static application data (SSAD) | Card |
| 9F4A | Static data authentication tag list | Card (usually `82`, meaning include the AIP) |
| AFL (94) | Which records are signed | Card, in the GPO response |
| CAPK | CA public key (modulus, exponent) for RID + index | Terminal |

## Verification steps

1. **Find the CA public key** using the RID (first 5 bytes of the AID) and the index in tag 8F.
2. **Recover the issuer certificate.** Raise tag 90 to the CA exponent modulo the CA modulus. The result must start with `6A`, end with `BC` and have format `02`.
3. **Check the issuer certificate hash.** SHA-1 over the recovered fields from the format byte through the issuer key part, then the remainder (92) and the exponent (9F32), must equal the 20-byte hash inside the certificate. Also check the issuer identifier against the PAN and the expiry date against today.
4. **Rebuild the issuer public key** as the key part from the certificate followed by the remainder.
5. **Recover the SSAD.** Raise tag 93 to the issuer exponent modulo the issuer modulus. It must start `6A 03` and end `BC`.
6. **Build the static data to be authenticated** from the AFL records marked for offline authentication, then append the values of the tags in 9F4A.
7. **Check the SSAD hash.** SHA-1 over the recovered fields from the format byte through the padding, followed by the static data, must match the hash in the SSAD.

If any step fails, the terminal sets "SDA failed" in the TVR (byte 1, bit 7) and continues to terminal action analysis.

## Worked example with self-generated test keys

Real CA private keys are, of course, not available, and test CAPKs are only useful with matching test cards. To show every step with real numbers, this example uses **RSA keys generated for this article** from a fixed seed: a 1536-bit "CA" key, a 1280-bit issuer key, public exponent 3. They are not scheme keys. The script builds the certificate and SSAD exactly as EMV Book 2 lays them out, then verifies them. The full certificates (192 and 160 bytes) are long, so they are shortened here; the script prints them in full.

### The static data

The card has one signed record in SFI 1. As read from the card:

```text
70 32
   5A 08 4111111111111111          PAN
   5F24 03 281231                  expiry 2028-12-31
   5F25 03 230101                  effective date
   5F28 02 0840                    issuer country
   9F07 02 FF00                    application usage control
   8E 0C 000000000000000042031E03  CVM list
   9F4A 01 82                      SDA tag list: include AIP
```

For records in SFI 1 to 10, the template tag `70` and its length are **not** hashed. Only the contents are. Then the AIP value (`5C00`, SDA supported) is appended because 9F4A lists tag 82:

```text
5A0841111111111111115F24032812315F25032301015F280208409F0702FF00
8E0C000000000000000042031E039F4A0182 5C00          (52 bytes)
```

### Step 2–4: the issuer certificate

```text
tag 90 (192 bytes)  0699C98BF0BEC3CAF0B07D73 ... E15BFD74EF520651
recovered           6A 02 411111FF 1230 000001 01 01 A0 01 <issuer key part, 156 bytes> <hash> BC
```

| Field | Value | Meaning |
|-------|-------|---------|
| Header | `6A` | Recovered data header |
| Format | `02` | Issuer public key certificate |
| Issuer identifier | `411111FF` | Leftmost PAN digits, padded with F |
| Expiry | `1230` | December 2030 (MMYY) |
| Serial number | `000001` | |
| Hash / key algorithm | `01` / `01` | SHA-1 / RSA |
| Issuer key length | `A0` | 160 bytes |
| Exponent length | `01` | 1 byte (exponent `03`) |

The issuer key is 160 bytes, but only 192 − 36 = 156 bytes fit in the certificate, so the last 4 bytes come from tag 92.

```text
SHA-1(02 ... key part || remainder 92 || exponent 03)
hash in certificate   DEA8EE2897D8EBAF36D77EEC736E2886EF087B05
hash computed         DEA8EE2897D8EBAF36D77EEC736E2886EF087B05   match
```

### Step 5–7: the signed static application data

```text
tag 93 (160 bytes)  A92FFC5BE35F532CA58D42BA ... C8077BDEFA445C13
recovered           6A 03 01 4D2A BBBB...BB (134 bytes) <hash> BC
```

`03` is the SSAD format, `01` is SHA-1, `4D2A` is the data authentication code (DAC) the issuer chose, and the `BB` bytes pad the block to the issuer key length.

```text
SHA-1(03 01 4D2A BB..BB || static data)
hash in SSAD     B9F3A4406964EFEC299A38F744F6AE71E1A06003
hash computed    B9F3A4406964EFEC299A38F744F6AE71E1A06003   match: SDA successful
```

### The tamper test

Change the expiry in the record from `281231` to `291231` and keep everything else:

```text
hash computed    500A5FB7DD6FA8AA4B08F869E0505646ECF2054B   mismatch: SDA failed
```

That is what SDA protects against: editing signed data. It cannot detect a card that copies all of the data unchanged.

## Common mistakes

- **Hashing the `70` template.** For SFI 1 to 10 only the record contents are hashed. For SFI 11 to 30 the whole record, including `70` and length, is hashed. Getting this backwards gives a mismatch on every card.
- **Forgetting the AIP.** If 9F4A contains `82`, the AIP value is appended to the static data. Leaving it out, or appending the full TLV `82 02 5C00` instead of just `5C00`, breaks the hash.
- **Wrong CAPK.** The RID and index select the key. Test cards need test CAPKs, and a terminal loaded with production keys fails every test card, and the reverse.
- **Ignoring the remainder.** When the issuer key is longer than the certificate allows, tag 92 carries the rest. Hashing without it, or rebuilding the key without it, fails.
- **Skipping the expiry check.** An expired issuer certificate fails SDA even when the signature is fine.
- **Wrong AFL records.** Only records the AFL marks for offline data authentication are signed. Including extra records, or missing one, breaks the hash.

## Operational testing tips

- Keep a **CAPK matrix**: RID, index, modulus length, exponent, expiry and checksum.
- Track which **test card** belongs to which CAPK set and personalisation batch.
- Log the **TVR** next to the cryptographic result. SDA passing does not mean the transaction is approved; terminal action analysis and the issuer still decide.

## Using ISO8583Studio

The [SDA verification tool](/tools/app/sda-verification) lets you select a CA public key by RID and index, or paste a modulus and exponent; paste tags 90, 92 and 9F32 to recover the issuer key; then paste tag 93 and the static data to check the hash. It shows the recovered fields so you can see which step failed. Pair it with the [EMV data parser](/tools/app/emv-data-parser) to pull the right records and tags out of a card trace.

## FAQ

### Does SDA prove the card is genuine?

No. It proves the static data has not been changed since the issuer signed it. A complete copy of the data passes. DDA and CDA add a card-generated signature to close that gap.

### What is the DAC in the SSAD?

The data authentication code: two bytes chosen by the issuer and signed with the static data. After a successful SDA the terminal stores it in tag 9F45, and it can be sent to the issuer.

### Why does the issuer certificate need a remainder?

The certificate is the size of the CA key, and 36 bytes of it are used by the header, hash and trailer. A longer issuer key does not fit, so the last bytes go in tag 92.

### Is SDA still used?

It is deprecated in favour of DDA and CDA, and most schemes no longer allow SDA-only cards to be issued. It still appears in legacy portfolios and kernel tests.

## Conclusion

SDA is PKI applied to a chip's static profile: a CA key recovers the issuer key, the issuer key recovers a hash, and the hash must match the records the card presented. Most failures come from building the static data wrongly, not from the RSA step. The worked example gives a complete set of values to compare your implementation against.

**Download ISO8583Studio** for free at [iso8583.studio](https://iso8583.studio), or open the [SDA verification tool](/tools/app/sda-verification) in your browser.
