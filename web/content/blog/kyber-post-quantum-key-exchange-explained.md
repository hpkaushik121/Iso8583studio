---
title: "How Kyber Keeps Secrets Safe from Quantum Computers: ML-KEM Explained and Runnable"
description: "CRYSTALS-Kyber (ML-KEM, FIPS 203) in two parts: an explainer in plain words a 4th grader can follow, then the paper's real math. With a narrated video, interactive demos and a lab that runs the algorithm in your browser."
date: "2026-12-17"
tags: [Kyber, ML-KEM, FIPS 203, post-quantum, lattice, Module-LWE, key exchange]
category: "Cryptography"
author: "Sourabh Kaushik"
read_time: "14 min read"
---

Every secure connection starts with two computers agreeing on a secret key that nobody else knows. The way they do that today, with RSA or elliptic curves, would fall to a large quantum computer. **Kyber** is the replacement: a new lock built on a puzzle that even a quantum computer finds hard, standardised in 2024 as **ML-KEM** (FIPS 203).

This guide follows the original paper, Bos et al., *CRYSTALS-Kyber: a CCA-secure module-lattice-based KEM* (IEEE EuroS&P 2018), and comes in two parts. [The explainer](/blogs/kyber-post-quantum-key-exchange-explained#the-explainer-kyber-in-plain-words) tells the whole story with an apple-and-banana puzzle and a clock, no maths needed. [The real math](/blogs/kyber-post-quantum-key-exchange-explained#the-real-math-what-the-paper-actually-does) goes through the same steps again in the paper's notation. In between, a lab runs the real algorithm in your browser and shows every number it computes.

<div class="bp-widget bp-widget--wide" data-widget="kyber-video"><p class="bp-widget-fallback">A narrated two-minute explainer video with chapters: the problem, the puzzle, tiny fibs, the yes-or-no clock, why Eve is stuck, shorter messages, catching a cheat and the real world. It plays once the page has loaded in your browser.</p></div>

## The explainer: Kyber in plain words

Two people want to share a secret while a spy listens to everything they say. Here is how Kyber pulls that off, one idea at a time, with a small game to try for each.

### The problem: every chat starts with a secret handshake

When your phone talks to a website, the two of them first agree on a secret key, like a password that only they know. Then they use it to scramble everything else they say. In this guide the phone is **Asha**, the website is **Bo**, and **Eve** is a spy who can hear every message that passes between them.

Today's handshakes are locked with maths puzzles that normal computers cannot solve. A big quantum computer could solve them very fast, and Eve can record today's messages and wait for that computer to exist. Kyber is a new lock, built on a puzzle that even a quantum computer finds hard.

<figure class="bp-figure">
<svg class="dg" viewBox="0 0 720 250" role="img" aria-labelledby="dg-hs-t">
<title id="dg-hs-t">Asha and Bo agree on a key while Eve records everything. RSA and ECC can be cracked by a quantum computer; Kyber cannot.</title>
<line class="dg-wire" x1="140" y1="80" x2="580" y2="80"/>
<circle class="dg-node dg-node--teal" cx="95" cy="80" r="38"/><text class="dg-t dg-t--lg" x="95" y="86">Asha</text><text class="dg-t dg-t--muted" x="95" y="140">your phone</text>
<circle class="dg-node dg-node--blue" cx="625" cy="80" r="38"/><text class="dg-t dg-t--lg" x="625" y="86">Bo</text><text class="dg-t dg-t--muted" x="625" y="140">the website</text>
<rect class="dg-box dg-box--bad" x="215" y="54" width="130" height="52" rx="9"/><text class="dg-t" x="280" y="76">RSA · ECC</text><text class="dg-t dg-t--bad" x="280" y="95">quantum can crack</text>
<rect class="dg-box dg-box--good" x="375" y="54" width="130" height="52" rx="9"/><text class="dg-t" x="440" y="76">Kyber</text><text class="dg-t dg-t--good" x="440" y="95">quantum-safe</text>
<line class="dg-tap" x1="360" y1="110" x2="360" y2="168"/>
<circle class="dg-node dg-node--red" cx="360" cy="196" r="30"/><text class="dg-t dg-t--lg" x="360" y="202">Eve</text>
<text class="dg-t dg-t--muted dg-t--left" x="404" y="201">hears everything sent between them</text>
</svg>
<figcaption>The setting for the rest of the guide. Eve can record every byte; the only question is whether she can ever turn it into the key.</figcaption>
</figure>

### The puzzle: guess my secret numbers, but I fib a little

I pick a secret price for an apple and a banana, and give you clues like "two apples and one banana cost 8". With honest clues you can always work out the prices. Now switch on the fibs: every answer is off by one, up or down, and I don't tell you which way. Try to find prices that fit all three clues. You can't! Real Kyber uses 768 secret numbers instead of two, and the fibs make the puzzle so tangled that even a quantum computer gets lost.

<div class="bp-widget" data-widget="kyber-puzzle"><p class="bp-widget-fallback">Interactive puzzle: guess the price of an apple and a banana from three clues, then turn on the fibs and watch every guess stop fitting.</p></div>

### Tiny random fibs: flip four coins, flip four more, subtract

The fibs have to be small, and they have to be random, or Eve could guess them. So we flip four coins for you and four for me, count the heads on each side, and subtract. Press **Sample 1,000** and watch the piles grow: the answer is almost always near zero and never more than four.

<div class="bp-widget" data-widget="kyber-coins"><p class="bp-widget-fallback">Interactive coin game: flip four coins for each side, subtract the counts, and build a histogram of 1,000 samples centred on zero.</p></div>

### Sending yes or no: a clock where 12 means no and 6 means yes

Bo sends Asha the secret one bit at a time. For **no** he points a clock hand at 12, for **yes** at 6. The fibs wiggle the hand a little, but Asha only asks which half of the clock it is in. Make the fibs bigger and send a few times: once a wiggle passes a quarter turn, Asha reads it wrong. Kyber keeps its fibs far smaller than that.

Eve sees the same clock, but Bo also turns it by a huge random amount that only Asha's secret numbers can undo. To Eve the hand is just spinning at random.

<div class="bp-widget" data-widget="kyber-clock"><p class="bp-widget-fallback">Interactive clock: send a yes or no bit, choose how big the noise is, and see when the reader starts decoding it wrongly.</p></div>

<figure class="bp-figure bp-figure--img">
<img src="/media/blog/kyber/frame-75.webp" alt="Frame from the explainer video: a clock hand spinning at random, labelled 'Eve sees: random spinning'" width="1280" height="720" loading="lazy" decoding="async">
<figcaption>Why Eve is stuck: without Asha's secret s, the big random turn tᵀr never cancels, so the hand carries no visible information.</figcaption>
</figure>

### Shorter messages: read the clock in hours, not seconds

Each number in Kyber needs 13 bits. To keep messages short, Kyber rounds each one to the nearest of a few marks on the clock and only sends the mark, like saying "about 3 o'clock" instead of "2:57 and 12 seconds". Move the white dot: the blue dot is where it lands after rounding. The small gap is just one more tiny fib, and the puzzle already copes with those.

<div class="bp-widget" data-widget="kyber-compress"><p class="bp-widget-fallback">Interactive compression ring: pick a number mod 7681 and a bit width d, and see where it lands after compressing and decompressing, and by how much it moved.</p></div>

### Catching a cheat: rebuild the letter and compare it with the copy

What if Eve changes the message on the way, hoping Asha's reaction gives away a clue about her secret numbers? Kyber's trick: Bo's random choices all come from the message itself, like dice that always roll the same way for the same letter. So Asha opens the message, rolls the same dice, and builds the whole thing again herself. If her copy matches what arrived, it is real. If not, she quietly hands back a fake key. Eve never even learns that she was caught.

<div class="bp-widget" data-widget="kyber-fo"><p class="bp-widget-fallback">Animated decapsulation flow: decrypt, re-derive, re-encrypt, compare and output, played once for an honest ciphertext and once for a tampered one.</p></div>

### Can it go wrong? Almost never

A wiggle only causes a mistake if it pushes the clock hand past a quarter turn. Kyber's wiggles almost always stay near the middle, so the chance of a mistake is about 1 in 2¹⁴². You would need more tries than there are atoms in a mountain range to expect even one. The lab below lets you see the wiggles from your own run.

### Speed and sizes

Kyber does lots of big multiplications. Instead of multiplying everything with everything, it splits the numbers in half, then in half again, and pairs them up like a sports bracket.

Kyber comes in small, medium and large, like padlocks. Bigger locks are a little slower and a little longer, but much harder to break. In August 2024 the US standards body NIST made Kyber an official standard and renamed it **ML-KEM**, and web browsers have already started using it.

## Try it: the lab runs Kyber in your browser

This runs the real algorithm from the paper on your own computer; nothing is sent anywhere. Make Asha's keys, let Bo lock a secret, let Asha unlock it, then play Eve and flip a single bit to watch the cheat check work. Every number on screen comes from this run, and each step shows the paper's formula next to it.

It is the paper's version of Kyber (q = 7681) on real SHA3 and SHAKE, with simplified byte encodings and schoolbook multiplication, so its outputs will not match official ML-KEM test vectors. It is for learning, not for protecting real data.

<div class="bp-widget bp-widget--wide" data-widget="kyber-lab"><p class="bp-widget-fallback">The lab runs Kyber key generation, encapsulation and decapsulation in the browser, with every intermediate value shown and a one-bit tampering test. It needs JavaScript.</p></div>

## The real math: what the paper actually does

The same story again, this time in the paper's notation: the hard problem, how a bit travels, why the scheme is CCA-secure, how often it fails and why it is fast.

### Threat model and goals

Shor's algorithm on a large quantum computer breaks RSA (factoring) and ECDH (discrete logarithms) in polynomial time. "Harvest now, decrypt later" makes this a present-day problem: a recorded TLS handshake protected by ECDHE can be opened years later. The paper builds a **key-encapsulation mechanism (KEM)** that is quantum-safe, compact enough for TLS, and **IND-CCA2** secure, meaning it survives an attacker who submits crafted ciphertexts and watches the result.

Its four contributions: Module-LWE as the hard problem; a Fujisaki–Okamoto variant that turns a CPA-secure encryption scheme into a CCA-secure KEM, with proofs in the random-oracle and quantum random-oracle models; key and ciphertext sizes roughly half of NewHope's; and authenticated key exchange (UAKE and AKE) built from the KEM.

### Module-LWE

This is **Learning With Errors (LWE)**: given a public matrix A and t = A·s + e, where s and e have small coefficients, recover s. Without e it is Gaussian elimination. With e, no known classical or quantum algorithm solves it at Kyber's sizes. Kyber's entries are polynomials in the ring R<sub>q</sub> = Z<sub>q</sub>[X]/(X²⁵⁶ + 1) with q = 7681, arranged as a k×k **module** (k = 2, 3, 4). The ring and its fast code stay fixed while k scales the security. The fruit game in the explainer is the same problem with k = 1, n = 2 and e ∈ {−1, +1}.

<figure class="bp-figure">
<svg class="dg" viewBox="0 0 720 260" role="img" aria-labelledby="dg-mlwe-t">
<title id="dg-mlwe-t">Module-LWE for the recommended set: a public 3 by 3 grid of polynomials A, times a small secret vector s, plus small noise e, equals the public vector t.</title>
<g class="dg-grid"><rect x="40" y="40" width="44" height="44" rx="6"/><rect x="90" y="40" width="44" height="44" rx="6"/><rect x="140" y="40" width="44" height="44" rx="6"/><rect x="40" y="90" width="44" height="44" rx="6"/><rect x="90" y="90" width="44" height="44" rx="6"/><rect x="140" y="90" width="44" height="44" rx="6"/><rect x="40" y="140" width="44" height="44" rx="6"/><rect x="90" y="140" width="44" height="44" rx="6"/><rect x="140" y="140" width="44" height="44" rx="6"/></g>
<text class="dg-op" x="222" y="120">·</text>
<g class="dg-grid dg-grid--small"><rect x="252" y="40" width="44" height="44" rx="6"/><rect x="252" y="90" width="44" height="44" rx="6"/><rect x="252" y="140" width="44" height="44" rx="6"/></g>
<text class="dg-op" x="336" y="120">+</text>
<g class="dg-grid dg-grid--small"><rect x="366" y="40" width="44" height="44" rx="6"/><rect x="366" y="90" width="44" height="44" rx="6"/><rect x="366" y="140" width="44" height="44" rx="6"/></g>
<text class="dg-op" x="450" y="120">=</text>
<g class="dg-grid"><rect x="480" y="40" width="44" height="44" rx="6"/><rect x="480" y="90" width="44" height="44" rx="6"/><rect x="480" y="140" width="44" height="44" rx="6"/></g>
<text class="dg-t dg-t--lg" x="112" y="218">A</text><text class="dg-t dg-t--muted" x="112" y="238">public, random</text>
<text class="dg-t dg-t--lg" x="274" y="218">s</text><text class="dg-t dg-t--muted" x="274" y="238">secret, small</text>
<text class="dg-t dg-t--lg" x="388" y="218">e</text><text class="dg-t dg-t--muted" x="388" y="238">noise, small</text>
<text class="dg-t dg-t--lg" x="502" y="218">t</text><text class="dg-t dg-t--muted" x="502" y="238">published</text>
<text class="dg-t dg-t--left dg-t--muted" x="560" y="70">each box:</text>
<text class="dg-t dg-t--left" x="560" y="92">256 numbers</text>
<text class="dg-t dg-t--left" x="560" y="114">mod 7681</text>
<text class="dg-t dg-t--left dg-t--muted" x="560" y="150">k = 3 rows</text>
<text class="dg-t dg-t--left dg-t--muted" x="560" y="172">768 secrets</text>
</svg>
<figcaption>Module-LWE for the recommended set (k = 3). Plain LWE would use a full matrix of numbers; Ring-LWE (NewHope) one single large polynomial. Kyber's k×k grid of small polynomials sits between them.</figcaption>
</figure>

### Sampling secrets and errors: the centred binomial distribution

Secrets and errors come from the **centred binomial distribution** CBD<sub>η</sub>: Σ(aᵢ − bᵢ) over η bit pairs taken from SHAKE-256 output. With η = 4 every coefficient lies in [−4, 4] with variance η/2 = 2. The paper chose it over a discrete Gaussian because it needs no floating point and no tables, and it runs in constant time, so it leaks nothing through timing.

### Encoding a bit and why decryption works

Each message bit is encoded as ⌈q/2⌋·m, so 0 or 3841 on the circle Z<sub>7681</sub>. Decryption computes v − sᵀu, and the large terms cancel because tᵀr = sᵀAᵀr:

```text
v − sᵀu = (A·s + e)ᵀr + e₂ + ⌈q/2⌋·m − sᵀ(Aᵀr + e₁)
        = ⌈q/2⌋·m + (eᵀr − sᵀe₁ + e₂ + compression error)
```

Compress(·, 1) rounds to the nearer of 0 and q/2, which is correct whenever |noise| < q/4 = 1920, the quarter turn on the clock. Without s, u and v are Module-LWE samples with secret r and look uniform.

### Compression

Compress<sub>q</sub>(x, d) = ⌈(2ᵈ/q)·x⌋ mod 2ᵈ and Decompress<sub>q</sub>(y, d) = ⌈(q/2ᵈ)·y⌋. The round trip is off by at most about q/2ᵈ⁺¹, which is added to the noise budget. The paper uses d<sub>t</sub> = d<sub>u</sub> = 11 and d<sub>v</sub> = 3, and d = 1 is the message decoding itself. Compressing t is what brings the public key down to 1,088 bytes for the recommended set.

### From CPA to CCA: the Fujisaki–Okamoto transform

Kyber.CPA alone is only IND-CPA secure: a reaction attack that submits slightly modified ciphertexts and observes failures can recover s. The paper applies a **Fujisaki–Okamoto** variant. Encaps derives (K̂, r, d) = G(H(pk), m), so encryption is deterministic in m. Decaps decrypts m′, re-derives r′, re-encrypts and compares c′ with c. On mismatch it returns H(z, H(c)) instead of an error: **implicit rejection**. The final key K = H(K̂, H(c)) binds the pre-key to the exact ciphertext.

<figure class="bp-figure">
<svg class="dg" viewBox="0 0 720 330" role="img" aria-labelledby="dg-kem-t">
<title id="dg-kem-t">The Kyber KEM in three steps: Asha runs KeyGen and sends the public key; Bo runs Encaps and sends the ciphertext; Asha runs Decaps, re-encrypts and compares, and both hold the same key K.</title>
<text class="dg-t dg-t--lg" x="120" y="30">Asha</text><text class="dg-t dg-t--lg" x="600" y="30">Bo</text>
<line class="dg-life" x1="120" y1="44" x2="120" y2="318"/><line class="dg-life" x1="600" y1="44" x2="600" y2="318"/>
<rect class="dg-box" x="30" y="56" width="180" height="56" rx="9"/><text class="dg-t" x="120" y="80">KeyGen</text><text class="dg-t dg-t--muted dg-t--mono" x="120" y="99">t = A·s + e</text>
<line class="dg-arrow" x1="210" y1="96" x2="590" y2="132" marker-end="url(#dg-head)"/><text class="dg-t dg-t--mono" x="400" y="102">pk = (t, ρ)  1,088 B</text>
<rect class="dg-box" x="510" y="130" width="180" height="70" rx="9"/><text class="dg-t" x="600" y="153">Encaps</text><text class="dg-t dg-t--muted dg-t--mono" x="600" y="172">(K̂, r, d) = G(H(pk), m)</text><text class="dg-t dg-t--muted dg-t--mono" x="600" y="189">c = (u, v, d)</text>
<line class="dg-arrow" x1="510" y1="188" x2="130" y2="226" marker-end="url(#dg-head)"/><text class="dg-t dg-t--mono" x="320" y="196">c  1,184 B</text>
<rect class="dg-box" x="30" y="224" width="180" height="70" rx="9"/><text class="dg-t" x="120" y="247">Decaps</text><text class="dg-t dg-t--muted dg-t--mono" x="120" y="266">m′ → re-encrypt → c′</text><text class="dg-t dg-t--muted dg-t--mono" x="120" y="283">c′ = c ?</text>
<rect class="dg-box dg-box--good" x="290" y="262" width="140" height="44" rx="9"/><text class="dg-t dg-t--good" x="360" y="289">same key K</text>
<defs><marker id="dg-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="dg-head" d="M0 0 L10 5 L0 10 z"/></marker></defs>
</svg>
<figcaption>The whole KEM, recommended set. Only the public key and one ciphertext cross the wire; the matrix A is regrown from the 32-byte seed ρ on each side.</figcaption>
</figure>

### Decryption failure: δ = 2⁻¹⁴²

The failure probability δ is computed exactly from the noise distribution: 2⁻¹⁴² for the recommended set, 2⁻¹⁴⁵ for light and 2⁻¹⁶⁹ for paranoid. A decryption failure matters for more than reliability: under CCA, failures are information, so δ has to be negligible for the security proof to hold. The chart below plots the centred noise w − ⌈q/2⌋·m for all 256 coefficients of your last Decaps in the lab, against the ±1920 decision bounds.

<div class="bp-widget" data-widget="kyber-noise" data-mode="math"><p class="bp-widget-fallback">A chart of the 256 decryption-noise values from the lab's last decapsulation, plotted against the ±1920 lines where a bit would decode wrongly.</p></div>

### The Number Theoretic Transform

q = 7681 is the smallest prime with q ≡ 1 (mod 512), which allows a full negacyclic **Number Theoretic Transform** over 256 points: 8 butterfly stages. Two forward NTTs, 256 pointwise products and an inverse NTT replace 65,536 schoolbook products, and the paper keeps A and s in NTT form so most transforms are skipped. On a Haswell CPU the AVX2 code ran KeyGen in about 85,000 cycles and Decaps in about 109,000, faster than common RSA and ECC operations.

<div class="bp-widget" data-widget="kyber-ntt" data-mode="math"><p class="bp-widget-fallback">Animated 8-point NTT butterfly network, three stages, beside a bar chart of 65,536 schoolbook multiplications against 3,328 on the NTT route.</p></div>

### Parameter sets, and what changed in FIPS 203

All three paper sets use n = 256, q = 7681 and (d<sub>u</sub>, d<sub>v</sub>, d<sub>t</sub>) = (11, 3, 11); only k and η change. Security is the paper's conservative core-SVP estimate.

| Set (paper → FIPS 203) | k | η | Failure δ | PQ security | Public key | Ciphertext |
|---|---|---|---|---|---|---|
| Light → ML-KEM-512 | 2 | 5 | 2⁻¹⁴⁵ | 102 bits | 736 B | 832 B |
| **Recommended → ML-KEM-768** | **3** | **4** | **2⁻¹⁴²** | **161 bits** | **1,088 B** | **1,184 B** |
| Paranoid → ML-KEM-1024 | 4 | 3 | 2⁻¹⁶⁹ | 218 bits | 1,440 B | 1,536 B |

Sizes are the paper's. FIPS 203 changed several details on the way to the standard, so the shipped sizes differ:

| Paper (2018) | FIPS 203, ML-KEM (2024) |
|---|---|
| q = 7681, full NTT | q = 3329, smaller and faster, with an incomplete NTT |
| Public key t compressed to 11 bits | t not compressed (12-bit encoding) |
| Ciphertext carries an extra 32-byte hash d | d removed |
| One η for secrets and noise | Separate η₁ and η₂ |
| Recommended: pk 1,088 B, ct 1,184 B | ML-KEM-768: pk 1,184 B, ct 1,088 B |

<figure class="bp-figure bp-figure--img">
<img src="/media/blog/kyber/frame-115.webp" alt="Frame from the explainer video: a timeline from the 2017 ePrint paper to IEEE EuroS&amp;P 2018 to the August 2024 standard" width="1280" height="720" loading="lazy" decoding="async">
<figcaption>From ePrint (2017) to EuroS&amp;P (2018) to FIPS 203 (August 2024).</figcaption>
</figure>

## What it means for payment systems

Card data and PINs travel inside TLS sessions and HSM-protected key exchanges, and much of that traffic is worth recording today in the hope of decrypting it later. A few practical points for payment teams:

- **TLS comes first.** Hybrid key exchange, X25519 combined with ML-KEM-768, is already negotiated by current browsers and major CDNs. Gateways, acquirer APIs and 3-D Secure servers that terminate TLS are the first place a payment stack meets ML-KEM.
- **Symmetric keys are fine.** AES-128 and above, TDES key blocks under TR-31, DUKPT, PIN blocks and MACs are not broken by Shor's algorithm. Grover's search only halves the effective key length, which is why new designs prefer AES-256. The exposure is in how keys are *exchanged*: RSA key transport, remote key loading and ECDH.
- **Build the inventory now.** PCI DSS v4.0 requirement 12.3.3 already asks for a documented inventory of cipher suites and protocols in use. Adding "which of these are RSA or ECC key exchange" to that list is the cheapest first step toward migration.
- **Ask your HSM vendor.** Remote key loading, certificate authorities and key-exchange commands are where post-quantum support has to arrive in the HSM itself; check your vendor's firmware roadmap for ML-KEM and ML-DSA.

For the classical algorithms that are still in daily use, see the guides on [RSA key generation](/blogs/rsa-key-generation-testing), [AES modes](/blogs/aes-encryption-decryption-guide) and [hash functions](/blogs/hash-functions-md5-sha-guide).

## Sources

- Bos, Ducas, Kiltz, Lepoint, Lyubashevsky, Schanck, Schwabe, Seiler, Stehlé: [CRYSTALS – Kyber: a CCA-secure module-lattice-based KEM](https://eprint.iacr.org/2017/634), IEEE EuroS&P 2018 (Cryptology ePrint 2017/634).
- NIST: [FIPS 203, Module-Lattice-Based Key-Encapsulation Mechanism Standard](https://csrc.nist.gov/pubs/fips/203/final), August 2024.
- The CRYSTALS team: [pq-crystals.org/kyber](https://www.pq-crystals.org/kyber/).
