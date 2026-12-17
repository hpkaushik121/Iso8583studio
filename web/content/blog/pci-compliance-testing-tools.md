---
title: "PCI DSS and Payment Testing: Test-Data Rules and What a Simulator Does and Doesn't Cover"
description: "PCI DSS rules for payment test environments: no live PANs, no stored PIN blocks or CVVs, test keys only. What a payment simulator can prove for PCI work, what it cannot, and the negative tests worth automating."
date: "2025-08-25"
updated: "2026-12-17"
tags: [PCI DSS, compliance, test data, security testing, payments]
tools: [test-card-generator, keyshare-generator, /simulator/host, /simulator/hsm]
category: "Use Cases"
author: "Sourabh Kaushik"
read_time: "9 min read"
---

Payment developers meet PCI DSS in two ways. The first is the rules about **test environments**: which card numbers, keys and logs you are allowed to have outside production. The second is **evidence**: showing that the software handles card data the way the controls say it does. A payment simulator helps with both, but only if you know where its usefulness ends.

This page is a practical guide for engineering teams, not legal advice. Your QSA (or your acquirer, for a self-assessment) decides what applies to your environment. Requirement numbers below refer to **PCI DSS v4.0.1**, the version in force; the requirements that were future-dated to 31 March 2025 now apply in full.

## The short answer

A simulator such as the [Host Simulator](/simulator/host) or [HSM Simulator](/simulator/hsm) in **ISO8583Studio** lets you prove, with test data, that your software formats PIN blocks correctly, verifies MACs, rejects tampered messages, masks PANs and keeps sensitive data out of its logs. It does not make a system compliant, it does not replace a certified HSM, and it stays out of PCI scope only as long as **no real card data or production keys ever reach it**.

## Rule 1: no live PANs outside production

PCI DSS requirement **6.5.5** says live PANs are not used in pre-production environments, unless that environment is itself inside the cardholder data environment and protected like it. Requirement **6.5.6** says test data and test accounts are removed before a system goes into production.

In practice:

- **Use published test cards.** Card schemes and acquirers issue test card numbers for their test hosts, often with matching test keys and expected responses. These are the safest numbers to use because they are known not to belong to anyone.
- **Generated PANs need care.** The [Test Card Generator](/tools/app/test-card-generator) produces Luhn-valid numbers by scheme or BIN, which is what most parsers and validators need. A Luhn-valid number inside a live BIN range can still collide with a real card, so generate under BINs your acquirer has designated for testing, or under ranges that are not issued.
- **Do not copy production traces into test.** A "real failing transaction" pasted into a bug ticket is a live PAN in pre-production. Reproduce the failure with a test card instead: the field layout is what matters, not the number.
- **Make test data recognisable.** Use a small, fixed set of test PANs and values. It makes Rule 2 testable, and it makes leftover test accounts easy to find before go-live.

## Rule 2: sensitive authentication data is never stored

Requirement **3.3.1** says sensitive authentication data is not kept after authorization, even encrypted: the full track data (3.3.1.1), the card verification code such as CVV2 (3.3.1.2), and the **PIN and PIN block** (3.3.1.3). Logs, crash dumps and debug traces are storage.

This is where a simulator gives you real evidence. Run a full transaction from your application against the Host Simulator using distinctive test values, then search everything your application wrote: log files, databases, queues, crash reports. For example, with the 0200 from the [manual-testing walkthrough](/blogs/iso8583-studio-vs-manual-testing):

| Search your app's output for | Should find |
|---|---|
| The test PAN `4111111111111111` | Nothing in clear; masked or tokenised only (see Rule 3) |
| The PIN block `2A3D408A1977DDE9` (field 52) | Nothing, anywhere, after authorization |
| The test CVV2 or track 2 data you sent | Nothing after authorization |
| The STAN and RRN | Present, if you log them for tracing |

Because the values are fixed and unusual, a plain text search is reliable. Turn it into an automated check that runs after your integration tests, so a debug log line added next year fails the build instead of the next assessment.

Remember that the simulator's own logs are a different matter. With logging set to parsed data, the Host Simulator writes the decoded fields it receives to its log file; treat that file as containing everything you sent, field 52 included. That is exactly what you want while debugging with test data. It is also why production traffic must never be pointed at it, and why **Proxy mode** placed in front of a real host would record real card data. Keep simulators on test networks with test data only.

## Rule 3: PAN masking and rendering

Requirement **3.4.1** limits a displayed PAN to at most the BIN and the last four digits, unless someone has a documented business need to see more. Requirement **3.5.1** requires a stored PAN to be unreadable: truncated, tokenised, hashed with a key, or encrypted.

Both are testable against a simulator: drive approvals and declines through your terminal or application, then check every screen, receipt, report and export for the test PAN. Include the failure paths. Decline screens, timeout messages and reversal logs are where unmasked PANs tend to hide, and they are exactly the outcomes a simulator can produce on demand.

## Rule 4: test keys only

Requirements **3.6** and **3.7** cover key management: generating keys securely, storing them in approved places, rotating them, and using split knowledge and dual control for any manual clear-text key operation.

