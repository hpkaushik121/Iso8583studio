---
title: "ISO 8583 MTI List: 0100, 0200, 0400, 0800 Codes Explained"
description: "Every ISO 8583:1987 message type indicator with its reply, what the four MTI digits mean, and an 0800/0810 echo test and a reversal decoded byte by byte."
date: "2025-03-01"
updated: "2026-12-17"
tags: [MTI, message type, ISO 8583, authorization, network management]
tools: [bitmap-calculator]
category: "ISO8583 Fundamentals"
author: "Sourabh Kaushik"
read_time: "7 min read"
---

The **Message Type Indicator (MTI)** is the first four digits of every **ISO 8583** message. It says which conversation the message belongs to (authorization, financial, reversal, network management), whether it is a request, a response or an advice, and who sent it. A parser reads it before anything else, because the MTI decides which fields are mandatory and which reply is legal. The MTI is the first of the three parts of every message; [the ISO 8583 message format guide](/blogs/understanding-iso8583-message-format) shows how it sits with the bitmap and the data elements.

This guide decodes the four digits, walks through a network management exchange and a reversal byte by byte, and lists every MTI of the 1987 edition with its reply.

## What is an ISO 8583 0200 message?

An ISO 8583 **0200** is a **financial transaction request**: the message an acquirer sends to an issuer to ask for a transaction to be approved and posted to the account in one step (a **0100** is the authorization-only request). Its four digits decompose as version `0` (ISO 8583:1987), message class `2` (financial transaction), message function `0` (request) and originator `0` (acquirer). The issuer answers with a **0210**, the financial transaction response, which carries the decision in Field 39. The request/response pair is therefore `0200 → 0210`.

Related MTIs in the same family: `0220` financial advice, `0221` advice repeat, `0230` advice response, `0400` reversal request, `0410` reversal response, `0800` network management request (sign-on, sign-off, echo test) and `0810` its response. Networks restrict which MTIs they accept and add their own, but the `0200/0210` pairing comes from the ISO 8583:1987 base standard.

## The four digits: version, class, function, origin

1. **Version**: `0` = ISO 8583:1987, `1` = ISO 8583:1993, `2` = ISO 8583:2003. Almost all card networks still use `0`.
2. **Message class**: `1` authorization, `2` financial, `3` file action, `4` reversal / chargeback, `5` reconciliation, `6` administrative, `7` fee collection, `8` network management.
3. **Message function**: `0` request, `1` request response, `2` advice, `3` advice response, `4` notification, `5` notification acknowledgement.
4. **Originator**: `0` acquirer, `1` acquirer repeat, `2` issuer, `3` issuer repeat, `4` other, `5` other repeat.

Reading `0421` with that table: 1987 edition, reversal class, advice, acquirer repeat. It is the acquirer sending a reversal advice again because the `0430` never arrived.

The reply to a request or an advice is the same MTI with the function digit raised by one and the repeat bit dropped: `0200` and `0201` are both answered by `0210`, `0420` and `0421` by `0430`.

## A network management exchange, byte by byte

The shortest real ISO 8583 conversation is the echo test a host sends to prove the link is alive. The dump below shows the message as text: MTI and fields in ASCII, the bitmap as hex characters.

```text
0800822000000000000004000000000000001217093000000001301
```

| Offset | Characters | Element | Value and meaning |
|---|---|---|---|
| 0 | `0800` | MTI | 1987, network management, request, acquirer |
| 4 | `8220000000000000` | Primary bitmap | Bits 1, 7 and 11: a secondary bitmap follows, DE 7 and DE 11 are present |
| 20 | `0400000000000000` | Secondary bitmap (DE 1) | Bit 70 |
| 36 | `1217093000` | DE 7, transmission date and time | 17 December, 09:30:00 UTC (`MMDDhhmmss`) |
| 46 | `000001` | DE 11, STAN | System trace audit number 1 |
| 52 | `301` | DE 70, network management information code | Echo test |

The reply keeps DE 7, DE 11 and DE 70 and adds the response code:

```text
081082200000020000000400000000000000121709300000000100301
```

| Offset | Characters | Element | Value and meaning |
|---|---|---|---|
| 0 | `0810` | MTI | Network management, request response |
| 4 | `8220000002000000` | Primary bitmap | Bits 1, 7, 11 and now 39 (byte 5 = `02`) |
| 20 | `0400000000000000` | Secondary bitmap | Bit 70 |
| 36 | `1217093000` | DE 7 | Echoed from the request |
| 46 | `000001` | DE 11 | Echoed from the request |
| 52 | `00` | DE 39, response code | Approved: the link is up |
| 54 | `301` | DE 70 | Echoed from the request |

Two things in this pair are worth checking on any trace. The function digit moved from `0` to `1` and nothing else in the MTI changed. And the response is matched to its request on DE 7 and DE 11 together, not on the MTI: a host that sends two echo tests in the same second tells the replies apart by STAN.

A sign-on is the same message with DE 70 = `001`; a sign-off carries `002`. The MTI stays `0800`, which is why a handler that routes on MTI alone cannot tell an echo from a sign-on and has to read DE 70 as well. The same holds on a binary link: there the bitmap is 16 raw bytes instead of 32 hex characters, and on a BCD link the MTI packs into the two bytes `08 00`.

To check a bitmap like `8220000000000000 0400000000000000` without counting bits by hand, paste it into the [bitmap calculator](/tools/app/bitmap-calculator).

## Pairing requests and responses

A response is correlated to its request by the fields it echoes, and the MTI tells you which pairing to expect:

