---
title: "PIN Block Formats: Complete List, ISO 9564 0 to 4 and OEM"
description: "All ISO 9564 PIN block formats 0, 1, 2, 3 and 4 plus ANSI X9.8, VISA, OEM and ECI variants, with byte layouts, worked examples for one PIN and PAN, and when each is allowed."
date: "2026-12-14"
tags: [PIN block, ISO 9564, format 0, format 4, AES PIN block, reference]
tools: [pin-block-calculator, pin-block-aes]
category: "PIN Security"
author: "Sourabh Kaushik"
read_time: "4 min read"
---

A **PIN block** is the fixed-format encoding of a cardholder PIN that gets encrypted under a PIN key (TPK, ZPK, PEK) and carried in ISO 8583 field 52. ISO 9564-1 defines formats 0 to 4; a few vendor and regional formats survive from before the standard. This page lists every format with its exact byte layout, a worked example for each ISO format using the same PIN and PAN, and the rules for when each is allowed.

All examples use PIN `1234` and PAN `4123456789012345` (an illustrative number). The PAN's rightmost twelve digits excluding the check digit are `345678901234`, so the PAN block for the PAN-bound formats is `0000345678901234`. Everything is hex; a block is 8 bytes (16 hex digits) except format 4, which is 16 bytes.

## Complete list of PIN block formats

| Format | Also called | Standard | Block | PAN-bound | Padding | Status |
|---|---|---|---|---|---|---|
| **ISO-0** | ANSI X9.8, VISA-1, ECI-0 | ISO 9564-1 | 8 bytes | Yes | `F` | The common legacy format; allowed under PCI PIN with TDES |
| **ISO-1** | ECI-4 | ISO 9564-1 | 8 bytes | No | Random | For PIN change and cases with no PAN (some ATM networks) |
| **ISO-2** | | ISO 9564-1 | 8 bytes | No | `F` | Offline PIN to the chip only (EMV VERIFY); never on the wire |
| **ISO-3** | | ISO 9564-1 | 8 bytes | Yes | Random (A to F) | ISO-0 with random fill; the TDES format PCI prefers |
| **ISO-4** | AES PIN block | ISO 9564-1:2017 | 16 bytes | Yes (inside the cipher) | Random | Required for AES; the only format for new PCI PIN evaluations |
| **OEM-1** | Diebold, Docutel, NCR | Vendor | 8 bytes | Varies | Vendor | Legacy ATM networks; not for new work |
| **ECI-1** | | Eurocheque | 8 bytes | No | `F`/`0` | European legacy |
| **ECI-2** | | Eurocheque | 8 bytes | No | Random | European legacy |
| **ECI-3** | | Eurocheque | 8 bytes | Yes | | European legacy, PAN-bound variant |
| **VISA-2 / VISA-3 / VISA-4** | | Visa | 8 bytes | Varies | | Visa proprietary formats used in older issuer and ATM interfaces |

## Format 0 (ISO-0, ANSI X9.8): layout and worked example

Two 8-byte fields are XORed:

| Field | Nibbles | Content |
|---|---|---|
| PIN field | 0 | Format code `0` |
| | 1 | PIN length `4` to `C` (4 to 12) |
| | 2 to 13 | The PIN digits, then `F` fill |
| PAN field | 0 to 3 | `0000` |
| | 4 to 15 | Rightmost 12 PAN digits, check digit excluded |

Example: PIN field `041234FFFFFFFFFF`, PAN field `0000345678901234`, clear PIN block `041200A9876FEDCB`. The block is then encrypted with TDES under the PIN key. Because the PAN is XORed in, the same PIN on two cards gives two different blocks, but a known PAN lets anyone with the key recover the PIN, which is why the clear block never travels.

## Format 1 (ISO-1): no PAN

| Nibbles | Content |
|---|---|
| 0 | Format code `1` |
| 1 | PIN length |
| 2 to 13 | PIN digits, then random fill |

Example: `1412349B2C7D4E1A` (fill is random, so every encoding differs). Used where the PAN is unavailable at encoding time, for instance a PIN change where the new PIN is entered before the account is known, and by some ATM networks.

## Format 2 (ISO-2): the chip's offline PIN

| Nibbles | Content |
|---|---|
| 0 | Format code `2` |
| 1 | PIN length |
| 2 to 13 | PIN digits, then `F` fill |

