---
title: "Understanding the ISO 8583 Message Format: Structure, Fields, and Real-World Variants"
description: "Learn ISO 8583 message anatomy: MTI, bitmaps, fixed and variable fields, and how implementations differ—plus how ISO8583Studio helps you inspect bytes."
date: "2025-02-20"
updated: "2026-12-17"
tags: [ISO 8583, message format, bitmap, payment messaging, standards]
tools: [bitmap-calculator]
category: "ISO8583 Fundamentals"
author: "Sourabh Kaushik"
read_time: "9 min read"
---

ISO 8583 defines a framework for card transaction messages, not one fixed wire format. Every network and processor picks a version, an encoding (ASCII, packed BCD, EBCDIC or binary) and its own meaning for the private fields. Two systems can both "speak ISO 8583" and still fail to talk to each other until those choices match.

This post takes one authorization request and its response apart byte by byte. Once you can read this pair by hand, most trace problems become bounded: a wrong length prefix, a bitmap bit that does not match the fields, or an encoding mismatch.

## The four parts of every message

An ISO 8583 message is, in order:

1. **MTI** (message type indicator), four digits that say what the message is.
2. **Bitmap**, 64 bits that say which data elements follow. A second 64-bit bitmap follows when bit 1 is set.
3. **Data elements** (fields) in ascending field number, each either fixed length or prefixed with its length.
4. Around the message, a **transport header** added by the network layer: usually a 2-byte or 4-byte length, sometimes a TPDU. The header is not part of ISO 8583 itself, but nothing works without it.

### MTI digits

| Digit | Meaning | Example `0200` |
|---|---|---|
| 1 | Version | `0` = ISO 8583:1987 |
| 2 | Class | `2` = financial |
| 3 | Function | `0` = request (`1` = response, `2` = advice, `3` = advice response) |
| 4 | Origin | `0` = acquirer |

So `0100` is an authorization request, `0110` its response, `0200` a financial request (purchase), `0210` its response, `0420` a reversal advice and `0800` a network management request. The response MTI is the request MTI plus 10. See the [message type indicator guide](/blogs/iso8583-message-type-indicators) for the full list.

## Worked example: a 0200 purchase and its 0210

The dialect here is a common one: ASCII MTI, **binary** bitmap, ASCII field data, and ASCII length prefixes (two digits for LLVAR, three for LLLVAR). The values are test values: PAN 4761739001010119, amount 25.00 USD, terminal `TERM0001`.

### The request on the wire (125 bytes)

```text
30 32 30 30 F2 3C 04 80 00 C0 80 00 00 00 00 00 10 00 00 00 31 36 34 37 36 31 37 33 39 30 30 31
30 31 30 31 31 39 30 30 30 30 30 30 30 30 30 30 30 30 30 30 32 35 30 30 31 32 31 37 31 30 33 30
31 35 30 30 30 31 32 33 31 30 33 30 31 35 31 32 31 37 32 39 31 32 30 31 32 30 30 54 45 52 4D 30
30 30 31 4D 45 52 43 48 41 4E 54 30 30 30 30 30 30 31 38 34 30 30 36 31 32 33 34 35 36
```

**MTI.** `30 32 30 30` is ASCII `0200`.

**Primary bitmap.** The next 8 bytes are `F2 3C 04 80 00 C0 80 00`. Read each byte as 8 bits, most significant bit first. Byte 1 holds bits 1 to 8, byte 2 holds bits 9 to 16, and so on.

| Byte | Hex | Binary | Bits set |
|---|---|---|---|
| 1 | F2 | 1111 0010 | 1, 2, 3, 4, 7 |
| 2 | 3C | 0011 1100 | 11, 12, 13, 14 |
| 3 | 04 | 0000 0100 | 22 |
| 4 | 80 | 1000 0000 | 25 |
| 5 | 00 | 0000 0000 | none |
| 6 | C0 | 1100 0000 | 41, 42 |
| 7 | 80 | 1000 0000 | 49 |
| 8 | 00 | 0000 0000 | none |

