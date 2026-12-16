---
title: "DUKPT Key Derivation Explained: BDK, IPEK, Future Keys, and AES DUKPT"
description: "DUKPT derived step by step with the ANSI X9.24 test vectors: KSN layout, BDK to IPEK, transaction keys, PIN and MAC variants, and the AES DUKPT derivation block."
date: "2025-07-28"
updated: "2026-12-17"
tags: [DUKPT, BDK, IPEK, key derivation, payment terminal]
tools: [dukpt-aes, dukpt-iso-9797]
category: "PIN Security"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

**DUKPT**, Derived Unique Key Per Transaction, gives every transaction from a terminal its own key. The terminal is loaded once with an initial key; after that it and the host each work out the key for transaction *n* from a counter the terminal sends in the clear, the **Key Serial Number (KSN)**. No key is ever transmitted, and a key recovered from one transaction opens no other.

This article derives the keys with the published test vectors of ANSI X9.24, first for the original TDES scheme and then for AES DUKPT, so each value can be recomputed and compared.

## The three objects

| Object | Held by | What it is |
|---|---|---|
| **BDK**, base derivation key | The acquirer's HSM only | One key for a whole population of terminals |
| **Initial key** (IPEK in the TDES scheme) | Injected into one terminal | Derived from the BDK and that terminal's identity; the terminal discards it after deriving its first set of future keys |
| **KSN**, key serial number | Sent with every transaction, in the clear | The terminal's identity plus a transaction counter |

The host never stores per-terminal keys. Given a KSN and the BDK it recomputes the initial key and then the transaction key on the spot.

## TDES DUKPT (ANSI X9.24-1)

### The KSN

The KSN is 10 bytes. The rightmost 21 bits are the transaction counter and the 59 bits before them identify the key set and the device.

```text
FFFF9876543210E00001
└───────┬──────┘└─┬─┘
 key set and     21-bit counter (here: 1)
 device ID
```

The boundary falls inside a byte: in `E0 00 01`, the top three bits of `E0` belong to the device ID and the remaining 21 bits are the counter. The KSN with the counter cleared, `FFFF9876543210E00000`, is the **initial KSN**.

### Step 1: BDK to IPEK

Take the leftmost eight bytes of the initial KSN and encrypt them twice with TDES: once under the BDK, once under the BDK XORed with a fixed mask.

```text
BDK                 0123456789ABCDEF FEDCBA9876543210
Mask                C0C0C0C000000000 C0C0C0C000000000
BDK ⊕ mask          C1E385A789ABCDEF 3E1C7A5876543210
KSN (8 bytes)       FFFF9876543210E0

Left  = TDES(BDK,        KSN)  = 6AC292FAA1315B4D
Right = TDES(BDK ⊕ mask, KSN)  = 858AB3A3D7D5933A

IPEK                6AC292FAA1315B4D 858AB3A3D7D5933A
```

This is the key injected into the terminal. The BDK stays in the HSM.

### Step 2: IPEK to the transaction key

The transaction key is reached from the IPEK by one derivation step for every one bit in the counter, taken from the most significant bit down. Each step mixes the current key with the KSN as it stands with the bits processed so far, using single DES and the same `C0C0C0C0…` mask (the standard calls this the non-reversible key generation process). Counter `1` has one bit set, so it is one step from the IPEK; counter `3` has two.

The results for the first three transactions of the X9.24-1 test terminal:

| KSN | Counter | Transaction key |
|---|---|---|
| `FFFF9876543210E00001` | 1 | `042666B49184CFA3 68DE9628D0397BC9` |
| `FFFF9876543210E00002` | 2 | `C46551CEF9FD24B0 AA9AD834130D3BC7` |
| `FFFF9876543210E00003` | 3 | `0DF3D9422ACA56E5 47676D07AD6BADFA` |

The terminal does not repeat this from the IPEK each time. At injection it computes 21 **future keys**, one per counter bit, and erases the IPEK. Each transaction takes a key from that set, derives any new future keys it will need, and erases the one it used. The steps are one-way, so a terminal opened after transaction 3 holds nothing that recomputes the key for transaction 1 or 2. The host holds the BDK and simply recomputes from the top.

A counter may have at most ten one bits, which keeps the derivation to ten steps and leaves 1,048,575 usable counter values, the "one million transactions" a TDES DUKPT terminal is good for before it needs a new initial key.

### Step 3: the transaction key to a working key

The transaction key is not used directly. Each purpose gets a variant, made by XORing a mask into the key:

| Purpose | Mask, applied to both halves | Key for KSN …E00001 |
|---|---|---|
| PIN encryption | `00000000000000FF` | `042666B49184CF5C 68DE9628D0397B36` |
| MAC, request | `000000000000FF00` | `042666B4918430A3 68DE9628D03984C9` |

Only one byte of each half changes: `A3 ⊕ FF = 5C` and `C9 ⊕ FF = 36` for the PIN key. The data encryption key uses a third mask and is then encrypted under itself, an extra step the PIN and MAC keys do not have.

### Step 4: encrypt the PIN block

The test vectors use PIN `1234` and PAN `4012345678909`, which give the ISO format 0 block `041274EDCBA9876F`:

