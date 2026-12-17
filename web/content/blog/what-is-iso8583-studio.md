---
title: "What Is ISO8583Studio? Payment Simulators and 77 Tools on Windows, macOS and Linux"
description: "ISO8583Studio is a free, open-source desktop app for payment developers: an ISO 8583 host, a payShield 10K HSM simulator, POS and APDU simulators and 77 EMV, PIN, key and MAC tools, 63 of them also in the browser."
date: "2025-01-15"
updated: "2026-12-17"
tags: [ISO8583Studio, payment testing, desktop tools, EMV, HSM, cross-platform]
tools: [/tools/app, /simulator/host, /simulator/hsm]
category: "Getting Started"
author: "Sourabh Kaushik"
read_time: "9 min read"
---

**ISO8583Studio** is a free, open-source (AGPL v3) desktop application for people who build and test card payment systems. It combines two things that usually live in separate places: **simulators** that stand in for the other side of a connection (an ISO 8583 host, a Thales payShield 10K HSM, a POS terminal, a smart card), and **77 calculators and decoders** for the EMV, PIN, key, MAC and encoding work that surrounds every authorization. It runs on Windows, macOS and Linux, and 63 of the 77 tools also run in the browser at [/tools/app](/tools/app) with nothing to install.

This page is the overview: what ships, what is still in development, how the desktop app and the browser tools relate, and what the app is not.

## The short version