**Secondary bitmap.** Bit 1 is set, so 8 more bitmap bytes follow: `00 00 00 00 10 00 00 00`. Byte 13 of the combined bitmap (the 5th byte here) is `10` = `0001 0000`, which is bit 4 of that byte: field 96 + 4 = **field 100**.

**Data elements.** With the bitmap known, the parser walks the fields in order:

| Field | Name | Format | Bytes on the wire | Value |
|---|---|---|---|---|
| 2 | PAN | LLVAR n..19 | `31 36` + 16 bytes | prefix `16`, `4761739001010119` |
| 3 | Processing code | n6 | `30 30 30 30 30 30` | `000000` (purchase, default accounts) |
| 4 | Amount | n12 | `30 30 30 30 30 30 30 30 32 35 30 30` | `000000002500` = 25.00 |
| 7 | Transmission date/time | n10 | `31 32 31 37 31 30 33 30 31 35` | `1217103015` (MMDDhhmmss) |
| 11 | STAN | n6 | `30 30 30 31 32 33` | `000123` |
| 12 | Local time | n6 | `31 30 33 30 31 35` | `103015` |
| 13 | Local date | n4 | `31 32 31 37` | `1217` |
| 14 | Expiry | n4 | `32 39 31 32` | `2912` (YYMM) |
| 22 | POS entry mode | n3 | `30 31 32` | `012` (manual key entry) |
| 25 | POS condition code | n2 | `30 30` | `00` (normal) |
| 41 | Terminal ID | ans8 | `54 45 52 4D 30 30 30 31` | `TERM0001` |
| 42 | Merchant ID | ans15 | `4D 45 52 43 ... 30 31` | `MERCHANT0000001` |
| 49 | Currency | n3 | `38 34 30` | `840` (USD) |
| 100 | Receiving institution ID | LLVAR n..11 | `30 36` + 6 bytes | prefix `06`, `123456` |

Count it: 4 (MTI) + 16 (two bitmaps) + 105 (fields) = 125 bytes. Over TCP the sender adds a length header: `00 7D` as a 2-byte binary length, or `30 31 32 35` (ASCII `0125`) as a 4-byte ASCII length.

### The response (120 bytes)

```text
30 32 31 30 72 38 00 00 0E C0 80 00 31 36 34 37 36 31 37 33 39 30 30 31 30 31 30 31 31 39 30 30
30 30 30 30 30 30 30 30 30 30 30 30 32 35 30 30 31 32 31 37 31 30 33 30 31 35 30 30 30 31 32 33
31 30 33 30 31 35 31 32 31 37 34 33 35 31 31 30 30 30 30 31 32 33 41 31 42 32 43 33 30 30 54 45
52 4D 30 30 30 31 4D 45 52 43 48 41 4E 54 30 30 30 30 30 30 31 38 34 30
```

- MTI `30 32 31 30` = `0210`.
- Bitmap `72 38 00 00 0E C0 80 00`. Byte 1 is `72` = `0111 0010`: bit 1 is **off**, so there is no secondary bitmap, and bits 2, 3, 4 and 7 are on. Byte 2 `38` gives 11, 12, 13. Byte 5 `0E` = `0000 1110` gives 37, 38, 39. Bytes 6 and 7 give 41, 42 and 49.
- The host echoes 2, 3, 4, 7, 11, 12, 13, 41, 42 and 49 so the terminal can match the response to its request, and adds three fields: **37** RRN `435110000123`, **38** authorization code `A1B2C3`, **39** response code `00` (approved).

Paste either bitmap into the [Bitmap Calculator](/tools/app/bitmap-calculator) to check the bit list. It runs in your browser and nothing you type leaves the page.

## Fixed and variable length fields

