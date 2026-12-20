---
title: "ISO 8583 Response Codes List (Field 39): 00, 05, 51, 91 Meaning"
description: "The full ISO 8583 Field 39 response code list: 00 approved, 05 do not honour, 51 insufficient funds, 91 issuer or switch inoperative, and what to do next."
date: "2025-03-15"
updated: "2026-12-17"
tags: [Field 39, response code, declines, ISO 8583, troubleshooting]
tools: [bitmap-calculator, /simulator/host]
category: "ISO8583 Fundamentals"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

**Field 39**, the **response code**, is the two characters in an ISO 8583 response that say what happened to the request: approved, declined, or not processed at all. It is the first thing anyone looks at when a transaction fails, and it is often read for more than it says. A `05` is an issuer decision. A `30` is a defect in the message. A `91` means nobody decided anything.

This article shows where DE 39 sits in a real `0210`, decodes an approval and a decline side by side, lists every code in the ISO 8583:1987 base set, and sorts the codes by what the sender should do next. For how Field 39 fits into the rest of the message, see [the ISO 8583 message format guide](/blogs/understanding-iso8583-message-format).

## Where Field 39 sits

DE 39 is `an 2`: two alphanumeric characters, fixed length, present in every response and absent from requests (some advices carry it too, to report an outcome that has already happened). Bit 39 is in the fifth bitmap byte (bits 33 to 40), next to DE 37, the retrieval reference number, and DE 38, the authorization identification response.

An approved purchase response, shown as text with MTI and fields in ASCII and the bitmap as hex characters:

```text
0210723800000EC080001641111111111111110000000000000125501217093015000123093015121763510900012383104200TERM0001MERCHANT0000001840
```

| Field | Characters | Meaning |
|---|---|---|
| MTI | `0210` | Financial transaction response |
| Bitmap | `723800000EC08000` | Fields 2, 3, 4, 7, 11, 12, 13, 37, 38, 39, 41, 42, 49 |
| DE 2 | `16` `4111111111111111` | PAN, echoed |
| DE 3 | `000000` | Processing code, echoed |
| DE 4 | `000000012550` | Amount 125.50, echoed |
| DE 7 | `1217093015` | Transmission date and time, echoed |
| DE 11 | `000123` | STAN, echoed |
| DE 12, DE 13 | `093015`, `1217` | Local time and date, echoed |
| DE 37 | `635109000123` | Retrieval reference number, echoed |
| DE 38 | `831042` | Authorization code, assigned by the issuer |
| **DE 39** | `00` | **Approved** |
| DE 41, DE 42 | `TERM0001`, `MERCHANT0000001` | Terminal and card acceptor, echoed |
| DE 49 | `840` | Currency, echoed |

The same request declined for insufficient funds:

```text
0210723800000AC080001641111111111111110000000000000125501217093015000123093015121763510900012351TERM0001MERCHANT0000001840
```

Two things differ, and both matter to a parser:

| | Approved | Declined |
|---|---|---|
| Bitmap byte 5 | `0E` = `0000 1110`: bits 37, 38, 39 | `0A` = `0000 1010`: bits 37, 39 |
| DE 38 | `831042` | absent |
| DE 39 | `00`, at characters 101 to 102 | `51`, at characters 95 to 96 |
| Message length | 128 characters | 122 characters |

A decline carries no authorization code, so bit 38 is clear and DE 39 starts six characters earlier. Code that reads the response code from a fixed offset gets `83` out of the approved message if it was written against a decline, and reports a response code that does not exist. Read the bitmap, then walk the fields. The [bitmap calculator](/tools/app/bitmap-calculator) decodes `723800000EC08000` and `723800000AC08000` into the two field lists.

### Encoding

The two characters are sent in the link's character set. `00` is the bytes `30 30` in ASCII and `F0 F0` in EBCDIC; `51` is `35 31` and `F5 F1`. A host that expects EBCDIC and receives ASCII `30 30` sees two unprintable characters, which is a format problem and has nothing to do with the issuer.

