---
title: "ISO 9564 PIN Block Formats 0–4: What They Are and How They Differ"
description: "ISO 9564 PIN block formats 0 to 4 built nibble by nibble for one test PIN and PAN, with the TDES and AES encryption steps and the usual translation mistakes."
date: "2025-07-15"
updated: "2026-12-17"
tags: [PIN, ISO 9564, PIN block, payment security, HSM]
tools: [pin-block-calculator, pin-block-aes]
category: "PIN Security"
author: "Sourabh Kaushik"
read_time: "5 min read"
---

A **PIN block** is the fixed-size structure a PIN is packed into before it is encrypted. **ISO 9564-1** defines five layouts, formats 0 to 4, and they differ in three ways: whether the PAN is mixed in, whether the unused space is filled with a constant or with random data, and whether the block is 8 bytes for TDES or 16 bytes for AES. Encrypt the right PIN in the wrong layout and verification fails with both the PIN and the key correct.

This article builds all five formats for the same test PIN and PAN, nibble by nibble, and then encrypts two of them so every value can be recomputed.

| Test value | |
|---|---|
| PIN | `1234` |
| PAN | `4111111111111111` |
| TDES PIN key (ZPK) | `0123456789ABCDEFFEDCBA9876543210`, KCV `08D7B4` |
| AES PIN key | `00112233445566778899AABBCCDDEEFF` |

## The two fields

Formats 0 and 3 are made by XORing two 8-byte fields.

The **PAN field** is four zero nibbles followed by the twelve rightmost PAN digits, **excluding the check digit**:

```text
PAN                 4111111111111111
drop check digit    411111111111111
rightmost 12           111111111111
PAN field           0000111111111111
```

The **PIN field** is a control nibble (the format number), the PIN length, the PIN digits as one nibble each, and fill up to sixteen nibbles. The digits are packed values `1`, `2`, `3`, `4`, not the ASCII characters `31 32 33 34`.

## Format 0

Fill is the constant `F`, and the PIN field is XORed with the PAN field.

```text
PIN field   0 4 1 2 3 4 F F F F F F F F F F
            │ │ └──┬──┘ └────────┬────────┘
            │ │   PIN            fill
            │ └ PIN length
            └ format 0

PIN field   041234FFFFFFFFFF
PAN field   0000111111111111
XOR         041225EEEEEEEEEE   ← clear PIN block
```

The first two bytes pass through unchanged because the PAN field starts with zeros, so `04 12` is still readable. From the third byte on, each byte is XORed with `11`: `34 ⊕ 11 = 25`, `FF ⊕ 11 = EE`.

Encrypted with TDES under the test ZPK:

```text
Clear PIN block   041225EEEEEEEEEE
ZPK               0123456789ABCDEFFEDCBA9876543210
Encrypted         2A3D408A1977DDE9
```

`2A3D408A1977DDE9` is what travels in ISO 8583 Field 52. Format 0 is deterministic: the same PIN, PAN and key always give the same ciphertext. That makes test vectors easy and is also its weakness, since anyone who can see two encrypted blocks for the same PAN under the same key can tell whether the PINs are equal.

## Format 1

No PAN. The fill is random (or a transaction-unique value), so the block changes on every use.

```text
1 4 1234 7A3C91E05B      →  1412347A3C91E05B
│ │  │   └ ten random nibbles
│ │  └ PIN
│ └ PIN length
└ format 1
```

Format 1 is used where the PAN is not known when the PIN is captured. Because nothing ties the block to a card, standards restrict where it may be used and it is normally translated to format 0, 3 or 4 before leaving the acquirer.

## Format 2

The layout used to present a PIN to a chip card for offline verification, in the EMV `VERIFY` command. `F` fill, no PAN XOR:

```text
241234FFFFFFFFFF
```

It never appears in an authorization message. A format 2 block in Field 52 means something has copied the offline PIN path into the online one.

## Format 3

Format 0 with the constant fill replaced by random nibbles, each in the range `A` to `F`. The PAN XOR is the same.

```text
PIN field   341234CAFDBEACFD     (fill CAFDBEACFD chosen at random from A to F)
PAN field   0000111111111111
XOR         341225DBECAFBDEC   ← clear PIN block

Encrypted under the test ZPK:   A206A626D2AC9B94
```