Fixed fields always take the same number of characters or bytes. Numeric fixed fields are left-padded with zeros (`000000002500`). Alphanumeric fields are usually right-padded with spaces.

Variable fields carry a length prefix:

- **LLVAR**: two length digits, maximum 99. Field 2 above: `16` then 16 digits.
- **LLLVAR**: three length digits, maximum 999. Typical for field 55 (EMV data) and private fields 60 to 63.

The prefix counts characters for ASCII fields, digits for BCD fields, and bytes for binary fields. Which one applies is a dialect rule, and getting it wrong is the classic way to misparse a message. For the encoding details see [ISO 8583 field types and formats](/blogs/iso8583-field-types-and-formats).

## Where real implementations differ

The same 0200 above can look completely different on another network:

- **Packed BCD** numeric fields: field 4 becomes 6 bytes (`00 00 00 00 25 00`) instead of 12.
- **EBCDIC** text: `TERM0001` becomes `E3 C5 D9 D4 F0 F0 F0 F1`.
- **Hex-ASCII bitmap**: 16 printable characters (`F23C048000C08000`) instead of 8 raw bytes.
- **TPDU** in front of the MTI, common on POS links: 5 bytes such as `60 00 01 00 00`.
- **Private fields** (48, 60 to 63, 120 to 127) holding TLV, fixed sub-fields or network-specific structures.

None of this is visible in a pretty-printed log. It is visible in the raw hex, which is why you should always keep the hex.

## Common mistakes

- **Reading the bitmap least significant bit first.** Bit 1 is the top bit of byte 1 (`0x80`). Reading it the other way gives a plausible but wrong field list.
- **Forgetting the secondary bitmap.** If bit 1 is set and your parser skips the next 8 bytes, field 2's length prefix is read from bitmap bytes and everything after it is garbage.
- **Counting the length header in the message length.** A 2-byte header of `00 7D` means 125 bytes *follow*; the header itself is not included in most dialects.
- **Treating the MTI as a number.** `0200` and `200` are different on the wire. Keep it as four characters.
- **Setting a bitmap bit without sending the field** (or the reverse). The receiver cannot detect the error directly; it just misreads every field after that point.
- **Assuming field meanings are global.** Field 48 or 63 means something different on every network. Check the specification for your link.

## Try it against a simulator

To see these bytes produced and consumed by a real peer, run the [Host Simulator](/simulator/host) in ISO8583Studio. It listens on a TCP port, parses incoming requests with a field template you can edit, and answers with response rules you define. Its log shows each message both as raw hex and as a parsed field list, which is the fastest way to confirm that your client builds what you think it builds. The app is free for Windows, macOS and Linux from [the download page](/download).

## FAQ

### How do I know whether a message has a secondary bitmap?

Look at the first bit of the primary bitmap. If the first bitmap byte is `0x80` or higher (in binary form) or the first hex-ASCII character is `8` to `F`, bit 1 is set and a second 64-bit bitmap follows, covering fields 65 to 128.

### Why does the response MTI end in 10 more than the request?

The third digit is the message function: `0` for request, `1` for response. Adding 10 to `0200` turns the function digit from 0 to 1, giving `0210`. The same rule gives `0110` for `0100` and `0810` for `0800`.

### Is field 1 a real data element?

Field 1 is the secondary bitmap. Its presence is signalled by bit 1 of the primary bitmap, and its "value" is the 8 bytes (or 16 hex characters) that follow the primary bitmap.

### What is the maximum size of an ISO 8583 message?

The standard does not set one. In practice the transport header limits it: a 2-byte binary length allows up to 65,535 bytes, a 4-byte ASCII length up to 9,999. Individual fields are limited by their prefix: 99 for LLVAR, 999 for LLLVAR.

### Which ISO 8583 version should I implement?

The one your network specifies. Most card networks and processors still use variants of the 1987 version (MTI starting with `0`); the 1993 and 2003 versions start with `1` and `2` and are less common.