| KSN | PIN key | Encrypted PIN block |
|---|---|---|
| `FFFF9876543210E00001` | `042666B49184CF5C 68DE9628D0397B36` | `1B9C1845EB993A7A` |
| `FFFF9876543210E00002` | `C46551CEF9FD244F AA9AD834130D3B38` | `10A01C8D02C69107` |
| `FFFF9876543210E00003` | `0DF3D9422ACA561A 47676D07AD6BAD05` | `18DC07B94797B466` |

The same PIN and PAN produce three unrelated ciphertexts. In an ISO 8583 message the encrypted block goes in Field 52 and the KSN in Field 53 or a private field, depending on the network. Enter the BDK and a KSN in the [TDES DUKPT calculator](/tools/app/dukpt-iso-9797) to get the IPEK, the transaction key and the variants shown here.

## AES DUKPT (ANSI X9.24-3)

AES DUKPT keeps the idea and changes almost every detail.

| | TDES DUKPT | AES DUKPT |
|---|---|---|
| KSN | 10 bytes, 21-bit counter | 12 bytes, 32-bit counter |
| Initial key | Two TDES encryptions of the KSN | One AES encryption of a structured derivation block |
| Working keys | XOR masks on the transaction key | A separate derivation for each usage |
| Key sizes | Double-length TDES | AES-128, 192 or 256 (and TDES working keys for migration) |
| PIN block | ISO format 0 or 3 | ISO format 4 |

### The KSN

```text
123456789012345600000001
└───────┬──────┘└───┬──┘
 initial key ID   32-bit counter
 (8 bytes)
```

The initial key ID is a 4-byte BDK ID followed by a 4-byte derivation ID for the device. The counter has a byte boundary of its own, which removes the bit-level masking of the TDES KSN.

### The derivation block

Every AES DUKPT key is the AES encryption of a 16-byte block that states what is being derived:

| Bytes | Initial key | PIN key, counter 1 | Meaning |
|---|---|---|---|
| 0 | `01` | `01` | Version |
| 1 | `01` | `01` | Block counter (keys longer than 128 bits need a second block) |
| 2 to 3 | `8001` | `1000` | Key usage: `8001` initial key, `8000` intermediate derivation key, `1000` PIN encryption |
| 4 to 5 | `0002` | `0002` | Algorithm of the derived key: AES-128 |
| 6 to 7 | `0080` | `0080` | Length of the derived key in bits |
| 8 to 15 | `1234567890123456` | `9012345600000001` | The initial key ID; or its last four bytes followed by the counter |

### The keys

With the X9.24-3 test BDK for AES-128:

```text
BDK                    FEDCBA9876543210F1F1F1F1F1F1F1F1
Derivation block       01018001000200801234567890123456
Initial key            1273671EA26AC29AFA4D1084127652A1     = AES(BDK, block)

KSN                    123456789012345600000001
Derivation block       01018000000200809012345600000001
Derivation key         4F21B565BAD9835E112B6465635EAE44     = AES(initial key, block)

Derivation block       01011000000200809012345600000001
PIN encryption key     AF8CB133A78F8DC2D1359F18527593FB     = AES(derivation key, block)
```

As in the TDES scheme, the key for a given counter is reached by one step per one bit in the counter; counter `1` is a single step from the initial key. The difference is the last line: the PIN key is not a variant of the derivation key but a fresh derivation with usage `1000`. MAC and data encryption keys come from the same derivation key with their own usage codes, so knowing one working key says nothing about the others.

The [AES DUKPT calculator](/tools/app/dukpt-aes) takes the BDK and the 12-byte KSN and shows the initial key and each working key.

## What goes wrong

| Symptom | Cause | How to confirm |
|---|---|---|
| Every transaction from one terminal fails | Wrong BDK for that key set, or the terminal was injected with an initial key from a different KSN | Derive the IPEK from the BDK and the initial KSN and compare its KCV with the injection record |
| The first transaction works, later ones fail | The host derives from a KSN it has modified: counter stripped, or the KSN truncated to 8 bytes | Log the KSN exactly as received and derive from that |
| Works for some terminals, fails for others | KSN padded differently: a short KSN must be left-padded with `F` to 10 bytes in the TDES scheme | Compare the KSN length on the wire with the length used in derivation |
| PIN decrypts, MAC fails (or the reverse) | The wrong variant was applied, or the request variant was used on a response | Recompute both variants from the same transaction key |
| Nothing works after a migration | A 10-byte KSN was fed to AES derivation or a 12-byte one to TDES | The KSN length says which scheme the terminal uses |

When a transaction fails, the KSN and the encrypted block from the message are enough to reproduce it: derive the key for that KSN from the test BDK, decrypt, and look at the clear PIN block. A first byte of `04` to `0C` means the key was right and the problem is further on.

## Conclusion

DUKPT replaces key distribution with key derivation. The BDK and the KSN determine everything: the initial key, the key for each counter value, and the working key for each purpose. The TDES scheme does it with DES steps and XOR variants over a 10-byte KSN; the AES scheme does it with one structured AES derivation per key over a 12-byte KSN. Keep the X9.24 vectors above as fixtures, and when a derivation disagrees with the terminal, compare the KSN byte for byte before suspecting the keys.
