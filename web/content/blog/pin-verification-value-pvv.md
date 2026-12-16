---
title: "PIN Verification Value (PVV): How Visa PVV Is Generated and Checked"
description: "The Visa PVV algorithm step by step with a worked test vector: building the TSP, TDES under the PVK pair, digit selection, and why verification fails."
date: "2025-07-25"
updated: "2026-12-17"
tags: [PVV, Visa, PIN verification, HSM, payment security]
tools: [pin-pvv]
category: "PIN Security"
author: "Sourabh Kaushik"
read_time: "5 min read"
---

The **PIN Verification Value (PVV)** is a four-digit number an issuer stores for each card so that a PIN can be checked without the PIN itself being kept anywhere. It is computed from the PAN, the PIN and a secret key pair, written to the card or the issuer's database when the PIN is set, and recomputed inside an HSM every time the cardholder enters a PIN. This article follows the **Visa PVV** algorithm step by step with test values, so each intermediate number can be recomputed.

## The inputs

| Input | Size | Example | Notes |
|---|---|---|---|
| PAN | 13 to 19 digits | `4111111111111111` | Only eleven of its digits are used |
| PVKI, PIN verification key index | 1 digit | `1` | Selects which PVK pair the issuer used; `0` means the PIN is not verified by PVV |
| PIN | 4 to 12 digits | `1234` | Only the leftmost four digits are used |
| PVK pair | Two DES keys | `0123456789ABCDEF` `FEDCBA9876543210` | Test value; the issuer's real pair never leaves its HSM |

## Step 1: build the TSP

The **Transformed Security Parameter (TSP)** is 16 decimal digits:

- the **eleven rightmost digits of the PAN, excluding the check digit**,
- then the **PVKI**,
- then the **leftmost four digits of the PIN**.

```text
PAN                   4111111111111111
drop the check digit  411111111111111
rightmost 11 digits       11111111111
PVKI                                 1
PIN                                   1234
TSP                       1111111111111234
```

The sixteen digits are read as sixteen hex characters, that is, eight bytes: `11 11 11 11 11 11 12 34`.

## Step 2: encrypt the TSP

The TSP is encrypted with the PVK pair as a double-length TDES key: encrypt with the first key, decrypt with the second, encrypt with the first again.

```text
TSP        1111111111111234
PVK A      0123456789ABCDEF
PVK B      FEDCBA9876543210
Result     946B41C3A8F83E68
```

## Step 3: pick four decimal digits

Scan the result from left to right and take the first four characters that are decimal digits, skipping `A` to `F`:

```text
9 4 6 B 4 1 C 3 A 8 F 8 3 E 6 8
^ ^ ^ x ^
9 4 6   4      →  PVV = 9464
```

If the whole result contains fewer than four decimal digits, a second pass takes the letters from the left and converts each by subtracting ten (`A` becomes `0`, `B` becomes `1`, up to `F` becomes `5`) until there are four. With sixteen characters to choose from this is rare, but an implementation that leaves it out will fail on a small share of cards and pass every ordinary test.

## What changes the PVV

Changing any input changes the result completely. The same PVK pair throughout:

| PAN | PVKI | PIN | TSP | Encrypted TSP | PVV |
|---|---|---|---|---|---|
| `4111111111111111` | `1` | `1234` | `1111111111111234` | `946B41C3A8F83E68` | `9464` |
| `4111111111111111` | `1` | `1235` | `1111111111111235` | `02A001F2C40AD0C1` | `0200` |
| `4111111111111111` | `2` | `1234` | `1111111111121234` | `D420FBFC0B4D049E` | `4200` |
| `4012888888881881` | `1` | `1234` | `8888888818811234` | `5C12DF4D7875424E` | `5124` |

Row 2 is a wrong PIN: one digit off, and the PVV shares nothing with row 1. Row 3 is the same card and PIN under a different key index. In a real system a different PVKI also selects a different PVK pair, so this row understates the change. Row 4 is a different PAN.

The second row shows the digit scan skipping a letter in the middle: `0 2 A 0 0` gives `0200`. A PVV can start with zero and has to be stored and compared as four characters.

You can reproduce each row in the [PVV calculator](/tools/app/pin-pvv) by entering the PAN, PVKI, PIN and the two halves of the PVK.

## Where the PVV is stored

On a magnetic stripe the PVKI and PVV are in the discretionary data of track 2, in the common Visa layout straight after the service code:

```text
4111111111111111=2812 201 1 9464 …
                 │    │   │ └─ PVV
                 │    │   └─── PVKI
                 │    └─────── service code
                 └──────────── expiry, YYMM
```

(Spaces added for reading.) Many issuers do not rely on the card's copy and keep the PVKI and PVV in the card database instead, which is what lets a PIN be changed without re-issuing the card.

## Generation and verification in the HSM

Both operations run inside the HSM, because both need the clear PIN and the PVK:

- **Generation** happens when a PIN is issued or changed. The HSM is given the PIN (encrypted under the LMK or in a PIN block), the account digits, the PVKI and the PVK pair, and returns the four-digit PVV. On a payShield this is host command `DG`.
- **Verification** happens during authorization. The HSM is given the encrypted PIN block from the transaction, the key it is encrypted under, the PAN digits, the PVKI, the PVK pair and the stored PVV. It decrypts the PIN block, recomputes the PVV and answers match or no match. On a payShield this is `DC` for a PIN block under a terminal key and `EC` for one under a zone key; a mismatch is error code `01`.

The host never sees the PIN or the recomputed PVV, only the yes or no.

## Why a correct PIN fails verification

| Symptom | Likely cause | Check |
|---|---|---|
| Every card of one BIN fails | Wrong PVK pair for that BIN, or the two halves swapped | KCV of each PVK half against the key ceremony record |
| Cards issued after a certain date fail | The PVKI changed and the host still sends the old one | PVKI on the card record against the key the HSM is given |
| 19-digit PANs fail, 16-digit PANs pass | The eleven digits are being taken from the wrong end, or the check digit is included | The TSP, digit by digit |
| A few cards fail at random | The second scan pass is missing | Recompute a failing card by hand |
| Verification fails, generation matches | The PIN block was decrypted wrongly, so the HSM verified a different PIN | PIN block format and the PAN used to build it |

The last row is the most common in a new integration: the PVV logic is correct and the PIN block in front of it is not. The PVV is computed from the PIN digits, so a PIN block built with the wrong PAN or the wrong format gives the HSM a different PIN.

## PVV, PIN offset and PIN block

Three things with similar names sit at different layers:

- A **PIN block** (ISO 9564) carries the PIN from the terminal to the issuer in encrypted form. It is transport.
- A **PVV** is the Visa method of verifying the PIN once it arrives.
- An **IBM 3624 PIN offset** is a different verification method: the issuer derives a natural PIN from the PAN and stores the digit-by-digit difference from the PIN the cardholder chose.

An issuer uses a PIN block on every online PIN transaction and then one of the two verification methods, depending on how the card was issued.

## Conclusion

The Visa PVV is three mechanical steps: build a 16-digit TSP from eleven PAN digits, the PVKI and four PIN digits; encrypt it with the PVK pair; take the first four decimal digits of the result. Keep one worked vector such as `4111111111111111`, PVKI `1`, PIN `1234`, test PVK `0123456789ABCDEF FEDCBA9876543210`, PVV `9464` in your test suite and run it after every change to the HSM configuration or the crypto library.
