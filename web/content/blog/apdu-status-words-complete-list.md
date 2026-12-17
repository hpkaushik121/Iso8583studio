---
title: "APDU Status Words: Complete List of SW1 SW2 Codes"
description: "Every APDU status word from 9000 to 6F00: the ISO 7816-4 meaning, the EMV reading and what the terminal does next. Includes 61xx, 63Cx retry counters, 6A82, 6A83, 6983 and 6985."
date: "2026-12-14"
tags: [APDU, status word, SW1 SW2, ISO 7816, EMV, reference]
tools: [apdu-response-query]
category: "EMV Tools"
author: "Sourabh Kaushik"
read_time: "4 min read"
---

An **APDU status word** is the two bytes, SW1 and SW2, a smart card appends to every response: `9000` means the command succeeded, `6A82` that the file or application was not found, `63Cx` that a PIN try failed with x attempts left. ISO/IEC 7816-4 defines the general meanings; EMV narrows them for payment applications and adds what a terminal must do next. This table is the full ISO 7816-4 set with the EMV reading beside it, the same list the ISO8583Studio APDU Response Query tool answers from.

Status words come in five classes: `9000` and `61xx` are success, `62xx`/`63xx` are warnings (the command ran, with a caveat), `64xx`/`65xx` are execution errors, `66xx` to `6Fxx` are checking errors (the card refused the command before running it). Where the second byte is variable it is shown as `XX` or `x`.

## Complete list of APDU status words

| SW1 SW2 | Class | ISO 7816-4 meaning | EMV meaning / what to do |
|---|---|---|---|
| `9000` | Normal processing | Command successfully executed. | success. |
| `61XX` | Normal processing | Command completed; XX more response bytes are available. Send GET RESPONSE with Le = XX (T=0 only). | The terminal issues GET RESPONSE to fetch the data. |
| `6200` | Warning, NVM unchanged | No information given (NV-Ram not changed). |  |
| `6281` | Warning, NVM unchanged | Part of returned data may be corrupted. |  |
| `6282` | Warning, NVM unchanged | End of file/record reached before reading Le bytes. | READ RECORD past the last record of an SFI. |
| `6283` | Warning, NVM unchanged | Selected file invalidated. | application blocked (SELECT returned 6283) - the terminal may still select it to report the block. |
| `6284` | Warning, NVM unchanged | FCI not formatted according to ISO 7816-4. |  |
| `6285` | Warning, NVM unchanged | Selected file is in termination state. |  |
| `6286` | Warning, NVM unchanged | No input data available from a sensor on the card. |  |
| `6300` | Warning, NVM changed | No information given (NV-Ram changed). | VERIFY failed with no retry counter reported (some cards). |
| `6381` | Warning, NVM changed | File filled up by the last write. |  |
| `63CX` | Warning, NVM changed | Counter: X (0 to 15) retries remain. | Offline PIN VERIFY failed; X PIN tries are left. 63C0 means the PIN is now blocked. |
| `6400` | Execution error, NVM unchanged | Execution error. |  |
| `6401` | Execution error, NVM unchanged | Immediate response required by the card. |  |
| `6500` | Execution error, NVM changed | No information given; non-volatile memory has changed. |  |
| `6581` | Execution error, NVM changed | Memory failure. | Personalisation or write error; the card may be damaged. |
| `6600` | Security | Security-related issue (reserved). |  |
| `6700` | Checking error | Wrong length; no further indication. | wrong length - Lc does not match the data, common when the CDOL data was built with the wrong lengths. |
| `6800` | Checking error, CLA | Functions in CLA not supported; no information given. |  |
| `6881` | Checking error, CLA | Logical channel not supported. |  |
| `6882` | Checking error, CLA | Secure messaging not supported. |  |
| `6883` | Checking error, CLA | Last command of the chain expected. |  |
| `6884` | Checking error, CLA | Command chaining not supported. |  |
| `6900` | Checking error, command not allowed | Command not allowed; no information given. |  |
| `6981` | Checking error, command not allowed | Command incompatible with file structure. | READ RECORD on a transparent file, or wrong P2 reference control. |
| `6982` | Checking error, command not allowed | Security status not satisfied. | The operation needs a prior VERIFY or secure messaging; common when an issuer script runs without the right MAC. |
| `6983` | Checking error, command not allowed | Authentication method blocked. | authentication method blocked - the PIN is blocked (PIN Try Counter is 0). |
| `6984` | Checking error, command not allowed | Referenced data invalidated. | referenced data invalidated - the PIN is blocked and cannot be used until unblocked by issuer script. |
| `6985` | Checking error, command not allowed | Conditions of use not satisfied. | conditions of use not satisfied - for example GET PROCESSING OPTIONS rejected because the card is not in the right state, or VERIFY/PIN blocked. |
| `6986` | Checking error, command not allowed | Command not allowed (no current EF). |  |
| `6987` | Checking error, command not allowed | Expected SM data objects missing. | Issuer script command sent without its MAC (tag 9F18 / secure messaging). |
| `6988` | Checking error, command not allowed | SM data objects incorrect. | Secure messaging MAC check failed on an issuer script. |
| `6A00` | Checking error, wrong parameters | Wrong parameters P1-P2; no information given. |  |
| `6A80` | Checking error, wrong parameters | Incorrect parameters in the data field. | Malformed TLV in the data (bad length, unknown tag the card rejects). |
| `6A81` | Checking error, wrong parameters | Function not supported. | function not supported - returned by VERIFY when the PIN is blocked on some cards, and by unsupported commands. |
| `6A82` | Checking error, wrong parameters | File not found. | file not found - the AID is not on the card (application selection should try the next candidate). |
| `6A83` | Checking error, wrong parameters | Record not found. | record not found - READ RECORD beyond the AFL / SFI range. |
| `6A84` | Checking error, wrong parameters | Not enough memory space in the file. |  |
| `6A85` | Checking error, wrong parameters | Lc inconsistent with TLV structure. |  |
| `6A86` | Checking error, wrong parameters | Incorrect parameters P1-P2. | Wrong record number or SFI in READ RECORD, or wrong P1 in GENERATE AC. |
| `6A87` | Checking error, wrong parameters | Lc inconsistent with P1-P2. |  |
| `6A88` | Checking error, wrong parameters | Referenced data not found. | referenced data not found - GET DATA for a tag the card does not hold (e.g. 9F17 PIN Try Counter). |
| `6A89` | Checking error, wrong parameters | File already exists. |  |
| `6A8A` | Checking error, wrong parameters | DF name already exists. |  |
| `6B00` | Checking error | Wrong parameters P1-P2. |  |
| `6CXX` | Checking error | Wrong Le; XX is the exact length available. Repeat the command with Le = XX. | T=0 cards answer a SELECT or GET DATA this way when Le was 00 and the data is shorter than 256. |
| `6D00` | Checking error | Instruction code not supported or invalid. | The INS byte is unknown to the card. |
| `6E00` | Checking error | Class not supported. | Wrong CLA byte (for example 80 where 00 is expected). |
| `6F00` | Checking error | No precise diagnosis. | Generic failure; some cards answer this to any malformed command. |
| `9XXX` | Proprietary | Codes 9000 aside, 9xxx are proprietary to the card issuer or application. | Some legacy cards signal application-specific states here. |

