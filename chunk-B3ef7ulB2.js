var e=`<p>Every secure connection starts with two computers agreeing on a secret key that nobody else knows. The way they do that today, with RSA or elliptic curves, would fall to a large quantum computer. <strong>Kyber</strong> is the replacement: a new lock built on a puzzle that even a quantum computer finds hard, standardised in 2024 as <strong>ML-KEM</strong> (FIPS 203).</p>
<p>This guide follows the original paper, Bos et al., <em>CRYSTALS-Kyber: a CCA-secure module-lattice-based KEM</em> (IEEE EuroS&amp;P 2018), and comes in two parts. <a href="/blogs/kyber-post-quantum-key-exchange-explained#the-explainer-kyber-in-plain-words">The explainer</a> tells the whole story with an apple-and-banana puzzle and a clock, no maths needed. <a href="/blogs/kyber-post-quantum-key-exchange-explained#the-real-math-what-the-paper-actually-does">The real math</a> goes through the same steps again in the paper's notation. In between, a lab runs the real algorithm in your browser and shows every number it computes.</p>
<div class="bp-widget bp-widget--wide" data-widget="kyber-video"><p class="bp-widget-fallback">A narrated two-minute explainer video with chapters: the problem, the puzzle, tiny fibs, the yes-or-no clock, why Eve is stuck, shorter messages, catching a cheat and the real world. It plays once the page has loaded in your browser.</p></div>
<h2 id="the-explainer-kyber-in-plain-words">The explainer: Kyber in plain words</h2>
<p>Two people want to share a secret while a spy listens to everything they say. Here is how Kyber pulls that off, one idea at a time, with a small game to try for each.</p>
<h3 id="the-problem-every-chat-starts-with-a-secret-handshake">The problem: every chat starts with a secret handshake</h3>
<p>When your phone talks to a website, the two of them first agree on a secret key, like a password that only they know. Then they use it to scramble everything else they say. In this guide the phone is <strong>Asha</strong>, the website is <strong>Bo</strong>, and <strong>Eve</strong> is a spy who can hear every message that passes between them.</p>
<p>Today's handshakes are locked with maths puzzles that normal computers cannot solve. A big quantum computer could solve them very fast, and Eve can record today's messages and wait for that computer to exist. Kyber is a new lock, built on a puzzle that even a quantum computer finds hard.</p>
<figure class="bp-figure">
<svg class="dg" viewBox="0 0 720 250" role="img" aria-labelledby="dg-hs-t">
<title id="dg-hs-t">Asha and Bo agree on a key while Eve records everything. RSA and ECC can be cracked by a quantum computer; Kyber cannot.</title>
<line class="dg-wire" x1="140" y1="80" x2="580" y2="80"/>
<circle class="dg-node dg-node--teal" cx="95" cy="80" r="38"/><text class="dg-t dg-t--lg" x="95" y="86">Asha</text><text class="dg-t dg-t--muted" x="95" y="140">your phone</text>
<circle class="dg-node dg-node--blue" cx="625" cy="80" r="38"/><text class="dg-t dg-t--lg" x="625" y="86">Bo</text><text class="dg-t dg-t--muted" x="625" y="140">the website</text>
<rect class="dg-box dg-box--bad" x="215" y="54" width="130" height="52" rx="9"/><text class="dg-t" x="280" y="76">RSA \xB7 ECC</text><text class="dg-t dg-t--bad" x="280" y="95">quantum can crack</text>
<rect class="dg-box dg-box--good" x="375" y="54" width="130" height="52" rx="9"/><text class="dg-t" x="440" y="76">Kyber</text><text class="dg-t dg-t--good" x="440" y="95">quantum-safe</text>
<line class="dg-tap" x1="360" y1="110" x2="360" y2="168"/>
<circle class="dg-node dg-node--red" cx="360" cy="196" r="30"/><text class="dg-t dg-t--lg" x="360" y="202">Eve</text>
<text class="dg-t dg-t--muted dg-t--left" x="404" y="201">hears everything sent between them</text>
</svg>
<figcaption>The setting for the rest of the guide. Eve can record every byte; the only question is whether she can ever turn it into the key.</figcaption>
</figure>
<h3 id="the-puzzle-guess-my-secret-numbers-but-i-fib-a-little">The puzzle: guess my secret numbers, but I fib a little</h3>
<p>I pick a secret price for an apple and a banana, and give you clues like &quot;two apples and one banana cost 8&quot;. With honest clues you can always work out the prices. Now switch on the fibs: every answer is off by one, up or down, and I don't tell you which way. Try to find prices that fit all three clues. You can't! Real Kyber uses 768 secret numbers instead of two, and the fibs make the puzzle so tangled that even a quantum computer gets lost.</p>
<div class="bp-widget" data-widget="kyber-puzzle"><p class="bp-widget-fallback">Interactive puzzle: guess the price of an apple and a banana from three clues, then turn on the fibs and watch every guess stop fitting.</p></div>
<h3 id="tiny-random-fibs-flip-four-coins-flip-four-more-subtract">Tiny random fibs: flip four coins, flip four more, subtract</h3>
<p>The fibs have to be small, and they have to be random, or Eve could guess them. So we flip four coins for you and four for me, count the heads on each side, and subtract. Press <strong>Sample 1,000</strong> and watch the piles grow: the answer is almost always near zero and never more than four.</p>
<div class="bp-widget" data-widget="kyber-coins"><p class="bp-widget-fallback">Interactive coin game: flip four coins for each side, subtract the counts, and build a histogram of 1,000 samples centred on zero.</p></div>
<h3 id="sending-yes-or-no-a-clock-where-12-means-no-and-6-means-yes">Sending yes or no: a clock where 12 means no and 6 means yes</h3>
<p>Bo sends Asha the secret one bit at a time. For <strong>no</strong> he points a clock hand at 12, for <strong>yes</strong> at 6. The fibs wiggle the hand a little, but Asha only asks which half of the clock it is in. Make the fibs bigger and send a few times: once a wiggle passes a quarter turn, Asha reads it wrong. Kyber keeps its fibs far smaller than that.</p>
<p>Eve sees the same clock, but Bo also turns it by a huge random amount that only Asha's secret numbers can undo. To Eve the hand is just spinning at random.</p>
<div class="bp-widget" data-widget="kyber-clock"><p class="bp-widget-fallback">Interactive clock: send a yes or no bit, choose how big the noise is, and see when the reader starts decoding it wrongly.</p></div>
<figure class="bp-figure bp-figure--img">
<img src="/media/blog/kyber/frame-75.webp" alt="Frame from the explainer video: a clock hand spinning at random, labelled 'Eve sees: random spinning'" width="1280" height="720" loading="lazy" decoding="async">
<figcaption>Why Eve is stuck: without Asha's secret s, the big random turn t\u1D40r never cancels, so the hand carries no visible information.</figcaption>
</figure>
<h3 id="shorter-messages-read-the-clock-in-hours-not-seconds">Shorter messages: read the clock in hours, not seconds</h3>
<p>Each number in Kyber needs 13 bits. To keep messages short, Kyber rounds each one to the nearest of a few marks on the clock and only sends the mark, like saying &quot;about 3 o'clock&quot; instead of &quot;2:57 and 12 seconds&quot;. Move the white dot: the blue dot is where it lands after rounding. The small gap is just one more tiny fib, and the puzzle already copes with those.</p>
<div class="bp-widget" data-widget="kyber-compress"><p class="bp-widget-fallback">Interactive compression ring: pick a number mod 7681 and a bit width d, and see where it lands after compressing and decompressing, and by how much it moved.</p></div>
<h3 id="catching-a-cheat-rebuild-the-letter-and-compare-it-with-the-copy">Catching a cheat: rebuild the letter and compare it with the copy</h3>
<p>What if Eve changes the message on the way, hoping Asha's reaction gives away a clue about her secret numbers? Kyber's trick: Bo's random choices all come from the message itself, like dice that always roll the same way for the same letter. So Asha opens the message, rolls the same dice, and builds the whole thing again herself. If her copy matches what arrived, it is real. If not, she quietly hands back a fake key. Eve never even learns that she was caught.</p>
<div class="bp-widget" data-widget="kyber-fo"><p class="bp-widget-fallback">Animated decapsulation flow: decrypt, re-derive, re-encrypt, compare and output, played once for an honest ciphertext and once for a tampered one.</p></div>
<h3 id="can-it-go-wrong-almost-never">Can it go wrong? Almost never</h3>
<p>A wiggle only causes a mistake if it pushes the clock hand past a quarter turn. Kyber's wiggles almost always stay near the middle, so the chance of a mistake is about 1 in 2\xB9\u2074\xB2. You would need more tries than there are atoms in a mountain range to expect even one. The lab below lets you see the wiggles from your own run.</p>
<h3 id="speed-and-sizes">Speed and sizes</h3>
<p>Kyber does lots of big multiplications. Instead of multiplying everything with everything, it splits the numbers in half, then in half again, and pairs them up like a sports bracket.</p>
<p>Kyber comes in small, medium and large, like padlocks. Bigger locks are a little slower and a little longer, but much harder to break. In August 2024 the US standards body NIST made Kyber an official standard and renamed it <strong>ML-KEM</strong>, and web browsers have already started using it.</p>
<h2 id="try-it-the-lab-runs-kyber-in-your-browser">Try it: the lab runs Kyber in your browser</h2>
<p>This runs the real algorithm from the paper on your own computer; nothing is sent anywhere. Make Asha's keys, let Bo lock a secret, let Asha unlock it, then play Eve and flip a single bit to watch the cheat check work. Every number on screen comes from this run, and each step shows the paper's formula next to it.</p>
<p>It is the paper's version of Kyber (q = 7681) on real SHA3 and SHAKE, with simplified byte encodings and schoolbook multiplication, so its outputs will not match official ML-KEM test vectors. It is for learning, not for protecting real data.</p>
<div class="bp-widget bp-widget--wide" data-widget="kyber-lab"><p class="bp-widget-fallback">The lab runs Kyber key generation, encapsulation and decapsulation in the browser, with every intermediate value shown and a one-bit tampering test. It needs JavaScript.</p></div>
<h2 id="the-real-math-what-the-paper-actually-does">The real math: what the paper actually does</h2>
<p>The same story again, this time in the paper's notation: the hard problem, how a bit travels, why the scheme is CCA-secure, how often it fails and why it is fast.</p>
<h3 id="threat-model-and-goals">Threat model and goals</h3>
<p>Shor's algorithm on a large quantum computer breaks RSA (factoring) and ECDH (discrete logarithms) in polynomial time. &quot;Harvest now, decrypt later&quot; makes this a present-day problem: a recorded TLS handshake protected by ECDHE can be opened years later. The paper builds a <strong>key-encapsulation mechanism (KEM)</strong> that is quantum-safe, compact enough for TLS, and <strong>IND-CCA2</strong> secure, meaning it survives an attacker who submits crafted ciphertexts and watches the result.</p>
<p>Its four contributions: Module-LWE as the hard problem; a Fujisaki\u2013Okamoto variant that turns a CPA-secure encryption scheme into a CCA-secure KEM, with proofs in the random-oracle and quantum random-oracle models; key and ciphertext sizes roughly half of NewHope's; and authenticated key exchange (UAKE and AKE) built from the KEM.</p>
<h3 id="module-lwe">Module-LWE</h3>
<p>This is <strong>Learning With Errors (LWE)</strong>: given a public matrix A and t = A\xB7s + e, where s and e have small coefficients, recover s. Without e it is Gaussian elimination. With e, no known classical or quantum algorithm solves it at Kyber's sizes. Kyber's entries are polynomials in the ring R<sub>q</sub> = Z<sub>q</sub>[X]/(X\xB2\u2075\u2076 + 1) with q = 7681, arranged as a k\xD7k <strong>module</strong> (k = 2, 3, 4). The ring and its fast code stay fixed while k scales the security. The fruit game in the explainer is the same problem with k = 1, n = 2 and e \u2208 {\u22121, +1}.</p>
<figure class="bp-figure">
<svg class="dg" viewBox="0 0 720 260" role="img" aria-labelledby="dg-mlwe-t">
<title id="dg-mlwe-t">Module-LWE for the recommended set: a public 3 by 3 grid of polynomials A, times a small secret vector s, plus small noise e, equals the public vector t.</title>
<g class="dg-grid"><rect x="40" y="40" width="44" height="44" rx="6"/><rect x="90" y="40" width="44" height="44" rx="6"/><rect x="140" y="40" width="44" height="44" rx="6"/><rect x="40" y="90" width="44" height="44" rx="6"/><rect x="90" y="90" width="44" height="44" rx="6"/><rect x="140" y="90" width="44" height="44" rx="6"/><rect x="40" y="140" width="44" height="44" rx="6"/><rect x="90" y="140" width="44" height="44" rx="6"/><rect x="140" y="140" width="44" height="44" rx="6"/></g>
<text class="dg-op" x="222" y="120">\xB7</text>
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
<figcaption>Module-LWE for the recommended set (k = 3). Plain LWE would use a full matrix of numbers; Ring-LWE (NewHope) one single large polynomial. Kyber's k\xD7k grid of small polynomials sits between them.</figcaption>
</figure>
<h3 id="sampling-secrets-and-errors-the-centred-binomial-distribution">Sampling secrets and errors: the centred binomial distribution</h3>
<p>Secrets and errors come from the <strong>centred binomial distribution</strong> CBD<sub>\u03B7</sub>: \u03A3(a\u1D62 \u2212 b\u1D62) over \u03B7 bit pairs taken from SHAKE-256 output. With \u03B7 = 4 every coefficient lies in [\u22124, 4] with variance \u03B7/2 = 2. The paper chose it over a discrete Gaussian because it needs no floating point and no tables, and it runs in constant time, so it leaks nothing through timing.</p>
<h3 id="encoding-a-bit-and-why-decryption-works">Encoding a bit and why decryption works</h3>
<p>Each message bit is encoded as \u2308q/2\u230B\xB7m, so 0 or 3841 on the circle Z<sub>7681</sub>. Decryption computes v \u2212 s\u1D40u, and the large terms cancel because t\u1D40r = s\u1D40A\u1D40r:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>v \u2212 s\u1D40u = (A\xB7s + e)\u1D40r + e\u2082 + \u2308q/2\u230B\xB7m \u2212 s\u1D40(A\u1D40r + e\u2081)
        = \u2308q/2\u230B\xB7m + (e\u1D40r \u2212 s\u1D40e\u2081 + e\u2082 + compression error)
</code></pre></figure>
<p>Compress(\xB7, 1) rounds to the nearer of 0 and q/2, which is correct whenever |noise| &lt; q/4 = 1920, the quarter turn on the clock. Without s, u and v are Module-LWE samples with secret r and look uniform.</p>
<h3 id="compression">Compression</h3>
<p>Compress<sub>q</sub>(x, d) = \u2308(2\u1D48/q)\xB7x\u230B mod 2\u1D48 and Decompress<sub>q</sub>(y, d) = \u2308(q/2\u1D48)\xB7y\u230B. The round trip is off by at most about q/2\u1D48\u207A\xB9, which is added to the noise budget. The paper uses d<sub>t</sub> = d<sub>u</sub> = 11 and d<sub>v</sub> = 3, and d = 1 is the message decoding itself. Compressing t is what brings the public key down to 1,088 bytes for the recommended set.</p>
<h3 id="from-cpa-to-cca-the-fujisaki-okamoto-transform">From CPA to CCA: the Fujisaki\u2013Okamoto transform</h3>
<p>Kyber.CPA alone is only IND-CPA secure: a reaction attack that submits slightly modified ciphertexts and observes failures can recover s. The paper applies a <strong>Fujisaki\u2013Okamoto</strong> variant. Encaps derives (K\u0302, r, d) = G(H(pk), m), so encryption is deterministic in m. Decaps decrypts m\u2032, re-derives r\u2032, re-encrypts and compares c\u2032 with c. On mismatch it returns H(z, H(c)) instead of an error: <strong>implicit rejection</strong>. The final key K = H(K\u0302, H(c)) binds the pre-key to the exact ciphertext.</p>
<figure class="bp-figure">
<svg class="dg" viewBox="0 0 720 330" role="img" aria-labelledby="dg-kem-t">
<title id="dg-kem-t">The Kyber KEM in three steps: Asha runs KeyGen and sends the public key; Bo runs Encaps and sends the ciphertext; Asha runs Decaps, re-encrypts and compares, and both hold the same key K.</title>
<text class="dg-t dg-t--lg" x="120" y="30">Asha</text><text class="dg-t dg-t--lg" x="600" y="30">Bo</text>
<line class="dg-life" x1="120" y1="44" x2="120" y2="318"/><line class="dg-life" x1="600" y1="44" x2="600" y2="318"/>
<rect class="dg-box" x="30" y="56" width="180" height="56" rx="9"/><text class="dg-t" x="120" y="80">KeyGen</text><text class="dg-t dg-t--muted dg-t--mono" x="120" y="99">t = A\xB7s + e</text>
<line class="dg-arrow" x1="210" y1="96" x2="590" y2="132" marker-end="url(#dg-head)"/><text class="dg-t dg-t--mono" x="400" y="102">pk = (t, \u03C1)  1,088 B</text>
<rect class="dg-box" x="510" y="130" width="180" height="70" rx="9"/><text class="dg-t" x="600" y="153">Encaps</text><text class="dg-t dg-t--muted dg-t--mono" x="600" y="172">(K\u0302, r, d) = G(H(pk), m)</text><text class="dg-t dg-t--muted dg-t--mono" x="600" y="189">c = (u, v, d)</text>
<line class="dg-arrow" x1="510" y1="188" x2="130" y2="226" marker-end="url(#dg-head)"/><text class="dg-t dg-t--mono" x="320" y="196">c  1,184 B</text>
<rect class="dg-box" x="30" y="224" width="180" height="70" rx="9"/><text class="dg-t" x="120" y="247">Decaps</text><text class="dg-t dg-t--muted dg-t--mono" x="120" y="266">m\u2032 \u2192 re-encrypt \u2192 c\u2032</text><text class="dg-t dg-t--muted dg-t--mono" x="120" y="283">c\u2032 = c ?</text>
<rect class="dg-box dg-box--good" x="290" y="262" width="140" height="44" rx="9"/><text class="dg-t dg-t--good" x="360" y="289">same key K</text>
<defs><marker id="dg-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="dg-head" d="M0 0 L10 5 L0 10 z"/></marker></defs>
</svg>
<figcaption>The whole KEM, recommended set. Only the public key and one ciphertext cross the wire; the matrix A is regrown from the 32-byte seed \u03C1 on each side.</figcaption>
</figure>
<h3 id="decryption-failure-2">Decryption failure: \u03B4 = 2\u207B\xB9\u2074\xB2</h3>
<p>The failure probability \u03B4 is computed exactly from the noise distribution: 2\u207B\xB9\u2074\xB2 for the recommended set, 2\u207B\xB9\u2074\u2075 for light and 2\u207B\xB9\u2076\u2079 for paranoid. A decryption failure matters for more than reliability: under CCA, failures are information, so \u03B4 has to be negligible for the security proof to hold. The chart below plots the centred noise w \u2212 \u2308q/2\u230B\xB7m for all 256 coefficients of your last Decaps in the lab, against the \xB11920 decision bounds.</p>
<div class="bp-widget" data-widget="kyber-noise" data-mode="math"><p class="bp-widget-fallback">A chart of the 256 decryption-noise values from the lab's last decapsulation, plotted against the \xB11920 lines where a bit would decode wrongly.</p></div>
<h3 id="the-number-theoretic-transform">The Number Theoretic Transform</h3>
<p>q = 7681 is the smallest prime with q \u2261 1 (mod 512), which allows a full negacyclic <strong>Number Theoretic Transform</strong> over 256 points: 8 butterfly stages. Two forward NTTs, 256 pointwise products and an inverse NTT replace 65,536 schoolbook products, and the paper keeps A and s in NTT form so most transforms are skipped. On a Haswell CPU the AVX2 code ran KeyGen in about 85,000 cycles and Decaps in about 109,000, faster than common RSA and ECC operations.</p>
<div class="bp-widget" data-widget="kyber-ntt" data-mode="math"><p class="bp-widget-fallback">Animated 8-point NTT butterfly network, three stages, beside a bar chart of 65,536 schoolbook multiplications against 3,328 on the NTT route.</p></div>
<h3 id="parameter-sets-and-what-changed-in-fips-203">Parameter sets, and what changed in FIPS 203</h3>
<p>All three paper sets use n = 256, q = 7681 and (d<sub>u</sub>, d<sub>v</sub>, d<sub>t</sub>) = (11, 3, 11); only k and \u03B7 change. Security is the paper's conservative core-SVP estimate.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Set (paper \u2192 FIPS 203)</th>
<th>k</th>
<th>\u03B7</th>
<th>Failure \u03B4</th>
<th>PQ security</th>
<th>Public key</th>
<th>Ciphertext</th>
</tr>
</thead>
<tbody>
<tr>
<td>Light \u2192 ML-KEM-512</td>
<td>2</td>
<td>5</td>
<td>2\u207B\xB9\u2074\u2075</td>
<td>102 bits</td>
<td>736 B</td>
<td>832 B</td>
</tr>
<tr>
<td><strong>Recommended \u2192 ML-KEM-768</strong></td>
<td><strong>3</strong></td>
<td><strong>4</strong></td>
<td><strong>2\u207B\xB9\u2074\xB2</strong></td>
<td><strong>161 bits</strong></td>
<td><strong>1,088 B</strong></td>
<td><strong>1,184 B</strong></td>
</tr>
<tr>
<td>Paranoid \u2192 ML-KEM-1024</td>
<td>4</td>
<td>3</td>
<td>2\u207B\xB9\u2076\u2079</td>
<td>218 bits</td>
<td>1,440 B</td>
<td>1,536 B</td>
</tr>
</tbody>
</table></div><p>Sizes are the paper's. FIPS 203 changed several details on the way to the standard, so the shipped sizes differ:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Paper (2018)</th>
<th>FIPS 203, ML-KEM (2024)</th>
</tr>
</thead>
<tbody>
<tr>
<td>q = 7681, full NTT</td>
<td>q = 3329, smaller and faster, with an incomplete NTT</td>
</tr>
<tr>
<td>Public key t compressed to 11 bits</td>
<td>t not compressed (12-bit encoding)</td>
</tr>
<tr>
<td>Ciphertext carries an extra 32-byte hash d</td>
<td>d removed</td>
</tr>
<tr>
<td>One \u03B7 for secrets and noise</td>
<td>Separate \u03B7\u2081 and \u03B7\u2082</td>
</tr>
<tr>
<td>Recommended: pk 1,088 B, ct 1,184 B</td>
<td>ML-KEM-768: pk 1,184 B, ct 1,088 B</td>
</tr>
</tbody>
</table></div><figure class="bp-figure bp-figure--img">
<img src="/media/blog/kyber/frame-115.webp" alt="Frame from the explainer video: a timeline from the 2017 ePrint paper to IEEE EuroS&amp;P 2018 to the August 2024 standard" width="1280" height="720" loading="lazy" decoding="async">
<figcaption>From ePrint (2017) to EuroS&amp;P (2018) to FIPS 203 (August 2024).</figcaption>
</figure>
<h2 id="what-it-means-for-payment-systems">What it means for payment systems</h2>
<p>Card data and PINs travel inside TLS sessions and HSM-protected key exchanges, and much of that traffic is worth recording today in the hope of decrypting it later. A few practical points for payment teams:</p>
<ul>
<li><strong>TLS comes first.</strong> Hybrid key exchange, X25519 combined with ML-KEM-768, is already negotiated by current browsers and major CDNs. Gateways, acquirer APIs and 3-D Secure servers that terminate TLS are the first place a payment stack meets ML-KEM.</li>
<li><strong>Symmetric keys are fine.</strong> AES-128 and above, TDES key blocks under TR-31, DUKPT, PIN blocks and MACs are not broken by Shor's algorithm. Grover's search only halves the effective key length, which is why new designs prefer AES-256. The exposure is in how keys are <em>exchanged</em>: RSA key transport, remote key loading and ECDH.</li>
<li><strong>Build the inventory now.</strong> PCI DSS v4.0 requirement 12.3.3 already asks for a documented inventory of cipher suites and protocols in use. Adding &quot;which of these are RSA or ECC key exchange&quot; to that list is the cheapest first step toward migration.</li>
<li><strong>Ask your HSM vendor.</strong> Remote key loading, certificate authorities and key-exchange commands are where post-quantum support has to arrive in the HSM itself; check your vendor's firmware roadmap for ML-KEM and ML-DSA.</li>
</ul>
<p>For the classical algorithms that are still in daily use, see the guides on <a href="/blogs/rsa-key-generation-testing">RSA key generation</a>, <a href="/blogs/aes-encryption-decryption-guide">AES modes</a> and <a href="/blogs/hash-functions-md5-sha-guide">hash functions</a>.</p>
<h2 id="sources">Sources</h2>
<ul>
<li>Bos, Ducas, Kiltz, Lepoint, Lyubashevsky, Schanck, Schwabe, Seiler, Stehl\xE9: <a href="https://eprint.iacr.org/2017/634" target="_blank" rel="noopener">CRYSTALS \u2013 Kyber: a CCA-secure module-lattice-based KEM</a>, IEEE EuroS&amp;P 2018 (Cryptology ePrint 2017/634).</li>
<li>NIST: <a href="https://csrc.nist.gov/pubs/fips/203/final" target="_blank" rel="noopener">FIPS 203, Module-Lattice-Based Key-Encapsulation Mechanism Standard</a>, August 2024.</li>
<li>The CRYSTALS team: <a href="https://www.pq-crystals.org/kyber/" target="_blank" rel="noopener">pq-crystals.org/kyber</a>.</li>
</ul>
`;var t=``;var a=[{id:`the-explainer-kyber-in-plain-words`,text:`The explainer: Kyber in plain words`},{id:`try-it-the-lab-runs-kyber-in-your-browser`,text:`Try it: the lab runs Kyber in your browser`},{id:`the-real-math-what-the-paper-actually-does`,text:`The real math: what the paper actually does`},{id:`what-it-means-for-payment-systems`,text:`What it means for payment systems`},{id:`sources`,text:`Sources`}];var s=[];export{e as html,t as tail,a as toc,s as tools};