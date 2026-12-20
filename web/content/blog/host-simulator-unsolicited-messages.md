---
title: "Unsolicited Messages, Reversals, and Network Management in Host Simulation"
description: "Simulate unsolicited messages, reversal flows, and network management traffic with ISO8583Studio’s Host Simulator for realistic payment testing."
date: "2025-04-15"
updated: "2026-12-17"
tags: [unsolicited, reversal, network-management, ISO8583]
tools: [/simulator/host]
category: "Host Simulator"
author: "Sourabh Kaushik"
read_time: "8 min read"
---

Purchases and their approvals are the easy part of a payment link. The bugs live in the other messages: the echo test a terminal sends before it will transact, the reversal it must send when a response never arrives, and the advice messages that move between hosts without a matching request in your buffer. This post shows how to exercise each of these with ISO8583Studio's [Host Simulator](/simulator/host), with the exact bytes, and is clear about what the simulator does and does not do.

## The message classes involved

| MTI | Name | Typical sender | Expected answer |
|---|---|---|---|
| 0800 / 0810 | Network management request / response | Terminal or host | 0810 with field 39 |
| 0400 / 0410 | Reversal request / response | Terminal or acquirer | 0410 |
| 0420 / 0430 | Reversal advice / response | Acquirer, switch | 0430, and the advice is repeated until acknowledged |
| 0120 / 0130 | Authorization advice / response | Acquirer, switch (stand-in) | 0130 |
| 0220 / 0230 | Financial advice / response | Acquirer, switch | 0230 |

Field 70 identifies the network management function: `001` sign-on, `002` sign-off, `301` echo test, and key-change codes (often `101` or `161`, network-specific).

"Unsolicited" in practice means a message your system did not ask for: an advice, a stand-in notification or a key change pushed by the other side. From the receiver's point of view it is just a request that arrives without a preceding request of its own.

## What the Host Simulator does with these messages

- **In Server mode it answers them.** Add a transaction rule per MTI. The response MTI is always the request MTI plus 10, so a 0400 rule answers with 0410 and a 0420 rule with 0430.
- **In Server mode it creates the conditions that cause them.** Holding, dropping or delaying responses makes your terminal time out and send a reversal.
- **In Client mode it sends them.** The **Send Message** tab composes any MTI, so you can send 0800, 0420 or 0220 to the host or switch you are testing, which is exactly what an "unsolicited" message looks like from that host's side.

What it does not do: push a message to a client that is connected to it in Server mode without that client asking first. To test a client's handling of host-initiated traffic, run the simulator in Client mode against the client's listening port, or in Proxy mode between two systems.

Also note that the tab called **Unsolicited Message** is a message analyser: paste raw hex and it decodes the MTI, TPDU, bitmap and fields against the template. It is useful for checking the messages below, but it does not send anything.

## Worked example 1: echo test with a secondary bitmap

A terminal sends an echo test at start-up (default template: BCD-style length header, TPDU, packed BCD numerics):

```text
00 38 60 00 01 00 00 08 00 80 20 01 00 00 80 00 00 04 00 00 00 00 00 00 00
00 02 00 00 01 54 45 52 4D 30 30 30 31 03 01
```

- `08 00`: MTI 0800.
- Primary bitmap `80 20 01 00 00 80 00 00`: bit 1 (secondary bitmap present), 11, 24 and 41.
- Secondary bitmap `04 00 00 00 00 00 00 00`: byte 1 of the secondary map covers fields 65 to 72; `04` is its sixth bit, so **field 70**.
- Fields: 11 = `00 02 00` (STAN 000200), 24 = `00 01` (NII 001), 41 = `TERM0001`, 70 = `03 01` (`301`, echo test).

Rule: **MTI** `0800`, **Processing Code** `*` (an echo has no field 3), fields 11, 24, 41 and 70 = `[SV]`, 39 = `00`. The simulator answers:

```text
00 40 60 00 00 00 00 08 10 80 20 01 00 02 80 00 00 04 00 00 00 00 00 00 00
00 02 00 00 01 30 30 54 45 52 4D 30 30 30 31 03 01
```

Bit 39 is now set (byte 5 of the primary bitmap is `02`), and field 39 is `30 30`, "00". Without this rule there is no answer at all, and many terminals refuse to transact until their echo or sign-on succeeds.

## Worked example 2: forcing and answering a reversal

The flow to test:

1. The terminal sends a 0200 purchase (STAN `000123`).
2. The host does not answer within the terminal's timeout.
3. The terminal sends a 0400 reversal for that purchase, and keeps resending it until it gets a 0410.

