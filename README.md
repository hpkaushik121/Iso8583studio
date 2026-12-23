<h1 align="center">
  <a href="https://iso8583.studio/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/readme/logo-dark.png">
      <source media="(prefers-color-scheme: light)" srcset="assets/readme/logo-light.png">
      <img src="assets/readme/logo-light.png" alt="ISO8583Studio" width="340">
    </picture>
  </a>
</h1>

<p align="center">
  <a href="https://github.com/hpkaushik121/Iso8583studio/releases/latest"><img src="https://img.shields.io/github/v/release/hpkaushik121/Iso8583studio?label=release&color=1e88e5" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL%20v3-26a69a" alt="License: AGPL v3"></a>
  <img src="https://img.shields.io/badge/Windows-10%2B-0078D4" alt="Windows 10 or later">
  <img src="https://img.shields.io/badge/macOS-Intel%20%26%20Apple%20silicon-black?logo=apple" alt="macOS, Intel and Apple silicon">
  <img src="https://img.shields.io/badge/Linux-.deb-555555?logo=linux&logoColor=white" alt="Linux .deb">
  <img src="https://img.shields.io/badge/Kotlin-Compose%20Multiplatform-7F52FF?logo=kotlin&logoColor=white" alt="Kotlin and Compose Multiplatform">
</p>

<p align="center"><b>The open-source test bench for card payments. Every side of the transaction, simulated on your laptop.</b></p>

<p align="center">
  <img src="assets/readme/hero.gif" alt="ISO8583Studio in motion: a POS simulator sends a 0200, the Host Simulator parses its fields, asks the HSM Simulator to translate the PIN block with a CA command, gets CB 00 back, and answers the terminal with an approved 0210." width="880">
</p>

