---
title: "PIN Block Calculator Guide: Generate, Validate, and Debug AES PIN Blocks"
description: "Step-by-step guide to PIN block calculators: test vectors, validation checks, and AES PIN blocks for modern payment integrations."
date: "2025-07-18"
updated: "2026-12-17"
tags: [PIN block, AES, validation, payment testing, cryptography]
tools: [pin-block-calculator]
category: "PIN Security"
author: "Sourabh Kaushik"
read_time: "7 min read"
---

You have the PIN encryption key, the terminal is online, and the host still returns "PIN verification failed". Before you open a severity-1 call, the quickest check is often a **PIN block calculator**: a deterministic way to prove whether your terminal, gateway and HSM agree on exactly the same plaintext layout, PAN and key.

This guide shows how to use a calculator to **generate reproducible test vectors**, **validate** blocks from third parties and **move from triple-DES formats to AES format 4**. Every value below was computed with a script, so you can paste the inputs into any tool and expect the same outputs. **ISO8583Studio** ([iso8583.studio](https://iso8583.studio)) is a free desktop app for Windows, macOS and Linux. Its [PIN block calculator](/tools/app/pin-block-calculator) and [AES PIN block tool](/tools/app/pin-block-aes) also run in the browser.

## What a PIN block calculator does

A PIN block is the PIN packed into a fixed-size field, optionally combined with the PAN, then encrypted. A calculator takes:

- the **PIN** (4 to 12 digits)
- the **ISO 9564 format**: 0, 1, 2, 3 or 4
- the **PAN**, for the formats that bind to it (0, 3 and 4)
- for the encrypted block, the **key** and algorithm (TDES for formats 0 to 3, AES for format 4)

and returns the **clear PIN block** and, if you supply a key, the **encrypted block** that goes into field 52 or an HSM command. A calculator that hides the intermediate fields is of limited use for debugging. You want to see the PIN field, the PAN field and the XOR.

## The ISO 9564 formats in one table

| Format | Size | PIN field | PAN bound? | Fill |
|--------|------|-----------|------------|------|
| 0 (ANSI X9.8, VISA-1) | 8 bytes | `0` ‖ length ‖ PIN ‖ `F` fill | Yes, rightmost 12 digits excluding check digit | `F` |
| 1 | 8 bytes | `1` ‖ length ‖ PIN ‖ fill | No | Random 0–F (or a transaction field) |
| 2 | 8 bytes | `2` ‖ length ‖ PIN ‖ `F` fill | No | `F`, used only between chip and terminal for offline PIN |
| 3 | 8 bytes | `3` ‖ length ‖ PIN ‖ fill | Yes, as format 0 | Random A–F |
| 4 | 16 bytes | `4` ‖ length ‖ PIN ‖ `A` fill ‖ 8 random bytes | Yes, full PAN in a separate field | `A`, then random |

## Worked example 1: ISO format 0 under a TDES key

Inputs (test values only):

| Input | Value |
|-------|-------|
| PIN | `1234` |
| PAN | `4111111111111111` |
| ZPK (double-length TDES) | `0123456789ABCDEFFEDCBA9876543210` |
| ZPK KCV | `08D7B4` |

**Build the PIN field.** Control nibble `0`, length `4`, the PIN, then `F` to 16 nibbles:

```text
PIN field   0 4 1234 FFFFFFFFFF   =  041234FFFFFFFFFF
```

**Build the PAN field.** Drop the check digit (the last `1`), take the rightmost 12 of what remains, prefix four zeros:

```text
PAN without check digit   411111111111111
rightmost 12              111111111111
PAN field                 0000111111111111
```

**XOR and encrypt.**

```text
PIN field        041234FFFFFFFFFF
PAN field        0000111111111111
clear PIN block  041225EEEEEEEEEE
3DES(ZPK)        2A3D408A1977DDE9
```

`2A3D408A1977DDE9` is what the terminal sends. To verify a partner's block, decrypt it under the same ZPK, XOR with the PAN field and check that you get back `04 1234 FFFFFFFFFF`.

Two more cases under the same key, useful as regression fixtures:

```text
PIN 1234,   PAN 4123456789012345  ->  clear 041200A9876FEDCB  enc DDDED427C7FC1DC9
PIN 123456, PAN 4111111111111111  ->  clear 06122547EEEEEEEE  enc AE5F5FAADA187925
```

### What a wrong PAN looks like

Decrypting `2A3D408A1977DDE9` correctly but XORing with a different PAN does not produce garbage. It produces a PIN field with the right length and PIN but corrupted fill, which is a very recognisable signature:

```text
correct PAN 4111111111111111   ->  041234FFFFFFFFFF   valid
PAN 4111111111111234           ->  041234FFFFFFFFCD   fill broken: PAN mismatch
PAN 5111111111111111           ->  041234FFFFFFFFFF   valid: same 12 digits used
```

The last line matters: format 0 only uses 12 PAN digits, so two PANs that share them produce the same block. A decrypt under the wrong key, by contrast, gives random-looking output (`C956337C05428FA4` here) with an impossible control nibble.

## Formats 1 and 3: random fill

Formats 1 and 3 add random fill, so the same PIN gives a different block on every transaction. With the fill fixed for testing:

```text
ISO 1, PIN 1234, fill A5C3F0E1B2                 ->  141234A5C3F0E1B2
ISO 3, PIN 1234, fill DBAFCEBDAC, PAN as above   ->  PIN field 341234DBAFCEBDAC
                                                     clear     341225CABEDFACBD
                                                     3DES(ZPK) 95297C48FBDB9660
```

When you build regression tests for formats 1, 3 or 4, either fix the random source in the test or compare the decrypted PIN rather than the ciphertext.

## Worked example 2: AES PIN block, ISO format 4

Format 4 is not format 0 with a longer key. It has a 16-byte PIN field, a separate 16-byte PAN field that holds the full PAN, and two AES encryptions:

1. PIN field = `4` ‖ length ‖ PIN ‖ `A` fill to 16 nibbles ‖ 8 random bytes
2. PAN field = (PAN length − 12) ‖ PAN ‖ `0` fill to 32 nibbles
3. Block = AES(K, AES(K, PIN field) XOR PAN field)

Inputs:

| Input | Value |
|-------|-------|
| PIN | `1234` |
| PAN | `4111111111111111` |
| AES-128 key | `000102030405060708090A0B0C0D0E0F` |
| Random fill (fixed for the test) | `0123456789ABCDEF` |

```text
PIN field              441234AAAAAAAAAA 0123456789ABCDEF
PAN field              4 4111111111111111 000000000000000
AES(K, PIN field)      F112E3EDB5FB6524AAC8525F020748A2
XOR PAN field          B503F2FCA4EA7435BAC8525F020748A2
AES(K, ...)            70487881E82D3F1EF3A87678147EDAA7
```

`70487881E82D3F1EF3A87678147EDAA7` is the format 4 block. Decrypting, XORing with the PAN field and decrypting again returns the PIN field above. With a different random fill (`FEDCBA9876543210`) the same PIN and PAN give `FFDD24343C1AB864C277834175388915`, which is why you compare PINs, not blocks.

### What changes when you migrate to AES

- **Field sizes.** Field 52 and internal structures that assumed 8 bytes must carry 16. Older gateways often truncate silently.
- **Key check values.** AES KCVs are usually computed with AES-CMAC over a zero block (5 bytes) rather than by encrypting zeros. For the key above, the CMAC KCV is `BE7ED6AE78`; the older "encrypt zeros" method gives `C6A13B`. Agree which one each party uses before you compare.
- **Key blocks.** AES keys are normally exchanged in TR-31 or similar key blocks, not as bare components.
- **PAN length.** Format 4 encodes the PAN length, so a 19-digit PAN and its 16-digit truncation produce different blocks. Format 0 might not notice.

## Validating PIN blocks from partners

1. **Identify the format and algorithm**: ISO 0, 3 or 4; TDES or AES.
2. **Confirm the key** by comparing KCVs, not by eye.
3. **Decrypt** in a test environment and inspect the clear block.
4. **Check the structure**: control nibble, length between 4 and 12, PIN digits, valid fill.
5. **Re-encrypt** from the recovered PIN with your own calculator and compare (for format 0 this must match exactly).

## Common mistakes

- **Including the check digit in the PAN field.** Format 0 uses the 12 digits to the left of the check digit. Taking the last 12 digits of the PAN is the single most common format 0 bug.
- **Wrong format selected.** ISO 0 and ISO 3 differ only in the control nibble and fill. A host expecting format 0 rejects a format 3 block even though the PIN is correct.
- **Digits in ISO 3 fill.** Format 3 fill must be A–F. Fill containing 0–9 makes the block ambiguous and some HSMs reject it.
- **Comparing random-fill blocks byte for byte.** Formats 1, 3 and 4 change every time. Compare decrypted PINs.
- **Mismatched AES KCV method.** Two parties with the same AES key can still report different KCVs if one uses CMAC and the other encrypts zeros.

| Symptom | Likely cause |
|---------|--------------|
| Correct PIN, fill bytes corrupted | PAN mismatch (check digit, truncation, different card) |
| Control nibble not 0–4 | Wrong key or block not decrypted |
| Length nibble wrong | Format mismatch or truncated field |
| Works in lab, fails in UAT | PAN formatting differs between systems |

## Building a repeatable test pack

For each release, keep a CSV or JSON file with PIN, PAN, key (test only), format, fixed fill where relevant, expected clear block and expected ciphertext. The values in this article make a good first set. Store the file next to your automated tests so calculator outputs become regression fixtures, not screenshots.

## Using ISO8583Studio

The [PIN block calculator](/tools/app/pin-block-calculator) builds and decodes clear blocks in formats 0 to 4 and shows the PIN and PAN fields. For TDES encryption of a clear block, use the [DES calculator](/tools/app/des-calculator) with a test key. The [AES PIN block tool](/tools/app/pin-block-aes) does the full format 4 encode and decode with an AES key. The desktop app also includes PIN translation and the [HSM simulator](/blogs/hsm-simulator-pin-operations) for end-to-end PIN flows.

## FAQ

### Why does ISO format 0 drop the PAN check digit?

The check digit is derived from the other digits, so it adds no information. The standard takes the 12 digits immediately to its left.

### Can I tell the PIN from a clear PIN block?

For format 0 you need the PAN, then XOR it back out. For formats 1 and 2 the PIN is visible in the clear block. That is why clear blocks must never leave a secure environment.

### Is ISO format 4 mandatory?

PCI PIN security requirements push AES and format 4 for new AES-based deployments. Many networks still accept format 0 under TDES during migration. Check your network's timeline.

### Why do two systems give different format 4 blocks for the same PIN?

The 8 random bytes in the PIN field change on every encryption. Decrypt both and compare the PIN fields instead.

## Conclusion

A PIN block calculator is a contract verification tool. Build vectors with visible intermediate fields, recognise the signatures of wrong PANs and wrong keys, and treat AES migration as a field-size and KCV project as much as a cryptography one.

**Download ISO8583Studio** from [iso8583.studio](https://iso8583.studio) and verify PIN blocks with evidence instead of guesses.
