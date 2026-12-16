---
title: "TR-31 Key Blocks Explained: Header Fields, Key Usage, and Mode of Use"
description: "A TR-31 key block decoded character by character and rebuilt from its inputs: header fields, key usage, mode of use, derived keys, MAC and encryption."
date: "2025-07-05"
updated: "2026-12-17"
tags: [TR-31, key block, HSM, key usage, ANSI]
tools: [tr31-key-blocks]
category: "Key Management"
author: "Sourabh Kaushik"
read_time: "4 min read"
---

**TR-31** is the ANSI X9 key block format for moving a symmetric key from one system to another. A TR-31 block carries the key encrypted under a **Key Block Protection Key (KBPK)** and, in the clear in front of it, a header that says what the key is for. A MAC binds the two together, so nobody can take a PIN key and relabel it as a data key on the way. The format is now standardised as ANSI X9.143.

This article decodes one complete key block character by character, then rebuilds it from its inputs: the derived keys, the MAC, the encryption. All keys are test values.

## A complete key block

```text
B0080P0TE00N0000503E2D0224A579324C2EAC4B272E6151010D71B71297B51808ECB8FA8C1EBD61
```

Eighty characters, in three parts:

| Part | Characters | Content |
|---|---|---|
| Header | 1 to 16 | `B0080P0TE00N0000`, readable ASCII |
| Encrypted key data | 17 to 64 | `503E2D0224A579324C2EAC4B272E6151010D71B71297B518`, 24 bytes as hex |
| MAC | 65 to 80 | `08ECB8FA8C1EBD61`, 8 bytes as hex |

## The header, byte by byte

| Byte | Value | Field | Meaning here | Other common values |
|---|---|---|---|---|
| 0 | `B` | Version ID | TDES key derivation binding method | `A` and `C` TDES variant binding (older), `D` AES key derivation |
| 1 to 4 | `0080` | Key block length | 80 characters in total, in decimal | |
| 5 to 6 | `P0` | Key usage | PIN encryption key | `B0` BDK, `D0` data encryption, `K0` key encryption, `M3` ISO 9797-1 MAC algorithm 3, `V2` Visa PVV, `C0` card verification |
| 7 | `T` | Algorithm | Triple DES | `A` AES, `D` DES, `R` RSA |
| 8 | `E` | Mode of use | Encrypt only | `D` decrypt only, `B` both, `G` generate (MAC), `V` verify, `C` generate and verify, `N` no restriction, `X` derive keys |
| 9 to 10 | `00` | Key version number | No versioning | |
| 11 | `N` | Exportability | Not exportable | `E` exportable under a trusted key, `S` sensitive |
| 12 to 13 | `00` | Number of optional blocks | None | |
| 14 to 15 | `00` | Reserved | | |

The length check is the first thing an importer does: 16 header characters, plus 48 for the encrypted data, plus 16 for the MAC, is 80, and the header says `0080`.

Usage, algorithm and mode of use together are the policy. `P0`, `T`, `E` describes a TDES key that may encrypt PIN blocks and do nothing else. An HSM that imports this block will refuse to use the key to decrypt a PIN block, to compute a MAC or to wrap another key, whatever the application asks for. "Mode of use" is about permitted operations, not about ECB or CBC.

## What is inside the encrypted part

The 24 bytes that get encrypted are not the key alone:

```text
0080 F1D3C2B5A4978679685B4A3D2C1F0E10 1C2A6F3D9B47
```

| Bytes | Value | Meaning |
|---|---|---|
| 2 | `0080` | Key length in bits, hexadecimal: 128 |
| 16 | `F1D3C2B5A4978679685B4A3D2C1F0E10` | The key being transported (KCV `66B63B`) |
| 6 | `1C2A6F3D9B47` | Random padding up to a multiple of the cipher block size |

The padding is random, so wrapping the same key twice gives two different blocks. The explicit length is what lets the importer separate key from padding, and because padding can be added freely, a single-length key can be made to look as long as a double-length one.

## Rebuilding the block

The KBPK for this example is `0123456789ABCDEFFEDCBA9876543210` (KCV `08D7B4`).

### 1. Derive two keys from the KBPK

