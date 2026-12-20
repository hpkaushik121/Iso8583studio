---
title: "ISO 8583 Bitmap Explained: Read Primary and Secondary Bitmaps"
description: "Turn an ISO 8583 hex bitmap into field numbers: primary and secondary bitmaps, bit 1, a full 0200 message decoded bit by bit, and a free bitmap calculator."
date: "2025-02-25"
updated: "2026-12-17"
tags: [bitmap, ISO 8583, data elements, parsing, DE1]
tools: [bitmap-calculator]
category: "ISO8583 Fundamentals"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

The **bitmap** is the part of an **ISO 8583** message that says which fields follow. A parser cannot find a single field without it, and one misread bit does more than lose one field: every field after it is read from the wrong offset, and the result often still looks like plausible data. For where the bitmap sits between the MTI and the fields, see [the ISO 8583 message format guide](/blogs/understanding-iso8583-message-format).

This article explains the primary and secondary bitmaps, decodes a complete `0200` message bit by bit and field by field, and shows what a one-bit error does to the same message.

## What the bitmap is for

ISO 8583 defines up to 128 data elements (192 with a tertiary bitmap), and a given message carries perhaps fifteen of them. Instead of sending every field, the message sends a presence map: one bit per data element, set when that element is in the message. The fields then follow in ascending field-number order with nothing between them, so the bitmap is the only thing that says where each one starts.

## The specification in four lines

- The **primary bitmap** is 64 bits (8 bytes; 16 hex characters in ASCII encodings, 8 raw bytes in binary ones). Bit `n` set means data element `n` is present, for `n` = 1 to 64.
- **Bit 1 set** means a **secondary bitmap** follows: another 64 bits covering data elements 65 to 128.
- Bits are numbered from the most significant bit of the first byte: bit 1 is the top bit of byte 1, bit 8 its bottom bit, bit 9 the top bit of byte 2, and so on.
- The bit-to-field-number mapping is fixed by ISO 8583. What each field *contains* (its format and meaning) is where networks differ.

## A complete 0200, decoded

A card-present purchase of 125.50 USD on a test PAN. The message is shown as text: MTI and fields in ASCII, the bitmap as 16 hex characters.

```text
0200723C448008C08000164111111111111111000000000000012550121709301500012309301512172812541105100635109000123TERM0001MERCHANT0000001840
```

The bitmap is characters 5 to 20, `723C448008C08000`. Byte by byte:

| Byte | Hex | Bits | Bit numbers covered | Fields present |
|------|-----|------|---------------------|----------------|
| 1 | `72` | `0111 0010` | 1 to 8 | 2, 3, 4, 7 |
| 2 | `3C` | `0011 1100` | 9 to 16 | 11, 12, 13, 14 |
| 3 | `44` | `0100 0100` | 17 to 24 | 18, 22 |
| 4 | `80` | `1000 0000` | 25 to 32 | 25 |
| 5 | `08` | `0000 1000` | 33 to 40 | 37 |
| 6 | `C0` | `1100 0000` | 41 to 48 | 41, 42 |
| 7 | `80` | `1000 0000` | 49 to 56 | 49 |
| 8 | `00` | `0000 0000` | 57 to 64 | none |

Bit 1 is clear (the first byte starts with `0`), so there is no secondary bitmap and the first field starts straight after the sixteenth bitmap character. With the field list known, the rest of the message splits cleanly:

| Field | Format | Characters in the message | Meaning |
|---|---|---|---|
| MTI | n 4 | `0200` | Financial transaction request |
| Bitmap | b 64 | `723C448008C08000` | Fields 2, 3, 4, 7, 11, 12, 13, 14, 18, 22, 25, 37, 41, 42, 49 |
| DE 2 | LLVAR n..19 | `16` `4111111111111111` | PAN: length prefix 16, then the 16 digits |
| DE 3 | n 6 | `000000` | Processing code: purchase, default accounts |
| DE 4 | n 12 | `000000012550` | Amount 125.50 (two implied decimals for USD) |
| DE 7 | n 10 | `1217093015` | Transmission date and time, 17 December 09:30:15 |
| DE 11 | n 6 | `000123` | STAN |
| DE 12 | n 6 | `093015` | Local transaction time |
| DE 13 | n 4 | `1217` | Local transaction date |
| DE 14 | n 4 | `2812` | Expiry, December 2028 (`YYMM`) |
| DE 18 | n 4 | `5411` | Merchant category code: grocery stores |
| DE 22 | n 3 | `051` | POS entry mode: chip read, PIN entry capable |
| DE 25 | n 2 | `00` | POS condition code: normal presentment |
| DE 37 | an 12 | `635109000123` | Retrieval reference number |
| DE 41 | ans 8 | `TERM0001` | Terminal ID |
| DE 42 | ans 15 | `MERCHANT0000001` | Card acceptor ID |
| DE 49 | n 3 | `840` | Transaction currency, USD |

