---
title: "ISO 8583 Response Codes (Field 39): Common Values, Meaning, and Decline Triage"
description: "A practical guide to ISO 8583 Field 39 response codes—what they mean, how to triage declines, and how to avoid mistaking format errors for issuer decisions."
date: "2025-03-15"
updated: "2026-12-14"
tags: [Field 39, response code, declines, ISO 8583, troubleshooting]
category: "ISO8583 Fundamentals"
author: "Sourabh Kaushik"
read_time: "4 min read"
---

When a card transaction fails, someone always asks: **“What did the issuer say?”** In many ISO 8583 implementations, the first-pass answer is **Field 39**, the **response code**. It looks simple—two characters—but it sits at the intersection of issuer policy, fraud rules, stand-in processing, merchant category restrictions, and plain old **message formatting mistakes**.

This article provides a **practical** Field 39 mindset: how to interpret common patterns, how to triage declines without jumping to conclusions, and how to separate **host decisions** from **integration errors**. For hands-on inspection of ISO 8583 artifacts, consider **ISO8583Studio**, a **free cross-platform desktop application** for payment developers ([https://iso8583.studio](https://iso8583.studio)).

## What Field 39 represents

Field 39 communicates the **authorization outcome** (or a processing outcome for non-financial messages, depending on context). Networks add their own values alongside the base set (`91` and `96`, for instance, are base codes, not private ones), but the base set below has the same meaning in every country and network—**your implementation guide** defines valid values, synonyms, and special stand-in behaviors.

## The two-character format: not always “obvious”

Field 39 is often displayed as:

- Two **numeric digits** (`00`, `05`, `51`, …)
- Sometimes **alphanumeric** codes in certain environments (rarer, but possible depending on variant)

Always confirm whether your network uses:

- **Approved** vs **declined** vs **partial approval** conventions
- **Retry** vs **do-not-retry** guidance for specific codes

## “Approved” is not always only `00`

Many teams anchor on `00` as approval, but some flows use additional approved/partial-approved semantics depending on the processor. If you build merchant UX solely around `00`, you may mishandle legitimate partial approvals where permitted.

## Common decline families

Learn these **categories** first; the code table further down gives the standard values.

### Insufficient funds / credit line

Often discussed with codes that imply **not sufficient funds** or credit limits. Merchant messaging typically needs careful wording to avoid asserting “issuer said X” when the code is ambiguous across card brands.

### Expired card / invalid card

These declines may correlate with **date issues**, **bad PAN entry**, or token problems—not only “expired plastic.”

### Restricted card / activity not allowed

Sometimes the issuer blocks a merchant category, geography, or transaction type.

### Suspected fraud / security

Fraud-related outcomes can be volatile; retries may worsen risk scoring.

### Format / system errors (the integration trap)

Some environments expose codes that effectively mean “this did not reach issuer decisioning” or “system error.” **Do not** treat every non-`00` as a moral judgment from the issuer—first confirm the message was well-formed and MAC-valid.

## Troubleshooting workflow: Field 39 is step three, not step one

A disciplined triage order:

1. **Transport success**: did the message reach the correct endpoint?
2. **Parsing validity**: MTI, bitmap, field boundaries, required fields present?
3. **Cryptographic validity**: MAC/HMAC/CMAC correct where required?
4. **Business outcome**: now interpret Field 39 in context.

Skipping straight to Field 39 is how teams “fix” issuer policies that were never the problem.

## Correlation fields: response matching done right

When debugging declines, capture correlation identifiers your network uses (examples often include STAN/time components, retrieval references, and network-specific tokens—**per your guide**). If your response cannot be matched to a request, your Field 39 interpretation may be analyzing the wrong transaction entirely.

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

## When Field 39 lies (indirectly)

Field 39 can mislead if:

- You parsed the wrong message due to boundary errors
- You are looking at a gateway-mapped code that differs from the raw issuer code
- Stand-in authorization substituted a simplified outcome

Always ask: **Are we seeing issuer-native codes or processor-normalized codes?**

## How ISO8583Studio supports decline investigations

ISO8583Studio helps you validate the mechanical correctness of a message before you debate issuer policy: **ISO 8583** structure inspection, **EMV** TLV parsing for chip contexts, and cryptographic utilities for **MAC** verification—alongside simulators for rehearsing flows.

Download the latest release for **Windows**, **macOS**, or **Linux**:

[iso8583.studio/download](https://iso8583.studio/download)

## Conclusion

**Field 39** is the headline, but it is rarely the whole story. Use it as the outcome signal **after** you establish that the message was framed correctly, authenticated correctly, and correlated to the right request. Build a network-specific mapping, teach support teams which codes are retry-safe, and keep debugging disciplined. **ISO8583Studio** gives payment developers a local workbench to inspect ISO 8583 traces and related crypto/EMV artifacts—so your next “declined” ticket is solved with evidence, not guesses.
