var e=`<p>Advanced Encryption Standard (AES) is the workhorse symmetric cipher of modern payment platforms: it protects keys at rest, wraps key material in TR-31 version D blocks, encrypts ISO 9564 format 4 PIN blocks, drives AES DUKPT and sits under CMAC. Yet &quot;we use AES&quot; is never enough for a certification binder. Partners want <strong>named modes</strong>, explicit <strong>IV/nonce</strong> rules and unambiguous <strong>padding</strong>.</p>
<p>This guide treats AES the way payment labs need it: as a contract between components that must produce <strong>byte-identical</strong> results under pinned inputs. It reproduces the official FIPS 197 and SP 800-38A vectors, shows both AES KCV methods, and lists the mistakes behind most mismatches. <strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux; its <a href="/tools/app/aes-calculator">AES Calculator</a> also runs in the browser.</p>
<h2 id="aes-key-sizes-128-192-and-256-bits">AES key sizes: 128, 192 and 256 bits</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Key size</th>
<th>Bytes</th>
<th>Rounds</th>
<th>Typical notes</th>
</tr>
</thead>
<tbody>
<tr>
<td>AES-128</td>
<td>16</td>
<td>10</td>
<td>Most common; AES DUKPT and PIN format 4 commonly use it</td>
</tr>
<tr>
<td>AES-192</td>
<td>24</td>
<td>12</td>
<td>Rare, but appears in some HSM and TR-31 profiles</td>
</tr>
<tr>
<td>AES-256</td>
<td>32</td>
<td>14</td>
<td>Preferred where policy demands longer keys</td>
</tr>
</tbody>
</table></div><p>The block size is always 16 bytes, whatever the key size. Name the key size in every test case: &quot;an AES key&quot; without a length invites two incompatible clients.</p>
`;var t=`<h2 id="worked-example-1-fips-197-known-answers">Worked example 1: FIPS 197 known answers</h2>
<p>FIPS 197 Appendix C gives one plaintext encrypted under three keys. These are the first vectors to run against any AES implementation.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>Plaintext</td>
<td><code>00112233445566778899AABBCCDDEEFF</code></td>
</tr>
<tr>
<td>AES-128 key</td>
<td><code>000102030405060708090A0B0C0D0E0F</code></td>
</tr>
<tr>
<td>AES-128 ciphertext</td>
<td><code>69C4E0D86A7B0430D8CDB78070B4C55A</code></td>
</tr>
<tr>
<td>AES-192 key</td>
<td><code>000102...1617</code> (24 bytes)</td>
</tr>
<tr>
<td>AES-192 ciphertext</td>
<td><code>DDA97CA4864CDFE06EAF70A0EC0D7191</code></td>
</tr>
<tr>
<td>AES-256 key</td>
<td><code>000102...1E1F</code> (32 bytes)</td>
</tr>
<tr>
<td>AES-256 ciphertext</td>
<td><code>8EA2B7CA516745BFEAFC49904B496089</code></td>
</tr>
</tbody>
</table></div><p>FIPS 197 Appendix B adds a second AES-128 example, traced round by round in the standard: key <code>2B7E151628AED2A6ABF7158809CF4F3C</code>, plaintext <code>3243F6A8885A308D313198A2E0370734</code>, ciphertext <code>3925841D02DC09FBDC118597196A0B32</code>. Our pycryptodome script reproduces all four published results.</p>
<h2 id="worked-example-2-ecb-vs-cbc-on-the-sp-800-38a-data">Worked example 2: ECB vs CBC on the SP 800-38A data</h2>
<p>NIST SP 800-38A Appendix F uses the key <code>2B7E151628AED2A6ABF7158809CF4F3C</code> and a four-block test message. Here are its first two blocks:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>P1</td>
<td><code>6BC1BEE22E409F96E93D7E117393172A</code></td>
</tr>
<tr>
<td>P2</td>
<td><code>AE2D8A571E03AC9C9EB76FAC45AF8E51</code></td>
</tr>
<tr>
<td>IV (CBC)</td>
<td><code>000102030405060708090A0B0C0D0E0F</code></td>
</tr>
<tr>
<td>ECB C1, C2 (F.1.1)</td>
<td><code>3AD77BB40D7A3660A89ECAF32466EF97</code> <code>F5D3D58503B9699DE785895A96FDBAAF</code></td>
</tr>
<tr>
<td>CBC C1, C2 (F.2.1)</td>
<td><code>7649ABAC8119B246CEE98E9B12E9197D</code> <code>5086CB9B507219EE95DB113A917678B2</code></td>
</tr>
</tbody>
</table></div><p>Both rows match the published values. In CBC, the first block is AES(K, P1 XOR IV), and every later block uses the previous ciphertext in place of the IV. That is why a single wrong IV byte corrupts only the first plaintext block on decryption, while a wrong key corrupts all of them.</p>
<p>To see why ECB is unsafe for structured data, encrypt <code>00112233445566778899AABBCCDDEEFF</code> twice in a row under the Appendix B key in ECB: both ciphertext blocks are <code>8DF4E9AAC5C7573A27D8D055D6E4D64B</code>. Repetition in the plaintext is visible in the ciphertext.</p>
<h2 id="aes-key-check-values-two-methods">AES key check values: two methods</h2>
<p>DES KCVs are simple: encrypt zeros, keep three bytes. AES has two conventions in use, and they give different answers for the same key.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Method</th>
<th>Definition</th>
<th>Key <code>2B7E1516...4F3C</code></th>
</tr>
</thead>
<tbody>
<tr>
<td>Encrypt zeros (legacy)</td>
<td>AES-ECB of 16 zero bytes, leftmost bytes</td>
<td><code>7DF76B</code></td>
</tr>
<tr>
<td>CMAC</td>
<td>AES-CMAC of 16 zero bytes, leftmost bytes (the method described in ANSI X9.24-1:2017 for AES keys)</td>
<td><code>7AD386C376</code> (first 5 bytes)</td>
</tr>
</tbody>
</table></div><p>The CMAC-based KCV is what many newer HSM and AES key block workflows display, often as five bytes. Older tools and key forms use the encrypt-zeros method with three bytes. Before you report a &quot;wrong key&quot;, confirm which KCV method and length the other side used. As a bonus check, the encrypt-zeros value <code>7DF76B0C1AB899B33E42F047B91B546F</code> is also the value L from which CMAC derives its subkeys in SP 800-38B.</p>
<h2 id="cbc-iv-plus-chaining">CBC: IV plus chaining</h2>
<p>Rules to freeze in documentation:</p>
<ul>
<li>The IV is 16 bytes.</li>
<li>Many threat models require an unpredictable IV; for repeatable tests, pin a fixed IV and record it.</li>
<li>Define the wire format. Two systems often &quot;match&quot; except that one prepends the IV to the ciphertext and the other sends it separately.</li>
</ul>
<h2 id="ctr-the-counter-is-a-nonce-stream">CTR: the counter is a nonce stream</h2>
<p><strong>CTR</strong> encrypts a counter block sequence and XORs the result with the plaintext. It needs no padding and parallelizes well.</p>
<ul>
<li><strong>Never reuse a nonce/counter value under the same key.</strong> Two messages encrypted with the same counter leak their XOR.</li>
<li>Define counter width and endianness: whether the whole 16-byte block increments or only the low 32 bits.</li>
</ul>
<h2 id="padding-pkcs-7-vs-no-padding">Padding: PKCS#7 vs &quot;no padding&quot;</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Case</th>
<th>PKCS#7 behaviour</th>
</tr>
</thead>
<tbody>
<tr>
<td>Empty message</td>
<td>One full block of <code>10</code> bytes</td>
</tr>
<tr>
<td>Exact multiple of 16</td>
<td>A full extra block of <code>10</code> bytes is appended (16 bytes become 32)</td>
</tr>
<tr>
<td>Wrong padding on decrypt</td>
<td>Should fail closed; do not leak which check failed</td>
</tr>
</tbody>
</table></div><p>Payment key and PIN operations usually use no padding because the data is already block-sized. If your system uses AES-GCM or another AEAD mode, the padding question disappears but the tag length and associated data become part of the contract.</p>
<h2 id="practical-testing-workflow">Practical testing workflow</h2>
<ol>
<li><strong>Run the FIPS 197 vectors</strong> above to prove the primitive.</li>
<li><strong>Pin K, IV/nonce, mode and padding</strong> in hex in the test case.</li>
<li><strong>Encrypt</strong> and capture ciphertext hex.</li>
<li><strong>Decrypt</strong> and confirm the round trip byte for byte.</li>
<li><strong>Negative tests</strong>: flip one ciphertext bit, change one IV bit, use the wrong key, and confirm each is detected under your integrity rules.</li>
</ol>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Key size inferred from the wrong field.</strong> A 32-hex-character key is AES-128; 64 hex characters is AES-256. Pasting a 128-bit key into a field that expects 256 bits (and zero-fills) produces a valid but different cipher.</li>
<li><strong>Comparing KCVs from different methods.</strong> <code>7DF76B</code> and <code>7AD386</code> are both correct for the same key.</li>
<li><strong>IV prepended on one side only.</strong> Decrypting with the first ciphertext block taken as the IV gives garbage in block 1 and correct text afterwards.</li>
<li><strong>PKCS#7 on aligned data forgotten.</strong> The sender adds a full padding block; the receiver that expects &quot;no padding&quot; sees 16 extra bytes.</li>
<li><strong>Hex vs text keys.</strong> A password-like string used directly as key bytes is not the hex key your HSM holds.</li>
<li><strong>Nonce reuse in CTR or GCM</strong> during load tests that restart counters at zero.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="how-do-i-verify-my-aes-implementation-quickly">How do I verify my AES implementation quickly?</h3>
<p>Encrypt <code>00112233445566778899AABBCCDDEEFF</code> under <code>000102030405060708090A0B0C0D0E0F</code> in ECB. The FIPS 197 answer is <code>69C4E0D86A7B0430D8CDB78070B4C55A</code>. Then run the SP 800-38A CBC vector above to check chaining and IV handling.</p>
<h3 id="what-is-the-kcv-of-an-aes-key">What is the KCV of an AES key?</h3>
<p>It depends on the convention. The legacy method encrypts a zero block and keeps the first three bytes. The CMAC method, used with AES key blocks, computes AES-CMAC over a zero block and usually keeps five bytes. Always state the method next to the value.</p>
<h3 id="does-aes-256-change-the-block-size">Does AES-256 change the block size?</h3>
<p>No. AES always uses 16-byte blocks; only the key length and the number of rounds change. IVs are 16 bytes for every key size.</p>
<h3 id="is-ecb-ever-acceptable-in-payments">Is ECB ever acceptable in payments?</h3>
<p>For single-block operations such as encrypting a key or a PIN block, the mode question is mostly moot. For multi-block data, use CBC with a proper IV or an authenticated mode.</p>
<h2 id="conclusion">Conclusion</h2>
<p>AES is simple in concept and full of traps in practice: mode, IV/nonce discipline, padding, KCV method and wire format must be specified like any protocol field. Start from the published vectors, then pin every parameter. <strong>Get ISO8583Studio</strong> at <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/aes-calculator">AES Calculator</a> in your browser, to run these checks locally.</p>
`;var n=[{id:`aes-key-sizes-128-192-and-256-bits`,text:`AES key sizes: 128, 192 and 256 bits`},{id:`worked-example-1-fips-197-known-answers`,text:`Worked example 1: FIPS 197 known answers`},{id:`worked-example-2-ecb-vs-cbc-on-the-sp-800-38a-data`,text:`Worked example 2: ECB vs CBC on the SP 800-38A data`},{id:`aes-key-check-values-two-methods`,text:`AES key check values: two methods`},{id:`cbc-iv-plus-chaining`,text:`CBC: IV plus chaining`},{id:`ctr-the-counter-is-a-nonce-stream`,text:`CTR: the counter is a nonce stream`},{id:`padding-pkcs-7-vs-no-padding`,text:`Padding: PKCS#7 vs "no padding"`},{id:`practical-testing-workflow`,text:`Practical testing workflow`},{id:`common-mistakes`,text:`Common mistakes`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var o=[{id:`aes-calculator`,label:`AES Calculator`,blurb:`Encrypt and decrypt with AES-128, AES-192 and AES-256 in ECB, CBC and other modes, with hex in and hex out and the key check value alongside.`,href:`/tools/app/aes-calculator`}];export{e as html,t as tail,n as toc,o as tools};