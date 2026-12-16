---
title: "ISO 8583 Data Elements: Complete List of Fields 1 to 128"
description: "Every ISO 8583 field from DE 1 to DE 128 with its name, format (n, an, ans, b, LLVAR, LLLVAR), length and what it carries, next to the host simulator's default packing."
date: "2026-12-14"
tags: [ISO 8583, data elements, fields, bitmap, reference]
tools: [bitmap-calculator]
category: "ISO8583 Fundamentals"
author: "Sourabh Kaushik"
read_time: "3 min read"
---

An **ISO 8583 data element** (DE, "field" or "bit") is one of the 128 positions a bitmap can announce in an ISO 8583 message, each with a fixed meaning, a format class (numeric, alphanumeric, binary, track) and a length rule (fixed, LLVAR or LLLVAR). The table below lists all 128 as ISO 8583:1987 defines them, next to the format the ISO8583Studio host simulator uses for the same field in its default template, so you can see at a glance where a real-world dialect packs a field differently from the standard.

Formats read the way the standard writes them: `n` numeric, `a` alphabetic, `an` alphanumeric, `ans` alphanumeric plus special characters, `b` binary (bits), `z` track-2 code set, `x+n` an amount with a leading C or D sign. `..19` means a variable field up to 19 characters with a two-digit length prefix (LLVAR); `...999` is three-digit (LLLVAR). A number alone is a fixed length.

## Complete list of ISO 8583 data elements (1 to 128)