Version `B` never uses the KBPK directly. It derives an encryption key (KBEK) and a MAC key (KBMK) from it with TDES-CMAC over an 8-byte input:

| Input byte | Value | Meaning |
|---|---|---|
| 0 | `01`, then `02` | Counter: two CMAC outputs of 8 bytes make one 16-byte key |
| 1 to 2 | `0000` or `0001` | `0000` for the encryption key, `0001` for the MAC key |
| 3 | `00` | Separator |
| 4 to 5 | `0000` | Algorithm: two-key TDES (`0001` for three-key) |
| 6 to 7 | `0080` | Length of the derived key in bits |

```text
KBEK = CMAC(KBPK, 0100000000000080) ‖ CMAC(KBPK, 0200000000000080) = 34ADB3718BA916F6A4EDF76EBA91175B
KBMK = CMAC(KBPK, 0100010000000080) ‖ CMAC(KBPK, 0200010000000080) = 5E1DAFEC63A36C6A38EF3AA673758CE1
```

### 2. Compute the MAC

The MAC is a TDES-CMAC under the KBMK over the header **as ASCII** followed by the 24 clear bytes of key data:

```text
CMAC(KBMK, "B0080P0TE00N0000" ‖ 0080F1D3C2B5A4978679685B4A3D2C1F0E101C2A6F3D9B47) = 08ECB8FA8C1EBD61
```

The header is therefore authenticated but not encrypted, and the MAC covers the clear key, not the ciphertext.

### 3. Encrypt the key data

The same 24 bytes are encrypted with TDES-CBC under the KBEK, using the MAC as the IV:

```text
TDES-CBC(KBEK, IV = 08ECB8FA8C1EBD61, 0080F1D3…9B47) = 503E2D0224A579324C2EAC4B272E6151010D71B71297B518
```

Header, ciphertext as hex and MAC as hex, concatenated, give the 80-character block at the top of this article.

## What the binding buys you

Change one header character in the block, the exportability flag from `N` to `E`:

```text
B0080P0TE00E0000503E2D0224A579324C2EAC4B272E6151010D71B71297B51808ECB8FA8C1EBD61
```

The importer decrypts the key data with the MAC as IV, recomputes the CMAC over the header it received, and gets a different value from the `08ECB8FA8C1EBD61` at the end of the block. The import is rejected. The same happens if `P0` is changed to `D0`, or if the ciphertext of one block is spliced onto the header of another. Older formats that carried the usage outside the cryptogram had no such check, and a key could be put to a use its owner never intended.

## Why an import fails

| What the HSM reports | Usual cause |
|---|---|
| MAC or authentication failure | Wrong KBPK, a header altered in transit, or the block was truncated by a text channel |
| Invalid length | The four length digits do not match the characters received; often a trailing newline or a block cut at a field limit |
| Unsupported version | A `D` (AES) block sent to a system that only handles `B`, or a legacy `A` block sent to one that has it disabled |
| Usage or mode not permitted | The block is valid, and the receiving HSM's policy does not allow that key type under that KBPK |
| Import succeeds, KCV differs | The KCV was computed by a different method on each side; TDES keys use the first bytes of an encrypted zero block, and AES keys in key blocks commonly use a CMAC |

The first row covers most cases. If two sides disagree about the KBPK, compare its KCV before anything else.

## Versions in one paragraph

`A` and `C` bind the header with key variants and a CBC-MAC and are being retired. `B` is the TDES method shown here. `D` is the AES equivalent: the KBPK is an AES key, the derived keys come from AES-CMAC, the MAC is 16 bytes (32 hex characters) and the data is padded to 16-byte blocks. A `D` block can carry a TDES key; a `B` block must not carry an AES key, because a key is never wrapped by a weaker one.

## Conclusion

A TR-31 key block is a 16-character policy statement, an encrypted key with its length and padding, and a MAC that ties them together. Read the header first: version, length, usage, algorithm, mode, exportability. To check a block someone has sent you, paste it into the [TR-31 key block tool](/tools/app/tr31-key-blocks) with the KBPK; with the test KBPK above, the block in this article unwraps to `F1D3C2B5A4978679685B4A3D2C1F0E10`.
