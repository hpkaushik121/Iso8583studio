---
title: "Format-Preserving Encryption (FPE): FF1, FF3, and PAN-Friendly Tokenization"
description: "Learn FPE basics, FF1 and FF3 schemes, PAN encryption patterns, and tokenization testing with ISO8583Studio."
date: "2025-06-22"
updated: "2026-12-17"
tags: [FPE, FF1, FF3, tokenization, PCI]
tools: [fpe-calculator]
category: "Cryptography"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

Format-Preserving Encryption (FPE) encrypts data so the **ciphertext keeps the plaintext's alphabet and length**. Ten decimal digits encrypt to ten decimal digits. That sounds like a niche trick until you remember payment systems are full of fixed-width numeric identifiers, legacy databases with rigid column sizes, and message formats where a PAN field is "always numeric, always this long".

FPE lets you replace sensitive values with ciphertext that still **looks like** the original, which simplifies validation rules, routing and phased migrations, provided the algorithm, key, tweak and parameters are right. This guide reproduces the official NIST FF1 samples, walks through the Feistel rounds, applies FF1 to a test PAN, and covers the mistakes that make two FPE implementations disagree. **ISO8583Studio** ([iso8583.studio](https://iso8583.studio)) is a free desktop app for Windows, macOS and Linux; its [FPE Calculator](/tools/app/fpe-calculator) (FF1 and FF3-1) also runs in the browser.

## Why FPE exists: constraints beat elegance

Ordinary AES ciphertext is binary and block-sized. That is awkward when:

- A downstream validator expects digits only, or a Luhn-valid number
- A mainframe field is N digits wide and cannot grow
- Analytics and joins key off a fixed-length identifier

FPE maps an element of a finite set (all 10-digit strings, say) to another element of the same set, keyed and reversible.

## FF1 and FF3-1: the NIST schemes

NIST SP 800-38G defines the approved methods, both built on AES as Feistel networks:

| Scheme | Rounds | Tweak | Status |
|--------|--------|-------|--------|
| FF1 | 10 | Variable length (including empty) | Approved |
| FF3 | 8 | 64 bits | Withdrawn after a 2017 attack |
| FF3-1 | 8 | 56 bits | FF3 fix in SP 800-38G Rev. 1 (2019) |

Rev. 1 also raised the minimum domain size: radix^length must be at least one million, so at least six decimal digits. A 2025 draft revision of SP 800-38G proposes dropping FF3-1 and keeping FF1 only, so FF1 is the safer choice for new designs. Match the standard revision and parameters your security architecture approves.

## How FF1 works, briefly

FF1 splits the numeral string X of length n into halves A (length u = ⌊n/2⌋) and B (length v = n − u). For each of 10 rounds it:

1. Builds a block from a fixed header P (radix, lengths, tweak length), the tweak, the round number and B as an integer
2. Runs AES-CBC-MAC over it under the key to get a pseudorandom value y
3. Computes C = (A + y) mod radix^m, where m alternates between u and v
4. Sets A = B and B = C

After 10 rounds, the ciphertext is A ‖ B. Decryption runs the rounds backwards with subtraction.

## Worked example: NIST FF1 samples

NIST's published FF1 examples use AES-128 key `2B7E151628AED2A6ABF7158809CF4F3C` and radix 10.

| Sample | Tweak (hex) | Plaintext | Ciphertext |
|--------|-------------|-----------|------------|
| 1 | empty | `0123456789` | `2433477484` |
| 2 | `39383736353433323130` | `0123456789` | `6124200773` |
| 7 (AES-256 key `2B7E...6A94`) | empty | `0123456789` | `6657667009` |

Our Python implementation of SP 800-38G reproduces all three, and decrypting `6124200773` with sample 2's tweak returns `0123456789`. Note how the tweak alone changes the output in samples 1 and 2: same key, same plaintext.

For sample 1, n = 10, so u = v = 5. The fixed header block is P = `01020100000A0A050000000A00000000`. It packs the constants `01 02 01`, radix 10 in three bytes, 10 rounds, u mod 256, n in four bytes and tweak length (0) in four bytes. The halves after each round:

| Round | A | B |
|-------|---|---|
| start | `01234` | `56789` |
| 0 | `56789` | `61770` |
| 1 | `61770` | `12037` |
| 2 | `12037` | `56637` |
| 3 | `56637` | `94407` |
| 4 | `94407` | `44364` |
| 5 | `44364` | `84765` |
| 6 | `84765` | `83924` |
| 7 | `83924` | `33335` |
| 8 | `33335` | `24334` |
| 9 | `24334` | `77484` |

Ciphertext = A ‖ B = `24334` ‖ `77484` = `2433477484`. If your implementation matches until some round and then diverges, the bug is in that round's block construction (often the padding between the tweak and the round byte, or the byte length of the integer B).

## Applying FF1 to a PAN

A common pattern keeps the BIN (first six digits) and last four digits in clear for routing and receipts and encrypts the middle. Using the Visa test PAN `4111111111111111` and the sample key:

| Step | Value |
|------|-------|
| PAN | `411111` `111111` `1111` |
| Middle six digits | `111111` (10⁶ values: exactly the Rev. 1 minimum) |
| FF1, empty tweak | `084240` → PAN-shaped value `4111110842401111` |
| FF1, tweak = ASCII `4111111111` (BIN ‖ last four) | `674233` |
| Luhn check of `4111110842401111` | fails |

Two design points come out of this:

- **Tweak with the clear digits.** Using BIN and last four as the tweak means two PANs that share the middle digits but differ elsewhere encrypt differently.
- **Luhn.** FPE does not preserve check digits. If downstream systems validate Luhn, either encrypt 15 digits and recompute the check digit, or deliberately make tokens fail Luhn so they can never be mistaken for real PANs. Decide which and test it.

## PAN encryption vs tokenization

**FPE encryption** is reversible by anyone holding the key. **Vault tokenization** replaces the PAN with a surrogate stored in a mapping table; the surrogate is not derived from the PAN by a key. Many production systems combine both. For testing, define who can decrypt or detokenize, which audit events a reveal produces, and what happens to old ciphertext on key rotation. FPE does not settle PCI scope questions by itself.

## Radix and alphabet

Decimal PANs use radix 10. Alphanumeric tokens may use radix 36 or 62. The implementation must define the alphabet and its order (is `A` numeral 10?), the minimum and maximum lengths, and how characters outside the alphabet are rejected.

## Common mistakes

- **Tweak encoding.** `9876543210` as ASCII is the hex tweak `39383736353433323130`; as a hex string it is five bytes `9876543210`. Same text, different tweak, different ciphertext.
- **Domain too small.** Encrypting four digits (10,000 values) violates SP 800-38G Rev. 1 and is open to attack.
- **FF3 used instead of FF3-1.** FF3 takes a 64-bit tweak and was withdrawn.
- **Alphabet order.** Two systems with radix 36 but different symbol orders produce different strings for the same numbers.
- **Expecting Luhn to survive encryption.** It does not.
- **Leading zeros dropped.** `0123456789` is ten numerals; storing it as an integer loses the zero and breaks decryption.

## Practical test cases

1. **NIST samples** above, before anything else.
2. **Round trip**: encrypt then decrypt; output must match exactly.
3. **Tweak sensitivity**: same plaintext and key, different tweak, different ciphertext.
4. **Length preservation** for minimum, typical and maximum lengths.
5. **Invalid input**: characters outside the alphabet and lengths below the minimum must fail.
6. **Key rotation drill**: document how existing ciphertext is re-encrypted.

## FAQ

### Is FF1 or FF3-1 better for PANs?

FF1. It is approved, accepts variable-length tweaks and is the one a 2025 NIST draft proposes to keep. FF3-1 is faster but has a short tweak and an uncertain future.

### How many digits must I encrypt?

At least six decimal digits under SP 800-38G Rev. 1 (radix^length ≥ 1,000,000). Encrypting the middle six digits of a 16-digit PAN is exactly at the limit; more is better.

### Why does my FF1 output differ from another library?

Check the tweak bytes first, then the radix and alphabet, then the key length. If those agree, run the NIST samples on both and compare the round trace above to find the first diverging round.

### Is FPE output safe to treat as non-PAN data?

That is a compliance decision, not a cryptographic one. The ciphertext is only as safe as the key and the access controls around decryption.

## Conclusion

FPE is a precision tool: FF1 parameters must match the approved revision, tweaks belong in every test vector, and business choices such as Luhn handling must be explicit. **Get ISO8583Studio** at [iso8583.studio](https://iso8583.studio), or open the [FPE Calculator](/tools/app/fpe-calculator) in your browser, and start by reproducing the NIST samples above.
