---
title: "APDU Simulator: Smart Card Commands for EMV Testing"
description: "Understand APDU structure and core EMV commands—SELECT, READ RECORD, GET PROCESSING OPTIONS—and test them with ISO8583Studio."
date: "2025-06-05"
updated: "2026-12-17"
tags: [APDU, EMV, smart card, ISO7816, payment testing]
tools: [apdu-response-query]
category: "EMV Tools"
author: "Sourabh Kaushik"
read_time: "9 min read"
---

A chip card transaction is a short conversation of command and response APDUs between terminal and card. This post decodes one complete exchange, from selecting the payment application to reading the card's records, byte by byte, using the built-in **Visa Credit (Test)** profile of ISO8583Studio's [APDU Simulator](/simulator/apdu). Every response below is what the simulator returns for that profile, so you can reproduce it.

## APDU structure in one table

A command APDU (ISO/IEC 7816-4, short form):

| Byte(s) | Name | Meaning |
|---|---|---|
| 1 | CLA | Class. `00` for ISO commands, `80` for EMV proprietary ones (GPO, GET DATA, GENERATE AC) |
| 2 | INS | Instruction: `A4` SELECT, `A8` GET PROCESSING OPTIONS, `B2` READ RECORD, `CA` GET DATA, `20` VERIFY, `AE` GENERATE AC, `84` GET CHALLENGE |
| 3-4 | P1 P2 | Parameters for the instruction |
| 5 | Lc | Length of the data that follows (absent if no data) |
| ... | Data | Command data |
| last | Le | Expected response length; `00` means "up to 256 bytes" |

A response APDU is optional data followed by two status bytes, SW1 SW2. `90 00` is success. The ones you will meet most in EMV testing:

| SW1 SW2 | Meaning |
|---|---|
| `90 00` | Success |
| `6A 82` | File or application not found |
| `6A 83` | Record not found |
| `6A 86` | Incorrect P1 or P2 |
| `6A 88` | Referenced data (GET DATA tag) not found |
| `69 85` | Conditions of use not satisfied (for example, GPO before SELECT) |
| `69 83` | Authentication method blocked (PIN try limit reached) |
| `63 Cx` | Wrong PIN, `x` tries left |
| `6D 00` | Instruction not supported |
| `61 xx` / `6C xx` | T=0 transport: fetch `xx` bytes with GET RESPONSE / resend with Le = `xx` |

## The test card

The **Visa Credit (Test)** profile: AID `A0000000031010`, label `VISA CREDIT`, PAN `4111111111111111`, expiry December 2029, AIP `19 80`, AFL `08 01 01 00`, ATR `3B 65 00 00 20 63 CB 68 00`. All values are public test data.

## Worked example: a contact EMV read, step by step

### Step 1: SELECT the PPSE

The terminal asks which payment applications the card has by selecting the directory `2PAY.SYS.DDF01`.

```text
C: 00 A4 04 00 0E 32 50 41 59 2E 53 59 53 2E 44 44 46 30 31 00
R: 6F 30 84 0E 32 50 41 59 2E 53 59 53 2E 44 44 46 30 31 A5 1E BF 0C 1B
   61 19 4F 07 A0 00 00 00 03 10 10 50 0B 56 49 53 41 20 43 52 45 44 49 54
   87 01 01 90 00
```

Command: CLA `00`, INS `A4` (SELECT), P1 `04` (select by name), P2 `00` (first occurrence), Lc `0E` (14 bytes), the name in ASCII, Le `00`.

Response, as BER-TLV:

```text
6F 30                          FCI template, 48 bytes
  84 0E 32 50 41 ... 31        DF name "2PAY.SYS.DDF01"
  A5 1E                        FCI proprietary template
    BF 0C 1B                   FCI issuer discretionary data
      61 19                    Directory entry
        4F 07 A0000000031010   AID
        50 0B 56 49 53 41 ...  Label "VISA CREDIT"
        87 01 01               Priority 1
90 00                          Success
```

Tag `BF 0C` is a two-byte tag: the low five bits of `BF` are all ones, which means "the tag continues in the next byte". Parsers that treat every tag as one byte break here.

### Step 2: SELECT the application

