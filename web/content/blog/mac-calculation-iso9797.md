---
title: "MAC Calculation for Payments: ISO 9797-1, ANSI X9.9/X9.19, and Retail MAC"
description: "Payment MAC algorithms explained: ISO 9797-1 modes, ANSI X9.9 vs X9.19, Algorithm 1/3, and retail MAC pitfalls for integrators and testers."
date: "2025-08-01"
updated: "2026-12-17"
tags: [MAC, ISO 9797, ANSI X9.9, retail MAC, payment security]
tools: [iso-9797-1-mac, retail-mac, ansi-x9-9-x9-19-mac]
category: "Payment Security"
author: "Sourabh Kaushik"
read_time: "7 min read"
---

You fixed the bitmap, the MTI matches, the fields look perfect, and the host still answers **MAC invalid**. Few integration errors feel as insulting: the message is right except for the one part that cryptographically binds it together.

Message Authentication Codes (**MACs**) in acquiring and switching are usually built from the **ISO/IEC 9797-1** mechanisms and the retail banking conventions known as **ANSI X9.9** (single-length DES key) and **ANSI X9.19** (double-length key, the "retail MAC"). This article explains how those names relate, works one message through Algorithm 1 and Algorithm 3 block by block, and lists the mistakes that cause most MAC failures. **ISO8583Studio** ([iso8583.studio](https://iso8583.studio)) is a free desktop app for Windows, macOS and Linux with browser versions of its calculators, including the [ISO 9797-1 MAC](/tools/app/iso-9797-1-mac), [Retail MAC](/tools/app/retail-mac) and [ANSI X9.9/X9.19](/tools/app/ansi-x9-9-x9-19-mac) tools.

## What a payment MAC is doing

A MAC proves **integrity and authenticity** of a message under a shared secret key. Unlike a hash, it depends on the key: without the key, an attacker cannot produce a valid MAC for a modified message.

In ISO 8583 flows, MACs typically protect:

- The authorization request and response, carried in field 64 (primary bitmap) or field 128 (secondary bitmap)
- File and batch exchanges in legacy host protocols
- EMV issuer scripts (secure messaging) and HSM command payloads

## ISO 9797-1: the algorithm menu

ISO/IEC 9797-1 defines a family of CBC-MAC mechanisms over a block cipher. Payment work uses two of them almost exclusively, both with DES as the cipher.

### Algorithm 1: plain CBC-MAC

Encrypt the first block, XOR the result into the next block, encrypt again, and so on. The final cipher block is the MAC. With single DES and padding method 1 this is the **ANSI X9.9** MAC. Single DES is weak by today's standards, but you still meet it on older links.

### Algorithm 3: the retail MAC

Run single-DES CBC with the left key half **K** over every block, then finish the last result with **decrypt under K'** (the right half) and **encrypt under K** again. The final step gives double-length-key strength while the bulk of the work stays at single-DES cost. With padding method 1 this is **ANSI X9.19**; EMV secure messaging uses it with padding method 2.

The initial value is all zeros in both cases unless your specification says otherwise.

## Padding methods

MAC input must be a whole number of 8-byte blocks:

- **Method 1**: append zero bytes until the length is a multiple of 8. A message already aligned gets no padding. Two messages that differ only in trailing zeros get the same MAC, which is why method 2 exists.
- **Method 2**: append one `80` byte, then zeros to the block boundary. An aligned message gains a full extra block.

Your host specification names the method. If it does not, ask; do not guess.

## Worked example: Algorithm 1 and Algorithm 3 step by step

Inputs (the classic DES test key pair and an ASCII test message):

| Item | Value |
|------|-------|
| K (left half) | `0123456789ABCDEF` |
| K' (right half) | `FEDCBA9876543210` |
| Message D1 | `Now is the time for all ` (24 bytes, note the trailing space) |
| D1 in hex | `4E6F772069732074 68652074696D6520 666F7220616C6C20` |
| KCV of K / K' / K‖K' | `D5D44F` / `A68CDC` / `08D7B4` |

D1 is exactly three blocks, so padding method 1 adds nothing. The CBC chain under K, starting from a zero IV:

| Step | Input block | Output |
|------|-------------|--------|
| Block 1 | `4E6F772069732074` | `3FA40E8A984D4815` |
| Block 2 | `68652074696D6520` | `0B2E73F88DC5856A` |
| Block 3 | `666F7220616C6C20` | `70A30640CC76DD8B` |

**Algorithm 1 MAC = `70A30640CC76DD8B`.** That is the X9.9-style result.

For **Algorithm 3**, take that last output and finish it:

| Step | Operation | Output |
|------|-----------|--------|
| 4 | Decrypt `70A30640CC76DD8B` under K' | `B48D36EC7AD5694F` |
| 5 | Encrypt under K | `A1C72E74EA3FA9B6` |

**Algorithm 3 (retail) MAC = `A1C72E74EA3FA9B6`.** A host that carries a 4-byte MAC sends the leftmost four bytes: `A1C72E74`.

Now change only the padding. With method 2 the message gains a fourth block, `8000000000000000`, and the results become Algorithm 1 `10E1F0F108341B6D`, Algorithm 3 `E9086230CA3BE796`. Same key, same text, completely different MAC.

A shorter message shows padding doing real work. D2 = `Now is the time for it` (22 bytes):

| Padding | Last block | Algorithm 1 | Algorithm 3 |
|---------|-----------|-------------|-------------|
| Method 1 | `666F722069740000` | `E45B3AD2B7CC0856` | `2E2B1428CC78254F` |
| Method 2 | `666F722069748000` | `A924C72136149211` | `5A692CE64F404145` |

Every value above was computed with pycryptodome and can be reproduced in the browser tools: paste the key as `0123456789ABCDEFFEDCBA9876543210`, the message as hex, choose the algorithm and padding, and compare. If your implementation gets blocks 1 and 2 right but not block 3, the bug is in padding. If it matches Algorithm 1 but not Algorithm 3, look at the key halves.

## ANSI X9.9 vs X9.19: names vs reality

People use the two labels to mean:

- **X9.9**: single-DES CBC-MAC (ISO 9797-1 Algorithm 1, padding method 1)
- **X9.19**: retail MAC with a double-length key (Algorithm 3, padding method 1)

In real projects, vendor documentation is authoritative. Field sizes, which bytes are covered and truncation matter more than the label on a slide.

## What bytes go into the MAC

The most common cause of "MAC invalid" is not the algorithm but the input. Pin down:

- **Coverage**: typically from the MTI through the last data element before field 64/128, but some networks exclude headers, length prefixes or specific fields.
- **Encoding**: ASCII vs EBCDIC MTI and bitmap, packed BCD vs ASCII numerics. The MAC is over bytes, so the encoding is part of the input.
- **The MAC field itself**: some specs include field 64 filled with zeros in the bitmap and length but not in the data. Read carefully.
- **Truncation**: 4 bytes (leftmost) is common; 8 bytes appears too. Some hosts carry the MAC as 8 or 16 ASCII hex characters, others as binary.

## Common mistakes

- **Swapped key halves.** Algorithm 3 with K and K' reversed gives a different, equally plausible MAC. The KCV of the double-length key (`08D7B4` here) catches it; the KCVs of the halves tell you which half is which.
- **Padding method 2 on an aligned message forgotten.** Method 2 always adds a block, even when the data is already a multiple of 8.
- **MACing the hex text instead of the bytes.** `4E6F77...` typed as ASCII is 48 bytes, not 24. Every value changes.
- **Using full TDES CBC-MAC instead of the retail MAC.** Running triple DES on every block is a different algorithm (see the [TDES-CBC MAC](/tools/app/tdes-cbc-mac) tool) and produces a different result from the same key.
- **Truncating from the wrong end.** Payment specs take the leftmost bytes. Taking the rightmost four bytes of `A1C72E74EA3FA9B6` gives `EA3FA9B6`, which no host will accept.
- **Assuming retail MAC = CMAC.** AES-CMAC and TDES-CMAC (NIST SP 800-38B) use subkeys and are a separate family. Vectors do not transfer.

## A debugging sequence that works

1. **Canonicalize bytes**: get an exact hex dump of the MAC input from both sides.
2. **Verify the key**: compare the KCV of the MAC key (and of each half for Algorithm 3).
3. **Compute the MAC** with a trusted tool or HSM, block by block if needed.
4. **Apply truncation** exactly as on the wire.
5. Only then look at transport and framing.

Because the CBC chain is deterministic, a block-by-block trace like the one above points at the first byte that differs. If block 1 already disagrees, the key or the first eight bytes are wrong.

## MAC vs HMAC vs CMAC

Retail MAC is not HMAC-SHA256, and it is not AES-CMAC unless your specification moves to a modern profile. If a new gateway supports both, keep separate test suites and do not reuse vectors across families.

## FAQ

### Is ANSI X9.19 the same as ISO 9797-1 Algorithm 3?

Yes, with padding method 1. Both run single-DES CBC under the left key half and finish the last block with decrypt under the right half and encrypt under the left half. The worked example above produces `A1C72E74EA3FA9B6` for both.

### Why does my MAC match for some messages but not others?

Usually padding. With method 1, messages whose length is already a multiple of 8 need no padding, so both sides agree; shorter messages expose a padding disagreement. Test with a message that is not block-aligned, like D2 above.

### How many bytes of the MAC go into field 64?

Field 64 is 8 bytes of binary data in ISO 8583:1987. Many networks put the full 8-byte MAC there; others put a 4-byte MAC followed by zeros or carry 4 bytes as 8 hex characters. Your interface specification decides.

### Can I use Algorithm 1 with a double-length key?

Not as X9.9. Algorithm 1 with triple DES on every block is a full TDES CBC-MAC, which some hosts do use, but its output differs from the retail MAC with the same key. Name the algorithm, not just the key length.

## Conclusion

Retail MAC work is precise engineering: correct bytes, correct key halves, correct padding, correct truncation. Name the standard your network uses, keep a vector like the one above in your regression suite, and diff block by block when it fails.

**Download ISO8583Studio** from [iso8583.studio](https://iso8583.studio), or open the [Retail MAC](/tools/app/retail-mac) calculator in your browser, and turn MAC mismatches into byte-level diffs.
