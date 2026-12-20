---
title: "How to Parse ISO 8583 Messages with ISO8583Studio: A Step-by-Step Tutorial"
description: "Step-by-step: parse ISO 8583 messages in ISO8583Studio—MTI, bitmaps, fields, EMV checks, and exporting results for QA and certification evidence."
date: "2025-03-20"
updated: "2026-12-17"
tags: [ISO 8583 parser, tutorial, ISO8583Studio, debugging, DE55]
tools: [bitmap-calculator]
category: "ISO8583 Fundamentals"
author: "Sourabh Kaushik"
read_time: "7 min read"
---

One wrong length prefix turns an ISO 8583 message into plausible nonsense: every field after it is shifted, and field 39 shows a "response code" that is really two bytes of the terminal ID. This tutorial parses a real capture twice, first by hand so you know what the parser is doing, then in ISO8583Studio's Host Simulator, which parses pasted hex live against an editable field template. If the layout itself is new to you, start with [the ISO 8583 message format guide](/blogs/understanding-iso8583-message-format).

## What you need

- The raw message as hex, exactly as it went over the wire, including the length header.
- The field definitions for your link: type, length type and maximum length for each field. If you have no specification, start from the Host Simulator's default template and adjust it until the message parses cleanly.

Hex from logs often has spaces, line breaks or offsets. The parser in ISO8583Studio drops any character that is not 0-9 or A-F, so spaced hex pastes fine, but strip timestamps and ASCII side columns first: the letters `A` to `F` inside them are valid hex and will be read as data.

## The capture

This is a 0200 purchase from a POS terminal in a packed-BCD dialect with a TPDU, which is also the layout of the Host Simulator's default template (76 bytes):

```text
00 74 60 00 01 00 00 02 00 30 20 05 80 20 C0 00 00 00 00 00 00 00 00 00 25 00 00 01 23 00 21 00
01 00 36 47 61 73 90 01 01 01 19 D2 91 22 01 10 00 00 00 00 00 54 45 52 4D 30 30 30 31 4D 45 52
43 48 41 4E 54 30 30 30 30 30 30 31
```

## Step 1: Strip the length header

The first two bytes, `00 74`, are the length of what follows. In this dialect it is BCD-style: `00 74` means 74 bytes, and 2 + 74 = 76 matches the capture. If the same link used a binary big-endian header the bytes would be `00 4A`. If the count does not match, you have a truncated capture or two messages run together. Fix that before going further.

## Step 2: Read the TPDU

POS protocols often put a 5-byte TPDU before the MTI: `60 00 01 00 00`.

- `60`: TPDU ID (transaction).
- `00 01`: destination address, the NII the terminal is calling (001).
- `00 00`: originator address.

Host-to-host links usually have no TPDU. If your parser expects one and the message has none, the MTI is read from bitmap bytes.

## Step 3: Read the MTI

`02 00` in packed BCD is `0200`: version 1987, financial, request, from the acquirer side. An ASCII dialect would send `30 32 30 30` instead.

## Step 4: Decode the bitmap

The next 8 bytes are the primary bitmap: `30 20 05 80 20 C0 00 00`.

| Byte | Hex | Binary | Fields |
|---|---|---|---|
| 1 | 30 | 0011 0000 | 3, 4 |
| 2 | 20 | 0010 0000 | 11 |
| 3 | 05 | 0000 0101 | 22, 24 |
| 4 | 80 | 1000 0000 | 25 |
| 5 | 20 | 0010 0000 | 35 |
| 6 | C0 | 1100 0000 | 41, 42 |
| 7 | 00 | 0000 0000 | none |
| 8 | 00 | 0000 0000 | none |

Bit 1 (the top bit of byte 1) is off, so there is no secondary bitmap. You can check the list with the [Bitmap Calculator](/tools/app/bitmap-calculator) in the browser.

## Step 5: Walk the fields

| Field | Definition | Bytes | Value |
|---|---|---|---|
| 3 | n 6, BCD | `00 00 00` | `000000` purchase |
| 4 | n 12, BCD | `00 00 00 00 25 00` | 25.00 |
| 11 | n 6, BCD | `00 01 23` | STAN `000123` |
| 22 | n 3, BCD | `00 21` | `021` (magnetic stripe read, terminal can accept a PIN) |
| 24 | n 3, BCD | `00 01` | NII `001` |
| 25 | n 2, BCD | `00` | `00` normal |
| 35 | LLVAR z..37, BCD | `36` + 18 bytes | 36 digits: `4761739001010119D2912201100000000000` |
| 41 | ans 8 | `54 45 52 4D 30 30 30 31` | `TERM0001` |
| 42 | ans 15 | `4D 45 52 43 48 41 4E 54 30 30 30 30 30 30 31` | `MERCHANT0000001` |