The fill is limited to `A` to `F` so that a decoder can still tell where the PIN ends: PIN digits are `0` to `9`, fill is never a digit. Another run with different fill gives a different clear block and a different ciphertext for the same PIN, which is the point. A test harness therefore cannot compare a format 3 ciphertext with an expected value; it has to decrypt, XOR with the PAN field and compare the PIN.

## Format 4

Format 4 is the AES PIN block. It is 16 bytes, both fields are 16 bytes, and the PAN is mixed in between two encryptions and not by a single XOR before one.

**PIN field**: control nibble `4`, PIN length, PIN digits, `A` fill up to sixteen nibbles, then eight random bytes.

```text
4 4 1234 AAAAAAAAAA 6F1D2C3B4A596877
│ │  │   │          └ 8 random bytes
│ │  │   └ fill, always A
│ │  └ PIN
│ └ PIN length
└ format 4
```

**PAN field**: one nibble giving the PAN length minus 12, the PAN digits including the check digit, then zeros up to 32 nibbles. For a 16-digit PAN the first nibble is `4`:

```text
4 4111111111111111 000000000000000
```

The encipherment has three steps:

```text
PIN field                          441234AAAAAAAAAA6F1D2C3B4A596877
A = AES(key, PIN field)            27AF471FFC043B561DBA5FA56DD4909A
PAN field                          44111111111111111000000000000000
B = A ⊕ PAN field                  63BE560EED152A470DBA5FA56DD4909A
Enciphered block = AES(key, B)     3553FA707534C812709C080ACF3290E6
```

Deciphering reverses it: AES-decrypt, XOR with the PAN field, AES-decrypt again. With a wrong PAN the second decryption gives sixteen bytes of noise, not a recognisable PIN field, so an HSM can reject the block outright; in format 0 a wrong PAN leaves the length and the first two PIN digits intact and alters only the nibbles after them.

Format 4 does not fit the 8-byte Field 52 of ISO 8583:1987, so each network defines where the 16 bytes go.

## Telling the formats apart

| Format | Size | PAN bound | Fill | Clear block for the test values |
|--------|------|-----------|------|---------------------------------|
| 0 | 8 bytes | Yes, XOR | `F` | `041225EEEEEEEEEE` |
| 1 | 8 bytes | No | Random | `1412347A3C91E05B` (fill varies) |
| 2 | 8 bytes | No | `F` | `241234FFFFFFFFFF` |
| 3 | 8 bytes | Yes, XOR | Random `A` to `F` | `341225DBECAFBDEC` (fill varies) |
| 4 | 16 bytes | Yes, between two AES passes | `A`, then 8 random bytes | Not exposed; see above |

For the 8-byte formats, the first nibble of the **clear** block is the format number and the second is the PIN length, in every format, because the PAN field starts with zeros. That gives a quick test after decryption: a first byte of `04` to `0C`, `14` to `1C` or `34` to `3C` is plausible, and anything else means the wrong key or the wrong algorithm was used.

## Where translations go wrong

- **The PAN field uses the wrong twelve digits.** Including the check digit, or taking the leftmost twelve, changes bytes three to eight of a format 0 block. The length nibble still reads correctly, so the block looks fine and the PIN comes out wrong. The test PAN above hides the check-digit mistake, because its last thirteen digits are all `1`; use a PAN with varied digits, such as `4012345678909`, when testing this.
- **ASCII instead of packed digits.** A PIN field beginning `04 31 32 33 34` has the characters `1234` in it and not the digits.
- **Format codes are not universal.** HSM vendors number the formats their own way. On a Thales payShield, ISO format 0 is code `01`, format 1 is `05`, format 3 is `47` and format 4 is `48`.
- **An 8-byte assumption.** Middleware that stores the PIN block in a 16-character column truncates a format 4 block without an error.

The [PIN block calculator](/tools/app/pin-block-calculator) builds and decodes formats 0 to 3 and encrypts them under a TDES key, and the [AES PIN block calculator](/tools/app/pin-block-aes) does the same for format 4. The [complete list of PIN block formats](/blogs/pin-block-formats-complete-list) covers the vendor formats outside ISO 9564.

## Conclusion

Formats 0 and 3 bind the PIN to the PAN by XOR and differ only in the fill. Formats 1 and 2 carry no PAN and are confined to the edges: PIN capture before the PAN is known, and the chip. Format 4 is the AES construction with the PAN folded in between two encryptions. Build the clear block first, check its first byte, and only then encrypt; when a translation fails, the clear block is where the mistake is visible.
