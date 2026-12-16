---
title: "Thales HSM Key Calculator: ZMK, ZPK, TMK, TPK, and Key Check Values"
description: "ZMK, ZPK, TMK and TPK on a Thales payShield, worked through with numbers: three components to a ZMK, a ZPK exported under it, LMK storage and key check values."
date: "2025-06-28"
updated: "2026-12-17"
tags: [Thales, HSM, ZMK, ZPK, key check value]
tools: [thales-keys, keyshare-generator]
category: "Key Management"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

A Thales payShield never gives a host a clear key. Every key the host stores is encrypted under the HSM's **Local Master Key (LMK)**, every key exchanged with another organisation is encrypted under a **Zone Master Key (ZMK)**, and the only thing two parties ever compare in the open is a **Key Check Value (KCV)**. This article works through that chain with numbers: three components become a ZMK, a ZPK is exported under it, and both keys are encrypted under the published payShield test LMK.

All keys below are test values. The LMK is the test LMK that ships with every payShield and is printed in its manuals.

## The four key names

| Key | Shared between | Protects | payShield key type | LMK pair |
|---|---|---|---|---|
| **ZMK**, zone master key | Two organisations (acquirer and network, network and issuer) | Other keys in transit between them | `000` | 04-05 |
| **ZPK**, zone PIN key | The same two organisations | PIN blocks on the link between them | `001` | 06-07 |
| **TMK**, terminal master key | Acquirer host and one terminal | Keys sent down to that terminal | `002` | 14-15 |
| **TPK**, terminal PIN key | Acquirer host and one terminal | PIN blocks from that terminal | `002` | 14-15 |

The LMK pair matters because it is how the HSM enforces key separation: a ZPK is stored under pair 06-07 and a TPK under pair 14-15, so a ZPK presented where a TPK is expected decrypts to garbage and almost always fails its parity check. (With PCI HSM compliance enabled, a TPK moves to pair 36-37; the principle is the same.)

## Key check values

A KCV lets two people confirm they hold the same key without revealing it. For a DES or TDES key it is the first three bytes of the key encrypting eight zero bytes:

```text
Key        0123456789ABCDEFFEDCBA9876543210
Data       0000000000000000
TDES-ECB   08D7B4FB629D0885
KCV        08D7B4
```

Six hex characters is the payShield default. A partner quoting four or sixteen characters is quoting the same value cut at a different length; a partner whose first six characters differ has a different key. Compare like with like: a KCV computed with AES, or over a non-zero block, is a different number for the same key bytes.

## From three components to a ZMK

A ZMK is created in a key ceremony. Each custodian holds one **component**, a full-length random value that reveals nothing about the key alone, and the HSM combines them by XOR. Each component has its own KCV so a custodian can confirm the value was typed correctly before it is combined.

| | Value | KCV |
|---|---|---|
| Component 1 | `2A1F7C5D8F3B4961 B5D0C7A2F18F6294` | `B36F81` |
| Component 2 | `6D94E0B3521CA78F 0E4A9B2C7C5137F8` | `E8A65E` |
| Component 3 | `5B8C13F7A47C2F91 C1A7F4E93B0D9426` | `6DC3F4` |
| **ZMK** = 1 ⊕ 2 ⊕ 3 | `1C078F19795BC17F 7A3DA867B6D3C14A` | `843597` |

Take the first byte: `2A ⊕ 6D = 47`, and `47 ⊕ 5B = 1C`. The other fifteen bytes are formed the same way.

Two properties of this table are worth knowing:

- **Parity survives.** Every byte of a DES key carries an odd number of one bits. The XOR of three odd-parity bytes is again odd parity, so three valid components always give a valid key. With two components every byte comes out with even parity, so the parity bits have to be corrected when the key is formed (DES ignores the parity bits, so the KCV is the same either way).
- **The component KCVs say nothing about the final KCV.** `B36F81`, `E8A65E` and `6DC3F4` cannot be combined into `843597`. The ZMK's own KCV is the one both organisations compare after the ceremony.

If a single digit of one component is mistyped, that component's KCV changes and so does the ZMK's. If the components are right and the final KCV still differs between the two sides, one side loaded only two of the three, or a custodian entered a component that belongs to a different key.