Example: `241234FFFFFFFFFF`. This is the plaintext block an EMV terminal sends in VERIFY (P2 = 80) or encrypts under the ICC public key for enciphered offline PIN (P2 = 88). It never appears in an authorization message.

## Format 3 (ISO-3): ISO-0 with random fill

Same two-field XOR as format 0, with format code `3` and random digits `A` to `F` in place of the `F` fill.

Example: PIN field `341234A7B3C9D1E5`, PAN field `0000345678901234`, clear block `341200F1CB59C3D1`. The random fill defeats the dictionary attack on format 0, which is why PCI PIN prefers it where TDES is still allowed.

## Format 4 (ISO-4): the AES block

A 16-byte PIN field and a 16-byte PAN field, combined inside the cipher rather than by a plain XOR:

| Field | Content |
|---|---|
| PIN field (16 bytes) | Format `4`, PIN length, PIN digits, `A` fill to nibble 15, then 8 random bytes |
| PAN field (16 bytes) | Nibble 0 = PAN length minus 12 (`0` to `7`), then the full PAN (12 to 19 digits), zero-padded |
| Block | AES(K, AES(K, PIN field) XOR PAN field) |

Example for PAN `4123456789012345` (16 digits, so nibble 0 = `4`): PAN field `44123456789012345` padded with zeros to 32 hex digits. The clear PIN field begins `441234AAAAAAAAAA` followed by 16 random hex digits. Two AES-128 operations give the block. Format 4 is the only format the PCI PIN standard accepts for new deployments and the only one defined for AES keys.

## Translation between formats

A PIN block is translated, never decrypted in the open: an HSM takes the block under the terminal key (TPK) and the incoming format, and returns it under the zone key (ZPK) in the outgoing format. ISO-0 to ISO-0 is the common case; ISO-1 to ISO-0 needs the PAN supplied with the command; anything to ISO-4 needs an AES ZPK. In ISO8583Studio this is the AS2805 Calculator's Translate PIN Block tab on the desktop and the payShield `CA` command in the [HSM simulator](/simulator/hsm).

## How to use this with the tools

- **Build or decode a block:** the [PIN block calculator](/tools/app/pin-block-calculator) encodes formats 0 to 3 from PIN and PAN, encrypts under a TDES key, and recovers the PIN from an encrypted block.
- **Format 4:** the [AES PIN block calculator](/tools/app/pin-block-aes) runs the two AES operations and shows the intermediate values.
- **DUKPT-encrypted blocks:** derive the PIN encryption key from BDK and KSN with the [DUKPT calculator](/tools/app/dukpt-iso-9797), then decrypt the block.
- **Verify the PIN behind it:** the [PVV calculator](/tools/app/pin-pvv) and the [IBM 3624 offset tool](/tools/app/pin-offset-ibm-3624) check the recovered PIN against the issuer's verification value.

## Frequently asked questions

### Which PIN block format should a new terminal use?

ISO-4 with AES where the acquirer supports it; otherwise ISO-3 under TDES. ISO-0 is still accepted on existing TDES links but PCI PIN requires format 4 for new AES deployments and prefers 3 over 0 for TDES.

### Why does ISO-0 use the rightmost 12 PAN digits without the check digit?

To bind the block to the card with a fixed-size field while keeping the leading issuer digits (which are shared across millions of cards) out of the XOR. The check digit is excluded because it is derived from the others and adds no entropy.

### Can a PIN block be decrypted to see the PIN?

Only with the PIN key it was encrypted under, which lives inside an HSM or PIN pad. Test keys in a calculator, yes; a live ZPK, never outside the HSM. Translation is the only operation production systems perform on a block.

### What is ISO 9564 format 2 used for?

The offline PIN an EMV terminal presents to the chip in VERIFY. It carries no PAN because the card already knows its own PAN, and it is either sent in clear over the contact interface or enciphered with the ICC's RSA key.

### What is the difference between a PIN block and a PVV?

The PIN block carries the PIN itself, encrypted, from the terminal to the issuer. The PVV (PIN verification value) is a four-digit value the issuer stores to verify a PIN without storing it. The issuer's HSM decrypts the block, recomputes the PVV and compares.

Related: [ISO 9564 PIN block formats explained](/blogs/pin-block-formats-iso9564), [PIN block calculator guide](/blogs/pin-block-calculator-guide), [PVV](/blogs/pin-verification-value-pvv), [IBM 3624 offset](/blogs/pin-offset-ibm3624-method).
