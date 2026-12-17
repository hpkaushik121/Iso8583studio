---
title: "Thales payShield Host Commands: Complete List of 41 Commands"
description: "Every Thales payShield 10K host command the ISO8583Studio HSM simulator implements, with command and response codes, grouped by key management, PIN, MAC, data encryption, RSA and diagnostics, plus the error codes."
date: "2026-12-14"
tags: [payShield, Thales HSM, host commands, HSM simulator, reference]
tools: [/simulator/hsm, thales-keys]
category: "HSM Simulator"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

A **payShield host command** is a request a payment application sends to a Thales payShield HSM over TCP/IP: a two-character command code (`A0` generate a key, `CA` translate a PIN block, `M0` encrypt data), its parameters, and a response whose code is the command code plus one (`A1`, `CB`, `M1`) followed by an error code, where `00` is success. This list is every command the ISO8583Studio HSM simulator implements, 41 in all, grouped as the payShield manuals group them.

Commands and responses are plain ASCII after a four-character message header the host chooses. Keys travel encrypted under the local master key (LMK) with a scheme tag (`U` double-length TDES variant, `T` triple-length, `S` key block, `X`/`Y` legacy), and the simulator ships with the standard Thales test LMK set so every example in the Thales documentation reproduces.

## Complete list of implemented payShield host commands

### Diagnostics & Info Commands

| Command | Response | Name | What it does |
|---|---|---|---|
| `NC` | `ND` | Diagnostic Test | Health check. Returns `00` if the HSM and LMK are functioning correctly. |
| `NO` | `NP` | Reserved | Reserved diagnostic command. |
| `VR` | `VS` | Version Info | Returns firmware version and serial number of the emulated HSM. |
| `VT` | `VU` | View LMK Table | Displays Key Check Values (KCVs) of all 40 loaded LMK pairs. |
| `GK` | `GL` | Generate LMK Component | Generates a random LMK component for key loading ceremonies. |

### Key Management Commands

| Command | Response | Name | What it does |
|---|---|---|---|
| `A0` | `A1` | Generate Key | Generates a new DES/3DES key encrypted under LMK. Optionally also encrypted under a ZMK for transport. |
| `A6` | `A7` | Import Key | Imports a key encrypted under ZMK and re-encrypts it under LMK. |
| `A8` | `A9` | Export Key | Exports a key from LMK encryption to ZMK encryption for transport to another zone. |
| `BU` | `BV` | Generate KCV | Generates a Key Check Value (KCV) for a given key. Used to verify key integrity. |
| `BW` | `BX` | Translate Key (LMK) | Translates a key from old LMK encryption to new LMK encryption during LMK migration. |
| `GC` | `GD` | Generate Components | Generates N random key components. Used in split-knowledge key ceremonies. |
| `FK` | `FL` | Form Key from Components | XORs 2 or 3 key components together to form a working key under LMK. |

### PIN Block Operations

| Command | Response | Name | What it does |
|---|---|---|---|
| `BA` | `BB` | Encrypt PIN Block | Encrypts a clear-text PIN into a PIN block under TPK or ZPK. |
| `CA` | `CB` | Translate PIN (TPK → ZPK) | Re-encrypts a PIN block from Terminal PIN Key to Zone PIN Key. |
| `CI` | `CJ` | Translate PIN (ZPK → TPK) | Re-encrypts a PIN block from Zone PIN Key to Terminal PIN Key. |
| `BC` | `BD` | Translate PIN Block | Translates PIN block between encryption keys. |
| `G0` | `G1` | Translate PIN (DUKPT → ZPK) | Translates a DUKPT-encrypted PIN block to ZPK encryption. |
| `JC` | `JD` | Translate PIN (TPK → LMK) | Re-encrypts a TPK-encrypted PIN block under LMK. |
| `JE` | `JF` | Translate PIN (ZPK → LMK) | Re-encrypts a ZPK-encrypted PIN block under LMK. |
| `JG` | `JH` | Translate PIN (LMK → ZPK) | Re-encrypts an LMK-encrypted PIN to a ZPK PIN block. |
| `NG` | `NH` | Decrypt PIN (LMK → Clear) | Decrypts an LMK-encrypted PIN to clear text for PIN mailer printing, returning a reference number instead of the account number. |

### PIN Verification Commands

| Command | Response | Name | What it does |
|---|---|---|---|
| `DA` | `DB` | Verify PIN (IBM 3624) | Verifies a PIN using the IBM 3624 natural PIN method with offset data. |
| `DC` | `DD` | Verify PIN (VISA PVV) | Verifies a PIN against a VISA Pin Verification Value (PVV). |

### PIN Generation Commands