The field is alphanumeric because not every code is a number. The base set is numeric, and networks add letter codes of their own: Visa's `N7`, a decline for a CVV2 mismatch, is one. Compare DE 39 as a string, never as an integer.

## What the code answers

DE 39 answers the message it arrives in, so the same `00` means different things by MTI:

- In a `0110` or `0210`, the transaction is approved.
- In a `0410` or `0430`, the reversal was accepted. It says nothing about the original transaction.
- In an `0810`, the sign-on, echo test or key exchange succeeded.

When no response arrives at all there is no DE 39. A gateway that reports `91` or `68` after a timeout has made that code up locally; the issuer may still have approved, which is why a timed-out `0200` is followed by a reversal.

## The ISO 8583:1987 base response codes, complete list

Every code the 1987 standard assigns, with the action a terminal or host usually takes. Codes `45` to `50`, `69` to `74` and `76` to `89` are unassigned in the base set; `97` to `99` are reserved, and networks fill all of them with their own meanings.

| Code | Meaning (ISO 8583:1987) | What to do |
|---|---|---|
| `00` | Approved | Approved |
| `01` | Refer to card issuer | Decline |
| `02` | Refer to card issuer, special condition | Decline |
| `03` | Invalid merchant | Decline |
| `04` | Pick up card | Decline, capture card |
| `05` | Do not honour | Decline |
| `06` | Error | Check the message or routing |
| `07` | Pick up card, special condition | Decline, capture card |
| `08` | Honour with identification | Approved |
| `09` | Request in progress | Wait |
| `10` | Approved for partial amount | Approved |
| `11` | Approved (VIP) | Approved |
| `12` | Invalid transaction | Check the message or routing |
| `13` | Invalid amount | Check the message or routing |
| `14` | Invalid card number | Check the message or routing |
| `15` | No such issuer | Check the message or routing |
| `16` | Approved, update track 3 | Approved |
| `17` | Customer cancellation | Decline |
| `18` | Customer dispute | Decline |
| `19` | Re-enter transaction | Re-enter |
| `20` | Invalid response | Check the message or routing |
| `21` | No action taken | Check the message or routing |
| `22` | Suspected malfunction | Check the message or routing |
| `23` | Unacceptable transaction fee | Check the message or routing |
| `24` | File update not supported by receiver | Check the message or routing |
| `25` | Unable to locate record on file | Check the message or routing |
| `26` | Duplicate file update record, old record replaced | Check the message or routing |
| `27` | File update field edit error | Check the message or routing |
| `28` | File update file locked out | Check the message or routing |
| `29` | File update not successful, contact acquirer | Check the message or routing |
| `30` | Format error | Check the message or routing |
| `31` | Bank not supported by switch | Check the message or routing |
| `32` | Completed partially | Approved |
| `33` | Expired card, pick up | Decline, capture card |
| `34` | Suspected fraud, pick up | Decline, capture card |
| `35` | Card acceptor contact acquirer, pick up | Decline, capture card |
| `36` | Restricted card, pick up | Decline, capture card |
| `37` | Card acceptor call acquirer security, pick up | Decline, capture card |
| `38` | Allowable PIN tries exceeded, pick up | Decline, capture card |
| `39` | No credit account | Decline |
| `40` | Requested function not supported | Check the message or routing |
| `41` | Lost card, pick up | Decline, capture card |
| `42` | No universal account | Decline |
| `43` | Stolen card, pick up | Decline, capture card |
| `44` | No investment account | Decline |
| `51` | Insufficient funds | Later |
| `52` | No chequing account | Decline |
| `53` | No savings account | Decline |
| `54` | Expired card | Decline |
| `55` | Incorrect PIN | Re-prompt PIN |
| `56` | No card record | Check the message or routing |
| `57` | Transaction not permitted to cardholder | Decline |
| `58` | Transaction not permitted to terminal | Check the message or routing |
| `59` | Suspected fraud | Decline |
| `60` | Card acceptor contact acquirer | Decline |
| `61` | Exceeds withdrawal amount limit | Later |
| `62` | Restricted card | Decline |
| `63` | Security violation | Decline |
| `64` | Original amount incorrect | Check the message or routing |
| `65` | Exceeds withdrawal frequency limit | Later |
| `66` | Card acceptor call acquirer's security department | Decline |
| `67` | Hard capture, pick up | Decline, capture card |
| `68` | Response received too late | Retry |
| `75` | Allowable number of PIN tries exceeded | Decline |
| `90` | Cutoff is in process | Retry after cutoff |
| `91` | Issuer or switch inoperative | Retry |
| `92` | Financial institution or intermediate network facility cannot be found for routing | Check the message or routing |
| `93` | Transaction cannot be completed, violation of law | Check the message or routing |
| `94` | Duplicate transmission | Do not retry |
| `95` | Reconcile error | Check the message or routing |
| `96` | System malfunction | Retry |

