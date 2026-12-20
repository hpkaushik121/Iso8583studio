---
title: "Host Simulator Setup Guide: Gateways, Modes, and TCP/IP Basics"
description: "Configure ISO8583Studio’s Host Simulator: Server, Client, and Proxy modes, TCP/IP, and gateway types for realistic payment testing."
date: "2025-03-25"
updated: "2026-12-17"
tags: [host-simulator, ISO8583, payment-testing, gateway]
tools: [/simulator/host]
category: "Host Simulator"
author: "Sourabh Kaushik"
read_time: "7 min read"
---

This guide takes ISO8583Studio's [Host Simulator](/simulator/host) from a fresh install to a running host that approves a POS purchase, with the exact settings and the bytes you should see. It then covers the other two gateway modes, Client and Proxy, and the settings that most often stop a first connection.

## Choose the gateway mode by who connects to whom

| Mode | The simulator... | Use it when |
|---|---|---|
| **Server** | listens for connections and answers requests from its rules | Your terminal, ATM or middleware needs a host to talk to |
| **Client** | connects out to a host and sends messages you compose | You are testing a host or switch and need a terminal-side sender |
| **Proxy** | listens on one side and forwards to a real host on the other | You want to log, inspect or reformat traffic between two existing systems |

Pick the mode by connection direction, not by business role. If your system opens the TCP connection, the simulator is the Server.

## Worked example: a Server for a POS terminal

The goal: a terminal on the same machine connects to port 5000, sends a 0200 purchase in a packed-BCD dialect with a TPDU and a 2-byte length header, and gets a 0210 approval.

### 1. Create the configuration

Open **Host Simulator** from the home screen and click **New configuration**. The editor has four pages: **Gateway Type**, **Transmission Settings**, **Log Settings** and **Advanced Options**.

### 2. Gateway Type

- Select **Server** ("Accept incoming connections").
- **Simulator Name**: `POS host 5000`. **Description**: what it is for.

### 3. Transmission Settings

- **Transmission type**: **Synchronous** (wait for the response before the next request). Choose **Asynchronous** for links that carry several requests at once.
- **Incoming Connections**: connection type **TCP/IP**. Under **Network Configuration**, **IP Address** `127.0.0.1` and **Port** `5000`. Leave the IP address blank to listen on every interface (needed if the terminal is another device on the network).
- **Incoming Message Length**: `BCD`, the 2-byte header this terminal uses (`00 74` for a 74-byte message). Use `HEX_HL` for a 2-byte binary big-endian header, `STRING_4` for four ASCII digits, `HEX_LH` for little-endian, `NONE` for no header.
- **Additional Settings**: **Connection Timeout** 30 seconds, **Max Concurrent Connections** 100 (the defaults).

### 4. Log Settings

- **Logfile name** and **Max size (MB)** (defaults `logs.txt` and 10).
- Tick **Write Raw data** and **Parsed data**. Raw hex is what you will need when the parse looks wrong.

Click **Save All Configurations**, then **Launch Host Simulator**.

### 5. Check the field template

In the running simulator, open the **ISO8583 Template** tab. The default template already matches this terminal: TPDU on, packed BCD MTI and numeric fields, `AN` text fields, one-byte BCD length prefixes. For other dialects, change field definitions here: **Bit Type** (`BCD`, `BINARY`, `AN`, `ANS`), **Bit Length** (`FIXED`, `LLVAR`, `LLLVAR`), **Max Length**. The advanced options hold **Iso8583 use Ascii** (ASCII MTI and length prefixes) and **Don't use TPDU Header**.

### 6. Add a response rule

Open the **Settings** tab (**Transaction Simulator**) and add a transaction:

- **Description** `Purchase approve`, **MTI** `0200`, **Processing Code** `000000`.
- Fields: 3, 4, 11, 24, 41, 42 = `[SV]` (copy from request); 12 = `[TIME]`; 13 = `[DATE]`; 37 = `[AUTO]`; 38 = `[RAND]`; 39 = `00`.

Add a second one for **MTI** `0800`, **Processing Code** `*`, fields 11, 24 and 41 = `[SV]`, 39 = `00`, so the terminal's echo test is answered. Click **Save All**. The [transaction rules guide](/blogs/host-simulator-transaction-rules) explains matching and every placeholder.

### 7. Start and send a test

On the **ISO8583 Transaction** tab click **Start**. The status changes from "Gateway Stopped" and the connection count updates as clients connect.

Send this request from the terminal, or from a script (the [TCP connections guide](/blogs/host-simulator-tcp-connections) has a 20-line Python client):