Field 35 is the one to watch. Its prefix `36` is one packed byte meaning 36 **digits**, which occupy 18 bytes. The `D` nibble is the track 2 separator; after it come expiry `2912`, service code `201` and discretionary data.

The last byte of field 42 is the last byte of the message. If your walk ends early or runs past the end, one of the definitions is wrong.

## Step 6: Parse it in ISO8583Studio

1. Open the **Host Simulator** and create or open a configuration. On the **Transmission Settings** page, set **Incoming Message Length** to match your header: `BCD` for this capture, `HEX_HL` for a 2-byte binary big-endian header, `HEX_LH` for little-endian, `STRING_4` for 4 ASCII digits, `NONE` for no header.
2. Open the **Unsolicited Message** tab. Despite its name it is a message analyser. The toggle at the top selects the **Source** (incoming) or **Destination** template.
3. Paste the hex into **Raw ISO8583 Message (Hex)**. Parsing runs as you type. The header shows the MTI, the TPDU and the field count. The **Bitmap Analysis** card shows which of the 64 bits are set.
4. Click a field to see its type, length type and value. Field 22 gets a POS entry mode breakdown, field 25 a condition code breakdown, field 35 a track 2 split (PAN, expiry, service code), and field 55 an EMV tag list.

If the message does not parse, adjust the template rather than the hex: open the **ISO8583 Template** tab and fix the field's **Bit Type** (`BCD`, `BINARY`, `AN`, `ANS`), **Bit Length** (`FIXED`, `LLVAR`, `LLLVAR`) or **Max Length**. For an ASCII dialect, tick **Iso8583 use Ascii** (ASCII MTI and length prefixes). For a link without a TPDU, tick **Don't use TPDU Header**.

## Step 7: Go deeper on DE 55 and MACs

Field 55 is TLV. Copy its value into the [EMV Data Parser](/tools/app/emv-data-parser) to list tags such as 9F26 (cryptogram), 9F36 (ATC) and 95 (TVR), then decode the TVR with the [TVR Decoder](/tools/app/tvr-decoder).

If the message carries a MAC in field 64 or 128, recompute it over the exact bytes your specification names, using the [ISO/IEC 9797-1 MAC](/tools/app/iso-9797-1-mac) or [Retail MAC](/tools/app/retail-mac) calculator with a test key. The most common MAC failure is computing over the parsed values instead of the wire bytes.

## Step 8: Keep the evidence

For a defect report or certification query, keep:

- The raw hex including the length header.
- The parsed field table.
- The template settings you parsed it with: length header type, TPDU on or off, ASCII or BCD prefixes.
- For MAC questions, the MAC input bytes and the test key's check value, never the key itself.

## Common mistakes

- **Pasting without the length header** when the template expects one, or with it when the length type is `NONE`. The parser skips a fixed number of header bytes (2 for `BCD`, `HEX_HL` and `HEX_LH`, 4 for `STRING_4`), so the MTI lands in the wrong place.
- **Leaving the TPDU setting wrong.** Five bytes off and the bitmap is read from field data.
- **Trusting a parse that "worked".** A parser will often produce values even when misaligned. Check that the last field ends exactly at the last byte.
- **Fixing hex instead of definitions.** If a field will not parse, its definition is wrong for this link. Change the template and keep the capture untouched.
- **Mixing up Source and Destination templates** in proxy setups. The two can differ.

## FAQ

### Does the parser need the length header in the pasted hex?

Yes, when the incoming length type is anything other than `NONE`. The parser skips the header bytes before reading the TPDU or MTI. Set the length type to `NONE` if you want to paste just the ISO payload.

### Can I parse messages with a secondary bitmap?

Yes. When bit 1 is set, fields 65 to 128 are read using the same template. Make sure the fields you expect above 64 are defined in it.

### Why does field 35 show a `D` in the middle?

In BCD dialects the track 2 separator is the nibble `D`, because `=` cannot be packed into BCD. ASCII dialects send `=` (`3D`) instead.

### Can I parse a message without running the simulator?

Yes. The Unsolicited Message tab parses against the saved template without starting the listener.

### Is there a browser version of the parser?

The full message parser is in the desktop app. The browser tools at [/tools/app](/tools/app) cover the pieces: bitmap, BCD, track 2, EMV data and MAC calculators.