```text
C: 00 A4 04 00 07 A0 00 00 00 03 10 10 00
R: 6F 39 84 07 A0 00 00 00 03 10 10 A5 2E 50 0B 56 49 53 41 20 43 52 45 44
   49 54 87 01 01 9F 38 1B 9F 66 04 9F 02 06 9F 03 06 9F 1A 02 95 05 5F 2A
   02 9A 03 9C 01 9F 37 04 9F 4E 14 90 00
```

The new element is the **PDOL**, tag `9F 38`, 27 bytes. It is a list of tag and length pairs with no values; it tells the terminal what to send in the next command:

| Tag | Length | Data element |
|---|---|---|
| `9F66` | 4 | Terminal transaction qualifiers |
| `9F02` | 6 | Amount, authorised |
| `9F03` | 6 | Amount, other |
| `9F1A` | 2 | Terminal country code |
| `95` | 5 | Terminal verification results |
| `5F2A` | 2 | Transaction currency code |
| `9A` | 3 | Transaction date |
| `9C` | 1 | Transaction type |
| `9F37` | 4 | Unpredictable number |
| `9F4E` | 20 | Merchant name and location |

The lengths add up to 53 bytes.

### Step 3: GET PROCESSING OPTIONS

The terminal concatenates the PDOL values in order and wraps them in tag `83`:

```text
C: 80 A8 00 00 37 83 35 36 00 00 00 00 00 00 00 25 00 00 00 00 00 00 00 08
   40 00 00 00 00 00 08 40 26 12 17 00 1A 2B 3C 4D 54 45 53 54 20 4D 45 52
   43 48 41 4E 54 20 20 20 20 20 20 20 00
R: 80 06 19 80 08 01 01 00 90 00
```

Command: Lc `37` (55) = tag `83` + length `35` (53) + 53 bytes of values: TTQ `36000000`, amount `000000002500` (25.00), other amount zero, country `0840`, TVR zeros, currency `0840`, date `261217`, type `00` (purchase), unpredictable number `1A2B3C4D`, merchant `TEST MERCHANT` padded to 20.

Response format 1 (tag `80`): **AIP** `19 80` followed by the **AFL** `08 01 01 00`.

- AIP byte 1 `19` = `0001 1001`: cardholder verification supported (bit 4), terminal risk management to be performed (bit 3), CDA supported (bit 0). Decode it with the [AIP Decoder](/tools/app/aip-decoder).
- AFL entries are 4 bytes: SFI in the top five bits of byte 1 (`08` >> 3 = SFI 1), first record `01`, last record `01`, and `00` records used for offline data authentication.

The simulator returns `69 85` if GPO arrives before an application is selected.

### Step 4: READ RECORD

The AFL says: read SFI 1, record 1. P2 carries the SFI in its top five bits and `100` in the low three bits ("P1 is a record number"): (1 << 3) | 4 = `0C`.

```text
C: 00 B2 01 0C 00
R: 70 77 5A 08 41 11 11 11 11 11 11 11 5F 24 03 29 12 31 5F 20 09 54 45 53
   54 2F 56 49 53 41 57 13 41 11 11 11 11 11 11 11 D2 91 22 01 10 00 00 00
   00 00 0F 8C 21 9F 02 06 9F 03 06 9F 1A 02 95 05 5F 2A 02 9A 03 9C 01 9F
   37 04 9F 35 01 9F 45 02 9F 4C 08 9F 34 03 8D 0C 91 0A 8A 02 95 05 9F 37
   04 9F 4C 08 8E 0E 00 00 00 00 00 00 00 00 42 03 41 03 1E 03 9F 08 02 00
   8C 90 00
```

| Tag | Value | Meaning |
|---|---|---|
| `5A` | `4111111111111111` | PAN |
| `5F24` | `291231` | Expiry 31 December 2029 |
| `5F20` | `TEST/VISA` | Cardholder name |
| `57` | `4111111111111111D29122011000000000000F` | Track 2 equivalent: PAN, separator `D`, YYMM `2912`, service code `201`, discretionary data, pad `F` |
| `8C` | 33 bytes | CDOL1: what the terminal sends in the first GENERATE AC |
| `8D` | 12 bytes | CDOL2: for the second GENERATE AC |
| `8E` | 14 bytes | CVM list: amounts X and Y zero, then rules `42 03` (enciphered PIN online), `41 03` (plaintext PIN by ICC), `1E 03` (signature), each "if terminal supports" |
| `9F08` | `008C` | Application version number |