The [keyshare generator](/tools/app/keyshare-generator) splits a key into components and combines them back with each KCV, which is enough to rehearse a ceremony script.

## Exporting a ZPK under the ZMK

With the ZMK in place on both sides, a working key can travel. One side generates a ZPK and sends it encrypted under the ZMK together with its KCV:

| | Value |
|---|---|
| ZPK (clear, never sent) | `0123456789ABCDEF FEDCBA9876543210` |
| ZPK KCV | `08D7B4` |
| ZMK | `1C078F19795BC17F 7A3DA867B6D3C14A` |
| ZPK under ZMK, scheme `X` | `XE6939735130A0547 77E9F5E15B30A565` |

Scheme `X` is the ANSI X9.17 method: each 8-byte half of the ZPK is encrypted with the ZMK in TDES-ECB, with nothing else mixed in, so `0123456789ABCDEF` becomes `E6939735130A0547` and `FEDCBA9876543210` becomes `77E9F5E15B30A565`. The receiving side imports the cryptogram, the HSM returns the KCV of what it recovered, and `08D7B4` on both sides means the exchange worked.

The letter in front of the cryptogram is part of the value. payShield also offers scheme `U`, which mixes a different variant into the ZMK for each half so the halves cannot be swapped or replayed separately. A cryptogram exported as `U` and imported as `X` decrypts to a different key, and the KCV comparison is what catches it. Agree the scheme with the partner in writing before the first exchange.

## The same keys under the LMK

Inside each organisation the keys are stored encrypted under that HSM's own LMK. This is the value the host application keeps in its database and passes back in every command. With the test LMK:

| Key | LMK pair | Stored value |
|---|---|---|
| ZMK | 04-05 | `U34D5A8BC2171328E 896C6A31BDFD8971` |
| ZPK | 06-07 | `U063A0E7C0F2124E5 6192A4510F395ED7` |

Here is how the second row is produced. Test LMK pair 06-07 is `6161616161616161 7070707070707070`. For a double-length key in scheme `U`, the HSM encrypts each half under a slightly different version of that pair: the first byte of the pair's second half is XORed with `A6` for the first half of the key and with `5A` for the second.

| Half of the ZPK | LMK pair used | Result |
|---|---|---|
| `0123456789ABCDEF` | `6161616161616161 D670707070707070` (`70 ⊕ A6 = D6`) | `063A0E7C0F2124E5` |
| `FEDCBA9876543210` | `6161616161616161 2A70707070707070` (`70 ⊕ 5A = 2A`) | `6192A4510F395ED7` |

The two organisations hold the same ZPK and therefore see the same KCV, `08D7B4`, but their stored values are completely different because their LMKs are different. That is why a `U…` string copied from a partner's system, or from a test HSM into a production one, is useless: it only decrypts under the LMK that produced it. After an LMK change, every stored key has to be translated from the old LMK to the new one, and the KCVs are how you confirm nothing changed underneath.

The [Thales key calculator](/tools/app/thales-keys) performs these LMK encryptions and decryptions for each key type, so each row above can be reproduced from the clear values.

## A test plan for a key exchange

1. Combine the three ZMK components on both sides and compare the ZMK KCV (`843597` in this example).
2. Generate a ZPK on one side, export it under the ZMK in the agreed scheme, and send the cryptogram and KCV.
3. Import it on the other side and compare the ZPK KCV (`08D7B4`).
4. Encrypt a known PIN block under the ZPK on one side and translate or verify it on the other.
5. Repeat step 3 with the wrong scheme letter and with one digit of the cryptogram changed, and confirm both produce a KCV mismatch or a parity error and not a silently different key.

## Conclusion

ZMK, ZPK, TMK and TPK are the same kind of object, a TDES key, kept apart by the LMK pair they are stored under. Components XOR into a ZMK, the ZMK carries working keys between organisations, the LMK holds them at rest, and at every step the six characters of a KCV are the evidence that both sides have the same key. Every value in this article comes from clear test keys and the published test LMK, so each one can be recomputed and compared.
