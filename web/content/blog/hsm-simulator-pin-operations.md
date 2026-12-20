---
title: "PIN Translation, Verification, and PIN Block Formats in HSM Workflows"
description: "Learn how PayShield-style HSMs handle PIN translation and verification, PIN block formats (ISO-0, ISO-1, etc.), and safe testing with ISO8583Studio."
date: "2025-05-05"
updated: "2026-12-17"
tags: [PIN-block, HSM, PIN-verification, payments]
tools: [/simulator/hsm, pin-block-calculator]
category: "HSM Simulator"
author: "Sourabh Kaushik"
read_time: "7 min read"
---

PIN processing is where payment integrations get serious. A small formatting mistake becomes a systematic decline, or a silent interoperability problem between terminal, acquirer and issuer. **ISO8583Studio** is a free desktop application for Windows, macOS and Linux with an [HSM simulator](/simulator/hsm) that speaks a payShield 10K-compatible host command protocol. It lets you rehearse **PIN translation**, **PIN verification** and **PIN block format** choices with test keys before you get time on real hardware.

This article explains what the HSM actually does inside a translate or verify command, with a worked example in which every value is computed, and lists the checks that find most PIN failures quickly.

## PIN block formats: the contract between devices

A PIN block is not the PIN as ASCII. It is a structured 8- or 16-byte field agreed between terminal firmware, acquirer host and HSM. The common formats, with the two-digit codes payShield host commands use for them:

| Format | payShield code | Structure | PAN bound? |
|--------|----------------|-----------|------------|
| ISO 0 (ANSI X9.8) | `01` | `0` ‖ length ‖ PIN ‖ `F` fill, XOR PAN field | Yes |
| ISO 1 | `05` | `1` ‖ length ‖ PIN ‖ random fill | No |
| ISO 3 | `47` | `3` ‖ length ‖ PIN ‖ random A–F fill, XOR PAN field | Yes |
| ISO 4 (AES) | `48` | 16-byte PIN field and PAN field, two AES encryptions | Yes |

The PAN field for formats 0 and 3 is four zeros followed by the 12 PAN digits to the left of the check digit. In HSM commands this is the 12-digit **account number** field. If your POS simulator and your HSM call build that field from different PAN digits, verification fails on every transaction for that card. The [PIN block calculator guide](/blogs/pin-block-calculator-guide) walks through the formats in detail.

## PIN translation: moving between key domains

**Translation** re-encrypts a PIN block from one key to another without exposing the clear PIN outside the HSM. The typical acquirer case: the terminal encrypts under its **TPK** (terminal PIN key), and the acquirer must forward the block to the network under a **ZPK** (zone PIN key) it shares with that network. On a payShield this is the [CA command](/reference/payshield-commands/ca) (TPK to ZPK).

Inside the HSM, CA does four things:

1. Decrypts the TPK and ZPK from their LMK-encrypted form.
2. Decrypts the source PIN block under the TPK.
3. Checks the structure (control nibble, length, fill) against the source format and the account number, and reformats if the destination format differs.
4. Encrypts the result under the ZPK and returns it with the PIN length.

### Worked example: CA translation, step by step

Test keys and data only:

| Input | Value |
|-------|-------|
| TPK (clear, test) | `0123456789ABCDEFFEDCBA9876543210`, KCV `08D7B4` |
| ZPK (clear, test) | `89ABCDEF0123456776543210FEDCBA98`, KCV `EB7A8D` |
| PIN | `1234` |
| PAN | `4111111111111111` |
| Account number field (12N) | `111111111111` |
| Source format | `01` (ISO 0) |
| Destination format | `01` (ISO 0) |

The terminal sends this block in field 52:

```text
PIN field         041234FFFFFFFFFF
PAN field         0000111111111111
clear block       041225EEEEEEEEEE
3DES(TPK)         2A3D408A1977DDE9     <- source PIN block
```

The HSM processes CA:

```text
decrypt under TPK      041225EEEEEEEEEE
XOR PAN field          041234FFFFFFFFFF   control 0, length 4, fill all F: valid
re-encrypt under ZPK   58B583E21EEB26B5   <- destination PIN block
```

The response carries `CB`, error code `00`, PIN length `04`, the destination block `58B583E21EEB26B5` and the destination format code. If the destination format were `47` (ISO 3), the HSM would rebuild the PIN field with random A–F fill first. With the fill fixed at `DBAFCEBDAC` for the test, the clear ISO 3 block is `341225CABEDFACBD` and the result under the ZPK is `280DABCEF2C62CEC`.

In the actual command the TPK and ZPK travel encrypted under the HSM's LMK, not in the clear. The clear values above are what the HSM works with internally, shown so you can check each step with a [DES calculator](/tools/app/des-calculator) and the [PIN block calculator](/tools/app/pin-block-calculator).

### What a wrong key looks like

If the TPK in the command does not match the key the terminal used (here, the same key with its halves swapped), the HSM decrypts to:

```text
decrypt under wrong TPK   C956226D14539EB5
XOR PAN field             C956337C05428FA4   control nibble C: not a valid format
```