| | |
|---|---|
| What it is | A desktop workbench for ISO 8583, EMV, HSM and payment-crypto testing |
| Price and licence | Free, open source under AGPL v3, source on [GitHub](https://github.com/hpkaushik121/Iso8583studio) |
| Platforms | Windows 10+, macOS (Intel and Apple silicon), Linux |
| Current release | 1.0.18 (December 2026) |
| Simulators | 9 in the catalogue: 5 you can use today, 4 in development |
| Tools | 77 in the desktop app, 63 of which also run in the browser |
| Built with | Kotlin and Compose Multiplatform |

## Who it is for

ISO8583Studio is built for the people who end up staring at hex when a transaction fails:

- **Acquirer, processor and switch engineers** who need a host to point a terminal at, or a client to fire messages at a host they are building.
- **POS and terminal developers** working through EMV data, PIN entry and the authorization fields a host expects.
- **HSM and key-management engineers** checking key check values, key blocks and PIN translation before anything touches production hardware.
- **QA and integration testers** who need the same input to give the same answer on every machine, with the intermediate values visible.

If your work involves **ISO 8583 messages**, **EMV chip data** or **payment cryptography**, it is meant for you.

## The simulators

The [simulators](/simulator) replace the counterpart you would otherwise wait for: a test host slot, a lab HSM, a terminal on a desk. Five are usable now; four are listed in the catalogue but still being built.

| Simulator | State | What it does |
|---|---|---|
| [Host Simulator](/simulator/host) | Available | ISO 8583 host in Server, Client or Proxy mode over TCP/IP, REST or serial, with transaction rules and a live request/response view |
| [HSM Simulator](/simulator/hsm) | Available | Emulates a Thales payShield 10K: 44 host commands over TCP, with the standard Thales test LMK set |
| [HSM Command Console](/simulator/hsm-command-console) | Beta | A host-command client for sending payShield commands and reading decoded responses |
| [POS Simulator](/simulator/pos) | Beta | Terminal side of a transaction, including EMV and contactless flows |
| [APDU Simulator](/simulator/apdu) | Beta | Card session and TLV: command/response pairs between terminal and card |
| Switch, Issuer, ATM, ECR | In development | Listed on the site; not ready for use yet |

### Host Simulator

The Host Simulator is the most used part of the app. In **Server** mode it binds to a port and answers whatever connects to it; in **Client** mode it connects out and sends messages you build; in **Proxy** mode it sits between two systems and shows you every message passing through. Responses come from **transaction rules**: each rule matches an MTI and a processing code (field 3, with `*` as a wildcard), and the first match wins. Response fields can be literal values or placeholders: `[SV]` echoes the request value (for the STAN, RRN or amount), `[TIME]` fills a timestamp at the field's length, and `[RAND]` generates digits for an authorization code. The ISO 8583 template that defines every bit can be imported as YAML, so the simulator parses exactly the dialect your partner uses.

There is a worked example of a full 0200/0210 test in [ISO8583Studio vs manual testing](/blogs/iso8583-studio-vs-manual-testing).

### HSM Simulator

The HSM Simulator answers Thales payShield 10K host commands over TCP: key generation and import (`A0`, `A6`), PIN translation (`CA`, `CI`, `G0`), PIN verification (`DA`, `DC`), MAC and data encryption, and more. All 44 implemented commands are listed in [the payShield command reference](/blogs/thales-payshield-host-commands-complete-list). Because it ships with the standard Thales **test** LMK set, examples from the Thales documentation reproduce, and nothing it holds is a real secret. It is for development and integration, not a replacement for a certified HSM in production.

## The 77 tools

The tools are grouped the way payment engineers work. Counts below are for the whole desktop catalogue; the browser column shows how many of each group also run at [/tools/app](/tools/app).

| Group | What is in it | Browser |
|---|---|---|
| [EMV & Card Tools](/tools/emv-tools) | Cryptogram validation (EMV 4.1, 4.2, Mastercard, VSDC), SDA and DDA verification, CAP tokens, ATR parser, EMV data parser and tag dictionary, TVR/TSI/AIP/CVM/TTQ decoders; desktop adds issuer-script secure messaging, HCE keys, M/Chip data storage keys and ICC dynamic number | 18 of 23 |
| [Cryptographic Tools](/tools/cipher-tools) | AES, DES/3DES, RSA, ECDSA, hashes, Thales RSA, format-preserving encryption | 7 of 7 |
| [Key Management](/tools/key-tools) | DEA keys, key shares, Thales keys and key blocks, TR-31, certificates, RSA DER, ASN.1; desktop adds Futurex, Atalla and SafeNet key calculators | 8 of 11 |
| [PIN Block & Payment Utilities](/tools/pin-tools) | PIN blocks (TDES and AES), IBM 3624 offset, Visa PVV, bitmap calculator, POS data decoders; desktop adds the ISO 8583 message parser, PIN block translation, DUKPT PIN, AS2805 and ZKA calculators | 9 of 14 |
| [Card Validation](/tools/card-validation) | CVV, Mastercard CVC3, test card generator, CAVV/AAV decoder; desktop adds Amex CSC | 4 of 5 |
| [DUKPT Tools](/tools/dukpt-tools) | DUKPT with TDES and AES (ANSI X9.24-3) | 2 of 2 |
| [MAC Tools](/tools/mac-tools) | ISO/IEC 9797-1, ANSI X9.9/X9.19, AS2805.4.1, TDES-CBC, HMAC, CMAC, retail MAC | 7 of 7 |
| [Data Converters](/tools/utility-tools) | Base64, Base94, BCD, character encodings, check digits, Track 2, Julian dates, bitwise operations | 8 of 8 |

Every tool shows its inputs, the intermediate values and the result, so you can compare step by step with your own implementation rather than only seeing "match" or "no match". Where a standard publishes test vectors, the tools reproduce them: the AES DUKPT derivation in release 1.0.18, for example, follows ANSI X9.24-3 and matches its published vectors.

## Desktop app or browser tools?

The 63 browser tools are not a separate product. They are the desktop app's own Kotlin code compiled to WebAssembly, so a calculation gives the same answer in both. Nothing you type into a browser tool leaves the page.

Use the **browser** for a one-off check: decode a TVR, build a PIN block, verify a CVV against a test vector, compute a bitmap. Use the **desktop app** when you need:

- any **simulator** (they open network ports, which a web page cannot);
- the **14 desktop-only tools**, including the ISO 8583 message parser, PIN block translation between a terminal key and a zone key, DUKPT PIN, the Futurex, Atalla and SafeNet key calculators, AS2805, ZKA and Amex CSC;
- saved configurations, templates and logs that persist between sessions.

## Runs the same on Windows, macOS and Linux

Payment teams rarely share one operating system. Backend engineers are on Linux, terminal and mobile developers on macOS, operations and partner banks on Windows. A tool that works on only one of them leads to duplicated scripts and screenshots that do not match.

ISO8583Studio is one Kotlin and Compose Multiplatform codebase, so the parser, the crypto and the simulators are the same code on every platform. A PIN block or a MAC computed on a Windows laptop matches the one computed on a Linux build server, and a bug report can include the exact inputs for anyone to reproduce.

At release 1.0.18 the downloads are:

- **Windows:** an `.exe` installer that bundles its own Java runtime.
- **macOS:** a `.dmg` for Intel and a separate one for Apple silicon, both with a bundled runtime.
- **Linux:** a `.deb` for Debian and Ubuntu (amd64). Other distributions build from source with JDK 17 or newer and one Gradle task.

The [download page](/download) always lists the current installers with their SHA-256 checksums, and the [installation guide](/blogs/getting-started-installation-guide) covers first launch on each platform.

## What it is not

Knowing the boundaries saves time:

- **Not a certification tool.** It does not replace a card scheme's or acquirer's certification test suite, and passing a test here is not a scheme approval.
- **Not a production HSM.** The HSM Simulator uses test LMKs and holds keys in ordinary memory. Production keys belong in a certified HSM.
- **Not a payment switch.** The Host Simulator answers from rules you write. It does not route to issuers, hold balances or settle.
- **Not a compliance shortcut.** It helps you test cryptography and message handling with test data; it does not make a system PCI DSS compliant. See [PCI DSS and payment testing](/blogs/pci-compliance-testing-tools) for where a simulator fits.

## Getting started

1. Download the installer for your platform from [/download](/download).
2. Open **Host Simulator**, create a Server configuration on a free port and load or build an ISO 8583 template.
3. Add one transaction rule (MTI `0200`, processing code `000000`, field 39 `00`) and press **Start**.
4. Point your terminal or client at it, or open a second Host Simulator in Client mode and send a message from the **Send Message** tab.

For a single calculation, skip the install and open [the browser tools](/tools/app).

## FAQ

### Is ISO8583Studio free?

Yes. It is free to download and use, and the source is published on GitHub under the AGPL v3 licence.

### How many tools does ISO8583Studio have?

The desktop catalogue has 77 tools across EMV, cryptography, key management, PIN and payment utilities, card validation, DUKPT, MAC and data conversion. 63 of them also run in the browser. The simulators are counted separately: five are usable today and four are in development.

### Does it work on Linux and Apple silicon Macs?

Yes. Release 1.0.18 publishes a `.deb` for Debian and Ubuntu and a native Apple silicon `.dmg` alongside the Intel one. Other Linux distributions can build it from source with JDK 17 or newer.

### Do I need Java installed?

Not for the Windows and macOS installers, which bundle their own runtime. Building from source needs JDK 17 or newer.

### Can I use it without installing anything?

For the 63 browser tools, yes: open [/tools/app](/tools/app). The simulators and the 14 desktop-only tools need the desktop app.

### Does the HSM Simulator replace a real payShield?

For development and integration testing, it answers the 44 payShield 10K host commands it implements, using the Thales test LMKs. It is not a certified device and must never hold production keys.

### Does my data leave my machine?

The browser tools compute in the page and send nothing. The desktop simulators talk only to the addresses and ports you configure. Use test cards and test keys in any case; see the [PCI testing guide](/blogs/pci-compliance-testing-tools) for test-data rules.

### Is ISO8583Studio the same as other tools called "ISO 8583 Studio"?

No. This is the desktop app and site at iso8583.studio, published by AiCortex Solutions. Other products with similar names are unrelated.
