---
title: "PayShield 10K Commands in ISO8583Studio: NC, A0/A1, CA/CB, and More"
description: "payShield 10K host commands NC, A0 and CA decoded field by field with the test LMK: framing, key generation, PIN translation and the error codes they return."
date: "2025-04-25"
updated: "2026-12-17"
tags: [PayShield, HSM, host-commands, ISO8583Studio]
tools: [/simulator/hsm, thales-keys, pin-block-calculator]
category: "HSM Simulator"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

A **Thales payShield** is driven by **host commands**: short ASCII messages sent over TCP, each starting with a two-character command code and answered by a response whose code is one higher. `NC` is answered by `ND`, `A0` by `A1`, `CA` by `CB`. The **ISO8583Studio HSM Simulator** implements 41 of the payShield 10K commands, so the exchanges below can be sent to a laptop instead of a rack.

This article takes three commands that almost every integration uses, `NC` (diagnostics), `A0` (generate a key) and `CA` (translate a PIN block from a terminal key to a zone key), and decodes each one field by field. The keys are the published payShield **test LMK** and made-up test keys; none of the values below protect anything.

## How a command is framed

Every command and response on the TCP link has the same envelope:

| Part | Size | Content |
|---|---|---|
| Length | 2 bytes, binary, big-endian | Number of bytes that follow |
| Message header | Configured on the HSM, 4 characters here | Any text; the HSM copies it into the response so the host can match replies to requests |
| Command code | 2 characters | `NC`, `A0`, `CA`, … |
| Command data | Variable | Fields in a fixed order, no separators unless the command defines one |

The diagnostics command with header `0001` is six characters, `0001NC`, so the bytes on the wire are:

```text
00 06 30 30 30 31 4E 43
└─┬─┘ └────┬────┘ └─┬─┘
length   "0001"    "NC"
```

Leaving out the two length bytes, or sending the length as ASCII digits, is the most common reason a first connection gets no answer at all: the HSM reads `30 30` as a length of 12,336 bytes and waits for the rest.

A minimal client, enough to send any command in this article to the simulator or to a real unit on its host port (1500 by default):

```python
import socket, struct

def send(command, host="127.0.0.1", port=1500, header="0001"):
    body = (header + command).encode("ascii")
    with socket.create_connection((host, port)) as s:
        s.sendall(struct.pack(">H", len(body)) + body)
        length = struct.unpack(">H", s.recv(2))[0]
        return s.recv(length).decode("ascii")

print(send("NC"))
```

## NC: perform diagnostics

`NC` takes no data. The HSM answers with the check value of its LMK and its firmware number. The Host Programmer's Manual gives this response for a unit loaded with the test LMK (shown here with header `0001`):

```text
0001ND002686047444912422 0007-E000
```

(The space is added here for reading; the response has none.)

| Field | Characters | Meaning |
|---|---|---|
| Header | `0001` | Echoed from the command |
| Response code | `ND` | `NC` + 1 |
| Error code | `00` | No error |
| LMK check value | `2686047444912422` | Identifies the LMK loaded in the HSM |
| Firmware number | `0007-E000` | Firmware installed |

Hosts send `NC` at start-up and as a keep-alive. The check value is the part to compare: if it differs from the one recorded at the key ceremony, the HSM holds a different LMK and every key your application has stored under the old one will fail with a parity error.

## A0: generate a key

`A0` generates a random DES or TDES key and returns it encrypted under the LMK. This command asks for a double-length **ZPK** (zone PIN key):

```text
0001A00001U
```

| Field | Characters | Meaning |
|---|---|---|
| Header | `0001` | |
| Command code | `A0` | The second character is a zero |
| Mode | `0` | Generate the key for use by this HSM only (`1` would also export it under a ZMK or TMK) |
| Key type | `001` | ZPK, held under LMK pair 06-07 |
| Key scheme (LMK) | `U` | Double-length TDES key, variant scheme |

The response has this shape; the key is random, so the 32 hex characters and the check value are different on every call:

```text
0001A100U<32 hex characters><6 hex characters>
```

| Field | Size | Meaning |
|---|---|---|
| Header, response code, error code | `0001`, `A1`, `00` | |
| Key under the LMK | `U` + 32 hex | The new ZPK, encrypted under LMK pair 06-07 |
| Key check value | 6 hex | First three bytes of the clear key encrypting eight zero bytes |

The clear key never appears. The host stores the `U…` value and hands it back to the HSM whenever the key is needed, which is exactly what the next command does.

The key type code decides which LMK pair protects the key and therefore which commands will accept it. `001` is a ZPK (LMK 06-07) and `002` a TPK (LMK 14-15 in the classic configuration). A key generated as one type and presented as another decrypts to the wrong value and is rejected with error `10` or `11`.

## CA: translate a PIN block from TPK to ZPK

A terminal encrypts the PIN block under its **TPK**. The acquirer cannot forward it like that, because the next hop shares a **ZPK** with the acquirer and knows nothing about the terminal's key. `CA` asks the HSM to decrypt under one key and re-encrypt under the other, inside the HSM, so the clear PIN never exists on the host.

The example uses these test values:

