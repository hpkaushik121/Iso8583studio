---
title: "EMV ATR Parser: Reading Answer-to-Reset on Smart Cards"
description: "Decode smart card ATR bytes: TS, T0, T1, historical bytes, and protocol info for EMV and payment testing with ISO8583Studio."
date: "2025-06-01"
updated: "2026-12-17"
tags: [ATR, smart card, EMV, ISO7816, payment testing]
tools: [atr-parser]
category: "EMV Tools"
author: "Sourabh Kaushik"
read_time: "8 min read"
---

The Answer-to-Reset (ATR) is the first thing a contact smart card sends after the reader powers it up and releases reset. It tells the reader which transmission protocols the card supports, how fast it may talk, and what timing to use, and it usually carries a few **historical bytes** that identify the chip or its operating system. For payment engineers the ATR is not the transaction, but misreading it leads to the wrong protocol (T=0 instead of T=1), the wrong bit rate, or hours spent on "communication errors" that are really negotiation failures.

**ISO8583Studio** ([iso8583.studio](https://iso8583.studio)) is a free desktop app for Windows, macOS and Linux, and its [ATR parser](/tools/app/atr-parser) also runs in the browser. This article explains the ATR layout byte by byte and decodes three real-format examples, including one that is invalid and why.

## Why the ATR matters in payment projects

EMV contact transactions run over ISO 7816-3 command/response pairs (APDUs). Before the first SELECT, the reader must:

1. Apply the right voltage and clock.
2. Choose the transmission protocol, T=0 (byte-oriented) or T=1 (block-oriented).
3. Set the bit rate, guard time and waiting times the card can handle.

The ATR carries the parameters for all three. A test harness that logs the ATR as hex without parsing it hides useful information. Contactless cards do not send an ATR at all; PC/SC readers synthesise one for them, so do not draw conclusions from a contactless "ATR".

## The structure

| Byte(s) | Purpose |
|---------|---------|
| **TS** | Initial character: `3B` direct convention, `3F` inverse convention |
| **T0** | High nibble: which of TA1, TB1, TC1, TD1 follow. Low nibble: number of historical bytes (0–15) |
| **TAi, TBi, TCi** | Interface parameters (bit rate, guard time, block sizes, waiting times) |
| **TDi** | High nibble: which of TA(i+1)…TD(i+1) follow. Low nibble: protocol number T |
| **Historical bytes** | Up to 15 bytes chosen by the card or chip maker |
| **TCK** | Check byte, present when any protocol other than T=0 is offered |

The interface bytes form a chain: each TD byte announces the next group. A parser must walk the chain bit by bit; you cannot find the historical bytes by counting from the end.

## TS: the convention

`3B` means direct convention: logic 1 is the high level and the least significant bit is sent first, which is what PC-side tools expect. `3F` means inverse convention, where levels and bit order are reversed. Almost every reader and PC/SC driver converts inverse-convention cards before you see the bytes, so a captured ATR normally starts with `3B` or `3F` and the rest is already readable.

## T0: what follows

Take `T0 = E9`. The high nibble `E` (binary 1110) says TB1, TC1 and TD1 are present and TA1 is not. The low nibble `9` says there are nine historical bytes. Everything that follows is located from these two nibbles and the TD chain.

## TA1: bit rate

TA1 encodes the clock rate conversion factor Fi (high nibble) and the bit rate adjustment factor Di (low nibble). The number of clock cycles per bit (the elementary time unit, etu) is Fi / Di. If TA1 is absent, the default is Fi = 372, Di = 1.

| TA1 | Fi | Di | Clocks per etu | Bit rate at 4 MHz |
|-----|----|----|----------------|-------------------|
| `11` (default) | 372 | 1 | 372 | 10,753 bit/s |
| `13` | 372 | 4 | 93 | 43,011 bit/s |
| `18` | 372 | 12 | 31 | 129,032 bit/s |
| `95` | 512 | 16 | 32 | 125,000 bit/s |
| `96` | 512 | 32 | 16 | 250,000 bit/s |

Values computed from the ISO 7816-3 Fi and Di tables. The reader starts at the default rate and only switches to the faster one after a PPS exchange (or immediately, in specific mode, signalled by TA2). EMV restricts what a payment card may ask for: EMV Book 1 limits TA1 to Fi = 372 with Di of 1, 2 or 4. A card requesting `96` works on a generic PC/SC reader but can be rejected by an EMV-approved terminal.

## TB1, TC1, TD and the T=1 parameters

- **TB1** described programming voltage on old cards. EMV cards send `00` (no Vpp).
- **TC1** is the extra guard time N, in etu, added between characters from reader to card. `00` means none.
- **TD1, TD2** announce protocols and the next interface group.
- **TA3** (for T=1) is the IFSC: the largest information field the card accepts in a block.
- **TB3** (for T=1) holds the block waiting time integer BWI (high nibble) and character waiting time integer CWI (low nibble).

## Historical bytes

If the first historical byte is `80`, the rest are COMPACT-TLV objects: a nibble tag and a nibble length per object. Some chips use other layouts, and many simply put an ASCII name of the chip operating system there. Historical bytes are useful for lab inventory and for spotting that two "identical" test cards run different chip software. They say nothing about the payment application. Use SELECT and the FCI for that.

## TCK: the check byte

When any protocol other than T=0 is announced, the ATR ends with TCK. The XOR of every byte from T0 through TCK must be `00`. A bad TCK means a bad physical read, a convention error or a truncated capture.

## Worked examples

All three were decoded with the same parser logic the ATR tool uses (script kept with our verification notes).

### Example 1: an EMV basic ATR for T=1

```text
3B E9 00 00 81 31 FE 45 4A 43 4F 50 34 31 56 32 32 A7
```

```text
TS   3B   direct convention
T0   E9   TB1, TC1, TD1 present; 9 historical bytes
TB1  00   no Vpp
TC1  00   no extra guard time
TD1  81   TD2 follows; protocol T=1
TD2  31   TA3, TB3 follow; protocol T=1
TA3  FE   IFSC = 254 bytes
TB3  45   BWI = 4, CWI = 5
hist 4A 43 4F 50 34 31 56 32 32   ASCII "JCOP41V22"
TCK  A7   XOR(T0..last historical byte) = A7: valid
```

The interface bytes `00 00 81 31 FE 45` match the shape of the basic T=1 ATR in EMV Book 1. No TA1, so the card runs at the default 372 clocks per bit. The historical bytes are an ASCII chip operating system name. Change the last byte to `A6` and the parser reports a TCK error: the expected value is still `A7`.

### Example 2: a T=0 ATR with COMPACT-TLV historical bytes

```text
3B 6E 00 00 80 31 80 66 B0 84 12 01 6E 01 83 00 90 00
```

```text
TS   3B   direct convention
T0   6E   TB1, TC1 present; 14 historical bytes
TB1  00
TC1  00
hist 80                      category indicator: COMPACT-TLV follows
     31 80                   tag 3, length 1: card service data
     66 B0 84 12 01 6E 01    tag 6, length 6: pre-issuing data
     83 00 90 00             tag 8, length 3: status (life cycle 00, SW 9000)
```

No TD1, so only T=0 is offered and there is no TCK. The `3B 6x 00 00` start matches the EMV basic ATR for T=0.

### Example 3: a truncated capture

```text
3B 6E 00 00 80 31 80 66 B0 84 12 01 6E 82 90 00
```

T0 says 14 historical bytes, but only 12 bytes follow TC1. The ATR is 16 bytes long where the structure requires 18. A parser that splits the bytes by eye might happily report "historical bytes 80 … 90 00" and move on. A structured parser reports a length mismatch, which points to a capture tool that dropped bytes or a log that was copied incompletely.

## Practical parsing workflow

1. Capture the raw ATR in hex from the reader log or PC/SC.
2. Read TS and confirm the convention.
3. Walk T0 and the TD chain, consuming each TA, TB, TC and TD in order.
4. Read exactly K historical bytes.
5. If any protocol other than T=0 appeared, read and check TCK.
6. Confirm that the byte count matches. Extra or missing bytes mean the capture is wrong.
7. Compare TA1 and the protocols with what your terminal actually selected.

## Common mistakes

- **Counting historical bytes from the end.** The TD chain decides where they start. Counting backwards hides truncation and misplaces TCK.
- **Expecting TCK on T=0-only cards.** It is absent when only T=0 is offered. Treating the last historical byte as TCK corrupts the decode.
- **Assuming TA1 means the card is running fast.** TA1 is an offer. The rate changes only after PPS or in specific mode.
- **Using a contactless "ATR".** PC/SC readers build a pseudo-ATR for contactless cards. It does not describe the card's real interface.
- **Identifying the payment application from historical bytes.** They describe the chip, not the AID. Use SELECT and the FCI.

## Using ISO8583Studio alongside ATR analysis

The [ATR parser](/tools/app/atr-parser) decodes TS, T0, every interface byte with its meaning, the historical bytes and the TCK, and tells you whether the ATR is valid for T=0 or T=1. Once the card is talking, the [APDU response tool](/tools/app/apdu-response-query) explains status words and the [EMV data parser](/tools/app/emv-data-parser) decodes the TLV data the card returns. The desktop app also includes an APDU simulator for scripting card exchanges.

## FAQ

### What is the difference between T=0 and T=1?

T=0 sends commands byte by byte with procedure bytes for flow control. T=1 sends blocks with their own addressing and error detection. Many EMV cards support T=0; dual-interface and JavaCard-based cards often offer T=1.

### Why do some ATRs have no TCK?

TCK is only required when the ATR announces a protocol other than T=0. A T=0-only ATR ends with the last historical byte.

### Does the ATR identify the card brand or issuer?

No. It describes the chip's transmission parameters and, in the historical bytes, often the chip or operating system. The payment application is identified by its AID after SELECT.

### What does "3B" at the start mean?

Direct convention. `3F` means inverse convention. Readers usually convert inverse-convention bytes before showing them to you.

## Conclusion

The ATR is a compact specification of how the reader and card will talk at the wire level. Parsing it properly, chain and check byte included, removes a whole class of false leads from EMV debugging.

**Get ISO8583Studio** at [iso8583.studio](https://iso8583.studio), or open the [ATR parser](/tools/app/atr-parser) in your browser.