ISO8583Studio is a free desktop app for people who build and test card payment systems. It puts two things in one place: **simulators** that stand in for the other end of a connection (an ISO 8583 host, a Thales payShield 10K HSM, a POS terminal, a smart card), and **77 calculators and decoders** for the EMV, PIN, key and MAC work around every authorization. It runs on Windows, macOS and Linux, and 63 of the tools also run [in your browser](https://iso8583.studio/tools/app) with nothing to install.

<p align="center">
  <a href="https://iso8583.studio/">Website</a> ·
  <a href="https://iso8583.studio/download">Download</a> ·
  <a href="https://iso8583.studio/simulator">Simulators</a> ·
  <a href="https://iso8583.studio/docs">Docs</a> ·
  <a href="https://iso8583.studio/tools/app">Browser tools</a>
</p>

## Install

<p>
  <a href="https://iso8583.studio/download"><img src="https://img.shields.io/badge/Download-Windows%20.exe-0078D4?style=for-the-badge" alt="Download ISO8583Studio for Windows (.exe)"></a>
  <a href="https://iso8583.studio/download"><img src="https://img.shields.io/badge/Download-macOS%20.dmg-black?style=for-the-badge&logo=apple" alt="Download ISO8583Studio for macOS (.dmg)"></a>
  <a href="https://iso8583.studio/download"><img src="https://img.shields.io/badge/Download-Linux%20.deb-555555?style=for-the-badge&logo=linux&logoColor=white" alt="Download ISO8583Studio for Linux (.deb)"></a>
</p>

The [download page](https://iso8583.studio/download) and the [latest release](https://github.com/hpkaushik121/Iso8583studio/releases/latest) carry the same files:

| Platform | File | Notes |
|---|---|---|
| Windows 10+ | `ISO8583Studio-<version>.exe` | Bundles its own Java runtime |
| macOS, Apple silicon | `ISO8583Studio-<version>-arm64.dmg` | Bundles its own Java runtime |
| macOS, Intel | `ISO8583Studio-<version>.dmg` | Bundles its own Java runtime |
| Debian, Ubuntu (amd64) | `ISO8583Studio-<version>.deb` | Other distributions: build from source |

> **Check what you downloaded.** Each release has a `SHA256SUMS.txt`; compare it before you install. The builds are not code-signed yet, so Windows SmartScreen and macOS Gatekeeper ask once on first launch.

From source (JDK 17 or newer):

```bash
git clone https://github.com/hpkaushik121/Iso8583studio.git && cd Iso8583studio
./gradlew run
```

## How it works

Each simulator replaces one party you would otherwise wait for: a test host slot, a lab HSM, a terminal on a desk. They talk to each other, or to the real system you are building.

```mermaid
flowchart LR
    C[APDU Simulator<br/>card and TLV] <-->|APDU| P[POS Simulator<br/>EMV and contactless]
    P -->|0200 request| H[Host Simulator<br/>server, client or proxy]
    H -->|0210 response| P
    H <-->|payShield host commands| S[HSM Simulator<br/>payShield 10K, test LMK]
    Y[Your system<br/>terminal, switch or host] <-.->|TCP, REST or serial| H
    Y <-.->|TCP| S
    T[77 tools<br/>EMV, PIN, keys, MAC] -.->|check any value by hand| H
```

## Features

- **Host Simulator.** An ISO 8583 host in Server, Client or Proxy mode over TCP/IP, REST or serial, with a live request and response view.
- **Answers from rules you write.** A rule matches an MTI and a processing code (`*` is a wildcard) and the first match wins. Response fields are literals or placeholders: `[SV]` echoes the request, `[TIME]` fills a timestamp, `[RAND]` makes an authorization code.
- **Your dialect, not ours.** The ISO 8583 template that defines every bit imports as YAML, so the simulator parses the format your partner uses.
- **HSM Simulator.** Emulates a Thales payShield 10K over TCP: 44 host commands for keys, PIN, MAC, RSA and DUKPT, with the standard Thales test LMK set, so examples from the Thales manuals reproduce.
- **HSM Command Console** (beta). A host-command client that sends payShield commands and reads the decoded response.
- **POS Simulator** (beta). The terminal side of a transaction, including EMV and contactless flows.
- **APDU Simulator** (beta). A card session, command and response pairs with TLV decoded.
- **77 tools.** EMV cryptograms and decoders, PIN blocks, key blocks and TR-31, DUKPT (TDES and AES), MACs, CVV, converters.
- **Every step visible.** A tool shows its inputs, the intermediate values and the result, so you can compare with your own implementation line by line.
- **Same answer everywhere.** One Kotlin codebase runs on Windows, macOS, Linux and, compiled to WebAssembly, in the browser. A PIN block computed on one matches the others.
- **Stays on your machine.** The simulators listen on ports you choose, and nothing typed into a browser tool leaves the page.

Switch, Issuer, ATM and ECR simulators are listed in the app and still in development.

## Host Simulator

<p align="center">
  <img src="assets/readme/host.gif" alt="The Host Simulator receives a raw 0200, colours each segment as it parses MTI, bitmap and fields 2, 3, 4, 11, 41 and 49, then a transaction rule matching MTI 0200 builds the 0210 response with DE39 = 00." width="880">
</p>

Bind a port in **Server** mode and answer whatever connects, connect out in **Client** mode with messages you build, or sit between two systems in **Proxy** mode and read every message that passes.

<p align="center">
  <img src="docs/images/docs/host-simulator/host-handler.png" alt="The Host Simulator's message parser in the desktop app: a raw ISO 8583 message in hex, the list of parsed fields, and field 25 decoded as a POS condition code." width="880">
</p>

Messages can also be read and written as JSON, XML or key-value pairs, mapped with a YAML file:

```yaml
formatType: JSON
mti:
  nestedKey: header.messageType
fieldMappings:
  "2":
    nestedKey: card.pan
    description: "Primary Account Number"
  "4":
    nestedKey: transaction.amount
    description: "Transaction Amount"
  "11":
    nestedKey: header.traceNumber
    description: "Systems Trace Audit Number"
settings:
  prettyPrint: true
  encoding: UTF-8
```

Guide: [iso8583.studio/simulator](https://iso8583.studio/simulator).

## HSM Simulator

<p align="center">
  <img src="assets/readme/hsm.gif" alt="A console sends the payShield command A0 to the HSM Simulator and gets A1 00 with a ZPK under the LMK and its check value, decoded field by field, then sends NC diagnostics and gets ND 00." width="880">
</p>

Point your host at it instead of a lab HSM: key generation and import (`A0`, `A6`), PIN translation (`CA`, `CI`, `G0`), PIN verification (`DA`, `DC`), CVV (`CW`, `CY`), MAC and data encryption. It holds test LMKs in ordinary memory, so nothing in it is a real secret and it is not a replacement for a certified HSM.

## Tools

<p align="center">
  <img src="assets/readme/tools.gif" alt="The PIN block tool builds an ISO 9564 format 0 block for PIN 1234 and PAN 4111111111111111: PIN field 041234FFFFFFFFFF XOR PAN field 0000111111111111 gives 041225EEEEEEEEEE." width="880">
</p>

| Group | What is in it | In the browser |
|---|---|---|
| EMV and card | Cryptogram validation (EMV 4.1, 4.2, Mastercard, VSDC), SDA and DDA, CAP tokens, ATR and EMV data parsers, TVR, TSI, AIP, CVM and TTQ decoders | 18 of 23 |
| PIN block and payment | PIN blocks (TDES and AES), IBM 3624 offset, Visa PVV, bitmap calculator, ISO 8583 message parser, PIN translation, DUKPT PIN | 9 of 14 |
| Key management | DEA keys, key shares, Thales keys and key blocks, TR-31, certificates, RSA DER, ASN.1 | 8 of 11 |
| Data converters | Base64, Base94, BCD, character encodings, check digits, Track 2, Julian dates, bitwise operations | 8 of 8 |
| Cryptography | AES, DES and 3DES, RSA, ECDSA, hashes, format-preserving encryption | 7 of 7 |
| MAC | ISO/IEC 9797-1, ANSI X9.9 and X9.19, AS2805.4.1, TDES-CBC, HMAC, CMAC, retail MAC | 7 of 7 |
| Card validation | CVV, Mastercard CVC3, test card generator, CAVV and AAV decoder | 4 of 5 |
| DUKPT | TDES and AES (ANSI X9.24-3) | 2 of 2 |

The browser tools at [iso8583.studio/tools/app](https://iso8583.studio/tools/app) are the desktop app's own Kotlin code compiled to WebAssembly. Each one has a deep link, `/tools/app/#<tool-id>`; the ids are in [`ToolCatalog.kt`](tools-ui/src/commonMain/kotlin/in/aicortex/iso8583studio/tools/ToolCatalog.kt).

Tools marked "reference implementation" in the app (Futurex, Atalla, SafeNet, Amex CSC, ZKA, AS2805, Visa HCE, DS partial key, issuer scripting SM) follow public descriptions and stay off the web list until they are checked against the vendor specification.

## What it is not

- **Not a certification tool.** Passing a test here is not a scheme approval.
- **Not a production HSM.** Production keys belong in a certified HSM.
- **Not a payment switch.** The Host Simulator answers from your rules. It does not route, hold balances or settle.
- **Not a compliance shortcut.** It helps you test with test data; it does not make a system PCI DSS compliant.

## Build from source

```bash
./gradlew run                                   # run the desktop app
./gradlew :composeApp:packageDeb                # package for the OS you are on (also packageDmg, packageExe)
./gradlew :cryptocalc:jvmTest :cryptocalc:wasmJsNodeTest   # known-answer tests on both targets
```

The browser tools and the website:

```bash
./gradlew :tools-web:copyWebDist                # Kotlin/Wasm bundle into web/public/app
cd web && npm install && npm run build
```

| Module | What it holds |
|---|---|
| `iso-core-lib` | ISO 8583 parsing and building (Kotlin Multiplatform: JVM and Wasm) |
| `cryptocalc` | Pure-Kotlin DES, TDES, AES, RSA, EC and MAC primitives and the payment calculations on top |
| `tools-ui` | The Compose screens shared by the desktop app and the web shell |
| `tools-web` | The WebAssembly shell that hosts those screens in the browser |
| `composeApp` | The desktop app and the simulators |
| `web` | The Angular site at iso8583.studio |

The desktop look is guarded by golden screenshots: `./gradlew :composeApp:desktopTest -Pgolden=compare`.

### The animations in this README

The GIFs above are recorded from small HTML, CSS and JavaScript scenes in [`assets/readme/scenes`](assets/readme/scenes). Open any of them in a browser to watch it live. To record them again after an edit (needs `npm install` in `web/` and ffmpeg):

```bash
node assets/readme/render.mjs            # every scene, plus the logo
node assets/readme/render.mjs hero       # one scene
```

## Contributing

1. Fork the repository and create a branch: `git checkout -b feature/your-change`.
2. Make the change and run the tests: `./gradlew test`.
3. Open a pull request that says what changed and how you checked it.

For a bug, open an [issue](https://github.com/hpkaushik121/Iso8583studio/issues) with your OS, the app version, the steps and the exact inputs (test data only, never production keys or card numbers).

## License

[GNU Affero General Public License v3.0](LICENSE). If you modify ISO8583Studio and distribute it, or offer it to users over a network, you must release your modified source under the same license.

Thales and payShield are trademarks of their owner. ISO8583Studio is an independent project and is not affiliated with or endorsed by Thales or any card scheme.