| Command | Response | Name | What it does |
|---|---|---|---|
| `DE` | `DF` | Generate IBM PIN Offset | Generates an IBM 3624 PIN offset. Used for PIN issuance. |
| `DG` | `DH` | Generate VISA PVV | Generates a VISA Pin Verification Value for a given PIN. |
| `EE` | `EF` | Derive PIN from Offset | Derives the natural PIN from an IBM 3624 offset and validation data. |

### Data Encryption / Decryption Commands

| Command | Response | Name | What it does |
|---|---|---|---|
| `M0` | `M1` | Encrypt Data Block | Encrypts a data block using ZEK, DEK, or BDK in ECB or CBC mode. |
| `M2` | `M3` | Decrypt Data Block | Decrypts a data block using ZEK, DEK, or BDK. |
| `M4` | `M5` | Translate Data Block | Re-encrypts data from one key to another (e.g. DUKPT to ZEK). |

### MAC Operations

| Command | Response | Name | What it does |
|---|---|---|---|
| `M6` | `M7` | Generate MAC | Generates a MAC using ZAK or TAK with ISO 9797 Algorithm 1 or 3. |
| `M8` | `M9` | Verify MAC | Verifies a MAC value against the original data and key. |
| `MY` | `MZ` | MAC Variants | Additional MAC algorithm and format variants. |

### Hashing Commands

| Command | Response | Name | What it does |
|---|---|---|---|
| `GM` | `GN` | Hash Data | Computes a hash digest of the input data. |

### RSA / Asymmetric Commands

| Command | Response | Name | What it does |
|---|---|---|---|
| `EI` | `EJ` | Generate RSA Key Pair | Generates an RSA public/private key pair. Private key encrypted under LMK. |
| `EO` | `EP` | Import RSA Public Key | Imports a DER-encoded RSA public key into the HSM. |
| `EW` | `EX` | Generate Signature | Creates an RSA or ECDSA digital signature over input data. |
| `EY` | `EZ` | Validate Signature | Validates an RSA or ECDSA signature against the original data. |

### Dynamic CVV/CVC

| Command | Response | Name | What it does |
|---|---|---|---|
| `PM` | `PN` | Verify Dynamic CVV/CVC | Verifies Visa dCVV or MasterCard CVC3 values for contactless transactions. |

### User Storage Commands

| Command | Response | Name | What it does |
|---|---|---|---|
| `LA` | `LB` | Load to Storage | Stores a key or data at a specified storage index (000–FFF). |
| `LE` | `LF` | Read from Storage | Retrieves data from a specified storage index. |
| `LD` | `LM` | Delete from Storage | Deletes the entry at a specified storage index. |


## Error codes, complete list

The two characters after the response code. `00` is success; `01` is the one to read carefully, since it is a verification failure (wrong PIN, MAC or CVV) and not a fault.

