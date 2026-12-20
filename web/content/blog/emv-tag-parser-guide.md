---
title: "EMV Tag Parser Guide: BER-TLV, Nested Objects, and Practical Debugging"
description: "Parse EMV TLV data with confidence: BER-TLV structure, constructed vs primitive tags, and how to use ISO8583Studio’s EMV tag parser effectively."
date: "2025-05-15"
updated: "2026-12-17"
tags: [EMV, TLV, BER-TLV, chip-cards]
tools: [emv-data-parser, emv-tag-decoder]
category: "EMV Tools"
author: "Sourabh Kaushik"
read_time: "7 min read"
---

When a chip transaction fails, someone pastes a hex blob into chat and asks what it means. Without a solid **TLV** model you guess. With **BER-TLV** literacy and a good **tag parser** you answer with evidence. **ISO8583Studio** is a free desktop app for Windows, macOS and Linux. Its [EMV data parser](/tools/app/emv-data-parser), [EMV tag decoder](/tools/app/emv-tag-decoder) and [tag dictionary](/tools/app/emv-tag-dictionary) also run in the browser.

This guide explains the BER-TLV encoding rules EMV uses, then parses a complete field 55, a GPO response and a record with long-form lengths byte by byte.

## Why TLV shows up everywhere in EMV

Tag-Length-Value encoding packs typed fields into one byte stream:

- The **tag** identifies the data object (9F02 is the amount, 9F26 the application cryptogram).
- The **length** says how many value bytes follow.
- The **value** is either data or, for a **constructed** tag, more TLV objects.

Card responses (records, GPO, GENERATE AC), the FCI returned by SELECT and ISO 8583 field 55 all use it. EMV follows the BER-TLV rules of ISO/IEC 8825-1, with a few EMV-specific constraints in Book 3 Annex B.

## Reading the tag

The first tag byte carries three pieces of information:

| Bits | Meaning |
|------|---------|
| b8–b7 | Class: `00` universal, `01` application, `10` context-specific, `11` private |
| b6 | `0` primitive, `1` constructed |
| b5–b1 | `11111` means the tag continues in the next byte; anything else is the whole tag number |

In subsequent tag bytes, b8 = 1 means "another byte follows". In EMV, tags are one or two bytes in practice.

| First byte | Binary | Reading |
|------------|--------|---------|
| `9F` | 1001 1111 | Context-specific, primitive, tag continues (9F02, 9F26, 9F37…) |
| `5F` | 0101 1111 | Application, primitive, tag continues (5F2A, 5F24, 5F34…) |
| `BF` | 1011 1111 | Context-specific, constructed, tag continues (BF0C in the FCI) |
| `77` | 0111 0111 | Application, constructed, single byte (response template format 2) |
| `70` | 0111 0000 | Application, constructed, single byte (record template) |
| `82` | 1000 0010 | Context-specific, primitive, single byte (AIP) |

A parser that assumes every tag is one byte reads `9F` as a tag and `26` as a length, and everything after it is wrong.

## Reading the length

- **Short form**: one byte, `00` to `7F`, is the length itself.
- **Long form**: the first byte is `8n`, and the next *n* bytes hold the length. EMV uses `81 xx` for 128–255 bytes and `82 xxxx` for longer values.

Long lengths appear in records that carry RSA certificates. A parser that only handles short lengths works on field 55 and fails on the first certificate record.

## Worked example 1: a complete field 55

This is the chip data from the [end-to-end walkthrough](/end-to-end), with the ARQC computed in the [EMV cryptogram guide](/blogs/emv-cryptogram-validation). The whole field is 84 bytes, so in ISO 8583 it is sent with the length prefix `084`:

```text
9F260810EE8AF59DAE87C39F2701809F100706010A03A000009F37041A2B3C4D
9F36020001950500000480009A032612179C01009F02060000000010005F2A02
0840820239009F1A0208409F0306000000000000
```

Parsed:

| Tag | Length | Value | Name |
|-----|--------|-------|------|
| 9F26 | 08 | `10EE8AF59DAE87C3` | Application cryptogram (ARQC) |
| 9F27 | 01 | `80` | Cryptogram information data: ARQC |
| 9F10 | 07 | `06010A03A00000` | Issuer application data |
| 9F37 | 04 | `1A2B3C4D` | Unpredictable number |
| 9F36 | 02 | `0001` | Application transaction counter |
| 95 | 05 | `0000048000` | Terminal verification results |
| 9A | 03 | `261217` | Transaction date (YYMMDD) |
| 9C | 01 | `00` | Transaction type: purchase |
| 9F02 | 06 | `000000001000` | Amount, authorised: 10.00 |
| 5F2A | 02 | `0840` | Transaction currency: USD |
| 82 | 02 | `3900` | Application interchange profile |
| 9F1A | 02 | `0840` | Terminal country: United States |
| 9F03 | 06 | `000000000000` | Amount, other |

Every object here is primitive, so the structure is flat. The parser does not stop at the tag list, though. Several values are bit fields that need their own decode:

