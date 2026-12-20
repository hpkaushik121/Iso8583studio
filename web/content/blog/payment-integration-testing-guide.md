---
title: "Payment Integration Testing: An End-to-End Workflow That Survives Production"
description: "A practical end-to-end payment integration testing workflow: scenarios, environments, regression strategy, and best practices for ISO8583 systems."
date: "2025-08-15"
updated: "2026-12-17"
tags: [integration testing, ISO8583, payments, QA, certification]
tools: [/simulator/host]
category: "Use Cases"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

Payment integrations rarely fail on the approval path. They fail on the second timeout of the day, on a PIN block built with the wrong PAN digits, or on a reversal that was never sent. This guide lays out a test suite in four layers, gives a concrete case list you can run against simulators on one machine, and works one PIN case through to the exact bytes that should appear in field 52.

## Test in four layers

| Layer | What breaks | What proves it works |
|---|---|---|
| **Transport** | Length header, TPDU, timeouts, reconnects | The peer reads exactly one message per frame; the client reconnects after a reset |
| **Message** | Bitmap, field lengths, encodings | Every message round-trips: parse, re-pack, identical bytes |
| **Cryptography** | PIN blocks, MACs, keys, cryptograms | Values match an independent calculation with the same test keys |
| **Business** | Response codes, reversals, advices | Each code your client handles has a test that returns it |

A suite that only covers the business layer's approval path is a demo.

## A lab on one machine

ISO8583Studio runs the counterparties you usually wait for:

- the [Host Simulator](/simulator/host) as the acquirer or issuer host, over TCP, REST or RS232;
- the [HSM Simulator](/simulator/hsm), which answers payShield-style host commands, for systems that call an HSM;
- the [HSM console](/simulator/hsm-command-console) to send those commands by hand;
- the [APDU Simulator](/simulator/apdu) to play a contact EMV card for terminal-side testing.

Point the system under test at them, keep their configurations in version control (the Host Simulator exports its rules and profiles), and the same suite runs on every developer's laptop.

## The minimum case list

Each case names what the client sends, how the simulator is set up, and what must happen. Response rules match on MTI and processing code; see [transaction rules](/blogs/host-simulator-transaction-rules) for the setup.

| # | Case | Simulator setup | Pass when |
|---|---|---|---|
| 1 | Purchase approved | 0200 / `000000` rule, field 39 `00` | Receipt shows field 38 authorization code and 37 RRN |
| 2 | Echo / sign-on | 0800 / `*` rule, field 39 `00` | Terminal reaches ready state |
| 3 | Do not honour | Rule with field 39 `05` | Decline message, no retry |
| 4 | Incorrect PIN | Rule with field 39 `55` | PIN re-entry prompt, try counter respected |
| 5 | Issuer unavailable | Rule with field 39 `91` | Decline or stand-in per your policy |
| 6 | Host timeout | **Hold** above the client timeout, or drop 100% | Client sends a reversal (0400/0420) with the original STAN |
| 7 | Late response | Late answer after the timeout | Client ignores the late 0210, reversal already sent |
| 8 | Connection reset | Connection chaos: reset mid-stream | Client reconnects; no duplicate purchase |
| 9 | Refund | 0200 / `200000` rule | Correct processing code and amount sign handling |
| 10 | Decline mix under load | Field 39 `[SIMRC]`, decline rate 10%, fixed seed | Error handling holds at your target rate; repeatable with the same seed |

Cases 3 to 5 need different response codes for the same MTI. Either give each its own processing code in your test data or change field 39 on the rule between runs. Case 10 uses the weighted decline pool in the simulator's simulation settings (default `05`, `91`, `96`) and a fixed **Random seed** so a failure can be replayed exactly.

## Worked example: checking field 52 before you blame the host

Case 4 often fails for the wrong reason: the host returns `55` because the PIN block is wrong, not because the PIN is. Check the block independently with test values.

**Inputs.** PIN `1234`, PAN `4761739001010119`, ISO 9564 format 0, test ZPK `0123456789ABCDEF FEDCBA9876543210` (KCV `08D7B4`).

**Build the clear block.**

```text
PIN field:  0 4 1 2 3 4 F F F F F F F F F F   -> 041234FFFFFFFFFF
PAN field:  0000 + 12 rightmost PAN digits excluding the check digit
            PAN 476173900101011[9] -> 173900101011 -> 0000173900101011
XOR:        041234FFFFFFFFFF
          ^ 0000173900101011
          = 041223C6FFEFEFEE
```

**Encrypt** with triple DES (ECB) under the ZPK: `AC0708A3C923D34D`. That is the value field 52 must carry, as 8 binary bytes (`AC 07 08 A3 C9 23 D3 4D`) or as 16 hex characters, depending on your dialect.

Reproduce both steps in the browser with the [PIN Block Calculator](/tools/app/pin-block-calculator) and the [DES Calculator](/tools/app/des-calculator). If your terminal sends anything else for this PIN, PAN and key, the bug is on your side. The usual causes:

- PAN digits taken including the check digit (`739001010119` instead of `173900101011`);
- wrong format (format 1 or 3 instead of 0);
- the block encrypted under the TPK when the host expects the ZPK, or the reverse;
- a different key than the one whose KCV you checked.

The same check applies to MACs: compute the expected value over the exact wire bytes with the [ISO/IEC 9797-1](/tools/app/iso-9797-1-mac) or [Retail MAC](/tools/app/retail-mac) calculator before suspecting the host.

## Regression: diff bytes, not screenshots

- Store the raw hex of every request your client sends in the suite, with masked PANs.
- On each build, compare new captures with the stored ones byte for byte. A one-byte shift in field 22 is invisible in a parsed view and obvious in a diff.
- Keep the simulator configuration that produced each golden response next to it, so a rule change shows up in review.

## Certification packets

When you prepare for a partner certification, keep for each case: request and response hex, the parsed field list, the expected response code, and the simulator or host version. Include at least one negative integrity case (bad MAC, truncated message, wrong length header) to show the partner's checks reject it. Simulators are for getting ready; the partner's own test host and certification suite still decide.

## Common mistakes

- **Testing only approvals.** Every response code your code branches on needs a case that returns it.
- **Retrying a timed-out purchase.** The correct action is a reversal; test it with case 6.
- **Test keys without check values.** Always record the KCV of each test key so two people can confirm they use the same one.
- **Random load tests that cannot be replayed.** Set a seed.
- **Changing the simulator between runs without saving the config.** A green run you cannot reproduce proves nothing.
- **Logging full PANs or PIN blocks.** Mask PANs (first 6, last 4) even in test logs; teams copy logs into tickets.

## FAQ

### Can simulators replace a partner's certification environment?

No. They let you arrive at certification with a client that already handles every code, timeout and reversal. The partner's host and test cards decide whether you pass.

### How many response codes should a suite cover?

Every code your client treats differently, at minimum: `00`, a generic decline (`05`), `51`, `55`, `91` or `96`, plus a timeout with no code at all.

### Where should test PANs come from?

Use the test cards your partner gives you for certification, and the scheme test ranges or generated numbers for local work. The [Test Card Generator](/tools/app/test-card-generator) produces Luhn-valid numbers for a BIN.

### How do I test the HSM path without hardware?

Point your host at the HSM Simulator instead of the hardware HSM. It speaks the payShield host command protocol over TCP. See [testing without a hardware HSM](/blogs/testing-without-hardware-hsm).

### Do these tests need network access?

No. All the simulators and calculators run locally; the browser tools run in the page and send nothing to a server.