## Reading a status word during an EMV transaction

- **During SELECT:** `6A82` is normal while the terminal walks its candidate list; `6283` means the application is blocked; `6A81` on a PSE SELECT means the card has no PSE and the terminal must try AIDs directly.
- **During READ RECORD:** `6A83` ends the loop over an SFI. Anything else on a record the AFL named is a real error.
- **During VERIFY (offline PIN):** `63Cx` reports the remaining tries, `6983` that the PIN is blocked, `9000` success. `6984` says the PIN itself is unusable.
- **During GENERATE AC:** `6985` if the card refuses a second GENERATE AC or the sequence is wrong; `6700`/`6A80` if the CDOL data does not match the lengths the card expects.
- **During issuer script processing:** `6982`, `6987` and `6988` all point at secure messaging: a missing or wrong MAC, or the wrong session key.

## How to use this with the tools

- **Look one up:** type the two bytes into the [APDU Response Query](/tools/app/apdu-response-query); it decodes the retry counter in `63Cx` and gives the EMV-specific reading.
- **See them in a live dialogue:** the [APDU simulator](/simulator/apdu) traces every command and response, status word included, against a card profile, a PC/SC reader or an STM32 emulation.
- **Decode what came back with `9000`:** paste the response data into the [EMV Data Parser](/tools/app/emv-data-parser).

## Frequently asked questions

### What does 9000 mean in an APDU response?

Success, with nothing further to say. On a T=0 card a successful command that has data to return answers `61xx` instead, and the terminal fetches the xx bytes with GET RESPONSE.

### What does 6A82 mean?

File or application not found. In EMV it is the usual reply to a SELECT for an AID the card does not carry; the terminal simply tries the next AID. It is only an error if the card should have had the application.

### What does 63C2 mean?

A VERIFY (offline PIN) failed and two tries remain. The low nibble of SW2 is the retry counter: `63C1` is the last try, `63C0` means the PIN is now blocked, after which the card answers `6983`.

### Why does the card answer 6700?

Wrong length: Lc or Le does not match what the card expects for that command, usually because the command data (a CDOL or PDOL list) was built one byte short or long. Rebuild the data from the DOL and check each tag's length.

### What is the difference between 6982 and 6985?

`6982` is a security condition: the card wanted a prior authentication (PIN or secure messaging) that it did not get. `6985` is a sequencing condition: the command is not allowed at this point of the transaction, regardless of security.

Related: [EMV tags, complete list](/blogs/emv-tags-complete-list), [APDU simulator and smart card commands](/blogs/apdu-simulator-smart-card-commands), [EMV ATR parser](/blogs/emv-atr-parser-smart-card).
