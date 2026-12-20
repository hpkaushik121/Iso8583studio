---
title: "Transaction Rules: Conditional Responses and Response Code Configuration"
description: "Model realistic host behavior with ISO8583Studio: transaction rules, conditional responses, and configurable response codes for payment testing."
date: "2025-04-10"
updated: "2026-12-17"
tags: [transaction-rules, response-codes, host-simulator, testing]
tools: [/simulator/host]
category: "Host Simulator"
author: "Sourabh Kaushik"
read_time: "8 min read"
---

A host simulator that always approves teaches your client nothing about declines, reversals or slow hosts. ISO8583Studio's [Host Simulator](/simulator/host) answers each request from a list of **transactions**: response templates selected by the request's MTI and processing code, with placeholders that copy or generate field values. This post shows exactly how matching works, builds a rule set for a POS terminal, and traces one request through to the bytes of its response.

## How a request is matched

When a request arrives, the simulator:

1. Parses it with the incoming field template.
2. Walks the transaction list **from top to bottom** and takes the **first** transaction whose **MTI** equals the request MTI and whose **Processing Code** equals the request's field 3. A processing code of `*` matches any field 3.
3. Builds the response from that transaction's fields, resolving placeholders.
4. Sets the response MTI to the request MTI plus 10 (`0200` → `0210`, `0800` → `0810`), whatever MTI the rule holds.
5. Applies any simulation settings (delay, drop, hold) and sends it.

If nothing matches, no response is sent and the log shows **INPUT DATA IS NULL OR EMPTY, CHECK IF CONFIGURATION IS AVAILABLE**. A client waiting on that request will time out, which is useful when that is what you want to test, and confusing when it is not.

For TCP and RS232 traffic, MTI and processing code are the only match keys. Amount, PAN or terminal ID do not select a rule. (In REST mode you can also match on HTTP path, method, query parameters, headers and body keys; see [REST API mode](/blogs/host-simulator-rest-api-testing).)

## Where rules live

Open a Host Simulator configuration and go to the **Settings** tab, titled **Transaction Simulator**. Each transaction has a **Description**, an **MTI** and a **Processing Code**. Its **Fields** tab lists the response fields; **Add Fields** picks them from the template. Each field shows its type, maximum length and length type from the template, and takes a value: a literal or a placeholder.

**Export** and **Import** move the transaction list as a file, which is how you keep rule sets in version control next to your tests. **Duplicate** copies a transaction to make a variant.

## Placeholders

| Placeholder | Result | Example in a 6-digit field |
|---|---|---|
| `[SV]` | Copies the same field from the request | request STAN `000123` → `000123` |
| `[TIME]` | Current time, format by field length: 6 → `HHmmss`, 10 → `MMddHHmmss`, 12 → `yyMMddHHmmss` | `103015` |
| `[DATE]` | Current date: 4 → `MMdd`, 6 → `yyMMdd`, 8 → `yyyyMMdd` | `261217` |
| `[RAND]` | Random digits filling the field (first digit non-zero) | `482913` |
| `[AUTO]` | Counter shared by all fields, zero-padded, +1 per use | `000001`, `000002`, ... |
| `[GUID]` | Random hex characters filling the field | `9F3A0C` |
| `[SIMRC]` | Response code from the simulation settings: success code, or a weighted decline | `00` or `05` |

Placeholders are case-insensitive. `[SV]` on a field the request did not send leaves that field out of the response, so you can safely put `[SV]` on optional echo fields.

## Worked example: a rule set for a POS terminal

The terminal sends purchases (0200, processing code `000000`), refunds (0200, `200000`), and echo tests (0800). The host should approve purchases, decline refunds with `12`, and answer echoes.

| Order | Description | MTI | Proc. code | Response fields |
|---|---|---|---|---|
| 1 | Purchase approve | 0200 | 000000 | 3 `[SV]`, 4 `[SV]`, 11 `[SV]`, 12 `[TIME]`, 13 `[DATE]`, 24 `[SV]`, 37 `[AUTO]`, 38 `[RAND]`, 39 `00`, 41 `[SV]`, 42 `[SV]` |
| 2 | Refund decline | 0200 | 200000 | 3, 4, 11, 24, 41, 42 `[SV]`, 37 `[AUTO]`, 39 `12` |
| 3 | Other 0200 | 0200 | `*` | 3, 4, 11, 41, 42 `[SV]`, 39 `30` |
| 4 | Echo | 0800 | `*` | 11 `[SV]`, 24 `[SV]`, 39 `00`, 41 `[SV]` |

Order matters: rule 3 has a wildcard, so it must sit below rules 1 and 2 or it will catch every 0200.

### Tracing one request

The terminal sends this purchase (default template: BCD-style length header, TPDU, packed BCD numerics, ASCII text fields):

