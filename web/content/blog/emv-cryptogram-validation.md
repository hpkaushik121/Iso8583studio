---
title: "EMV Cryptogram Validation: ARQC, ARPC, and Application Cryptograms Explained"
description: "Validate EMV cryptograms with confidence: ARQC vs ARPC, Application Cryptogram roles, and EMV 4.1/4.2 crypto concepts for issuer and acquirer testing."
date: "2025-05-20"
updated: "2026-12-17"
tags: [ARQC, ARPC, EMV-crypto, chip]
tools: [emv-4-2-crypto, emv-4-1-crypto]
category: "EMV Tools"
author: "Sourabh Kaushik"
read_time: "7 min read"
---

Cryptograms are where **EMV** stops being smart-card TLV and becomes real cryptography: the chip proves it took part in a computation over the transaction data with a secret key that never leaves the card. If you build issuer authentication or debug chip declines, you need to understand **ARQC**, **ARPC** and the application cryptogram lifecycle at byte level. **ISO8583Studio** is a free desktop app for Windows, macOS and Linux, and its [EMV 4.2](/tools/app/emv-4-2-crypto) and [EMV 4.1](/tools/app/emv-4-1-crypto) cryptogram calculators also run in the browser.

This article explains the concepts, then walks through a complete ARQC and ARPC calculation in which every intermediate value is shown.

## Application cryptograms: TC, ARQC, AAC

After the terminal has read the card and performed its risk checks, it sends GENERATE AC. The card answers with one of three application cryptograms in tag [9F26](/reference/emv-tags/9f26), and the cryptogram information data (tag 9F27) says which:

| Cryptogram | 9F27 | Meaning |
|------------|------|---------|
| **AAC** (application authentication cryptogram) | `00` | Card declines offline |
| **TC** (transaction certificate) | `40` | Card approves offline |
| **ARQC** (authorization request cryptogram) | `80` | Card wants the issuer to decide online |

All three are computed the same way: a MAC over the transaction data under a session key derived from the card's unique key. Only the meaning differs.

## ARQC: what the issuer recomputes

To verify an ARQC, the issuer (normally inside an HSM) repeats the card's calculation:

1. **Derive the card key** (UDK, or ICC master key) from the issuer master key (IMK), the PAN and the PAN sequence number, using EMV Option A for PANs up to 16 digits.
2. **Derive the session key** from the UDK and the ATC. EMV 4.2 defines a common session key method; older card profiles use scheme-specific methods, or none at all.
3. **Assemble the input data** exactly as the card did: the CDOL1 values the terminal sent, plus the card's own data (AIP, ATC and issuer application data, as the cryptogram version defines).
4. **Compute the MAC**: ISO 9797-1 MAC algorithm 3 (retail MAC) with single-DES chaining and a 3DES final step, using padding method 1 or 2 as the cryptogram version requires.
5. **Compare** the 8-byte result with 9F26.

## ARPC: the issuer's answer

If the issuer wants the card to authenticate the response, it returns an **ARPC** in the issuer authentication data (tag 91). Two methods are defined:

- **Method 1**: ARPC = 3DES(SK, ARQC XOR (ARC ‖ six zero bytes)), where ARC is the 2-byte authorisation response code. The result is 8 bytes.
- **Method 2**: a 4-byte MAC over the ARQC, a card status update (CSU) and optional proprietary data.

The card checks the ARPC in the second GENERATE AC (or EXTERNAL AUTHENTICATE) and records the result for the issuer.

## Worked example: from IMK to ARQC and ARPC

These are the test values used on the ISO8583Studio [end-to-end walkthrough](/end-to-end). Every number below was recomputed independently in Python with pycryptodome and matches the known-answer test inside the ISO8583Studio engine.

| Input | Value |
|-------|-------|
| IMK (test) | `0123456789ABCDEFFEDCBA9876543210`, KCV `08D7B4` |
| PAN | `4111111111111111` |
| PAN sequence number | `01` |
| ATC | `0001` |

**Step 1: UDK (Option A)**

```text
Y  = rightmost 16 digits of PAN||PSN     1111111111111101
ZL = 3DES(IMK, Y)                        A669CF9F1551FCE3
ZR = 3DES(IMK, Y xor FFFFFFFFFFFFFFFF)   A55A4C7C3CE9DD52
UDK (odd parity)                         A768CE9E1551FDE3 A45B4C7C3DE9DC52
```

**Step 2: common session key (EMV 4.2 Annex A1.3)**

```text
R_L = ATC || F0 || 0000000000     0001F00000000000
R_R = ATC || 0F || 0000000000     00010F0000000000
SK  = 3DES(UDK, R_L) || 3DES(UDK, R_R)
    = 882FA5A6F8C9AAC6 464EBF5DD63FCAD5
```

The tool shows the session key without parity adjustment. Parity bits are ignored by DES, so the MAC is the same either way.

**Step 3: input data (37 bytes)**

| Field | Tag | Value |
|-------|-----|-------|
| Amount, authorised | 9F02 | `000000001000` (10.00) |
| Amount, other | 9F03 | `000000000000` |
| Terminal country | 9F1A | `0840` |
| TVR | 95 | `0000048000` |
| Transaction currency | 5F2A | `0840` |
| Transaction date | 9A | `261217` |
| Transaction type | 9C | `00` |
| Unpredictable number | 9F37 | `1A2B3C4D` |
| AIP | 82 | `3900` |
| ATC | 9F36 | `0001` |
| CVR (from 9F10 `06010A03A00000`) | | `03A00000` |