- **The HSM Simulator uses test LMKs by design.** It ships with the standard Thales test LMK set, so examples from the payShield documentation reproduce. Those LMKs are public. Any key encrypted under them is effectively in the clear, which is fine for test keys and unacceptable for anything else.
- **Never load production key components** into a simulator, a calculator or a developer laptop. If a production key has to be checked, compare key check values (KCVs) computed by the real HSM; the KCV identifies a key without exposing it.
- **Practise the procedures with test keys.** The [Keyshare Generator](/tools/app/keyshare-generator) splits a test key into components and recombines them, which is useful for rehearsing a key ceremony script or checking that your import code combines components in the right order, before the real ceremony with real custodians on a real HSM.

## What a simulator covers, and what it doesn't

| A simulator can show | A simulator cannot show |
|---|---|
| PIN blocks are built in the right format and translate correctly from TPK to ZPK | That your production HSM is certified (PCI PTS HSM or FIPS 140-2/140-3 Level 3) |
| MACs are generated and verified, and tampered messages are rejected | That your network segmentation and scope are correct |
| Field 52 is present when field 22 says a PIN was entered, and absent otherwise | Quarterly external ASV scans (11.3.2) or penetration testing (11.4) |
| Declines, timeouts and reversals are handled correctly | That key ceremonies follow split knowledge and dual control in practice |
| PANs are masked on screens, receipts and logs | Production access control, audit logging and monitoring (Requirements 7, 8 and 10) |
| No PIN block, CVV2 or track data is left in your app's output | PCI PIN Security, PTS POI device approval or P2PE validation |
| Test keys and their KCVs match between components | Anything about real cardholder data |

The left column is **functional security testing** of your own software, the kind requirement 6 expects as part of secure development. The right column belongs to your infrastructure, your operations and your assessor.

## Negative tests worth automating

Most PCI-relevant bugs show up on the unhappy path. With the Host Simulator answering as the host and the HSM Simulator answering as the HSM, these become repeatable tests:

1. **Tampered MAC.** Flip one bit of a MACed field and resend. The receiver must reject it, and must not log the full message with the PIN block while doing so. The [MAC calculation guide](/blogs/mac-calculation-iso9797) shows how to compute the expected MAC.
2. **PIN block built with the wrong PAN digits.** A terminal that uses the last 12 PAN digits including the check digit produces a block the HSM cannot decode correctly. Expect payShield error `20` from a strict HSM, or a decline with response code `55`. The [walkthrough](/blogs/iso8583-studio-vs-manual-testing) has values to reproduce it.
3. **Wrong key.** Encrypt with a TPK whose KCV does not match the one configured. The failure should be clean, with no clear PIN material in any error message.
4. **Timeout.** Hold the response in the Host Simulator until the client gives up. The client must send a reversal and must not record the transaction as approved.
5. **Malformed lengths.** Send an LLVAR field whose length prefix overruns the message. The parser must reject it without crashing or dumping the raw buffer to a log.
6. **Decline paths.** Return `05`, `51`, `55` and `91` and check what the user sees, what is printed and what is logged for each.

Each of these is a small test case, and each one gives an assessor something concrete: a test that ran and passed, not a statement that the behaviour is correct.

## Evidence you can hand over

Because everything above runs on test data, its output can be shared without redaction. For each release, keep:

- the test vectors and expected outputs (PIN blocks, MACs, KCVs) under version control with the code they test;
- the simulator configurations (templates and transaction rules) used for the run;
- the test reports and the log-scan results from Rule 2.

This is ordinary engineering hygiene that happens to answer assessment questions. It also catches regressions: a refactor that reintroduces PIN blocks into a debug log fails the scan the same day.

## FAQ

### Is ISO8583Studio PCI DSS certified?

No. Tools are not PCI DSS certified; organisations and their systems are assessed. ISO8583Studio is a development and testing tool, meant to be used with test data outside the cardholder data environment.

### Can I use real card numbers in a test environment if it is secured?

Only if that environment is part of your cardholder data environment and meets every applicable requirement (6.5.5). For almost every team, the right answer is test cards from the scheme or acquirer.

### Are numbers from a test card generator safe to use?

They are Luhn-valid, which is what parsers and validators check. Being Luhn-valid does not make a number fictional. Generate under test BINs your acquirer provides, or use published test cards.

### Can the HSM Simulator be used for production key ceremonies?

No. It uses the public Thales test LMKs and holds keys in ordinary memory. Production keys belong in a certified HSM under split knowledge and dual control.

### Does the simulator keep card data out of its own logs?

Assume it does not. With parsed logging on, the Host Simulator records the fields it receives, which is what makes it useful for debugging. That is safe with test data and a reason never to route production traffic through it.

### Does testing with a simulator reduce our PCI scope?

Not directly. Scope is set by where cardholder data flows in production. Keeping development and test free of real card data, which simulators make practical, does keep those environments out of scope.

### Where can I learn more about the tools mentioned here?

[What is ISO8583Studio?](/blogs/what-is-iso8583-studio) describes every simulator and tool, and [testing without a hardware HSM](/blogs/testing-without-hardware-hsm) covers the HSM Simulator in more depth.