**Step 2 in the simulator.** On the **ISO8583 Transaction** tab, enable **Hold** and set the hold time above the terminal's response timeout, for example 60 seconds against a 30-second timeout. The simulator holds each response until the timer expires or you press **Send**. For an automated run, use the **SIM** settings instead: **Drop response (no reply at all)** at 100%, or **Answer very late** with a late-answer delay above the timeout. Tick **Close the connection when dropping** if you also want to test the terminal's reconnect.

**Step 3, the reversal.** A typical 0400:

```text
00 82 60 00 01 00 00 04 00 B0 20 01 80 00 C0 00 00 00 00 00 40 00 00 00 00
00 00 00 00 00 00 00 25 00 00 01 24 00 01 00 54 45 52 4D 30 30 30 31 4D 45
52 43 48 41 4E 54 30 30 30 30 30 30 31 02 00 00 01 23 12 17 10 30 15 00 00
00 00 00 00 00 00 00 00 00
```

- Primary bitmap `B0 20 01 80 00 C0 00 00`: bit 1, 3, 4, 11, 24, 25, 41, 42. Secondary bitmap `00 00 00 40 00 00 00 00`: byte 4 covers fields 89 to 96, and `40` is its second bit, **field 90**.
- Field 11 = `000124`, the reversal's own STAN.
- Field 90 (original data elements, n 42, 21 bytes packed): `0200` original MTI, `000123` original STAN, `1217103015` original transmission date and time, then two 11-digit institution IDs (zeros here).

Rule: **MTI** `0400`, **Processing Code** `*`, fields 3, 4, 11, 24, 41, 42 = `[SV]`, 39 = `00`. The answer is a 0410:

```text
00 54 60 00 00 00 00 04 10 30 20 01 00 02 C0 00 00 00 00 00 00 00 00 00 25
00 00 01 24 00 01 30 30 54 45 52 4D 30 30 30 31 4D 45 52 43 48 41 4E 54 30
30 30 30 30 30 31
```

Turn **Hold** off before the reversal arrives, or the 0410 will be held too and the terminal will keep repeating the reversal. That is itself a useful test: check that the terminal resends with the same field 90 each time, and that it stops after the first 0410.

Many POS protocols skip field 90 and send the reversal with the original STAN and fields instead. The rule is the same; only the request layout differs. Follow your terminal specification.

## Worked example 3: sending advices to a host

To test a host's handling of a 0420 reversal advice, run a second configuration in **Client** mode pointed at that host. In **Send Message**, set MTI `0420`, fill fields 3, 4, 11, 41, 42 and 90 as above, and send. Then check:

- the host answers 0430 with the same STAN;
- sending the same 0420 again (a repeat, as networks do when no 0430 arrives) does not reverse twice;
- a 0420 for a transaction the host never saw is acknowledged, not rejected, if your network rules require that.

Saved messages can be exported as JSON, so the same advice set can be replayed after each host build.

## Common mistakes

- **No 0800 rule.** The terminal's echo or sign-on goes unanswered and every later step fails.
- **Rule on processing code for a message that has none.** 0800 and many 04xx messages have no field 3. Use `*`.
- **Leaving Hold on.** The reversal response is held as well, and the terminal retries forever.
- **Reversal with a new amount or terminal.** Fields 4, 41 and 42 must match the original; field 90 (or the original STAN) must point at it.
- **Treating a repeated advice as new.** 0421 and repeated 0420 messages must be idempotent.
- **Expecting Server mode to push messages.** Use Client or Proxy mode for host-initiated traffic.

## FAQ

### Can the Host Simulator send a message to a terminal that is connected to it?

Not on its own initiative. In Server mode it only answers requests. To send host-initiated messages, run it in Client mode against a system that listens, or in Proxy mode between two systems.

### How do I make the simulator never answer one specific message?

Leave it without a matching rule: an unmatched request gets no response, and the log records "INPUT DATA IS NULL OR EMPTY". For a share of all requests, use the drop setting under SIM.

### What is the difference between 0400 and 0420?

0400 is a reversal request that expects a reply before the sender considers it done. 0420 is an advice: it tells the receiver something already happened (often stand-in or timeout processing) and is repeated until a 0430 arrives. Which one a terminal or acquirer uses is set by the network specification.

### What does field 90 contain?

Original data elements, n 42: original MTI (4), original STAN (6), original transmission date and time (10), acquiring institution ID (11) and forwarding institution ID (11). It lets the receiver find the transaction being reversed.

### Can I see both legs of a reversal flow in one place?

Yes. The **Logs** tab records every request and response with parsed fields and raw hex in time order, so the 0200, the missing 0210 and the 0400/0410 pair appear together.