The approvals are `00`, `08`, `10`, `11`, `16` and `32`, and only `00` is unconditional: `10` and `32` carry a different amount in DE 4 or DE 95, `08` wants identification, `16` tells an ATM to rewrite track 3. The pick-up family (`04`, `07`, `33` to `38`, `41`, `43`, `67`) asks the terminal to retain the card. `30`, `12`, `13`, `14`, `40`, `58` and `92` to `96` point at the message, the terminal or the network rather than the cardholder: they are defects to fix, not declines to report.

**Note:** your network's implementation guide is authoritative for the codes it adds or redefines (Visa, Mastercard and the domestic switches each extend this list), and for which codes a given endpoint may send. See the [complete list of ISO 8583 data elements](/blogs/iso8583-data-elements-complete-list) for where DE 39 sits and the [MCC list](/blogs/merchant-category-codes-mcc-list) for the category blocks that produce `57` and `62`.

## Sorting the codes by what to do next

| Next step | Codes | Why |
|---|---|---|
| Complete the sale | `00`, `08`, `10`, `11`, `16`, `32` | Approved. For `10` and `32` use the amount the response carries, which is lower than the amount requested |
| Decline, tell the cardholder | `01`, `02`, `05`, `51`, `54`, `57`, `61`, `62`, `65` | An issuer decision about this card or account |
| Ask for the PIN again | `55` | Incorrect PIN; `75` and `38` mean the tries are used up |
| Retain the card | `04`, `07`, `33` to `38`, `41`, `43`, `67` | Pick-up codes, acted on by ATMs and attended terminals |
| Retry later | `19`, `68`, `90`, `91`, `96` | Nothing was decided; the same message may succeed |
| Fix the message or the set-up | `03`, `12`, `13`, `14`, `15`, `30`, `31`, `40`, `58`, `92`, `94`, `95` | The request was wrong for this terminal, merchant or route; retrying the same bytes gives the same answer |

`94`, duplicate transmission, deserves care: it means the receiver has already seen this STAN and date and time. Sending the message again with the same trace data will be rejected again; the original may well have been approved.

## When the code is not the issuer's

Three situations put a code in DE 39 that the issuer never chose:

- **Stand-in processing.** When the issuer is unreachable the network answers on its behalf from stored limits. The code is a normal `00` or `05`, and other fields say who decided.
- **Mapping.** A gateway or processor often translates network codes into its own set before passing them on. A support desk looking at `05` may be looking at a dozen different upstream codes folded into one.
- **Local rejection.** A switch that cannot parse the request, or cannot verify its MAC, answers `30` or `96` itself and the message never reaches the issuer.

So when a decline is disputed, establish first whether the code came from the issuer, the network or an intermediate host, and get the raw response with its bitmap before reading the two characters.

## Conclusion

DE 39 is two characters whose position depends on the bitmap and whose meaning depends on the MTI and on who set it. Parse the response properly, compare the code as text, and sort it into approve, decline, retry or fix before deciding what to show the cardholder. To see each case on a live link, script the response code in the [host simulator](/simulator/host) and send it a `0200`.