| DE | Name | ISO 8583:1987 format | Studio default template | Notes |
|---|---|---|---|---|
| 1 | Bitmap, secondary | `b 64` | fixed BINARY 8 |  |
| 2 | Primary account number (PAN) | `n ..19 (LLVAR)` | LLVAR BCD 20 | Masked in logs; the Luhn check digit is part of it. |
| 3 | Processing code | `n 6` | fixed BCD 6 | Transaction type (2) + account from (2) + account to (2). See the [processing codes guide](/blogs/iso8583-processing-codes-guide). |
| 4 | Amount, transaction | `n 12` | fixed BCD 12 | Minor units, no decimal point; the currency in DE 49 says how many. |
| 5 | Amount, settlement | `n 12` | fixed BCD 13 |  |
| 6 | Amount, cardholder billing | `n 12` | fixed BCD 12 |  |
| 7 | Transmission date and time | `n 10 (MMDDhhmmss)` | fixed BCD 10 | GMT/UTC by convention; DE 12/13 carry local time. |
| 8 | Amount, cardholder billing fee | `n 8` | fixed BCD 8 |  |
| 9 | Conversion rate, settlement | `n 8` | fixed BCD 8 |  |
| 10 | Conversion rate, cardholder billing | `n 8` | fixed BCD 8 |  |
| 11 | System trace audit number (STAN) | `n 6` | fixed BCD 6 | Pairs request and response with DE 7, 32, 41. |
| 12 | Time, local transaction | `n 6 (hhmmss)` | fixed BCD 12 |  |
| 13 | Date, local transaction | `n 4 (MMDD)` | fixed BCD 4 |  |
| 14 | Date, expiration | `n 4 (YYMM)` | fixed BCD 4 | Also inside Track 2 (DE 35) and EMV tag 5F24. |
| 15 | Date, settlement | `n 4 (MMDD)` | fixed BCD 6 |  |
| 16 | Date, conversion | `n 4 (MMDD)` | fixed BCD 4 |  |
| 17 | Date, capture | `n 4 (MMDD)` | fixed BCD 4 |  |
| 18 | Merchant type (merchant category code) | `n 4` | fixed BCD 4 | The MCC. See the [merchant category code list](/blogs/merchant-category-codes-mcc-list). |
| 19 | Acquiring institution country code | `n 3` | fixed BCD 3 |  |
| 20 | PAN extended, country code | `n 3` | fixed BCD 3 |  |
| 21 | Forwarding institution country code | `n 3` | fixed BCD 3 |  |
| 22 | Point of service entry mode | `n 3` | fixed BCD 3 | First two digits: how the PAN was read (02 stripe, 05 chip, 07 contactless); third: PIN entry capability. |
| 23 | Application PAN sequence number | `n 3` | fixed BCD 3 | Mirrors EMV tag 5F34. |
| 24 | Network international identifier (NII) / function code | `n 3` | fixed BCD 3 |  |
| 25 | Point of service condition code | `n 2` | fixed BCD 2 | 00 normal presentment; 51 e-commerce in many dialects. |
| 26 | Point of service capture code | `n 2` | fixed BCD 2 |  |
| 27 | Authorizing identification response length | `n 1` | fixed BCD 1 |  |
| 28 | Amount, transaction fee | `x+n 8` | fixed BCD 8 |  |
| 29 | Amount, settlement fee | `x+n 8` | fixed BCD 8 |  |
| 30 | Amount, transaction processing fee | `x+n 8` | fixed BCD 8 |  |
| 31 | Amount, settlement processing fee | `x+n 8` | fixed BINARY 13 |  |
| 32 | Acquiring institution identification code | `n ..11 (LLVAR)` | LLVAR BCD 11 |  |
| 33 | Forwarding institution identification code | `n ..11 (LLVAR)` | LLVAR BCD 11 |  |
| 34 | Primary account number, extended | `ns ..28 (LLVAR)` | LLVAR BCD 28 |  |
| 35 | Track 2 data | `z ..37 (LLVAR)` | LLVAR BCD 37 | Decode it with the [Track 2 codec](/tools/app/track2-codec); the EMV copy is tag 57. |
| 36 | Track 3 data | `n ...104 (LLLVAR)` | LLLVAR BCD 104 |  |
| 37 | Retrieval reference number (RRN) | `an 12` | fixed BCD 12 | Twelve characters an acquirer invents; your audit trail across reversals. |
| 38 | Authorization identification response (approval code) | `an 6` | fixed AN 6 | Six characters from the issuer on approval. |
| 39 | Response code | `an 2` | fixed AN 2 | See the [response code reference](/blogs/iso8583-response-codes-reference). |
| 40 | Service restriction code | `an 3` | LLLVAR BINARY None |  |
| 41 | Card acceptor terminal identification (TID) | `ans 8` | fixed AN 8 | Terminal ID, left-justified and space-padded. |
| 42 | Card acceptor identification code (MID) | `ans 15` | fixed AN 15 | Merchant ID. |
| 43 | Card acceptor name/location | `ans 40` | fixed AN 40 |  |
| 44 | Additional response data | `an ..25 (LLVAR)` | LLVAR BCD 99 |  |
| 45 | Track 1 data | `an ..76 (LLVAR)` | LLVAR BCD 99 |  |
| 46 | Additional data, ISO | `an ...999 (LLLVAR)` | LLLVAR AN 255 |  |
| 47 | Additional data, national | `an ...999 (LLLVAR)` | LLLVAR AN None |  |
| 48 | Additional data, private | `an ...999 (LLLVAR)` | LLLVAR BINARY 999 |  |
| 49 | Currency code, transaction | `a or n 3` | fixed BCD 3 | ISO 4217 numeric. See the [currency code list](/blogs/iso4217-currency-codes-iso8583). |
| 50 | Currency code, settlement | `a or n 3` | — |  |
| 51 | Currency code, cardholder billing | `a or n 3` | — |  |
| 52 | Personal identification number (PIN) data | `b 64` | fixed BINARY 8 | Encrypted PIN block; build one with the [PIN block calculator](/tools/app/pin-block-calculator). |
| 53 | Security related control information | `n 16` | LLVAR BINARY 16 | Key management: in many dialects the KSN for DUKPT or the key index. |
| 54 | Additional amounts | `an ...120 (LLLVAR)` | LLLVAR AN None |  |
| 55 | ICC data (EMV, BER-TLV) | `ans ...999 (LLLVAR)` | LLLVAR BINARY 999 | Field 55: parse it with the [EMV data parser](/tools/app/emv-data-parser). |
| 56 | Reserved, ISO | `ans ...999 (LLLVAR)` | LLLVAR AN 255 |  |
| 57 | Reserved, national | `ans ...999 (LLLVAR)` | LLLVAR BCD None |  |
| 58 | Reserved, national | `ans ...999 (LLLVAR)` | — |  |
| 59 | Reserved, national | `ans ...999 (LLLVAR)` | — |  |
| 60 | Reserved, national | `ans ...999 (LLLVAR)` | LLLVAR BCD None |  |
| 61 | Reserved, private | `ans ...999 (LLLVAR)` | LLLVAR BCD None |  |
| 62 | Reserved, private | `ans ...999 (LLLVAR)` | LLLVAR BCD None |  |
| 63 | Reserved, private | `ans ...999 (LLLVAR)` | LLLVAR BCD None |  |
| 64 | Message authentication code (MAC) | `b 64` | fixed BINARY 8 | MAC over DE 1-63; compute it with the [ANSI X9.19 MAC calculator](/tools/app/ansi-x9-9-x9-19-mac). |
| 65 | Bitmap, extended (tertiary) indicator | `b 1` | — |  |
| 66 | Settlement code | `n 1` | — |  |
| 67 | Extended payment code | `n 2` | — |  |
| 68 | Receiving institution country code | `n 3` | — |  |
| 69 | Settlement institution country code | `n 3` | — |  |
| 70 | Network management information code | `n 3` | fixed BCD 3 | 001 sign-on, 002 sign-off, 101 key change, 301 echo test (common values). |
| 71 | Message number | `n 4` | — |  |
| 72 | Message number, last | `n 4` | — |  |
| 73 | Date, action | `n 6 (YYMMDD)` | — |  |
| 74 | Credits, number | `n 10` | — |  |
| 75 | Credits, reversal number | `n 10` | — |  |
| 76 | Debits, number | `n 10` | — |  |
| 77 | Debits, reversal number | `n 10` | — |  |
| 78 | Transfer, number | `n 10` | — |  |
| 79 | Transfer, reversal number | `n 10` | — |  |
| 80 | Inquiries, number | `n 10` | — |  |
| 81 | Authorizations, number | `n 10` | — |  |
| 82 | Credits, processing fee amount | `n 12` | — |  |
| 83 | Credits, transaction fee amount | `n 12` | — |  |
| 84 | Debits, processing fee amount | `n 12` | — |  |
| 85 | Debits, transaction fee amount | `n 12` | — |  |
| 86 | Credits, amount | `n 16` | — |  |
| 87 | Credits, reversal amount | `n 16` | — |  |
| 88 | Debits, amount | `n 16` | — |  |
| 89 | Debits, reversal amount | `n 16` | — |  |
| 90 | Original data elements | `n 42` | fixed BCD 42 | MTI + STAN + date/time + acquirer + forwarder of the original, for reversals. |
| 91 | File update code | `an 1` | — |  |
| 92 | File security code | `an 2` | — |  |
| 93 | Response indicator | `an 5` | — |  |
| 94 | Service indicator | `an 7` | — |  |
| 95 | Replacement amounts | `an 42` | — | Actual amounts for partial reversals. |
| 96 | Message security code | `b 64` | — |  |
| 97 | Amount, net settlement | `x+n 16` | — |  |
| 98 | Payee | `ans 25` | — |  |
| 99 | Settlement institution identification code | `n ..11 (LLVAR)` | — |  |
| 100 | Receiving institution identification code | `n ..11 (LLVAR)` | — |  |
| 101 | File name | `ans ..17 (LLVAR)` | — |  |
| 102 | Account identification 1 | `ans ..28 (LLVAR)` | LLVAR BCD 28 |  |
| 103 | Account identification 2 | `ans ..28 (LLVAR)` | LLVAR BCD 28 |  |
| 104 | Transaction description | `ans ...100 (LLLVAR)` | — |  |
| 105 | Reserved for ISO use | `ans ...999 (LLLVAR)` | LLLVAR BCD 999 |  |
| 106 | Reserved for ISO use | `ans ...999 (LLLVAR)` | — |  |
| 107 | Reserved for ISO use | `ans ...999 (LLLVAR)` | — |  |
| 108 | Reserved for ISO use | `ans ...999 (LLLVAR)` | — |  |
| 109 | Reserved for ISO use | `ans ...999 (LLLVAR)` | — |  |
| 110 | Reserved for ISO use | `ans ...999 (LLLVAR)` | — |  |
| 111 | Reserved for ISO use | `ans ...999 (LLLVAR)` | — |  |
| 112 | Reserved for national use | `ans ...999 (LLLVAR)` | — |  |
| 113 | Reserved for national use | `ans ...999 (LLLVAR)` | — |  |
| 114 | Reserved for national use | `ans ...999 (LLLVAR)` | — |  |
| 115 | Reserved for national use | `ans ...999 (LLLVAR)` | — |  |
| 116 | Reserved for national use | `ans ...999 (LLLVAR)` | — |  |
| 117 | Reserved for national use | `ans ...999 (LLLVAR)` | — |  |
| 118 | Reserved for national use | `ans ...999 (LLLVAR)` | — |  |
| 119 | Reserved for national use | `ans ...999 (LLLVAR)` | — |  |
| 120 | Reserved for private use | `ans ...999 (LLLVAR)` | LLLVAR BCD 999 |  |
| 121 | Reserved for private use | `ans ...999 (LLLVAR)` | — |  |
| 122 | Reserved for private use | `ans ...999 (LLLVAR)` | — |  |
| 123 | Reserved for private use | `ans ...999 (LLLVAR)` | — |  |
| 124 | Reserved for private use | `ans ...999 (LLLVAR)` | — |  |
| 125 | Reserved for private use | `ans ...999 (LLLVAR)` | — |  |
| 126 | Reserved for private use | `ans ...999 (LLLVAR)` | — |  |
| 127 | Reserved for private use | `ans ...999 (LLLVAR)` | — |  |
| 128 | Message authentication code (MAC) | `b 64` | — | MAC over DE 1-127 when a secondary bitmap is present. |

