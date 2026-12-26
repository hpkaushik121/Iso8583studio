var e=`<p>Data Encryption Standard (DES) and Triple DES (3DES/TDES) remain embedded in payment systems long after general-purpose IT moved to AES. PIN encryption, legacy key wrapping, retail MACs and older HSM interfaces still use DES-family primitives, usually in <strong>ECB</strong> or <strong>CBC</strong> mode with <strong>parity-adjusted keys</strong>.</p>
<p>For testers the goal is <strong>bit-exact reproducibility</strong>: the same key, IV, mode and padding your host and HSM use. This guide works through the official NIST triple-DES example step by step, then covers keying options, modes, KCVs and the mistakes that produce &quot;same key, different ciphertext&quot;. <strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux; its <a href="/tools/app/des-calculator">DES Calculator</a> also runs in the browser.</p>
<h2 id="des-vs-triple-des-in-one-paragraph">DES vs Triple DES in one paragraph</h2>
<ul>
<li><strong>DES</strong> uses an 8-byte key with 56 effective bits (one parity bit per byte) and an 8-byte block.</li>
<li><strong>Triple DES</strong> applies DES three times as Encrypt-Decrypt-Encrypt (EDE): <code>C = E_K3(D_K2(E_K1(P)))</code>. With a <strong>double-length</strong> key (16 bytes) K3 = K1; with a <strong>triple-length</strong> key (24 bytes) all three are independent. If K1 = K2 = K3, TDES collapses to single DES, which is how backward compatibility was designed.</li>
</ul>
<p>When a specification says &quot;3DES&quot;, confirm which keying option it means. Payment ZMKs, ZPKs, TPKs and BDKs are double-length by convention; some data keys are triple-length.</p>
`;var t=`<h2 id="worked-example-the-nist-sp-800-67-tdea-sample">Worked example: the NIST SP 800-67 TDEA sample</h2>
<p>NIST SP 800-67 (the TDEA recommendation) publishes a three-key ECB example. Reproducing it is the fastest way to prove your library and your key ordering.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>K1</td>
<td><code>0123456789ABCDEF</code></td>
</tr>
<tr>
<td>K2</td>
<td><code>23456789ABCDEF01</code></td>
</tr>
<tr>
<td>K3</td>
<td><code>456789ABCDEF0123</code></td>
</tr>
<tr>
<td>Plaintext (ASCII)</td>
<td><code>The qufck brown fox jump</code> (the typo is in the standard)</td>
</tr>
<tr>
<td>Plaintext (hex)</td>
<td><code>5468652071756663 6B2062726F776E20 666F78206A756D70</code></td>
</tr>
<tr>
<td>Ciphertext (ECB)</td>
<td><code>A826FD8CE53B855F CCE21C8112256FE6 68D5C05DD9B6B900</code></td>
</tr>
</tbody>
</table></div><p>Our script reproduces the published ciphertext exactly. Here is the first block through each EDE stage:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Stage</th>
<th>Operation</th>
<th>Output</th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td>Encrypt <code>5468652071756663</code> under K1</td>
<td><code>A28E91724C4BBA31</code></td>
</tr>
<tr>
<td>2</td>
<td>Decrypt that under K2</td>
<td><code>5A2EA7F983A2F53F</code></td>
</tr>
<tr>
<td>3</td>
<td>Encrypt that under K3</td>
<td><code>A826FD8CE53B855F</code></td>
</tr>
</tbody>
</table></div><p>If your stage 1 matches and stage 3 does not, your library is probably treating the 24-byte key in a different order or as a double-length key.</p>
<p>The KCV of the triple-length key <code>0123456789ABCDEF23456789ABCDEF01456789ABCDEF0123</code> is <code>4EBA73</code> (encrypt eight zero bytes, keep the first three bytes).</p>
<h3 id="single-des-and-double-length-checks">Single DES and double-length checks</h3>
<p>Two more reference points, computed with pycryptodome:</p>
<ul>
<li>The textbook DES example: key <code>133457799BBCDFF1</code>, plaintext <code>0123456789ABCDEF</code>, ciphertext <code>85E813540F0AB405</code>. This is the example used in most DES teaching material.</li>
<li>Double-length key <code>0123456789ABCDEFFEDCBA9876543210</code>: KCV <code>08D7B4</code>, and ECB encryption of <code>0123456789ABCDEF</code> gives <code>1A4D672DCA6CB335</code>.</li>
</ul>
<h2 id="ecb-mode-simple-dangerous-still-used">ECB mode: simple, dangerous, still used</h2>
<p><strong>ECB</strong> encrypts each 8-byte block independently, so identical plaintext blocks give identical ciphertext blocks. That leaks structure in bulk data, but ECB is still correct and common for:</p>
<ul>
<li>Single-block operations: PIN blocks, KCVs, key wrapping under X9.17-style schemes</li>
<li>Test vectors like the one above</li>
</ul>
<div class="table-wrapper"><table><thead>
<tr>
<th>Check</th>
<th>Why it matters</th>
</tr>
</thead>
<tbody>
<tr>
<td>Block alignment</td>
<td>DES operates on 8-byte blocks</td>
</tr>
<tr>
<td>Key length</td>
<td>8, 16 or 24 bytes, and the order of the halves</td>
</tr>
<tr>
<td>Output length</td>
<td>Must be a multiple of 8 for unpadded ECB</td>
</tr>
</tbody>
</table></div><h2 id="cbc-mode-the-iv-is-part-of-the-input">CBC mode: the IV is part of the input</h2>
<p><strong>CBC</strong> XORs each plaintext block with the previous ciphertext block before encryption; the first block uses an <strong>IV</strong>. Using the double-length key above with a zero IV on the 16-byte input <code>4E6F77206973207468652074696D6520</code> (ASCII &quot;Now is the time &quot;):</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Mode</th>
<th>Ciphertext</th>
</tr>
</thead>
<tbody>
<tr>
<td>ECB</td>
<td><code>D80A0D8B2BAE5E4E 6A0094171ABCFC27</code></td>
</tr>
<tr>
<td>CBC, IV = 0</td>
<td><code>D80A0D8B2BAE5E4E 319E5E68C3E8891B</code></td>
</tr>
</tbody>
</table></div><p>The first blocks are identical because CBC with a zero IV starts exactly like ECB. The second block differs because it was XORed with the first ciphertext block before encryption. If you see that pattern when you expected a full match, one side is in ECB and the other in CBC.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Check</th>
<th>Detail</th>
</tr>
</thead>
<tbody>
<tr>
<td>IV value</td>
<td>Zero is common in payment MACs and key wrap; random IVs in data encryption</td>
</tr>
<tr>
<td>IV length</td>
<td>8 bytes for DES/3DES</td>
</tr>
<tr>
<td>IV transport</td>
<td>Prepended to ciphertext, sent separately or implied; specify it</td>
</tr>
</tbody>
</table></div><h2 id="key-parity-the-detail-that-breaks-identical-keys">Key parity: the detail that breaks &quot;identical&quot; keys</h2>
<p>Each DES key byte uses seven bits of key and one parity bit, set so the byte has an odd number of one bits. DES itself ignores the parity bits, so <code>0022446688AACCEE</code> and <code>0123456789ABCDEF</code> encrypt identically and have the same KCV (<code>D5D44F</code>). HSMs, however, reject keys with bad parity. Many tools adjust parity silently, which makes two key printouts look different when they are the same key, or makes a corrupted key look valid.</p>
<p>Practical approach:</p>
<ol>
<li>Fix a canonical, parity-adjusted hex key in your test plan.</li>
<li>Record whether a tool adjusted parity before use.</li>
<li>Compare KCVs, not hex strings, when deciding whether two keys are the same.</li>
</ol>
<h2 id="padding">Padding</h2>
<p>ECB and CBC need whole blocks. Payment interfaces use one of:</p>
<ul>
<li><strong>None</strong>: data is already aligned (PIN blocks, keys)</li>
<li><strong>Zeros</strong>: ambiguous if the data can end in zero bytes</li>
<li><strong>ISO 9797-1 method 2</strong>: <code>80</code> then zeros</li>
<li><strong>PKCS#5/#7</strong>: N bytes of value N; an aligned message gains a full block of <code>08</code></li>
</ul>
<p>Write the padding rule into every test case.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Double-length key passed where a triple-length key is expected.</strong> Some libraries accept 16 bytes and build K1\u2016K2\u2016K1; others reject it; some HSM interfaces want K1\u2016K2\u2016K1 written out as 24 bytes. Results agree only when the expansion matches.</li>
<li><strong>Halves swapped.</strong> <code>FEDCBA9876543210 0123456789ABCDEF</code> is a different key from the one above. Its KCV will not be <code>08D7B4</code>.</li>
<li><strong>Degenerate keys accepted silently.</strong> A double-length key whose halves are equal is single DES. Modern libraries (pycryptodome among them) refuse it; older code will happily use it.</li>
<li><strong>ASCII vs hex input.</strong> Encrypting the characters <code>0123456789ABCDEF</code> (16 bytes) is not the same as encrypting the bytes <code>01 23 45 67 89 AB CD EF</code>.</li>
<li><strong>CBC where the spec says ECB</strong> (or the reverse). The first block matching and the rest differing is the signature.</li>
<li><strong>Character set drift.</strong> An EBCDIC host encrypting numerics produces different bytes from an ASCII terminal. Convert before you encrypt, not after.</li>
</ul>
<h2 id="regression-suite-shape">Regression suite shape</h2>
<p>A minimal DES/TDES suite for a payment lab:</p>
<ul>
<li>The SP 800-67 three-key vector above (proves key order and EDE)</li>
<li>One double-length ECB vector with its KCV</li>
<li>One CBC vector with a pinned IV, plus a negative test where the IV changes by one bit</li>
<li>A parity test: an even-parity key must be rejected or adjusted, as your HSM does</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="what-is-the-kcv-of-a-3des-key">What is the KCV of a 3DES key?</h3>
<p>Encrypt eight zero bytes under the key and keep the leftmost three bytes (six hex digits). For <code>0123456789ABCDEFFEDCBA9876543210</code> it is <code>08D7B4</code>. Some systems show four hex digits or the full eight bytes; the leading digits are the same.</p>
<h3 id="why-does-pycryptodome-refuse-my-3des-key">Why does pycryptodome refuse my 3DES key?</h3>
<p>Because the key degenerates to single DES: K1 = K2 (double-length) or K1 = K2 or K2 = K3 (triple-length). That is intentional. Use single DES explicitly if that is what the interface really needs.</p>
<h3 id="does-parity-affect-the-ciphertext">Does parity affect the ciphertext?</h3>
<p>No. DES drops the eighth bit of each key byte, so keys that differ only in parity bits encrypt identically. Parity matters because HSMs check it as a basic integrity test on key entry.</p>
<h3 id="is-3des-still-allowed-in-payments">Is 3DES still allowed in payments?</h3>
<p>Double- and triple-length TDES is still widely deployed in PIN and MAC processing, though networks and PCI are moving to AES. NIST disallowed TDEA for new encryption after 2023 and withdrew SP 800-67 Rev. 2 on 1 January 2024, so new designs should use AES. Test DES the way the deployed systems use it.</p>
<h2 id="conclusion">Conclusion</h2>
<p>DES and Triple DES testing comes down to disciplined parameters: keying option, key order, mode, IV, parity and padding. Reproduce the NIST vector first, then your HSM's outputs. <strong>Download ISO8583Studio</strong> from <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/des-calculator">DES Calculator</a> in your browser, to check each step.</p>
`;var n=[{id:`des-vs-triple-des-in-one-paragraph`,text:`DES vs Triple DES in one paragraph`},{id:`worked-example-the-nist-sp-800-67-tdea-sample`,text:`Worked example: the NIST SP 800-67 TDEA sample`},{id:`ecb-mode-simple-dangerous-still-used`,text:`ECB mode: simple, dangerous, still used`},{id:`cbc-mode-the-iv-is-part-of-the-input`,text:`CBC mode: the IV is part of the input`},{id:`key-parity-the-detail-that-breaks-identical-keys`,text:`Key parity: the detail that breaks "identical" keys`},{id:`padding`,text:`Padding`},{id:`common-mistakes`,text:`Common mistakes`},{id:`regression-suite-shape`,text:`Regression suite shape`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var o=[{id:`des-calculator`,label:`DES Calculator`,blurb:`DES and triple DES with single, double and triple length keys in ECB and CBC, plus the KCV, the way payment HSMs and test labs use them.`,href:`/tools/app/des-calculator`}];export{e as html,t as tail,n as toc,o as tools};