Track 2 equivalent data from tag `57` is what goes into ISO 8583 field 35 for a chip transaction; the [Track 2 codec](/tools/app/track2-codec) splits it. Paste the whole response into the [EMV Data Parser](/tools/app/emv-data-parser) to get the same breakdown.

### Step 5: GET DATA and beyond

```text
C: 80 CA 9F 36 05
R: 9F 36 02 00 00 90 00
```

The ATC (Application Transaction Counter) is `0000` on a fresh profile. The simulator also answers GET DATA for `9F13` (last online ATC) and `9F17` (PIN try counter), and returns `6A 88` for other tags.

From here a terminal would run VERIFY for offline PIN (the simulator compares the plaintext PIN with the profile and returns `63 Cx` with tries left, then `69 83` when blocked) and GENERATE AC (`80 AE`) with the CDOL1 data. GENERATE AC increments the ATC and returns a format 2 response (tag `77`) with the cryptogram information data `9F27`, ATC `9F36`, application cryptogram `9F26` and issuer application data `9F10`. Check the cryptogram against the profile's issuer master key with the [EMV 4.2 crypto](/tools/app/emv-4-2-crypto) or [VSDC crypto](/tools/app/vsdc-crypto) tools.

## Running this in the simulator

1. Open the **APDU Simulator**, create a configuration and pick the **Visa Credit (Test)** profile (profiles are stored under `~/.iso8583studio/card-profiles` and can be edited or copied).
2. On the **Mode & Transport** tab choose **Loopback (software-only)**: the card runs inside the app, no hardware needed. **Reader (PC/SC)** drives a real card through a reader; **Card emulator (USB-CDC to STM32)** presents the profile to a real terminal through an STM32 board connected over USB.
3. On the **Card Session** tab, use **Quick actions** (SELECT, GPO, READ RECORD, GET DATA, VERIFY, GENERATE AC, GET CHALLENGE), each with a dialog that builds the APDU, or type hex into the **Raw APDU composer**.
4. The **Trace Log** tab keeps every command and response; **Test Plans** runs a scripted sequence and produces a report.

## Common mistakes

- **Wrong P2 in READ RECORD.** `(SFI << 3) | 4`, not the raw SFI. SFI 1 is `0C`, SFI 2 is `14`. The simulator answers `6A 86` if the low three bits are not `100`.
- **PDOL data in the wrong order or length.** Values must follow the PDOL exactly; a 5-byte amount instead of 6 shifts everything after it.
- **Forgetting the `83` wrapper in GPO.** The data field is `83 len values`, not the bare values.
- **One-byte tag parsing.** `9F38`, `5F24`, `BF0C` are two-byte tags.
- **Ignoring `61 xx` on T=0 readers.** Real readers often return `61 xx`; the terminal must send GET RESPONSE (`00 C0 00 00 xx`).
- **Treating the AFL "records for ODA" byte as a count to skip.** It says how many records are signed for offline data authentication; all listed records are still read.

## FAQ

### Do I need a smart card reader?

No. Loopback mode runs the card inside the app. A PC/SC reader is only needed to talk to physical cards.

### Why select the PPSE (`2PAY.SYS.DDF01`) and not the PSE (`1PAY.SYS.DDF01`)?

PPSE is the contactless directory and is what most current terminals try first; PSE is the contact equivalent. The simulator answers both. Many terminals skip the directory and select AIDs from their own list directly.

### What is the difference between GPO response format 1 and format 2?

Format 1 (tag `80`) is AIP and AFL concatenated without tags, as above. Format 2 (tag `77`) is a constructed template with tagged elements (`82` AIP, `94` AFL and others) and is common in contactless kernels.

### Can I change the card data?

Yes. Edit the profile: PAN, expiry, AIP, AFL, records, PIN, keys. Copy the built-in profile first so you keep the original.

### How do I decode a status word I do not recognise?

Use the [APDU Response Query](/tools/app/apdu-response-query) tool: enter SW1 SW2 and it returns the ISO 7816 or EMV meaning.