## Reading the table against a real host

Three things change between the standard and any live interface:

- **Encoding.** The standard says what a field contains, not how the bytes are packed. The Studio template column shows one common packing: BCD for numerics (two digits per byte), ASCII for text, BINARY for bitmaps and MACs. Your host specification decides; the [BCD converter](/tools/app/bcd-converter) and [character encoder](/tools/app/character-encoder) move between them.
- **Length.** Many hosts shorten or lengthen a field (DE 2 at 20 rather than 19 here, so odd PANs pack cleanly). Treat the standard length as a ceiling, not a promise.
- **Reserved ranges.** DE 56 to 63 and 105 to 127 are where every scheme and processor puts its own data. Mastercard, Visa and the national switches each publish their own layout for them; nothing here is portable.

## How to use this with the tools

- **Which fields are in a message?** Paste the bitmap into the [ISO 8583 bitmap calculator](/tools/app/bitmap-calculator): it lists the DEs present, and bit 1 tells you whether fields 65 to 128 follow.
- **Decode a captured message.** The [host simulator](/simulator/host) parses a message against its template and shows every field named, so a wrong length or packing stands out as a shifted field.
- **Build a test message.** Define the template once (field, format, length), then script the 0200 and the 0210 the host should answer with; the simulator takes care of bitmap, lengths and the MAC in DE 64 or 128.

