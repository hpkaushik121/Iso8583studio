---
title: "Host Simulator TCP/IP: Ports, TLS, and Reliable Connection Testing"
description: "Master TCP/IP testing with ISO8583Studio: ports, listeners, TLS/SSL considerations, and connection lifecycle for payment integrations."
date: "2025-04-01"
updated: "2026-12-17"
tags: [TCP, TLS, host-simulator, ISO8583]
tools: [/simulator/host]
category: "Host Simulator"
author: "Sourabh Kaushik"
read_time: "7 min read"
---

TCP gives you a byte stream, not messages. Before an ISO 8583 host can parse anything, both ends must agree on where one message ends and the next begins. Almost every "the host never answers" ticket on a new link comes down to that agreement: the length header.

This post covers the framing options in ISO8583Studio's [Host Simulator](/simulator/host), shows the same message under each one byte by byte, and gives a short client script you can point at the simulator.

## How a TCP payment link is framed

Each message is sent as:

```text
[length header][optional TPDU][MTI][bitmap][fields...]
```

The receiver reads the header, learns how many bytes follow, and reads exactly that many. The header is not part of ISO 8583, so every network chooses its own. The common choices are:

- **2-byte binary, big-endian**: the most common on host-to-host links.
- **2-byte, high byte first, BCD-style**: common on POS terminals; `00 74` means 74.
- **4 ASCII digits**: `0125` for 125 bytes; common on ASCII and some EBCDIC links.
- **2-byte little-endian**: rare, found in some older terminal stacks.
- **No header**: the receiver relies on the message structure or on one message per connection.

In almost every dialect the header counts only the bytes after itself.

## The framing options in the Host Simulator

On the configuration's **Transmission Settings** page, **Incoming Message Length** sets the framing for the side that connects to the simulator, and **Outgoing Message Length** sets it for the side the simulator connects to (in Client and Proxy mode). The options are:

| Option | Header size | Encoding for a 74-byte message |
|---|---|---|
| `BCD` (default) | 2 bytes | `00 74` (hundreds in the first byte, last two digits packed in the second) |
| `HEX_HL` | 2 bytes | `00 4A` (binary, high byte first) |
| `HEX_LH` | 2 bytes | `4A 00` (binary, low byte first) |
| `STRING_4` | 4 bytes | `30 30 37 34` (ASCII `0074`) |
| `NONE` | 0 bytes | nothing |

Note that the default, `BCD`, is not the same as a binary length. Under 100 bytes the two can look alike only when the decimal digits happen to match the hex, which they almost never do: 74 is `00 74` in BCD-style and `00 4A` in binary.

## Worked example: one message, five headers

This is a 74-byte 0200 purchase in the simulator's default template (TPDU, BCD MTI, binary bitmap, packed numeric fields):

```text
60 00 01 00 00 02 00 30 20 05 80 20 C0 00 00 00 00 00 00 00 00 00 25 00 00 01 23 00 21 00 01 00
36 47 61 73 90 01 01 01 19 D2 91 22 01 10 00 00 00 00 00 54 45 52 4D 30 30 30 31 4D 45 52 43 48
41 4E 54 30 30 30 30 30 30 31
```

On the wire it starts like this under each option:

```text
BCD       00 74 60 00 01 00 00 02 00 30 20 ...
HEX_HL    00 4A 60 00 01 00 00 02 00 30 20 ...
HEX_LH    4A 00 60 00 01 00 00 02 00 30 20 ...
STRING_4  30 30 37 34 60 00 01 00 00 02 00 30 20 ...
NONE      60 00 01 00 00 02 00 30 20 ...
```

A larger ASCII-dialect message of 125 bytes would be framed as `00 7D` (binary), `01 25` (BCD-style) or `30 31 32 35` (ASCII `0125`).

### What goes wrong when the two sides disagree

| Sender | Receiver | Result |
|---|---|---|
| `00 74` (BCD-style) | binary | Receiver expects 116 bytes, gets 74, waits until it times out |
| `00 4A` (binary) | BCD-style | `4A` is not a valid BCD byte; receiver rejects the frame or reads a wrong length |
| `30 30 37 34` (ASCII) | binary | Receiver reads `30 30` = 12,336 bytes and waits |
| no header | 2-byte header | First two bytes of the TPDU (`60 00`) are taken as the length |

The timeout case is the nastiest because nothing is logged as an error until the timer fires.

## A test client in 20 lines

This Python script sends the message above with a BCD-style header to a simulator on port 5000 and prints the response. Change `frame()` to match the option you configured.