```text
00 74 60 00 01 00 00 02 00 30 20 05 80 20 C0 00 00 00 00 00 00 00 00 00 25 00 00 01 23 00 21 00
01 00 36 47 61 73 90 01 01 01 19 D2 91 22 01 10 00 00 00 00 00 54 45 52 4D 30 30 30 31 4D 45 52
43 48 41 4E 54 30 30 30 30 30 30 31
```

That is a 0200 for 25.00, STAN `000123`, terminal `TERM0001`, with fields 3, 4, 11, 22, 24, 25, 35, 41 and 42. The simulator answers with a 0210 like this one (time, date, RRN and authorization code vary):

```text
00 74 60 00 00 00 00 02 10 30 38 01 00 0E C0 00 00 00 00 00 00 00 00 00 25 00 00 01 23 26 12 17
10 30 15 12 17 00 01 00 00 00 00 00 01 34 38 32 39 31 33 30 30 54 45 52 4D 30 30 30 31 4D 45 52
43 48 41 4E 54 30 30 30 30 30 30 31
```

Field 39 is `30 30` (`00`, approved). The tab shows **Formatted Request**, **Formatted Response**, **Raw Request (Hex)** and **Raw Response (Hex)**; the **Logs** tab keeps the history.

### 8. Make it misbehave

Two controls on the same tab are useful as soon as the happy path works:

- **Hold**: with a number of seconds set (default 60), the simulator holds each response until the timer runs out or you press **Send**. Set it above your terminal's timeout to force the reversal path.
- **SIM** opens the simulation settings: response delay and jitter, dropped or late responses, refused or reset connections, and a weighted decline mix for field 39 via the `[SIMRC]` placeholder.

## Client mode

In **Client** mode the simulator connects out. Under **Outgoing Connections**, set **Destination Server** (IP and port) and **Outgoing Message Length** to match the host you are testing. Then use the **Send Message** tab: compose the MTI, TPDU and fields (the wire hex updates as you edit), or **Paste & Decode** a captured hex. Saved messages can be exported and imported as JSON. In asynchronous mode use **Connect** first to keep one connection open across sends. The **Load Test** tab sends the same message repeatedly to measure the host's throughput and latency.

## Proxy mode

In **Proxy** mode the simulator listens on the incoming side and forwards each request to the destination, returning the host's response to the client. Incoming and outgoing sides have separate length settings and separate field templates (**Source** and **Destination**), so the proxy can join a terminal using a BCD-style header to a host using a binary one. Every message is logged in both directions, which makes it a good way to capture traffic between two systems you do not control.

## Other connection types

Besides TCP/IP, each side can be **RS232** (COM port and baud rate), **Dial-up** (phone number) or **REST API**. REST mode carries the message as JSON, XML, hex or plain key-value text over HTTP; see [REST API mode](/blogs/host-simulator-rest-api-testing).

## Common mistakes

- **Wrong length header type.** `BCD` and `HEX_HL` are both 2 bytes but encode the length differently (`00 74` versus `00 4A` for 74). A mismatch usually shows up as the client timing out.
- **No rule for the request.** If no transaction matches the MTI and processing code, nothing is sent and the log shows "INPUT DATA IS NULL OR EMPTY, CHECK IF CONFIGURATION IS AVAILABLE".
- **Listening on 127.0.0.1 for a device on the network.** Clear the IP address or set the machine's LAN address.
- **Firewall prompt dismissed.** On Windows, allow the app through the firewall the first time it listens, or remote clients will be refused.
- **TPDU expectations.** The response TPDU is the **Fixed response Header** from the template's advanced options, or `60 00 00 00 00`. It is not the request TPDU with addresses swapped. Set it if your terminal checks it.
- **Editing the configuration while running.** Stop the simulator, change and save, then start it again so the new settings are used.

## FAQ

### Can I run several host simulators at once?

Yes. Each configuration launches in its own tab, and each can listen on its own port. Two configurations cannot share a port.

### Where are configurations stored, and can I share them?

They are saved by the app between sessions. Use the export button in the configuration list to write a profile file, and **Import a profile from file** on another machine. Transaction rules can also be exported on their own from the Settings tab.

### Does the simulator need the terminal to send a network management message first?

No. It answers whatever matches a rule. Add an 0800 rule if your terminal expects an echo or sign-on response before it will transact.

### Which port should I use?

Any free port above 1024 that your team agrees on. Avoid ports used by other local services. Clients in Docker need the host's LAN address, not `127.0.0.1`.

### Is the Host Simulator free?

Yes. ISO8583Studio is free and open source under the AGPL v3, for Windows, macOS and Linux, from [the download page](/download).
