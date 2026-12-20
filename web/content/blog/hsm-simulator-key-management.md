---
title: "HSM Key Management: LMKs, GK, Import/Export, and Key Types Explained"
description: "Understand LMK storage, key generation (GK), import/export, and key types in PayShield-style HSM workflows using ISO8583Studio’s HSM Simulator."
date: "2025-05-01"
updated: "2026-12-17"
tags: [LMK, key-management, TR-31, HSM]
tools: [/simulator/hsm, thales-keys, keyshare-generator]
category: "HSM Simulator"
author: "Sourabh Kaushik"
read_time: "7 min read"
---

Nothing in payment cryptography hurts more than a **correct algorithm** with the **wrong key type** under the **wrong LMK variant**. HSMs enforce these distinctions because the **key hierarchy** is what keeps a compromise contained. **ISO8583Studio**, a free desktop app for **Windows, macOS and Linux**, includes an **HSM Simulator** that speaks a **payShield 10K-style** host command set, so you can rehearse key management before you touch production hardware. Its [Thales Keys](/tools/app/thales-keys) and [Keyshare Generator](/tools/app/keyshare-generator) calculators also run in the browser.

This guide explains LMKs and variants, the commands that create, import and export keys, and key types, then follows one ZMK and one ZPK through a full lab exchange with every value shown.

## LMK: the root of trust inside the HSM

The **Local Master Key (LMK)** never leaves the HSM. Every other key the host stores, in its database or config files, is a cryptogram encrypted under the LMK. The host passes that cryptogram back with each command and the HSM decrypts it internally.

A variant LMK is a set of numbered **pairs** (00-01, 02-03, ... 38-39), each a double-length TDES key. The key type decides which pair and which **variant** encrypt the key. On a payShield, a ZMK is stored under pair 04-05, a ZPK under pair 06-07, and TPKs, TMKs and PVKs under pair 14-15. A variant is a byte XORed into the LMK before use, so the same pair yields different encryption keys for different types. Double- and triple-length keys get an extra scheme variant per 8-byte component, which is what the scheme tag **U** (double) or **T** (triple) in front of a cryptogram signals.

The result is a type system: a ZPK cryptogram decrypts to garbage if presented as a ZMK, so the HSM refuses to use a PIN key to export other keys.

| Idea | Developer takeaway |
|------|--------------------|
| LMK pair | Chosen by key type; the wrong type means the wrong pair |
| Variant | Separates key types that share a pair |
| Scheme tag (U, T, X, S) | Tells the HSM how the cryptogram was formed |
| KCV | Short fingerprint, identical on every HSM for the same clear key |

payShield units also support **key block LMKs**, where each key travels in a block whose header states its usage and a MAC binds it. New deployments increasingly use key blocks; variant LMKs remain common in existing estates.

## Commands that create and move keys

| Command | Role |
|---------|------|
| [GC](/reference/payshield-commands/gc) (console) | Generate a key component for a ceremony |
| [FK](/reference/payshield-commands/fk) (console) | Form a key from components, return it under the LMK with its KCV |
| [A0](/reference/payshield-commands/a0) | Generate a working key (ZPK, TPK, ZAK, BDK...) under the LMK, optionally also under a ZMK for export |
| [A6](/reference/payshield-commands/a6) | Import a key received under a ZMK, return it under the LMK |
| [A8](/reference/payshield-commands/a8) | Export a key from LMK encryption to encryption under a ZMK |
| [BU](/reference/payshield-commands/bu) | Generate a key check value for a stored key |

**GK** deserves a warning. As a host command, [GK](/reference/payshield-commands/gk) exports a key under an RSA public key (remote key transport). At the console, GK generates **LMK components**. The two are unrelated, and mixing them up in logs is common. In the simulator, GK takes the console meaning and generates LMK components.

## Worked example: a ZMK ceremony and a ZPK import

Clear test keys, KCVs and the ZMK-level encryption below are standard TDES and can be checked with any library. The LMK cryptograms are what ISO8583Studio's Thales Keys tool and HSM Simulator produce under the **published payShield test LMK** (pair 04-05 = `40404040404040405151515151515151`, pair 06-07 = `61616161616161617070707070707070`) using the variant method as the app implements it. We have not compared these cryptograms with a hardware payShield, so treat them as a reference for the app; the KCVs are vendor-independent.

**Step 1: form the ZMK from three components (GC, then FK).** Each component has its own KCV; the combined key is their XOR.

| Item | Value | KCV |
|------|-------|-----|
| Component 1 | `0123456789ABCDEF FEDCBA9876543210` | `08D7B4` |
| Component 2 | `1C587F1C13924FEF 0101010101010101` | `A2C564` |
| Component 3 | `7CA110454A1A6E57 94B5B6DF7AD6C73D` | `1BA331` |
| ZMK (clear, never displayed by a real HSM) | `61DA2A3ED023EC57 6B680D460D83F42C` | `46A2A4` |
| ZMK under LMK 04-05, scheme U (app reference) | `U00F80DB1CB82750F60F91D2632908B1C` | |