The first eight fields are the 29 bytes of CDOL1 data the terminal sent; the last three come from the card.

**Step 4: retail MAC with padding method 2**

Append `80` and zero-fill to a multiple of 8 bytes, then chain single DES under the left half of SK:

```text
block 0000000010000000  ->  6DBABB0C16C3A32E
block 0000000008400000  ->  8A8AB8B990DF5696
block 0480000840261217  ->  E8A01D76D962EDCB
block 001A2B3C4D390000  ->  7C95521B1DA23423
block 0103A00000800000  ->  4742CFEC7CABFDB6
decrypt with SK right half, encrypt with SK left half
ARQC                         10EE8AF59DAE87C3
```

**Step 5: ARPC, method 1**

For an approval with ARC `00` (ASCII `3030`):

```text
ARQC XOR 3030000000000000   then 3DES(SK)
ARPC                        431FCE1A036342BB
```

For a decline with ARC `05` (`3035`), the ARPC is `649B795ACA32F9BF`.

## Negative tests: what a mismatch tells you

A good validator must fail when anything changes. With the same keys:

```text
amount 10.01 instead of 10.00                 8165370F7B9024D4
session key for ATC 0002, data still 0001     A746C771E390E40C
padding method 1 instead of 2                 7F5003431AA3ED8A
PSN 00 instead of 01                          946D5C7BB82C3C4C
expected                                      10EE8AF59DAE87C3
```

Every wrong input gives an unrelated-looking result. A MAC does not tell you which input was wrong, so the debugging method is to change one assumption at a time and recompute. Start with the cheapest: PSN, padding method, ATC, then the data fields one by one.

The same data under a Visa CVN 10 style rule (UDK used directly, no session key, padding method 1) gives `8712DA036307EE04`. This is why the cryptogram version number in tag 9F10 matters before anything else.

## EMV 4.1 vs 4.2 and cryptogram versions

"EMV 4.1 vs 4.2" in practice means session key methods. EMV 4.2 Book 2 Annex A1.3 defines the common session key derivation used above. Scheme profiles then pick a combination of key derivation, padding, input data and ARPC method, identified by the cryptogram version number (CVN) in the issuer application data:

| Profile | Session key | Padding | Card data in the MAC |
|---------|-------------|---------|----------------------|
| Visa CVN 10 | None (UDK used directly) | Method 1 | AIP, ATC, CVR |
| Visa CVN 18 | EMV common session key | Method 2 | AIP, ATC, full IAD |
| Mastercard M/Chip (CVN 10, 16) | Mastercard session key derivation (ATC and UN) | Method 2 | AIP, ATC, CVR |

The [VSDC](/tools/app/vsdc-crypto) and [M/Chip](/tools/app/mastercard-crypto) calculators implement these profiles. Always confirm the CVN from 9F10 first.

## Common mistakes

- **Wrong PSN.** If the card has no PSN (tag 5F34), most issuers use `00`. If it has one, it must be used. One digit changes the UDK and every cryptogram.
- **Data not in CDOL1 order.** The MAC input follows the card's CDOL1, not the order fields appear in field 55. Read the CDOL1 from the card's records.
- **Amount format.** 9F02 is 6 bytes of BCD with implied decimals. A host that sends `000000000010` for 10.00 has dropped the minor unit.
- **Padding method.** Method 1 (zeros) and method 2 (`80` then zeros) give different MACs. The CVN decides which one.
- **Wrong ARC encoding for the ARPC.** The ARC is the two ASCII characters of field 39, so `00` becomes `3030`, not `0000`.

| Symptom | Likely cause |
|---------|--------------|
| ARQC never verifies for a card range | IMK, derivation option or CVN wrong |
| ARQC fails for one card only | PSN, or card personalised with a different key |
| Fails only above some amount | Amount encoding in the MAC input |
| ARPC rejected by the card | ARC encoding, ARPC method, or wrong session key |

## How ISO8583Studio fits your bench

The cryptogram calculators derive the UDK and session key, generate or verify ARQC, TC and AAC values, and build method 1 and method 2 ARPCs. The [EMV data parser](/tools/app/emv-data-parser) splits field 55 into tags so you can copy the exact CDOL values. The desktop app adds a host simulator for the authorization flow. Its HSM simulator answers KQ (ARQC verification and ARPC generation) for the Visa scheme and Mastercard proprietary session keys. It does not answer KW, so for an ARQC built on the EMV common session key use the calculators.

## FAQ

### What is the difference between an ARQC and a TC?

Both are application cryptograms computed the same way. An ARQC asks the issuer to decide online. A TC records an approved transaction, offline or after an online approval.

### Can I verify an ARQC without the issuer master key?

No. You need the IMK, or the card's UDK, to recompute the MAC. In production that key lives in the issuer's HSM.

### Why does my ARQC verify but the card rejects the ARPC?

Check the ARC encoding (ASCII), the ARPC method required by the card profile, and that you used the same session key as the ARQC.

### Where do I find the cryptogram version?

In the issuer application data, tag 9F10. For Visa it is the third byte (`0A` for CVN 10, `12` for CVN 18).

## Conclusion

ARQC and ARPC validation is byte-exact work. Derive the keys step by step, assemble the input in CDOL1 order, match the padding and CVN, and use negative tests to prove your validator can fail. The worked example above gives you a full set of intermediate values to compare against.

**Download ISO8583Studio** for free at [iso8583.studio](https://iso8583.studio), or open the [EMV 4.2 cryptogram calculator](/tools/app/emv-4-2-crypto) in your browser.