| Error | Meaning |
|---|---|
| `00` | No Error |
| `01` | Verification failure or warning of imported key parity error |
| `04` | Invalid key type code |
| `05` | Invalid key length flag |
| `10` | Source key parity error |
| `11` | Destination key parity error or key all zeros |
| `12` | Contents of user storage not available. Reset, power-down or overwrite |
| `13` | Invalid LMK Identifier |
| `14` | PIN encrypted under LMK pair 02-03 is invalid |
| `15` | Invalid input data (invalid format, invalid characters, or not enough data provided) |
| `16` | Console or printer not ready or not connected |
| `17` | HSM not in the Authorised state, or not enabled for clear PIN output, or both |
| `18` | Document format definition not loaded |
| `19` | Specified Diebold Table is invalid |
| `20` | PIN block does not contain valid values |
| `21` | Invalid index value, or index/block count would cause an overflow condition |
| `22` | Invalid account number |
| `23` | Invalid PIN block format code |
| `24` | PIN is fewer than 4 or more than 12 digits in length |
| `25` | Decimalisation Table error |
| `26` | Invalid key scheme |
| `27` | Incompatible key length |
| `28` | Invalid key type |
| `29` | Key function not permitted |
| `30` | Invalid reference number |
| `31` | Insufficient solicitation entries for batch |
| `33` | LMK key change storage is corrupted |
| `39` | Fraud detection |
| `40` | Invalid checksum |
| `41` | Internal hardware/software error: bad RAM, invalid error codes, etc. |
| `42` | DES failure |
| `47` | Algorithm not licensed |
| `49` | Private key error, report to supervisor |
| `51` | Invalid message header |
| `65` | Transaction Key Scheme set to None |
| `67` | Command not licensed |
| `68` | Command has been disabled |
| `69` | PIN block format has been disabled |
| `74` | Invalid digest info syntax (no hash mode only) |
| `75` | Single length key masquerading as double or triple length key |
| `76` | Public key length error |
| `77` | Clear data block error |
| `78` | Private key length error |
| `79` | Hash algorithm object identifier error |
| `80` | Data length error. The amount of MAC data (or other data) is greater than or less than the expected amount. |
| `81` | Invalid certificate header |
| `82` | Invalid check value length |
| `83` | Key block format error |
| `84` | Key block check value error |
| `85` | Invalid OAEP Mask Generation Function |
| `86` | Invalid OAEP MGF Hash Function |
| `87` | OAEP Parameter Error |
| `90` | Data parity error in the request message received by the HSM |
| `91` | Longitudinal Redundancy Check (LRC) character does not match the value computed over the input data (when the HSM has received a transparent async packet) |
| `92` | The Count value (for the Command/Data field) is not between limits, or is not correct (when the HSM has received a transparent async packet) |
| `A1` | Incompatible LMK schemes |
| `A2` | Incompatible LMK identifiers |
| `A3` | Incompatible keyblock LMK identifiers |
| `A4` | Key block authentication failure |
| `A5` | Incompatible key length |
| `A6` | Invalid key usage |
| `A7` | Invalid algorithm |
| `A8` | Invalid mode of use |
| `A9` | Invalid key version number |
| `AA` | Invalid export field |
| `AB` | Invalid number of optional blocks |
| `AC` | Optional header block error |
| `AD` | Key status optional block error |
| `AE` | Invalid start date/time |
| `AF` | Invalid end date/time |
| `B0` | Invalid encryption mode |
| `B1` | Invalid authentication mode |
| `B2` | Miscellaneous keyblock error |
| `B3` | Invalid number of optional blocks |
| `B4` | Optional block data error |
| `B5` | Incompatible components |
| `B6` | Incompatible key status optional blocks |
| `B7` | Invalid change field |
| `B8` | Invalid old value |
| `B9` | Invalid new value |
| `BA` | No key status block in the keyblock |
| `BB` | Invalid wrapping key |
| `BC` | Repeated optional block |
| `BD` | Incompatible key types |

## How to use this with the tools

- **Run them without an HSM:** the [HSM simulator](/simulator/hsm) answers every command in this list over TCP/IP from a device profile, with LMK storage, so a host application under test needs no hardware.
- **Send them by hand:** the [HSM command console](/simulator/hsm-command-console) builds, sends and decodes payShield commands interactively, chains them into scenarios and runs load tests; it also speaks Futurex, SafeNet Luna, Utimaco and nCipher dialects.
- **Reproduce the cryptography in the browser:** the [Thales key calculator](/tools/app/thales-keys) (keys under LMK variants), [Thales key blocks](/tools/app/thales-key-blocks), [Thales RSA](/tools/app/thales-rsa), the [PIN block calculator](/tools/app/pin-block-calculator), [PVV](/tools/app/pin-pvv), [CVV](/tools/app/cvv-calculator) and the [MAC calculators](/tools/app/iso-9797-1-mac) compute what the commands compute, so a response can be checked value by value.

## Frequently asked questions

### What does the payShield NC command do?

A diagnostic: the HSM answers `ND` with error `00` and the LMK check value plus firmware version. Hosts send it at start-up and as a keep-alive to prove the link and the LMK are right before any key work.

### How is the response code derived from the command code?

The second character is incremented by one: `A0` to `A1`, `CA` to `CB`, `NC` to `ND`, `M0` to `M1`. The response then carries a two-character error code, `00` for success.

### What is the difference between A0 and A6?

`A0` generates a new random key of a given type and returns it encrypted under the LMK (and optionally under a ZMK or TMK for export). `A6` imports a key that arrived encrypted under a ZMK or TMK and returns it under the LMK, with its check value.

### Does the simulator implement key blocks or only variant LMKs?

Both: keys can be presented under the variant LMK (`U`/`T` schemes) or as `S` key blocks, matching a payShield 10K configured either way. The [Thales key block tool](/tools/app/thales-key-blocks) decodes the key block header fields.

### Which commands verify a PIN?

`DA` verifies a PIN with the IBM 3624 offset method and `DC` with the Visa PVV method; `DE` and `DG` generate the offset and the PVV at issuance, and `EE` derives the natural PIN from an offset. The matching browser tools ([PVV](/tools/app/pin-pvv), [IBM 3624 offset](/tools/app/pin-offset-ibm-3624)) show the same computation step by step.

Related: [payShield commands in ISO8583Studio](/blogs/hsm-simulator-payshield-commands), [HSM simulator key management](/blogs/hsm-simulator-key-management), [HSM simulator PIN operations](/blogs/hsm-simulator-pin-operations), [Thales HSM key calculator](/blogs/thales-hsm-key-calculator).