## Frequently asked questions

### How many fields does an ISO 8583 message have?

Up to 128 in the 1987 and 1993 editions (192 in 2003 with a tertiary bitmap, which almost no network uses). A message carries only the fields its bitmap marks present; a typical authorization request has 15 to 25.

### What is the difference between LLVAR and LLLVAR?

The length prefix. LLVAR fields start with two digits giving the length that follows (up to 99); LLLVAR fields start with three (up to 999). Fixed fields have no prefix. Whether the prefix is ASCII digits or packed BCD is a dialect choice.

### Which field holds the EMV chip data?

DE 55, as BER-TLV. Tags such as 9F26 (cryptogram), 9F27 (CID), 9F10 (issuer application data) and 95 (TVR) sit inside it; the [complete list of EMV tags](/blogs/emv-tags-complete-list) names them all.

### Where is the merchant category code?

DE 18, four digits, from the [MCC list](/blogs/merchant-category-codes-mcc-list). DE 43 carries the merchant name and location as text.

### Why does my parser shift every field after a certain point?

One field's length or packing disagrees with the host. The first field that reads as garbage is usually one after the real culprit: the previous field consumed too many or too few bytes. Check that field's LLVAR prefix format and BCD padding first.

Related: [understanding the ISO 8583 message format](/blogs/understanding-iso8583-message-format), [field types and formats](/blogs/iso8583-field-types-and-formats), [bitmaps explained](/blogs/iso8583-bitmap-explained), [message type indicators](/blogs/iso8583-message-type-indicators).