The message is 133 characters: 4 for the MTI, 16 for the bitmap and 113 of field data. Only DE 2 carries its own length; every other field here is fixed-length, so its width comes from the specification and its presence from the bitmap. You can paste `723C448008C08000` into the [bitmap calculator](/tools/app/bitmap-calculator) to get the same field list, or tick the fields to get the hex back.

## What one wrong bit does

Change the second bitmap byte from `3C` to `38`. That clears bit 14 and nothing else: the bitmap now says DE 14 is absent, but the four characters `2812` are still in the message. A parser following the bitmap reads on from where DE 13 ended:

| Field | Parser reads | Should have been |
|---|---|---|
| DE 18 | `2812` | `5411` |
| DE 22 | `541` | `051` |
| DE 25 | `10` | `00` |
| DE 37 | `510063510900` | `635109000123` |
| DE 41 | `0123TERM` | `TERM0001` |
| DE 42 | `0001MERCHANT000` | `MERCHANT0000001` |
| DE 49 | `000` | `840` |

Four characters, `1840`, are left over at the end. Every field up to DE 13 is still correct, every value after it is the right type and length, and nothing fails until a host rejects merchant category `2812` or currency `000`. This is why a field that looks wrong should send you back to the bitmap first: the field in question is usually fine and an earlier boundary has moved.

The same thing happens in the other direction when a test message is edited by hand: a field is added to the data and the bitmap is not updated, or the bit is set and the field is not inserted.

## Field 1 and the secondary bitmap

**Field 1 is the secondary bitmap itself.** Bit 1 of the primary bitmap says whether it is present; when it is, the next 64 bits (fields 65 to 128) follow immediately, before DE 2.

Add DE 102, account identification 1, to the message above:

```text
0200F23C448008C080000000000004000000164111111111111111000000000000012550121709301500012309301512172812541105100635109000123TERM0001MERCHANT0000001840101234567890
```

Three things changed:

- The first bitmap byte went from `72` to `F2`: bit 1 is now set.
- Sixteen more characters, `0000000004000000`, sit between the primary bitmap and DE 2. Byte 5 of the secondary bitmap covers bits 97 to 104, and `04` is `0000 0100`, the sixth bit of that byte: bit 102.
- DE 102 is appended after DE 49 as `10` `1234567890`, an LLVAR length and ten characters.

A parser that ignores bit 1 reads `0000000004000000` as the start of DE 2, takes `00` as a PAN length of zero, and is lost from there. When a message has sixteen unexplained characters right after the bitmap, check the top bit of the first byte.

A secondary bitmap is present in every network management message for this reason: DE 70, the network management information code, is above 64, so the first bitmap byte of an `0800` always has its top bit set (`82` when DE 7 is the only other field in the first eight).

## How the bitmap appears on the wire

The same 64 bits take two forms, and a specification picks one:

- **Binary**: 8 raw bytes. In a hex dump of the wire they appear as `72 3C 44 80 08 C0 80 00`.
- **Hex characters**: 16 ASCII characters, `7`, `2`, `3`, `C` and so on. In a hex dump of the wire they appear as `37 32 33 43 …`.

A log line that prints `723C448008C08000` could be either, and the difference decides where DE 2 starts (8 bytes after the MTI, or 16). Check the raw byte count against the specification before trusting a decoded log. Transport framing comes before all of this: a two-byte length prefix or a TPDU header has to be stripped before the MTI.

## Common pitfalls

- **Absent is not empty.** Absent means the bit is clear and the field takes no bytes. A variable-length field can be present with length zero, which the standard allows and most implementation guides forbid.
- **Counting bits from the wrong end.** Bit 1 is the most significant bit of the first byte. Counting from the least significant end turns `72` into fields 2, 5, 6, 7.
- **Forgetting bit 1 is a real bit.** `F2` and `72` differ by one bit and sixteen characters of message.
- **Using the wrong dialect.** The bit-to-field mapping never varies, but field lengths do. A bitmap decoded correctly still gives wrong boundaries if the link packs numeric fields in BCD and the parser expects ASCII.

## Conclusion

The bitmap is a list of flags, read from the most significant bit of the first byte, with bit 1 announcing a second list for fields 65 to 128. Decode it before any field, decode it again when a field looks wrong, and rebuild it whenever a test message gains or loses a field. The [complete list of ISO 8583 data elements](/blogs/iso8583-data-elements-complete-list) gives the format of each field the bitmap can announce.