The custodians' only shared output is the KCV `46A2A4`, which they compare with the partner's value.

**Step 2: the partner sends a ZPK under the ZMK.** Here the ZPK is wrapped with scheme **X** (ANSI X9.17: plain TDES-ECB of each half under the ZMK, no variant), so anyone with the clear ZMK can check it.

| Item | Value |
|------|-------|
| ZPK (clear, partner side) | `3D1F5E7A9B2C4C6E 8F01A2B3C4D5E6F7` |
| ZPK KCV | `A18405` |
| ZPK under ZMK, scheme X | `X15C61F0B6DA0716E0063AD97F2B3A7F4` |

**Step 3: import with A6.** The host sends the key type (`001`, ZPK), the ZMK cryptogram from step 1 and the ZPK cryptogram from step 2. The HSM decrypts the ZPK under the ZMK, checks parity, re-encrypts it under LMK pair 06-07 and returns it with the KCV:

| Item | Value |
|------|-------|
| ZPK under LMK 06-07, scheme U (app reference) | `U87000E530F7601D809A1459F45DF0109` |
| KCV returned | `A18405` |

The host compares `A18405` with the KCV the partner sent in the key exchange message, then stores the `U...` cryptogram in its key database. Exporting the same ZPK back out with A8 under the same ZMK and scheme X returns `15C61F0B...A7F4` again.

Try it yourself: in the Thales Keys tool, pick LMK pair 06-07, variant 0, scheme U and encrypt the clear ZPK; the Key Lookup tab confirms the KCV and odd parity.

## Import and export: where TR-31 fits

Modern integrations increasingly move keys in **TR-31 (X9.143) key blocks** that carry usage, algorithm and exportability, protected by a MAC under the KBPK. The workflow is the same as above, translate the partner's artifact and import it, but the HSM can now refuse a block whose header says MAC key when you asked for a PIN key.

Import pitfalls:

- **Wrong wrapping key**: ZMK vs ZPK confusion, or the right ZMK with halves swapped
- **Wrong scheme tag**: a U cryptogram (variant) presented as X (plain X9.17) or the reverse
- **Wrong key type code**: importing a ZAK as `001`

Always compare the KCV after import, every time.

## Key types: speak the same language as your network

| Concept | Typical role | Variant LMK pair (payShield) |
|---------|--------------|------------------------------|
| ZMK | Wraps keys exchanged between zones | 04-05 |
| ZPK | PIN encryption between zones | 06-07 |
| TMK / TPK / PVK | Terminal master, terminal PIN, PIN verification | 14-15 |
| BDK | DUKPT base derivation key | Per HSM settings |

Map each key in your integration spec to the HSM's type code; do not infer it from the name.

## Common mistakes

- **Treating GK as key generation.** Host GK is RSA key transport; console GK makes LMK components; working keys come from A0.
- **Comparing cryptograms across HSMs.** Two HSMs with different LMKs produce different cryptograms for the same key. Compare KCVs.
- **Scheme tag dropped.** Stripping the `U` or `X` prefix when copying a key changes how the HSM interprets it.
- **Wrong LMK pair because the key type code is wrong.** The HSM decrypts happily and you get a different key.
- **Variant mismatch between partners.** One side wraps with a ZMK variant (U), the other expects plain X9.17 (X).
- **Production LMKs in labs.** Use the test LMK or a dedicated test LMK in simulators; never copy production material.

## Operational practices, even in dev

- **Dual control** for production imports; single-user operation only in isolated labs with synthetic keys.
- **Key register**: label, type, KCV, source (generated or imported), owner and retirement date. Never the clear key.
- **Namespacing**: prefix labels with team and environment (`teamA_dev_zpk_01`) when labs are shared.
- **Ask partners for** algorithm, usage, KCV, wrapping key identity and rotation window with every key they send.

## FAQ

### What is the payShield test LMK?

A fixed, published LMK set that payShield units can load for testing. Pair 00-01 is `01010101010101017902CD1FD36EF8BA`. Because it is public, keys under it are not secret; it exists so labs can reproduce cryptograms.

### Why does the same key have different cryptograms on two HSMs?

Each HSM encrypts it under its own LMK. Only the KCV is comparable across devices.

### Which command imports a key a partner sent me?

A6, with the key type, the ZMK cryptogram and the received key. It returns the key under your LMK and its KCV. A8 does the opposite.

### Does the simulator replace a real HSM for certification?

No. It is a development and debugging rig for rehearsing commands and flows. Certification and production use need real, certified hardware.

## Conclusion

The LMK hierarchy, key types and import/export commands are the spine of payment HSM work. Rehearse them in software with the published test LMK, check every KCV, and your first session on hardware becomes confirmation rather than discovery. **Download ISO8583Studio** free at [iso8583.studio](https://iso8583.studio) and open the [HSM Simulator](/simulator/hsm).