```python
import socket

body = bytes.fromhex(
    "600001000002003020058020C0000000000000000000250000012300210001003647"
    "61739001010119D29122011000000000005445524D303030314D45524348414E5430"
    "303030303031")

def frame(b):                        # BCD-style: hundreds, then last two digits packed
    n = len(b)
    return bytes([n // 100, ((n % 100) // 10) << 4 | (n % 10)]) + b
    # HEX_HL:   n.to_bytes(2, "big") + b
    # STRING_4: f"{n:04d}".encode() + b

with socket.create_connection(("127.0.0.1", 5000), timeout=30) as s:
    s.sendall(frame(body))
    hdr = s.recv(2)
    n = hdr[0] * 100 + (hdr[1] >> 4) * 10 + (hdr[1] & 0x0F)
    resp = b""
    while len(resp) < n:
        resp += s.recv(n - len(resp))
    print(hdr.hex(), resp.hex())
```

With a 0200 rule configured, the simulator answers with a 0210. See [transaction rules](/blogs/host-simulator-transaction-rules) for building that rule.

## Ports, interfaces and connections

- **Port and IP address.** Set them under **Network Configuration**. If the IP address is filled in, the simulator listens only on that address; leave it blank to listen on all interfaces. Use `127.0.0.1` when the client runs on the same machine and nothing else should reach it.
- **Firewall.** On Windows, approve the firewall prompt the first time the simulator listens, or clients on other machines cannot connect. On macOS, allow incoming connections for the app if asked.
- **Containers.** A client in Docker cannot reach `127.0.0.1` on the host. Use the host's LAN address (or `host.docker.internal` on Docker Desktop) and bind the simulator to an address the container can see.
- **Max Concurrent Connections** limits how many clients the simulator serves at once (default 100). Extra connections wait until a slot frees.
- **Connection Timeout** (seconds, default 30) is the maximum time the simulator waits for a request or a response before the exchange fails.
- **Transmission type.** **Synchronous** waits for the response before the next request on a connection. **Asynchronous** processes multiple requests concurrently, as on multiplexed host links.

## TLS

The Host Simulator listens on plain TCP. That is what you want for field-level debugging, because the log shows the bytes as sent. If your client insists on TLS, put a TLS terminator such as stunnel or an nginx stream proxy in front of the simulator and point the client at it. Test the TLS handshake (certificate chain, hostname, protocol version) separately from the ISO 8583 dialog so a certificate error is not mistaken for a framing error.

## Testing bad network behaviour

The simulator's **Simulation settings** (the SIM button on the main tab) can degrade responses on purpose:

- fixed or random **response delay**, with optional jitter;
- a share of requests whose response is **dropped**, or **held** for a set time (default 30 seconds), optionally closing the connection;
- **connection chaos**: delayed accept, refused connections, mid-stream resets and slow writes (bytes per second).

Use these to check your client's read timeout, reconnect logic and reversal handling before a real host does it for you.

## Common mistakes

- **Assuming "2-byte length" means binary.** Ask whether it is binary or BCD-style, and which byte comes first. Get a real capture from the other side if you can.
- **Including the header in the count.** A 74-byte message gets a header of 74, not 76, in nearly every dialect.
- **Sending two messages in one write** on a synchronous link. The Host Simulator reads what arrives in one burst as one message. Send one framed message, wait for the response, then send the next.
- **Relying on the simulator to catch a wrong header value.** It skips the configured number of header bytes and parses the rest, so it is more forgiving than most real hosts. Check the header bytes in its raw hex log yourself.
- **Leaving the TPDU setting inconsistent.** A TPDU on one side only shifts every byte by five.

## FAQ

### Which length option should I choose?

The one your counterparty uses. Host-to-host links are most often `HEX_HL` (2-byte binary big-endian). Many POS terminals use the BCD-style 2-byte header, the simulator's default. ASCII links often use `STRING_4`.

### Does the length include the TPDU?

Yes. The header counts every byte that follows it, including a TPDU if there is one.

### Can the simulator listen and connect at the same time?

Yes, in **Proxy** mode: it accepts connections on one side and forwards to a destination host on the other, with separate framing settings for each side.

### Why does my client connect but get no response?

Check, in order: the length header type, whether the client actually sends after connecting, and whether a response rule matches the request's MTI and processing code. The simulator's log says "INPUT DATA IS NULL OR EMPTY" when no rule matched.

### Does the Host Simulator support RS232 or REST instead of TCP?

Yes. The connection type can be TCP/IP, RS232 (COM port and baud rate), Dial-up or REST API. See [REST API mode](/blogs/host-simulator-rest-api-testing).
