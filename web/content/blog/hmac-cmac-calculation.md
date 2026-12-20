---
title: "HMAC vs CMAC: HMAC-SHA256 and AES-CMAC Compared for Payments"
description: "HMAC-SHA256 vs AES-CMAC with RFC 4231 and NIST SP 800-38B test vectors: how each works, where payment systems use each, and the mistakes that break MAC checks."
date: "2025-08-05"
updated: "2026-12-17"
tags: [HMAC, CMAC, AES, SHA-256, payment security]
tools: [hmac, cmac]
category: "Payment Security"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

Retail payments spent decades inside DES-shaped boxes. Modern systems increasingly use **HMAC** with SHA-2 and **CMAC** with AES: partly for strength, partly to fit API gateways and AES key hierarchies, partly because both have clean official test vectors.

But modern does not mean interchangeable. **HMAC-SHA256** and **CMAC-AES** differ in construction, key handling and, most importantly, in what your counterpart actually implements. Pick the wrong family and you will produce perfectly valid tags for some protocol that is not yours.

This article compares the two, then works through the official RFC 4231 and NIST SP 800-38B examples, including the intermediate values each tool should show. **ISO8583Studio** ([iso8583.studio](https://iso8583.studio)) is a free desktop app for Windows, macOS and Linux; its [HMAC](/tools/app/hmac) and [CMAC](/tools/app/cmac) calculators also run in the browser.

## HMAC-SHA256: keyed hashing done carefully

**HMAC** (RFC 2104) wraps a hash function around a secret key in two passes:

```text
HMAC(K, m) = H( (K' XOR opad) || H( (K' XOR ipad) || m ) )
```

K' is the key padded with zeros to the hash block size (64 bytes for SHA-256; keys longer than that are hashed first). `ipad` is the byte `36` repeated and `opad` is `5C` repeated.

Where you meet it in payments:

- REST and webhook APIs that sign request bodies
- Tokenization services and some terminal management protocols
- Batch and file specifications that name HMAC explicitly

What to watch: the exact bytes signed (JSON canonicalization, line endings, header inclusion), the tag length, and whether the key is given as hex or as text.

## CMAC-AES: a block-cipher MAC for AES stacks

**CMAC** (NIST SP 800-38B, also called OMAC1) is a CBC-MAC with a fix for variable-length messages. It derives two subkeys from the key:

1. L = AES(K, 0¹²⁸)
2. K1 = L shifted left one bit, XORed with `87` in the last byte if the top bit of L was set
3. K2 = K1 shifted the same way

The last message block is XORed with K1 if it is complete, or padded with `80 00...` and XORed with K2 if it is not. Then it is an ordinary CBC-MAC with a zero IV.

CMAC fits ecosystems that are already AES-centric: TR-31 version D key blocks, AES DUKPT, AES PIN encryption. A TDES variant with 8-byte blocks (constant `1B`) protects TR-31 version B key blocks.

## Worked example 1: HMAC-SHA256 from RFC 4231

RFC 4231 publishes HMAC-SHA-2 test cases. Test case 2 is the most useful for debugging because the key is short text:

| Item | Value |
|------|-------|
| Key | `Jefe` (hex `4A656665`) |
| Data | `what do ya want for nothing?` |
| K' XOR ipad (first 8 bytes) | `7C53505336363636` |
| K' XOR opad (first 8 bytes) | `16393A395C5C5C5C` |
| Inner hash | `a2e485863d27f9d864ac8d802432a1ed477d8c4c6f349d16d4e7e917c629cad7` |
| HMAC-SHA256 | `5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843` |

The final value matches RFC 4231. The inner hash is SHA-256 over the 64-byte ipad block followed by the data; the outer hash is SHA-256 over the opad block followed by the 32-byte inner hash. If your result is wrong and your inner hash is right, you are probably hashing the inner result as hex text instead of bytes.

RFC 4231 test case 1 is a quick second check: key `0b` repeated 20 times, data `Hi There`, HMAC-SHA256 `b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7`. If you instead feed the 40 characters `0b0b0b...` as an ASCII key, you get a tag starting `0dff03eeb5bca6b9`: the hex-vs-text key mistake, in one line.

In the HMAC tool, enter the key as hex (`4A656665`), choose ASCII input for the data, pick SHA-256 and compare.

## Worked example 2: AES-CMAC from NIST SP 800-38B

SP 800-38B gives AES-128 examples with the key `2B7E151628AED2A6ABF7158809CF4F3C`:

| Item | Value |
|------|-------|
| L = AES(K, 0) | `7DF76B0C1AB899B33E42F047B91B546F` |
| K1 | `FBEED618357133667C85E08F7236A8DE` |
| K2 | `F7DDAC306AE266CCF90BC11EE46D513B` |
| CMAC, empty message | `BB1D6929E95937287FA37D129B756746` |
| CMAC, 16 bytes `6BC1BEE22E409F96E93D7E117393172A` | `070A16B46B4D4144F79BDD9DD04A287C` |
| CMAC, 40 bytes | `DFA66747DE9AE63030CA32611497C827` |
| CMAC, 64 bytes | `51F0BEBF7E3B9D92FC49741779363CFE` |

All match the published examples. The 16-byte case is easy to check by hand: the message is one complete block, so CMAC = AES(K, M XOR K1). The empty message is padded to `80 00...00` and XORed with K2. The 40-byte message (two and a half blocks) uses K2; the 64-byte message (four full blocks) uses K1.

The CMAC tool shows K1 and K2 alongside the tag, so a mismatch in subkey derivation shows up before you compare tags.

For TDES-CMAC, SP 800-38B's three-key example (key `8AA83BF8CBDA10620BC1BF19FBB6CD58BC313D4A371CA8B5`) gives `B7A688E122FFAF95` for the empty message and `8E8F293136283797` for `6BC1BEE22E409F96`. Our script reproduces both.

## When to use which

Use **HMAC-SHA256** when:

- Your API or specification requires it
- You integrate with web-native systems where HMAC is the default
- The key is not an AES key managed in an HSM hierarchy

Use **CMAC-AES** when:

- Your HSM or gateway profile standardizes on AES and names CMAC
- You protect AES key blocks or work inside AES DUKPT
- Your partner provides AES keys and CMAC vectors

If the specification is silent, ask for a reference implementation or official vectors rather than choosing on taste.

## Side-by-side comparison

| Dimension | HMAC-SHA256 | CMAC-AES |
|-----------|-------------|----------|
| Core primitive | SHA-256 | AES block cipher |
| Key | Any length (hashed if over 64 bytes) | 16, 24 or 32 bytes |
| Full tag | 32 bytes | 16 bytes |
| Common truncation | 16 bytes or less, per spec | 8 or 4 bytes, per spec |
| Typical pitfall | Text vs hex key, JSON byte changes | Wrong subkey on last block, confusion with retail MAC |
| Good fit | APIs, webhooks, modern batch specs | AES key blocks, AES DUKPT, AES-first stacks |

## Common mistakes

- **Text key vs hex key.** `Jefe` and `4A656665` are the same key; `4A656665` typed as eight ASCII characters is not.
- **Hashing hex text.** HMAC and CMAC work on bytes. Passing a hex string as the message doubles its length and changes everything.
- **Using K1 where K2 belongs.** A message whose length is a multiple of the block size takes K1 and no padding; everything else (including the empty message) takes padding and K2.
- **Treating CMAC as the retail MAC.** ISO 9797-1 Algorithm 3 has no subkeys and a different final step. Vectors do not transfer.
- **Truncating from the right.** Both families keep the leftmost bytes when a tag is shortened.
- **Non-constant-time comparison.** Compare received tags with a constant-time function in production code.

## Logging that makes mismatches cheap

Log inputs, not just tags:

```text
log_hex("message", message_bytes)
log_hex("key_kcv", kcv_or_key_id)
log_hex("tag_full", tag_full)
log_hex("tag_wire", tag_truncated)
```

When a mismatch appears, diff the message bytes first. It is usually an extra space in JSON, a header included on one side, or a line-ending change.

## Migrating from retail MAC

If you are moving from ISO 9797 retail MAC to HMAC or CMAC, run dual verification in staging for a full cycle, keep the old and new vectors in separate suites, and treat any library upgrade as a contract change until the vectors pass again.

## FAQ

### Is CMAC the same as CBC-MAC?

No. Plain CBC-MAC is only secure for fixed-length messages. CMAC adds the K1/K2 subkey step on the last block, which makes it safe for variable-length messages. For one full block, CMAC is AES(K, M XOR K1), not AES(K, M).

### Can I truncate an HMAC-SHA256 tag?

Yes, if the protocol says so. RFC 4231 includes a test case truncated to 128 bits, and many APIs carry 16 or fewer bytes. Keep the leftmost bytes and make sure both sides use the same length.

### Why does my AES-CMAC differ from the NIST example only for some lengths?

Your last-block handling is wrong. If it fails only for lengths that are multiples of 16 (including 16 itself), check that you are not padding full blocks. If it fails only for other lengths, check the `80` padding and the use of K2.

### What KCV goes with a CMAC key?

For AES keys, many systems now use the CMAC of a zero block as the KCV; older ones encrypt a zero block. For the SP 800-38B key above those are `7AD386...` and `7DF76B...` respectively. State the method next to the value.

## Conclusion

HMAC-SHA256 and CMAC-AES are both modern, and they are not substitutes. Pin the specification, run the RFC 4231 and SP 800-38B vectors first, log exact bytes and truncate exactly. **Download ISO8583Studio** from [iso8583.studio](https://iso8583.studio), or open the [CMAC](/tools/app/cmac) and [HMAC](/tools/app/hmac) calculators in your browser, and ship authentication tags with evidence.
