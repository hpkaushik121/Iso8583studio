---
title: "Futurex HSM Key Calculator: Formats, Derivation, and Import/Export"
description: "Understand Futurex key formats, derivation paths, and import/export checks for HSM-backed payment testing with ISO8583Studio."
date: "2025-07-01"
updated: "2026-12-17"
tags: [Futurex, HSM, key derivation, key import, payment testing]
tools: [keyshare-generator, dea-keys, tr31-key-blocks]
category: "Key Management"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

Futurex HSMs are common in organizations that want centralized cryptographic processing with strong policy controls: key ceremonies, dual control, audited operations and integration with payment platforms. Yet "we have an HSM" does not guarantee smooth interoperability. Two teams can both be right while using different **key formats**, **wrapping keys** or **KCV conventions**.

This guide covers what testers and integrators should pin down before they chase a cryptic key error: the format of keys on the wire, the hierarchy from master key to working keys, and the import and export checks that prove a key arrived intact. It includes a fully computed KEK-and-working-key example using vendor-neutral TDES and KCV arithmetic. **ISO8583Studio** ([iso8583.studio](https://iso8583.studio)) is a free desktop app for Windows, macOS and Linux with key calculators for Futurex, Thales, Atalla and SafeNet, plus browser versions of the [Keyshare Generator](/tools/app/keyshare-generator), [DEA Keys](/tools/app/dea-keys) and [TR-31 Key Blocks](/tools/app/tr31-key-blocks) tools.

A note on scope: Futurex's command formats and internal key storage are documented in Futurex's own manuals, which are generally available only to customers. The worked example below uses only standard TDES operations and the standard KCV definition, which every HSM shares. The desktop Futurex calculator is a **reference implementation** (TDES-ECB under the master file key combined with a key modifier); verify its output against your Futurex documentation before you rely on it for anything beyond learning.

## Key formats: what "the same key" looks like

Keys rarely travel as raw bytes. They appear as:

- **Components** in clear for ceremonies, under strict dual control
- **Cryptograms** encrypted under a KEK (ZMK, TMK or a transport key), with a KCV
- **TR-31 / X9.143 key blocks** that bind usage, algorithm and exportability to the key
- **Vendor-specific** forms, encrypted under the HSM's master key, that only that HSM family can use

| Question | Why it matters |
|----------|----------------|
| Clear, wrapped or key block? | Decides whether you can check it offline |
| Which KEK? | The wrong KEK still "decrypts", to the wrong key |
| Which algorithm and length? | AES vs TDES, double vs triple length |
| Which KCV method and length? | Three bytes, two bytes, encrypt-zeros or CMAC |

## Hierarchy: from master key to working keys

Like other payment HSMs, a Futurex device holds a master key internally (Futurex calls it the MFK) and stores every other key encrypted under it. Above that sit:

1. **Key-encrypting keys** shared with partners or terminals (ZMK, TMK, KEK), loaded from components
2. **Working keys** (PIN, MAC, data keys), exchanged under a KEK
3. **Derived keys** where a protocol derives per-transaction or per-session keys, such as DUKPT from a BDK or EMV session keys from an issuer master key

For testing, list each key, its parent and the rule that links them, and record a KCV for every hop.

## Worked example: KEK from components, working key under KEK

All values below were computed with pycryptodome. Components are test values with odd parity; KCV = TDES encryption of eight zero bytes, first three bytes.

**Step 1: form the KEK from two components.**

| Item | Value | KCV |
|------|-------|-----|
| Component 1 | `2C4F6E8A3B5D7F91 A1C2E5F70B2C4F61` | `AB0206` |
| Component 2 | `7A5B3D1C9E8F2A4A 6D7C8F9EA1B0C2D3` | `5D2376` |
| XOR | `56145396A5D255DB CCBE6A69AA9C8DB2` | |
| KEK after parity adjustment | `57155297A4D354DA CDBF6B68AB9D8CB3` | `A3562C` |

The XOR of two odd-parity components has even parity in every byte, so the HSM adjusts it. The KCV is the same before and after adjustment. The full eight-byte check value is `A3562CE40537B7D8`; systems that print two bytes show `A356`, systems that print three show `A3562C`.

**Step 2: wrap a working key under the KEK.**

| Item | Value |
|------|-------|
| Working key (clear, test value) | `5E4C3D2A1A081926 3745546273809BAB` |
| Working key KCV | `1E810F` |
| Encrypted under KEK (TDES-ECB per half) | `1F40472447D44E61 C0B0F75480346873` |

The sending system transmits the cryptogram and the KCV `1E810F`. The receiving HSM decrypts under its copy of the KEK, checks parity, computes the KCV and compares.

**Step 3: what a mistake looks like.** If the receiver loaded the KEK with its halves swapped (`CDBF6B68AB9D8CB3 57155297A4D354DA`), the KEK KCV is `C3226E` instead of `A3562C`. Decrypting the cryptogram gives `B4E059446CC595FD 94A8BFA8D38F207C`, with KCV `3B2ADB` and bad parity. The KEK KCV check at load time catches this before any working key is imported.

### AES keys: two KCV methods

If your Futurex estate uses AES KEKs, agree the KCV method first. For the AES-128 key `2B7E151628AED2A6ABF7158809CF4F3C` (the NIST SP 800-38B example key), the encrypt-zeros KCV is `7DF76B` and the AES-CMAC-of-zeros KCV is `7AD386C376`. Both are correct; they are different conventions.

## Import paths: why imports fail

Imports fail for ordinary reasons far more often than for exotic cryptographic ones:

- Wrong KEK, or right KEK with halves swapped
- Wrong key usage or mode of use in a TR-31 header (a MAC key presented as a PIN key)
- Truncated or line-wrapped hex in email or ticket transports
- KCV compared with a different method or length

Store imported cryptograms as files with checksums and diff them before and after any tool touches them.

## Export paths

Every export should answer: who authorized it, which KEK wrapped it, and did the destination log the KCV on receipt? In testing, run export-import round trips with test KEKs that never touch production partitions.

## TR-31 at the boundary

Even when an HSM stores keys in its own format internally, partners increasingly ask for **TR-31 (ANSI X9.143)** key blocks at the boundary. The header states the version, key usage, algorithm, mode of use and exportability, and a MAC binds the header to the key. "Native inside, TR-31 at the edge" is a common pattern; the TR-31 tool decodes the header and unwraps the key under a KBPK so you can check both sides.

## Common mistakes

- **Comparing hex instead of KCVs** after parity adjustment.
- **Mixing KCV lengths and methods**: `A356` and `A3562C` are the same key; `7DF76B` and `7AD386` are the same AES key under different methods.
- **Swapped key halves** when typing double-length keys from a form.
- **Assuming one vendor's master-key format works on another.** Cryptograms under a Futurex MFK are not portable to a Thales or Atalla device; move keys under a shared KEK or in TR-31.
- **Trusting a reference calculator as vendor output.** Confirm against the HSM itself or the vendor's documentation.

## Practical test matrix

| Step | Action | Pass criterion |
|------|--------|----------------|
| 1 | Load test KEK from components | KEK KCV matches the expected value |
| 2 | Import working key under KEK | Working key KCV matches the sender's |
| 3 | Encrypt a sample PIN block or compute a MAC | Peer verifies it |
| 4 | Import with a deliberately wrong KEK | HSM rejects (parity or KCV) |

## FAQ

### Can ISO8583Studio decrypt keys from my Futurex HSM?

No. Keys stored under a production master key can only be used inside that HSM. The calculators work with test keys, components and keys wrapped under KEKs you know.

### Why do my KCVs have different lengths on different systems?

They are the same value truncated differently. TDES KCVs are the leading bytes of the encryption of zeros; some systems show two bytes, most show three.

### Is the Futurex calculator in ISO8583Studio an exact Futurex implementation?

It is a reference implementation built from general principles and is labelled as such in the app. Use it to understand and rehearse; confirm exact formats against Futurex's documentation or your HSM.

### Should I exchange keys with partners in TR-31?

Where both sides support it, yes. TR-31 binds the key's usage to the key, which prevents a key being imported as the wrong type.

## Conclusion

Futurex integrations succeed when formats, hierarchy and import/export checks are explicit and test-backed, and when every hop has a KCV. **Get ISO8583Studio** at [iso8583.studio](https://iso8583.studio), or open the [Keyshare Generator](/tools/app/keyshare-generator) in your browser, to rehearse the component and KCV steps above.
