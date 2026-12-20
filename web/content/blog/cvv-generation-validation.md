---
title: "CVV and CVC: Generation, Validation, and the CVV1/CVV2/iCVV Family"
description: "Learn how CVV/CVC codes are generated with DES-based schemes, how CVV1/CVV2/iCVV differ, and how to test validation without leaking secrets."
date: "2025-08-08"
updated: "2026-12-17"
tags: [CVV, CVC, card security, DES, payment testing]
tools: [cvv-calculator]
category: "Payment Security"
author: "Sourabh Kaushik"
read_time: "7 min read"
---

E-commerce teams call it **CVV2**. Issuers say **CVC2**. Chip people talk about **iCVV**. Your gateway log just says **CVV mismatch**, and you have to work out whether the cause is a typo, tokenization, a key that was never synchronised, or a BIN table that sends traffic to the wrong key.

All of these values come from the same small DES calculation. Once you can run it by hand, with the intermediate blocks in front of you, a CVV failure turns into a short checklist. This article walks through the algorithm, reproduces the widely published Visa test vector step by step, and shows how the CVV1, CVV2 and iCVV variants fall out of one input change. **ISO8583Studio** ([iso8583.studio](https://iso8583.studio)) is a free desktop app for Windows, macOS and Linux, and its CVV calculator also runs in the browser at [/tools/app/cvv-calculator](/tools/app/cvv-calculator).

## What CVV/CVC protects

A card verification value is a short code derived from card data and a secret key pair, the **CVK** (card verification key). Anyone can read the PAN and expiry from a stripe or an embossed card, but without the CVK they cannot compute the matching code. The issuer, or a processor holding the CVK in an HSM, recomputes the value at authorization and compares.

Visa calls it CVV, Mastercard calls it CVC. The calculation is the same; only the names and the key management around it differ.

## The algorithm, step by step

The scheme uses single DES operations with two 8-byte keys, CVK A and CVK B:

1. Concatenate **PAN ‖ expiry (YYMM) ‖ service code**, all as decimal digits.
2. Right-pad with zeros to 32 digits and split into two 16-digit (8-byte) blocks, B1 and B2.
3. Encrypt B1 with single DES under CVK A.
4. XOR the result with B2.
5. Encrypt with CVK A, decrypt with CVK B, encrypt with CVK A. This is triple DES (EDE) with the 16-byte key A ‖ B.
6. Decimalise the 16 hex digits: scan left to right and keep the digits 0–9; if you need more, scan again and convert A–F to 0–5.
7. The first three digits are the CVV.

For PANs longer than 16 digits the PAN simply pushes everything right. As long as the total stays within 32 digits, the padding rule handles it.

## Worked example: the published Visa test vector

The test vector that appears in many HSM manuals and reference implementations uses:

| Input | Value |
|-------|-------|
| CVK A | `0123456789ABCDEF` |
| CVK B | `FEDCBA9876543210` |
| PAN | `4123456789012345` |
| Expiry (YYMM) | `8701` |
| Service code | `101` |

Running the steps (computed with pycryptodome, script kept with our verification notes):

```text
input            4123456789012345 8701 101 000000000   (32 digits)
block1           4123456789012345
block2           8701101000000000
DES_A(block1)    B76ADDCE71CCC6BE
XOR block2       306BCDDE71CCC6BE
DES_A            A51046A259A4C467
DES^-1_B         90F6DB02A6F7E621
DES_A            5B614982E03C97DD
digits only      56149820397
CVV              561
```

The result, **561**, matches the published value. If your implementation gives anything else for these inputs, the bug is in your code, not in the keys.

## CVV1 vs CVV2 vs iCVV: one input changes

The three common variants use the same keys and the same algorithm. Only the service code position changes:

| Variant | Where it lives | Service code used in the calculation |
|---------|----------------|--------------------------------------|
| **CVV1 / CVC1** | Magnetic stripe track 1 and 2 discretionary data | The real service code on the track (for example 101, 201) |
| **CVV2 / CVC2** | Printed on the card, typed in card-not-present checkouts | `000` |
| **iCVV** | Track 2 equivalent data on the chip (tag 57) | `999` |

For the same test card and keys:

```text
PAN 4123456789012345, expiry 8701, CVK as above

CVV1  (service code 101)   561
CVV2  (service code 000)   636
iCVV  (service code 999)   651
```

This is why iCVV exists. If someone copies the chip's track 2 equivalent data onto a stripe, the code in it was computed with `999` and fails a CVV1 check that uses the real service code. It is also why you cannot reuse stripe test data for chip tests: the discretionary data must carry the iCVV.

A second test card shows the same pattern:

```text
PAN 4111111111111111, expiry 2812, CVK as above

CVV1  (service code 201)   812
CVV2  (service code 000)   590
iCVV  (service code 999)   751
```

Dynamic CVV (dCVV) for contactless magstripe mode and Mastercard CVC3 replace the static inputs with a transaction counter and a card-unique key. They are covered in the [Mastercard CVC3 guide](/blogs/mastercard-cvc3-calculation).

## Generation vs validation

**Generation** happens once, at card personalisation, inside the bureau's HSM. The CVV1 and iCVV go into the track data, and the CVV2 is printed.

**Validation** happens on every authorization that carries a code. The issuer host (or a processor acting for it) recomputes the value from the PAN and expiry in the message and the CVK for that BIN range, then compares. On a payShield-style HSM this is a single verify command that takes the CVK under the LMK, the PAN, expiry, service code and the code to check, and returns only pass or fail.

In a lab you validate algorithmic consistency with test keys. You never check production codes on a developer machine.

## Validation workflow for integrators

1. **Freeze the inputs**: PAN, expiry, service code and the CVK identifier. Write them down in the order the algorithm uses them.
2. **Compute** the expected value independently, with a calculator or a short script.
3. **Compare** with what the client sent and what your host computed.
4. On a mismatch, check formatting first (expiry order, service code, PAN digits) and keys last.

A useful habit is to run the published vector above through every implementation in your chain once. It takes a minute and proves the core algorithm before you start debugging data.

## Common mistakes

- **Expiry in MMYY order.** The calculation takes YYMM. Track data stores YYMM, but web forms and APIs often carry MM/YY. Feed the published card with `0187` instead of `8701` and you get **889** instead of 561.
- **Wrong service code for the variant.** Validating a CVV2 with the track service code (or a CVV1 with `000`) always fails. Decide which variant each message carries before you compute.
- **Swapping CVK A and CVK B.** The algorithm is asymmetric in the keys. A key pair entered in the wrong order gives a stable but wrong result for every card.
- **Decimalisation shortcuts.** Some homemade implementations take the first three hex characters and map A–F to digits directly. That only works when the first three characters happen to be digits.
- **Mixed key tables.** If failures affect only some BINs, the host is probably selecting the wrong CVK for those ranges rather than computing incorrectly.

| Symptom | Usually caused by |
|---------|-------------------|
| Every code fails | Expiry order, swapped CVK halves, wrong variant |
| Fails only for some BINs | Wrong CVK selected for that range |
| Chip transactions fail, stripe passes | iCVV checked as CVV1, or the reverse |
| Intermittent | Test data mixed from several card templates |

## Relationship to PIN, MAC and tokens

CVV validation is not PIN verification and not message authentication. A single authorization may carry a PIN block in field 52, a CVV2 in a private field and a MAC in field 64 or 128, each checked separately. Tokenised transactions usually replace the CVV2 with a token cryptogram, so follow your token service provider's rules rather than assuming the CVV2 path still applies.

The Visa PVV for PIN verification uses a similar "encrypt and decimalise" pattern with a different key and input layout. The [IBM 3624 offset guide](/blogs/pin-offset-ibm3624-method) covers the other common PIN verification method.

## Using the ISO8583Studio CVV calculator

The [CVV calculator](/tools/app/cvv-calculator) takes CVK A and CVK B, the PAN, the expiry in YYMM and the service code, then generates the three-digit value or verifies one you paste in. Enter the published vector above and you should see 561. The same code runs in the desktop app and, compiled to WebAssembly, in your browser, so nothing you type leaves the page. Test keys only, as always.

## FAQ

### Is the CVV2 calculated differently from the CVV on the stripe?

No. The algorithm and keys are the same. The CVV2 uses service code `000` in the input, so the result differs from the CVV1 for the same card.

### Why does my CVV come out wrong when the keys are right?

The usual cause is input formatting: expiry as MMYY instead of YYMM, the wrong service code for the variant, or a PAN with spaces or a missing digit. Run the published vector (561) through your code to rule out an algorithm bug.

### Can a CVV be four digits?

Visa and Mastercard codes are three digits. American Express uses its own CSC scheme, with a four-digit code on the front of the card, and it is not computed the same way.

### Does the issuer store CVV values?

It should not. Storing CVV2 after authorization is prohibited by PCI DSS. The issuer recomputes the value from the CVK each time it validates.

### What is iCVV for?

It stops chip data from being copied onto a magnetic stripe. The chip's track 2 equivalent data carries a code computed with service code `999`, which fails a stripe CVV1 check.

## Conclusion

CVV/CVC looks simple because it is three digits. Underneath it is a fixed DES function of PAN, expiry and service code under a key pair. Reproduce the published vector, keep the variant and expiry order explicit, and most CVV mismatches resolve in minutes.

**Download ISO8583Studio** from [iso8583.studio](https://iso8583.studio), or open the [CVV calculator](/tools/app/cvv-calculator) in your browser, and keep CVV validation a repeatable lab procedure.
