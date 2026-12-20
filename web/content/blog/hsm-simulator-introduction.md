---
title: "HSM Simulator Introduction: Why Payment Teams Simulate PayShield 10K"
description: "Learn what an HSM does, why software simulation matters, and how ISO8583Studio’s PayShield 10K–compatible HSM Simulator accelerates payment development."
date: "2025-04-20"
updated: "2026-12-17"
tags: [HSM, PayShield, payment-security, simulation]
tools: [/simulator/hsm]
category: "HSM Simulator"
author: "Sourabh Kaushik"
read_time: "7 min read"
---

Every switch, issuer host and acquirer host that touches PINs, MACs or card verification values calls a hardware security module. During development that HSM is usually shared, remote, or not there yet. ISO8583Studio's [HSM Simulator](/simulator/hsm) answers Thales payShield-style host commands over TCP so the application can be built and tested before it ever sees the real device. This post explains what the HSM does in a payment flow, what a host command looks like on the wire, and works one PIN translation through by hand.

## What the HSM does in a payment flow

An HSM keeps keys inside tamper-resistant hardware and performs operations with them on request. The host application never sees a clear key. In card payments the common jobs are:

| Job | Typical payShield command | When it runs |
|---|---|---|
| Translate a PIN from terminal key to zone key | `CA` | Acquirer receives a PIN block from a terminal and forwards it |
| Translate a DUKPT PIN to a zone key | `CI`, `G0` | Acquirer receives a PIN block encrypted with a DUKPT key from a terminal |
| Verify a PIN | `DA` (IBM offset), `DC` (Visa PVV) | Issuer checks the PIN against an offset or PVV |
| Generate and verify MACs | `M6`, `M8` | Message authentication on host-to-host links |
| Generate keys | `A0` | Key set-up and rotation |
| Diagnostics | `NC`, `NO` | Health checks, start-up |

Keys sent to and from the HSM are encrypted under the **LMK** (Local Master Key), which never leaves the device. A key "under LMK" is just ciphertext to the host application, which stores it in a database and passes it back with each command.

## Why simulate it

- **Availability.** A shared lab HSM is a queue. A simulator per developer, per CI job, is not.
- **Observability.** A real HSM tells you `15` or `24`. The simulator logs each step: which key was decrypted with which LMK pair, the clear PIN block, the format conversion.
- **Negative tests.** Errors, delays and timeouts can be produced on purpose.
- **No key ceremony.** Test LMKs and test keys are generated in seconds.

What it does not replace: production key custody, the device's physical security, or the final test against the real HSM model and firmware your production uses.

## What the simulator implements

The simulator has a Thales payShield personality (payShield 9000/10K command set) and its host command set includes: `NC`, `NO`, `VR`, `VT`, `GK`, `GC`, `FK`, `A0`, `A6`, `A8`, `BU`, `KA`, `BW`, `BG`, `BA`, `BC`, `CA`, `CI`, `G0`, `JC`, `JE`, `JG`, `NG`, `DA`, `DC`, `DE`, `DG`, `EE`, `M0`, `M2`, `M4`, `M6`, `M8`, `MY`, `GW`, `GM`, `EI`, `EO`, `EW`, `EY`, `PM`, `LA`, `LE`, `LD`. A code it does not implement gets error `80`.

The running simulator has five tabs: **HSM Handler** (start/stop and live traffic), **Key Management** (generate or regenerate the LMK per slot, choosing scheme and algorithm), **Host Commands**, **Secure Commands** and **Logs**.

## The wire format

With default settings a request is:

```text
[2-byte length, optional] [message header, 4 chars] [command code, 2 chars] [fields] [%LMK id, optional]
```

and the response is:

```text
[2-byte length, optional] [same header] [response code] [error code, 2 digits] [fields]
```

The response code is the command code with the second letter advanced by one: `NO` → `NP`, `CA` → `CB`, `A0` → `A1`. The header is echoed so the host can match responses to requests.

Two settings on the configuration's **Network** tab decide the framing and must match your client:

- **TCP/IP Length Header**: when on, each message is preceded by a 2-byte big-endian length. Off by default.
- **Message Header Length**: default 4 characters, 0 to 12.

The default listening address is `127.0.0.1` port 8080.

## Worked example 1: health check with `NO`

The client sends the HSM status command with length header on:

```text
00 08 30 30 30 30 4E 4F 30 30
      0  0  0  0  N  O  0  0
```

`00 08`: 8 bytes follow. `0000`: header. `NO`: command. `00`: mode flag (return status information).

The simulator answers:

```text
00 1A 30 30 30 30 4E 50 30 30 33 31 36 34 31 34 34 38 2D 30 30 30 31 31 39 31 30 30
      0  0  0  0  N  P  0  0  3  1  6  4  1  4  4  8  -  0  0  0  1  1  9  1  0  0
```

| Part | Value | Meaning |
|---|---|---|
| Length | `00 1A` | 26 bytes |
| Header | `0000` | Echoed |
| Response code | `NP` | `NO` + 1 |
| Error code | `00` | No error |
| I/O buffer size | `3` | |
| Ethernet type | `1` | |
| TCP sockets | `64` | |
| Firmware number | `1448-0001` | |
| DSP fitted | `1` | |
| DSP firmware | `9100` | |

`NO`, `NC`, `VR`, `VT` and `GK` work before an LMK is loaded. Every other command returns error `15` until the LMK slot it uses has a key, for example `0000CB15` for a `CA`. Generate the LMK on **Key Management** first.

## Worked example 2: what a `CA` PIN translation does

A terminal encrypts PIN `1234` for card `4761739001010119` under its TPK and sends it to the acquirer. The acquirer asks the HSM to re-encrypt it under the ZPK it shares with the network.

**The request fields, in order:**

| Field | Example | Notes |
|---|---|---|
| Header + command | `0000CA` | |
| Source TPK | `U` + 32 hex | TPK encrypted under the LMK, `U` = double length |
| Destination ZPK | `U` + 32 hex | ZPK encrypted under the LMK |
| Maximum PIN length | `12` | |
| Source PIN block | 16 hex | The block from the terminal, under the TPK |
| Source format | `01` | ISO 9564 format 0 |
| Destination format | `01` | ISO 9564 format 0 |
| Account number | `173900101011` | 12 rightmost PAN digits excluding the check digit |

**The response:** `0000CB00` + PIN length (`04`) + the new 16-hex PIN block under the ZPK + destination format (`01`).

**The PIN block arithmetic inside**, which you can check by hand with clear test keys:

```text
PIN field     041234FFFFFFFFFF      0, length 4, PIN, F padding
PAN field     0000173900101011      0000 + account number
Clear block   041223C6FFEFEFEE      XOR of the two
```

Encrypted with triple DES under a ZPK of `0123456789ABCDEF FEDCBA9876543210` (check value `08D7B4`), the block becomes `AC0708A3C923D34D`. Repeat both steps in the browser with the [PIN Block Calculator](/tools/app/pin-block-calculator) and the [DES Calculator](/tools/app/des-calculator).

In the simulator, the **Logs** tab shows each stage of this for a real `CA`: the parsed fields, the TPK and ZPK decrypted under their LMK pairs, the clear PIN block, and the output, which is what you need when the issuer says "PIN incorrect" and you suspect the translation.

The encrypted keys in a `CA` must come from the same simulator instance and LMK, for example from an `A0` (generate key) command. Key cryptograms from a real HSM, or from a simulator with a different LMK, will decrypt to different keys.

## Sending commands by hand

The [HSM console](/simulator/hsm-command-console) (HSM Host Console in the app) is the client side: it connects to an HSM, simulated or real, and has **Console**, **Parser**, **Scenario**, **Load Test** and **Logs** tabs. Use it to send a `NO` before pointing your application at the simulator, to replay a scenario of commands, or to measure throughput.

## Common mistakes

- **Length header mismatch.** If the client sends a 2-byte length and the simulator expects none (or the reverse), the command code is read from the wrong offset.
- **Wrong header length.** A 6-character header against a 4-character setting shifts every field by two.
- **No LMK loaded.** Everything except the diagnostic commands answers error `15`.
- **Account number with the check digit.** payShield commands take the 12 rightmost digits *excluding* the check digit.
- **Mixing key cryptograms between HSMs.** Keys under one LMK mean nothing under another.
- **Expecting binary fields as hex.** Some commands carry binary data; check the command's field definition.

## FAQ

### Is the simulator a certified payShield replacement?

No. It implements the host command protocol for development and testing. Final testing belongs on the HSM model and firmware you run in production.

### Which port does it listen on?

`127.0.0.1:8080` by default. Change it on the **Network** tab of the configuration; set the address to `0.0.0.0` or the machine's LAN address to accept connections from other machines.

### What does error 80 mean?

The simulator does not implement that command code. Error `15` means the LMK slot is empty or the command failed to process.

### Can I use LMK identifiers other than 00?

Yes. Append `%` and the two-digit LMK id to a command to select a slot, as on a real payShield with multiple LMKs.

### Does it support Futurex or other vendors?

The host command implementation described here is the Thales payShield one. For key calculations for other vendors, see the browser tools such as the [Thales key tools](/tools/app/thales-keys) and the key block calculators.
