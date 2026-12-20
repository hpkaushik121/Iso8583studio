---
title: "IBM 3624 PIN Offset Explained: Natural PIN, Decimalization, and Verification"
description: "Learn IBM 3624 PIN offset: natural PIN, decimalization table, offset calculation, and how testers validate PIN transformation end-to-end."
date: "2025-07-22"
updated: "2026-12-17"
tags: [IBM 3624, PIN offset, PIN verification, banking, payment security]
tools: [pin-offset-ibm-3624]
category: "PIN Security"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

Mainframe-era PIN systems still run a large share of issuer processing. When engineers first meet **IBM 3624 PIN offset**, the documentation reads like banking folklore: "decimalisation table", "natural PIN", "validation data", and an offset that lets customers choose their own PIN without the issuer storing it.

If you test issuer-side PIN change, ATM PIN set or host PIN verification, you need a precise model of what 3624 computes, which parameters must match across systems, and where implementations quietly differ. This article walks through the method with a complete worked example. **ISO8583Studio** ([iso8583.studio](https://iso8583.studio)) is a free desktop app for Windows, macOS and Linux, and its [IBM 3624 PIN offset calculator](/tools/app/pin-offset-ibm-3624) also runs in the browser.

## The idea in one paragraph

The issuer encrypts some account data (the **validation data**) under a secret **PIN verification key** (PVK, also called the PIN derivation key, PDK). It turns the ciphertext into decimal digits with a **decimalisation table** and takes the first few digits: that is the **natural PIN**. If the customer is happy with the natural PIN, the offset is all zeros. If the customer chooses a different PIN, the issuer stores the **offset**, the digit-by-digit difference modulo 10. The offset alone reveals nothing without the PVK, so the issuer never needs to store the PIN.

## The parameters that must match

Every system that generates or verifies a 3624 offset must agree on all of these:

| Parameter | Typical value | What goes wrong if it differs |
|-----------|---------------|-------------------------------|
| PVK | Double-length TDES key (test: `0123456789ABCDEFFEDCBA9876543210`) | Every offset wrong |
| Validation data | 16 hex digits built from the PAN | Every offset wrong for that card |
| Start position and length in the PAN | For example digits 1 to 11 | Systematic failures |
| Pad character | `0` or `F` | Systematic failures |
| Decimalisation table | `0123456789012345` | Wrong for many PINs, right for some |
| PIN length (check length) | 4 | Extra or missing digits |

The decimalisation table is the one most often treated as a constant. It is configuration, and it should be versioned like a key.

## Step by step

1. **Build the validation data.** Take the agreed digits from the PAN and pad them to 16 hex digits with the pad character.
2. **Encrypt** the 8-byte validation data with 3DES under the PVK.
3. **Decimalise.** Replace each of the 16 hex digits of the result by the digit at that position in the table. With `0123456789012345`, 0–9 stay as they are and A–F become 0–5.
4. **Natural PIN.** Take the leftmost *n* digits, where *n* is the PIN length.
5. **Offset.** For each position, offset = (customer PIN − natural PIN) mod 10.
6. **Verify later.** Recompute the natural PIN, add the stored offset digit by digit mod 10, and compare with the PIN the customer entered.

## Worked example

Inputs (test values; the PVK is a widely used test key, never a production key):

| Input | Value |
|-------|-------|
| PVK | `0123456789ABCDEFFEDCBA9876543210` (KCV `08D7B4`) |
| PAN | `4123456789012345` |
| Validation data | PAN digits 1–11, padded with `0` |
| Decimalisation table | `0123456789012345` |
| PIN length | 4 |
| Customer PIN | `1234` |

**Validation data**

```text
PAN digits 1-11     41234567890
padded to 16        4123456789000000
```

**Encrypt and decimalise**

```text
3DES(PVK, 4123456789000000)   D004B15CF3E969B7
decimalisation table          0123456789012345
                              (A->0 B->1 C->2 D->3 E->4 F->5)
decimalised                   3004115253496917
natural PIN (4 digits)        3004
```

**Offset for the customer PIN**

```text
customer PIN   1 2 3 4
natural PIN    3 0 0 4
difference     -2 2 3 0
mod 10         8 2 3 0      ->  offset 8230
```

**Verification**

```text
natural PIN    3 0 0 4
offset         8 2 3 0
sum mod 10     1 2 3 4      ->  matches the entered PIN
```

These values were computed with an independent Python script (pycryptodome) and match the known-answer test inside the ISO8583Studio engine: natural PIN **3004**, offset **8230**. Enter the same inputs in the calculator and you should get the same two numbers.

### More cases for your test pack

```text
PAN 4111111111111111, validation data 4111111111100000
  3DES        F322FC2F4BD89D00
  decimalised 5322522541389300
  natural PIN 5322
  offset for PIN 1234  ->  6912
  offset for PIN 9876  ->  4554

PAN 4123456789012345, PIN length 6
  natural PIN 300411
  offset for PIN 123456  ->  823045
```

## How small parameter changes break everything

Using the first card and keeping everything else the same:

```text
baseline (table 0123456789012345, pad 0)        natural 3004
pad character F (validation 41234567890FFFFF)    natural 5220
table 8351296477461538                           natural 5882
validation data from PAN digits 4-15             natural 9418
```

Each of these produces a valid-looking four-digit natural PIN, and the offset computed from it is just as valid-looking. Nothing tells you a parameter is wrong until a real customer PIN fails. This is why you should cross-check the natural PIN, not only the final verify result, when bringing up a new system.

## Verification in an HSM

In production the PVK never leaves an HSM. On a payShield-style HSM the issuer host sends the encrypted PIN block, the PVK (encrypted under the LMK), the decimalisation table, the validation data, the PIN length and the stored offset. The HSM decrypts the PIN block, recomputes the natural PIN, applies the offset and returns only "verified" or "not verified". The ISO8583Studio HSM simulator implements the matching commands for generating an offset (DE), deriving a PIN from an offset (EE) and verifying a terminal PIN against an offset (DA). See the [HSM PIN operations guide](/blogs/hsm-simulator-pin-operations) for that flow.

A security note: the decimalisation table is an input to these commands, and published research (the "decimalisation table attack") showed that an HSM accepting arbitrary tables can leak PINs. Production HSMs restrict which tables are allowed. Your test environment may not, so do not copy its settings to production.

## Common mistakes

- **Using the last 12 PAN digits by habit.** That is the ISO format 0 PIN block rule, not the 3624 rule. 3624 uses whatever start and length your issuer configured.
- **Pad character drift.** One system pads with `0`, another with `F`. Both give plausible natural PINs, so the mismatch shows up only as failed verifications.
- **Treating the decimalisation table as fixed.** Some issuers use a non-standard table. Get it from the key ceremony documents or HSM configuration, not from a blog.
- **Subtracting the wrong way.** The offset is customer PIN minus natural PIN, mod 10. Natural minus customer gives the complement (2870 instead of 8230 in the example) and fails every time.
- **Confusing 3624 with Visa PVV.** Both "verify a PIN", but PVV encrypts a different block and stores a 4-digit PVV, not an offset. Mixing them in a single key table is a frequent integration bug.

## Relationship to PIN blocks and PVV

The ISO PIN block (field 52) is how the PIN travels from terminal to issuer. The 3624 offset is how the issuer checks it at the end. They meet inside the HSM: the PIN block is decrypted and the PIN inside it is compared with natural PIN plus offset. The [PIN block calculator guide](/blogs/pin-block-calculator-guide) covers the transport side.

## Using the ISO8583Studio calculator

The [PIN offset calculator](/tools/app/pin-offset-ibm-3624) takes the PVK, PAN, decimalisation table and PIN length, with optional start, length, pad and mask settings for the validation data. The Offset tab computes the offset for a customer PIN, and the PIN tab recovers the PIN from an offset. Its defaults (digits 1–11, pad `0`) match the worked example above.

## FAQ

### What is a natural PIN?

The PIN the card would have with an all-zero offset: the first *n* decimalised digits of the validation data encrypted under the PVK.

### Does the issuer store the PIN?

No. It stores only the offset, which is useless without the PVK. Verification recomputes the natural PIN inside the HSM.

### Can the offset be longer than the natural PIN?

The offset covers the check length, usually 4 digits. Some implementations allow longer customer PINs and check only the first *n* digits. Confirm the rule for your issuer.

### Why does my verification fail when the offset is right?

Usually one of the parameters differs: validation data positions, pad character, decimalisation table or PIN length. Compare natural PINs between the two systems first.

### Is IBM 3624 still used?

Yes. Many issuers and ATM networks still use 3624 offsets, often alongside Visa PVV for different card portfolios.

## Conclusion

IBM 3624 is manageable once you treat it like any other cryptographic configuration: explicit validation data, explicit tables, explicit pad characters. Build vectors with the natural PIN visible, compare at that level, and only then chase network or message issues.

**Download ISO8583Studio** from [iso8583.studio](https://iso8583.studio), or open the [PIN offset calculator](/tools/app/pin-offset-ibm-3624) in your browser.