- A **request** (`xx00`, `xx01`) waits for its response and times out if none arrives. After a timeout on a `0200` the acquirer does not know whether the issuer debited the account, so it sends a reversal.
- An **advice** (`xx20`, `xx21`) reports something that has already happened. The receiver cannot decline it; the advice response only acknowledges receipt, and the sender repeats the advice until it gets one.
- A **repeat** (`xx01`, `xx21`) carries the same STAN and local date and time as the original, so the receiver can recognise it as a duplicate and answer it once.

## Complete list of ISO 8583:1987 message type indicators

Every MTI the 1987 edition defines, in the `0xxx` version. Requests end in `0`, repeats in `1`, responses in `0` of the next function digit; advices (`x2x`) tell the other side something already happened and expect only an acknowledgement.

| MTI | Meaning | Reply |
|---|---|---|
| `0100` | Authorization request | `0110` |
| `0101` | Authorization request repeat | `0110` |
| `0110` | Authorization response | — |
| `0120` | Authorization advice | `0130` |
| `0121` | Authorization advice repeat | `0130` |
| `0130` | Authorization advice response | — |
| `0200` | Financial transaction request | `0210` |
| `0201` | Financial transaction request repeat | `0210` |
| `0202` | Financial transaction completion | `0212` |
| `0203` | Financial completion repeat | `0212` |
| `0210` | Financial transaction response | — |
| `0212` | Financial completion response | — |
| `0220` | Financial advice (offline approval, forced post) | `0230` |
| `0221` | Financial advice repeat | `0230` |
| `0230` | Financial advice response | — |
| `0300` | File action request | `0310` |
| `0310` | File action response | — |
| `0320` | File action advice | `0330` |
| `0330` | File action advice response | — |
| `0400` | Reversal request | `0410` |
| `0401` | Reversal request repeat | `0410` |
| `0410` | Reversal response | — |
| `0420` | Reversal advice | `0430` |
| `0421` | Reversal advice repeat | `0430` |
| `0430` | Reversal advice response | — |
| `0500` | Reconciliation request | `0510` |
| `0510` | Reconciliation response | — |
| `0520` | Reconciliation advice | `0530` |
| `0521` | Reconciliation advice repeat | `0530` |
| `0530` | Reconciliation advice response | — |
| `0600` | Administrative request | `0610` |
| `0610` | Administrative response | — |
| `0620` | Administrative advice | `0630` |
| `0630` | Administrative advice response | — |
| `0800` | Network management request (sign-on, echo, key exchange) | `0810` |
| `0801` | Network management request repeat | `0810` |
| `0810` | Network management response | — |
| `0820` | Network management advice | `0830` |
| `0830` | Network management advice response | — |

### The 1993 and 2003 equivalents

The second digit keeps its meaning and the first becomes `1` (1993) or `2` (2003). Origin digits `4` (other) and `5` (other, repeat) come into regular use here, which is why network management is `1804` rather than `1800` on many 1993 links. The ones that matter in practice:

| MTI | Meaning | Reply |
|---|---|---|
| `1100` | Authorization request | `1110` |
| `1120` | Authorization advice | `1130` |
| `1200` | Financial request | `1210` |
| `1220` | Financial advice | `1230` |
| `1240` | Financial notification (clearing; Mastercard IPM) | — |
| `1304` | File action request, other originator | `1314` |
| `1420` | Reversal advice | `1430` |
| `1422` | Reversal advice, repeat | `1430` |
| `1500` | Reconciliation request | `1510` |
| `1604` | Administrative request | `1614` |
| `1644` | Administrative notification (Mastercard IPM) | — |
| `1804` | Network management request, other originator | `1814` |
| `1814` | Network management response | — |

Networks layer their own rules on top: Mastercard uses `0100`/`0110` for authorization and `1240` for clearing, Visa restricts which classes a given endpoint may send, domestic switches often use `0200` for everything financial. Your implementation guide tells you which of these a given endpoint accepts; it does not redefine what the digits mean. The [complete list of ISO 8583 data elements](/blogs/iso8583-data-elements-complete-list) shows which fields each class usually carries.

## The MTI inside a reversal: DE 90

A reversal has to say which message it undoes, and it does that by quoting the original MTI. DE 90, original data elements, is 42 digits:

```text
020000012312170930150000012345600000000000
```

| Position | Digits | Sub-element | Value |
|---|---|---|---|
| 1 to 4 | `0200` | Original MTI | The financial request being reversed |
| 5 to 10 | `000123` | Original STAN (DE 11) | Trace number of the original |
| 11 to 20 | `1217093015` | Original transmission date and time (DE 7) | 17 December, 09:30:15 |
| 21 to 31 | `00000123456` | Original acquiring institution (DE 32) | `123456`, right-justified and zero-filled |
| 32 to 42 | `00000000000` | Original forwarding institution (DE 33) | None |

The `0400` that carries it has its own, new STAN and transmission time; only DE 90 points back. Its bitmap is `F238000108C08000 0000004000000000`: bit 1 for the secondary bitmap, and bit 90 as `40` in the fourth byte of the secondary. An issuer that cannot find a `0200` with that STAN, time and acquirer answers `0410` with response code `25`, unable to locate record.

## Reading order for a trace

1. **MTI**: which conversation is this, and is it a request, a response or an advice?
2. **Bitmap**: which fields are present?
3. **Fields**: parsed in field-number order with the lengths your specification gives.

If the first four digits of a capture are not a valid MTI, the capture probably still has its transport header: a two-byte length prefix or a TPDU in front of the ISO 8583 payload. Strip that before decoding.

## Conclusion

The MTI sets the message class, the function and the originator before any field is read, and it fixes which reply is legal. The digit model is the same on every network; which MTIs an endpoint accepts is in its implementation guide. The [host simulator](/simulator/host) answers a `0200` or an `0800` with a scripted reply, which is a quick way to see these pairings on a live link.