A real payShield rejects this with a PIN block error rather than translating garbage. The KCV of each key is the fastest way to rule this out before you look at anything else.

The simulator also implements the related translation commands: JC (TPK to LMK), JE (ZPK to LMK), JG (LMK to ZPK), and CI and G0 for blocks encrypted under DUKPT keys.

## PIN verification: comparing without revealing

**Verification** answers one question: does the PIN in this block match what the issuer expects? The HSM returns only yes or no. Common methods and the payShield commands the simulator implements for them:

| Method | Command | What the issuer stores |
|--------|---------|------------------------|
| IBM 3624 offset | DA (verify terminal PIN), DE (generate offset), EE (derive PIN) | 4–12 digit offset |
| Visa PVV | DC (verify terminal PIN), DG (generate PVV) | 4-digit PVV |
| Comparison | BC (verify terminal PIN against a stored LMK-encrypted PIN) | PIN under LMK |

For an IBM offset verify, the HSM decrypts the PIN block, recomputes the natural PIN from the PVK, validation data and decimalisation table, adds the stored offset and compares. With the test PVK `0123456789ABCDEFFEDCBA9876543210`, PAN `4123456789012345` and the standard table, the natural PIN is `3004`, so a customer PIN of `1234` is stored as offset `8230`. The [IBM 3624 offset guide](/blogs/pin-offset-ibm3624-method) shows that calculation step by step.

When verification fails, compare inputs in this order: **PAN / account number**, **PIN block format**, **PIN key KCV**, **PVK KCV**, **decimalisation table and validation data**, **stored offset or PVV**.

## HSM context: commands enforce policy

PayShield-style HSMs enforce key usage. A key encrypted for MAC use is rejected by a PIN command, and an LMK mismatch returns a hard error code. Treat error codes as structured API errors and map them to readable messages in your middleware logs, without logging secrets.

Two scope notes for the ISO8583Studio simulator. Its LMK handling is a test model, so LMK-encrypted values do not match a real payShield's. Keys you encrypt in the simulator are only for use with the simulator. And it answers KQ (ARQC verification and ARPC generation) for the Visa and Mastercard session key schemes but not KW, so for an ARQC built on the EMV common session key use the [EMV cryptogram tools](/blogs/emv-cryptogram-validation).

## Common mistakes

- **Account number built from the wrong digits.** The 12-digit field excludes the check digit. Taking the last 12 digits of the PAN breaks every format 0 and 3 translation and verify.
- **Wrong format code.** Sending `01` for a block the terminal built as ISO 3 makes the HSM reject a correctly encrypted PIN. Confirm the terminal's format from its configuration, not from a guess.
- **TPK and ZPK swapped in the command.** The block decrypts to garbage and the HSM returns a PIN block error. Check field order against the command definition.
- **Comparing translated blocks byte for byte.** Translation to ISO 1 or ISO 3 adds random fill, so the output changes every time. Compare by verifying, not by ciphertext.
- **Logging PIN blocks to debug.** Log KCVs, key identifiers, format codes and error codes instead. A useful log line answers "what failed?" without secrets.

## Safe testing practices

- Use synthetic PINs and test PANs only.
- Never log full PIN blocks or clear PINs. Redact aggressively.
- Keep PCI DSS and PCI PIN scope in mind. A simulator reduces risk but does not remove governance.

## End-to-end PIN test matrix

Keep a small table with columns for PAN, PIN length, source and destination format, TPK and ZPK KCVs, and expected result. Run at least:

- Happy-path translation, TPK to ZPK
- Wrong ZPK (must fail deterministically)
- Format mismatch (ISO 0 block sent as ISO 3)
- Minimum and maximum PIN lengths your terminals allow
- Verify with correct and incorrect offsets or PVVs

The [end-to-end walkthrough](/end-to-end) shows where the CA step sits in a full card-to-issuer transaction.

## FAQ

### What is the difference between a TPK and a ZPK?

Both are PIN encryption keys. A TPK is shared between one terminal and the acquirer. A ZPK is shared between two hosts, such as an acquirer and a network. Translation moves a PIN block from the first to the second.

### Does PIN translation expose the PIN?

Not outside the HSM. The PIN is in the clear only inside the HSM's secure boundary for the time it takes to reformat and re-encrypt it.

### Why does CA need the account number?

Formats 0 and 3 XOR the PIN field with PAN digits. Without the account number the HSM cannot check the source block or build a PAN-bound destination block.

### Can the simulator replace a real HSM?

No. It is a development and test tool for command sequencing, field layouts and error handling. Production PIN processing needs a certified HSM.

## Conclusion

PIN translation, verification and PIN block formats are fiddly, which also makes them deterministic once the specifications line up. Work through the clear-key math once, compare KCVs before anything else, and keep a regression matrix of failure cases.

**Download ISO8583Studio** for free at [iso8583.studio](https://iso8583.studio) and rehearse PIN paths with the same rigour you apply to authorization response codes.
