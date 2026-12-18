var t=`<p>Format-Preserving Encryption (FPE) encrypts data so the <strong>ciphertext keeps the plaintext's alphabet and length</strong>. Ten decimal digits encrypt to ten decimal digits. That sounds like a niche trick until you remember payment systems are full of fixed-width numeric identifiers, legacy databases with rigid column sizes, and message formats where a PAN field is &quot;always numeric, always this long&quot;.</p>
<p>FPE lets you replace sensitive values with ciphertext that still <strong>looks like</strong> the original, which simplifies validation rules, routing and phased migrations, provided the algorithm, key, tweak and parameters are right. This guide reproduces the official NIST FF1 samples, walks through the Feistel rounds, applies FF1 to a test PAN, and covers the mistakes that make two FPE implementations disagree. <strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux; its <a href="/tools/app/fpe-calculator">FPE Calculator</a> (FF1 and FF3-1) also runs in the browser.</p>
<h2 id="why-fpe-exists-constraints-beat-elegance">Why FPE exists: constraints beat elegance</h2>
<p>Ordinary AES ciphertext is binary and block-sized. That is awkward when:</p>
<ul>
<li>A downstream validator expects digits only, or a Luhn-valid number</li>
<li>A mainframe field is N digits wide and cannot grow</li>
<li>Analytics and joins key off a fixed-length identifier</li>
</ul>
<p>FPE maps an element of a finite set (all 10-digit strings, say) to another element of the same set, keyed and reversible.</p>
`;var e=`<h2 id="ff1-and-ff3-1-the-nist-schemes">FF1 and FF3-1: the NIST schemes</h2>
<p>NIST SP 800-38G defines the approved methods, both built on AES as Feistel networks:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Scheme</th>
<th>Rounds</th>
<th>Tweak</th>
<th>Status</th>
</tr>
</thead>
<tbody>
<tr>
<td>FF1</td>
<td>10</td>
<td>Variable length (including empty)</td>
<td>Approved</td>
</tr>
<tr>
<td>FF3</td>
<td>8</td>
<td>64 bits</td>
<td>Withdrawn after a 2017 attack</td>
</tr>
<tr>
<td>FF3-1</td>
<td>8</td>
<td>56 bits</td>
<td>FF3 fix in SP 800-38G Rev. 1 (2019)</td>
</tr>
</tbody>
</table></div><p>Rev. 1 also raised the minimum domain size: radix^length must be at least one million, so at least six decimal digits. A 2025 draft revision of SP 800-38G proposes dropping FF3-1 and keeping FF1 only, so FF1 is the safer choice for new designs. Match the standard revision and parameters your security architecture approves.</p>
<h2 id="how-ff1-works-briefly">How FF1 works, briefly</h2>
<p>FF1 splits the numeral string X of length n into halves A (length u = \u230An/2\u230B) and B (length v = n \u2212 u). For each of 10 rounds it:</p>
<ol>
<li>Builds a block from a fixed header P (radix, lengths, tweak length), the tweak, the round number and B as an integer</li>
<li>Runs AES-CBC-MAC over it under the key to get a pseudorandom value y</li>
<li>Computes C = (A + y) mod radix^m, where m alternates between u and v</li>
<li>Sets A = B and B = C</li>
</ol>
<p>After 10 rounds, the ciphertext is A \u2016 B. Decryption runs the rounds backwards with subtraction.</p>
<h2 id="worked-example-nist-ff1-samples">Worked example: NIST FF1 samples</h2>
<p>NIST's published FF1 examples use AES-128 key <code>2B7E151628AED2A6ABF7158809CF4F3C</code> and radix 10.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Sample</th>
<th>Tweak (hex)</th>
<th>Plaintext</th>
<th>Ciphertext</th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td>empty</td>
<td><code>0123456789</code></td>
<td><code>2433477484</code></td>
</tr>
<tr>
<td>2</td>
<td><code>39383736353433323130</code></td>
<td><code>0123456789</code></td>
<td><code>6124200773</code></td>
</tr>
<tr>
<td>7 (AES-256 key <code>2B7E...6A94</code>)</td>
<td>empty</td>
<td><code>0123456789</code></td>
<td><code>6657667009</code></td>
</tr>
</tbody>
</table></div><p>Our Python implementation of SP 800-38G reproduces all three, and decrypting <code>6124200773</code> with sample 2's tweak returns <code>0123456789</code>. Note how the tweak alone changes the output in samples 1 and 2: same key, same plaintext.</p>
<p>For sample 1, n = 10, so u = v = 5. The fixed header block is P = <code>01020100000A0A050000000A00000000</code>. It packs the constants <code>01 02 01</code>, radix 10 in three bytes, 10 rounds, u mod 256, n in four bytes and tweak length (0) in four bytes. The halves after each round:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Round</th>
<th>A</th>
<th>B</th>
</tr>
</thead>
<tbody>
<tr>
<td>start</td>
<td><code>01234</code></td>
<td><code>56789</code></td>
</tr>
<tr>
<td>0</td>
<td><code>56789</code></td>
<td><code>61770</code></td>
</tr>
<tr>
<td>1</td>
<td><code>61770</code></td>
<td><code>12037</code></td>
</tr>
<tr>
<td>2</td>
<td><code>12037</code></td>
<td><code>56637</code></td>
</tr>
<tr>
<td>3</td>
<td><code>56637</code></td>
<td><code>94407</code></td>
</tr>
<tr>
<td>4</td>
<td><code>94407</code></td>
<td><code>44364</code></td>
</tr>
<tr>
<td>5</td>
<td><code>44364</code></td>
<td><code>84765</code></td>
</tr>
<tr>
<td>6</td>
<td><code>84765</code></td>
<td><code>83924</code></td>
</tr>
<tr>
<td>7</td>
<td><code>83924</code></td>
<td><code>33335</code></td>
</tr>
<tr>
<td>8</td>
<td><code>33335</code></td>
<td><code>24334</code></td>
</tr>
<tr>
<td>9</td>
<td><code>24334</code></td>
<td><code>77484</code></td>
</tr>
</tbody>
</table></div><p>Ciphertext = A \u2016 B = <code>24334</code> \u2016 <code>77484</code> = <code>2433477484</code>. If your implementation matches until some round and then diverges, the bug is in that round's block construction (often the padding between the tweak and the round byte, or the byte length of the integer B).</p>
<h2 id="applying-ff1-to-a-pan">Applying FF1 to a PAN</h2>
<p>A common pattern keeps the BIN (first six digits) and last four digits in clear for routing and receipts and encrypts the middle. Using the Visa test PAN <code>4111111111111111</code> and the sample key:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Step</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>PAN</td>
<td><code>411111</code> <code>111111</code> <code>1111</code></td>
</tr>
<tr>
<td>Middle six digits</td>
<td><code>111111</code> (10\u2076 values: exactly the Rev. 1 minimum)</td>
</tr>
<tr>
<td>FF1, empty tweak</td>
<td><code>084240</code> \u2192 PAN-shaped value <code>4111110842401111</code></td>
</tr>
<tr>
<td>FF1, tweak = ASCII <code>4111111111</code> (BIN \u2016 last four)</td>
<td><code>674233</code></td>
</tr>
<tr>
<td>Luhn check of <code>4111110842401111</code></td>
<td>fails</td>
</tr>
</tbody>
</table></div><p>Two design points come out of this:</p>
<ul>
<li><strong>Tweak with the clear digits.</strong> Using BIN and last four as the tweak means two PANs that share the middle digits but differ elsewhere encrypt differently.</li>
<li><strong>Luhn.</strong> FPE does not preserve check digits. If downstream systems validate Luhn, either encrypt 15 digits and recompute the check digit, or deliberately make tokens fail Luhn so they can never be mistaken for real PANs. Decide which and test it.</li>
</ul>
<h2 id="pan-encryption-vs-tokenization">PAN encryption vs tokenization</h2>
<p><strong>FPE encryption</strong> is reversible by anyone holding the key. <strong>Vault tokenization</strong> replaces the PAN with a surrogate stored in a mapping table; the surrogate is not derived from the PAN by a key. Many production systems combine both. For testing, define who can decrypt or detokenize, which audit events a reveal produces, and what happens to old ciphertext on key rotation. FPE does not settle PCI scope questions by itself.</p>
<h2 id="radix-and-alphabet">Radix and alphabet</h2>
<p>Decimal PANs use radix 10. Alphanumeric tokens may use radix 36 or 62. The implementation must define the alphabet and its order (is <code>A</code> numeral 10?), the minimum and maximum lengths, and how characters outside the alphabet are rejected.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Tweak encoding.</strong> <code>9876543210</code> as ASCII is the hex tweak <code>39383736353433323130</code>; as a hex string it is five bytes <code>9876543210</code>. Same text, different tweak, different ciphertext.</li>
<li><strong>Domain too small.</strong> Encrypting four digits (10,000 values) violates SP 800-38G Rev. 1 and is open to attack.</li>
<li><strong>FF3 used instead of FF3-1.</strong> FF3 takes a 64-bit tweak and was withdrawn.</li>
<li><strong>Alphabet order.</strong> Two systems with radix 36 but different symbol orders produce different strings for the same numbers.</li>
<li><strong>Expecting Luhn to survive encryption.</strong> It does not.</li>
<li><strong>Leading zeros dropped.</strong> <code>0123456789</code> is ten numerals; storing it as an integer loses the zero and breaks decryption.</li>
</ul>
<h2 id="practical-test-cases">Practical test cases</h2>
<ol>
<li><strong>NIST samples</strong> above, before anything else.</li>
<li><strong>Round trip</strong>: encrypt then decrypt; output must match exactly.</li>
<li><strong>Tweak sensitivity</strong>: same plaintext and key, different tweak, different ciphertext.</li>
<li><strong>Length preservation</strong> for minimum, typical and maximum lengths.</li>
<li><strong>Invalid input</strong>: characters outside the alphabet and lengths below the minimum must fail.</li>
<li><strong>Key rotation drill</strong>: document how existing ciphertext is re-encrypted.</li>
</ol>
<h2 id="faq">FAQ</h2>
<h3 id="is-ff1-or-ff3-1-better-for-pans">Is FF1 or FF3-1 better for PANs?</h3>
<p>FF1. It is approved, accepts variable-length tweaks and is the one a 2025 NIST draft proposes to keep. FF3-1 is faster but has a short tweak and an uncertain future.</p>
<h3 id="how-many-digits-must-i-encrypt">How many digits must I encrypt?</h3>
<p>At least six decimal digits under SP 800-38G Rev. 1 (radix^length \u2265 1,000,000). Encrypting the middle six digits of a 16-digit PAN is exactly at the limit; more is better.</p>
<h3 id="why-does-my-ff1-output-differ-from-another-library">Why does my FF1 output differ from another library?</h3>
<p>Check the tweak bytes first, then the radix and alphabet, then the key length. If those agree, run the NIST samples on both and compare the round trace above to find the first diverging round.</p>
<h3 id="is-fpe-output-safe-to-treat-as-non-pan-data">Is FPE output safe to treat as non-PAN data?</h3>
<p>That is a compliance decision, not a cryptographic one. The ciphertext is only as safe as the key and the access controls around decryption.</p>
<h2 id="conclusion">Conclusion</h2>
<p>FPE is a precision tool: FF1 parameters must match the approved revision, tweaks belong in every test vector, and business choices such as Luhn handling must be explicit. <strong>Get ISO8583Studio</strong> at <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/fpe-calculator">FPE Calculator</a> in your browser, and start by reproducing the NIST samples above.</p>
`;var n=[{id:`why-fpe-exists-constraints-beat-elegance`,text:`Why FPE exists: constraints beat elegance`},{id:`ff1-and-ff3-1-the-nist-schemes`,text:`FF1 and FF3-1: the NIST schemes`},{id:`how-ff1-works-briefly`,text:`How FF1 works, briefly`},{id:`worked-example-nist-ff1-samples`,text:`Worked example: NIST FF1 samples`},{id:`applying-ff1-to-a-pan`,text:`Applying FF1 to a PAN`},{id:`pan-encryption-vs-tokenization`,text:`PAN encryption vs tokenization`},{id:`radix-and-alphabet`,text:`Radix and alphabet`},{id:`common-mistakes`,text:`Common mistakes`},{id:`practical-test-cases`,text:`Practical test cases`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var d=[{id:`fpe-calculator`,label:`FPE Calculator`,blurb:`FF1 and FF3-1 format-preserving encryption from NIST SP 800-38G, for PANs and other digit strings that must keep their shape.`,href:`/tools/app/fpe-calculator`}];export{t as html,e as tail,n as toc,d as tools};