- **TVR `0000048000`**: byte 3 bit 3 (online PIN entered) and byte 4 bit 8 (transaction exceeds floor limit). Decode it in the [TVR decoder](/tools/app/tvr-decoder).
- **AIP `3900`**: DDA, cardholder verification, terminal risk management and CDA supported. Use the [AIP decoder](/tools/app/aip-decoder).
- **IAD `06010A03A00000`**: Visa format, length 06, key index 01, cryptogram version `0A` (CVN 10), CVR `03A00000`.

## Worked example 2: a constructed GPO response

The card's answer to GET PROCESSING OPTIONS, format 2:

```text
77 0E 82 02 3900 94 08 08010100 10010301
```

```text
77  L=0E  (constructed: response message template format 2)
  82  L=02  3900                AIP
  94  L=08  0801010010010301    AFL
```

The AFL is a list of 4-byte entries: SFI (shifted left 3 bits), first record, last record, number of records used for offline data authentication.

```text
08 01 01 00   SFI 1, record 1 to 1, none signed
10 01 03 01   SFI 2, records 1 to 3, the first one signed
```

That is the list of READ RECORD commands the terminal sends next, and the input to [SDA and DDA](/blogs/emv-sda-verification-guide).

## Worked example 3: long-form lengths

A record carrying an issuer public key certificate (176 bytes here):

```text
70 81 B6 8F 01 99 90 81 B0 <176 bytes of certificate>
```

```text
70  L=81B6 -> 182 bytes  (constructed)
  8F  L=01   99           CA public key index
  90  L=81B0 -> 176 bytes issuer public key certificate
```

`81 B6` means "one length byte follows, value B6 = 182". Inside, 3 bytes for 8F plus 3 + 176 for tag 90 add up to 182. Total record size: 185 bytes.

## Worked example 4: a truncated stream

Drop the last three bytes of the field 55 above and parse again. The first twelve objects decode normally, then:

```text
ERROR  tag 9F03 at offset 75 needs 6 bytes, only 3 left
```

A good parser fails loudly and gives the offset. A careless one drops 9F03 silently, and a later ARQC check fails with no obvious reason, because 9F03 is part of the CDOL1 data.

## DOLs: tag lists without values

**Data object lists** (PDOL, CDOL1, CDOL2, DDOL) are lists of tag and length pairs with no values: the card's way of saying "send me these fields, in this order, at these lengths". For example, a CDOL1 of `9F0206 9F0306 9F1A02 9505 5F2A02 9A03 9C01 9F3704` asks for exactly the 29 bytes the terminal puts into GENERATE AC. Parse DOLs with a DOL parser, not a TLV parser: there are no values, so a TLV parser misreads them.

## Common mistakes

- **One-byte tags only.** Breaks on the first 9F or 5F tag.
- **Short lengths only.** Breaks on records with certificates (`81 xx`, `82 xxxx`).
- **Flattening into a map.** Some contexts repeat tags, and the same tag can mean different things in different templates. Keep the tree, or a list of (path, tag, value).
- **Parsing a DOL as TLV.** CDOL1 and PDOL contain no values.
- **Ignoring padding.** EMV allows `00` bytes before, between or after TLV objects (for example where data was erased). A parser should skip them, not treat them as tags.
- **Sharing raw captures.** Mask the PAN (5A), track 2 equivalent data (57) and the cardholder name (5F20) before pasting a trace into a ticket.

## Using the ISO8583Studio parsers

Paste the hex into the [EMV data parser](/tools/app/emv-data-parser): spaces, line breaks and lower case are accepted. It shows the tag tree with names, lengths and values, expands constructed templates, and decodes the TVR, TSI, AIP, IAD and CVR bit fields. The [EMV tag decoder](/tools/app/emv-tag-decoder) explains a single bit-field tag in detail, and the [tag dictionary](/tools/app/emv-tag-dictionary) and the [EMV tag reference](/reference/emv-tags) give format, source and template for each tag.

## FAQ

### What is the difference between a primitive and a constructed tag?

Bit 6 of the first tag byte. If it is set (70, 77, A5, BF0C), the value is a sequence of further TLV objects. If not, the value is data.

### How do I know a tag is two bytes long?

If the low five bits of the first byte are all 1 (`1F`), the tag continues. So any first byte ending in `1F`, `3F`, `5F`, `7F`, `9F`, `BF`, `DF` or `FF` starts a multi-byte tag.

### Why does field 55 have a length like 084?

ISO 8583 usually sends field 55 as a variable-length field with a three-digit length prefix (LLLVAR); some networks use a binary length instead. The prefix belongs to the ISO 8583 message, not to the TLV data.

### Can EMV data contain the same tag twice?

At the same level it should not, but the same tag can appear in different templates, and some proprietary data repeats tags. Do not assume uniqueness across a whole trace.

## Conclusion

EMV TLV parsing is a foundational skill for anyone working on contact or contactless payments. Learn the tag and length rules once, keep the tree rather than a flat map, and make your parser report the offset when data is short. Then hex blobs become evidence.

**Download ISO8583Studio** for free at [iso8583.studio](https://iso8583.studio), or open the [EMV data parser](/tools/app/emv-data-parser) in your browser.