| Item | Value |
|---|---|
| PIN, PAN | `1234`, `4111111111111111` |
| Clear PIN block, ISO format 0 | `041225EEEEEEEEEE` |
| TPK (clear) | `C1D0F8FB4958670DBA40AB1F3752EF0D`, KCV `2DAF03` |
| ZPK (clear) | `0123456789ABCDEFFEDCBA9876543210`, KCV `08D7B4` |
| TPK under test LMK pair 14-15 | `U2D099571BF46593E3BAA203C67757FBB` |
| ZPK under test LMK pair 06-07 | `U063A0E7C0F2124E56192A4510F395ED7` |
| PIN block under the TPK | `542157AB0FFFA058` |

The command, 106 characters (length prefix `00 6A`):

```text
0001CAU2D099571BF46593E3BAA203C67757FBBU063A0E7C0F2124E56192A4510F395ED712542157AB0FFFA0580101111111111111
```

| # | Field | Characters | Meaning |
|---|---|---|---|
| 1 | Header | `0001` | |
| 2 | Command code | `CA` | |
| 3 | Source TPK | `U2D099571BF46593E3BAA203C67757FBB` | The key the PIN block arrived under, itself encrypted under LMK pair 14-15 |
| 4 | Destination ZPK | `U063A0E7C0F2124E56192A4510F395ED7` | The key to translate to, encrypted under LMK pair 06-07 |
| 5 | Maximum PIN length | `12` | |
| 6 | Source PIN block | `542157AB0FFFA058` | As received from the terminal |
| 7 | Source format | `01` | payShield code `01` is ISO 9564-1 format 0 |
| 8 | Destination format | `01` | Same format out |
| 9 | Account number | `111111111111` | The 12 rightmost PAN digits, excluding the check digit |

The response, 28 characters:

```text
0001CB00042A3D408A1977DDE901
```

| Field | Characters | Meaning |
|---|---|---|
| Header | `0001` | |
| Response code | `CB` | |
| Error code | `00` | No error |
| PIN length | `04` | The HSM found a 4-digit PIN in the block |
| Destination PIN block | `2A3D408A1977DDE9` | The same PIN block, now under the ZPK |
| Destination format | `01` | |

The result can be checked outside the HSM because the test keys are known: `2A3D408A1977DDE9` decrypted with the clear ZPK gives `041225EEEEEEEEEE` again. With real keys only the HSM can do that. The [PIN block calculator](/tools/app/pin-block-calculator) builds and decrypts the block, and the [Thales key calculator](/tools/app/thales-keys) reproduces the two `U…` values from the clear keys and the test LMK.

Two details of this command cause most of the failed translations:

- **The format code is not the ISO format number.** payShield `01` is ISO format 0. ISO format 1 is payShield `05`, and ISO format 3 is payShield `47`.
- **The account number is twelve digits, not the PAN.** Sending the leftmost twelve, or including the check digit, makes the HSM remove the wrong PAN from the block. The digits it recovers are then not a valid PIN and the command returns error `20`.

On a unit configured for PCI HSM compliance a TPK is held under LMK pair 36-37 variant 7 rather than 14-15, so the `U…` value for the same clear TPK is different. The command layout does not change.

## Reading the error code

The two characters after the response code are part of the interface. The ones these three commands return most often:

| Error | Meaning | Usual cause |
|---|---|---|
| `00` | No error | |
| `10` | Source key parity error | The TPK was encrypted under a different LMK, or is not a TPK |
| `11` | Destination key parity error | The same, for the ZPK |
| `15` | Invalid input data | A field is short, long or contains a non-hex character; the fields after it are misaligned |
| `20` | PIN block does not contain valid values | Wrong key, wrong account number or wrong source format |
| `23` | Invalid PIN block format code | A format the HSM does not support or has disabled |
| `24` | PIN is fewer than 4 or more than 12 digits long | Usually the same causes as `20` |
| `68` | Command has been disabled | Switched off in the HSM's security settings |

`10` and `11` point at keys and `15` at message construction, so they are fixed in different places: the first two in the key store, the last in the code that builds the command. The [complete list of payShield host commands](/blogs/thales-payshield-host-commands-complete-list) has every command the simulator answers and the full error table.

## When a command fails

1. Check the length prefix and the header length first. A header one character longer than the HSM is configured for shifts the command code, and the HSM answers with an error for a command you did not send.
2. Send `NC` and compare the LMK check value. If it is not the one you expect, stop: no stored key will work.
3. Count the characters of each field against the table for the command. Error `15` almost always means one field is the wrong width.
4. Recompute the key check value of each key from its clear test value and compare it with the one recorded when the key was created.
5. Only then look at the PIN block, the format codes and the account number.

## Conclusion

A payShield host command is a length, a header, a two-character code and fields in a fixed order; the response is the code plus one, a two-character error code and the result. `NC` proves the link and the LMK, `A0` creates keys that only the HSM can read, and `CA` moves a PIN block from one key to another without exposing the PIN. The [HSM Simulator](/simulator/hsm) answers all three over TCP with the test LMK, so each table above can be reproduced before any hardware is involved.