```text
00 74 60 00 01 00 00 02 00 30 20 05 80 20 C0 00 00 00 00 00 00 00 00 00 25 00 00 01 23 00 21 00
01 00 36 47 61 73 90 01 01 01 19 D2 91 22 01 10 00 00 00 00 00 54 45 52 4D 30 30 30 31 4D 45 52
43 48 41 4E 54 30 30 30 30 30 30 31
```

MTI `0200`, bitmap `30 20 05 80 20 C0 00 00` (fields 3, 4, 11, 22, 24, 25, 35, 41, 42), field 3 = `000000`. Rule 1 matches. The response (first rule hit after the simulator started, at 10:30:15 on 17 December 2026, with `[RAND]` producing `482913`):

```text
00 74 60 00 00 00 00 02 10 30 38 01 00 0E C0 00 00 00 00 00 00 00 00 00 25 00 00 01 23 26 12 17
10 30 15 12 17 00 01 00 00 00 00 00 01 34 38 32 39 31 33 30 30 54 45 52 4D 30 30 30 31 4D 45 52
43 48 41 4E 54 30 30 30 30 30 30 31
```

| Part | Bytes | Source |
|---|---|---|
| Length | `00 74` | 74 bytes follow |
| TPDU | `60 00 00 00 00` | default response header (see below) |
| MTI | `02 10` | request MTI + 10 |
| Bitmap | `30 38 01 00 0E C0 00 00` | fields 3, 4, 11, 12, 13, 24, 37, 38, 39, 41, 42 |
| 3 | `00 00 00` | `[SV]` |
| 4 | `00 00 00 00 25 00` | `[SV]` |
| 11 | `00 01 23` | `[SV]` |
| 12 | `26 12 17 10 30 15` | `[TIME]`, 12 digits → `yyMMddHHmmss` |
| 13 | `12 17` | `[DATE]`, 4 digits → `MMdd` |
| 24 | `00 01` | `[SV]` |
| 37 | `00 00 00 00 00 01` | `[AUTO]`, first use |
| 38 | `34 38 32 39 31 33` | `[RAND]`, ASCII `482913` |
| 39 | `30 30` | literal `00` |
| 41 | `54 45 52 4D 30 30 30 31` | `[SV]` |
| 42 | `4D 45 52 ... 30 31` | `[SV]` |

Note the TPDU: the request came in with `60 00 01 00 00` but the response carries `60 00 00 00 00`. The simulator does not swap the TPDU addresses; it sends the **Fixed response Header** from the **ISO8583 Template** tab's advanced options, or `60 00 00 00 00` if that is empty. If your terminal checks the TPDU, set the fixed header to what it expects, for example `6000000001`.

## A realistic approve and decline mix

For load and soak tests, put `[SIMRC]` in field 39 instead of `00`. Then open **Simulation settings** (the SIM button), turn on **Enable simulation**, and in **Response Code Simulation** set:

- **Success code**: `00`.
- **Decline rate**: the share of responses that decline, for example 10%.
- **Decline codes (drawn by weight)**: the default pool is `05` (weight 3), `91` (weight 2) and `96` (weight 1). Add `51` or `55` if your client handles them differently.
- **Random seed** under **Reproducibility**: any non-zero value makes the sequence repeat exactly on the next run, so a failing load test can be replayed.

With simulation off, `[SIMRC]` always returns the success code, so the same rule set works for functional tests.

## Common mistakes

- **Wildcard rule above specific rules.** First match wins; a `*` rule at the top hides everything below it with the same MTI.
- **Expecting amount-based rules.** For ISO traffic the simulator selects by MTI and processing code only. Use distinct processing codes for distinct outcomes, or `[SIMRC]` for a statistical mix.
- **Short literal values in fixed fields.** A value shorter than a fixed field is left-padded with zeros, and that includes `AN` fields: `TERM1` in an 8-character field 41 goes out as `000TERM1`. Type the full width, spaces included.
- **Forgetting the echo rule.** Terminals that send 0800 at start-up and get no answer often refuse to transact.
- **Using `[SV]` for fields the response must always carry.** If the request omits the field, so does the response.
- **Not checking the TPDU.** See the fixed response header note above.

## FAQ

### Can a rule return a different MTI than request + 10?

No. The response MTI is always computed as the request MTI plus 10. The MTI on a rule is only used for matching.

### How do I make the simulator decline a specific test card?

Matching does not look at the PAN. Use a processing code the terminal sends only for that test, switch field 39 on the rule between runs, or use `[SIMRC]` with a 100% decline rate and a single decline code in the pool.

### Does `[AUTO]` reset between runs?

The counter is shared by all `[AUTO]` fields and runs for as long as the app is open. Restart the app to start again from 1.

### What happens to request fields that the rule does not list?

They are not echoed. The response contains exactly the fields on the rule (minus any `[SV]` fields the request did not send).

### Can I see which rule matched?

The log shows the parsed request and the parsed response side by side, and the **ISO8583 Transaction** tab shows the last request and response in formatted and raw hex form. Compare the response's field 39 and description fields to tell rules apart.
