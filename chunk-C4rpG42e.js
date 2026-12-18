var t=`<p>You fixed the bitmap, the MTI matches, the fields look perfect, and the host still answers <strong>MAC invalid</strong>. Few integration errors feel as insulting: the message is right except for the one part that cryptographically binds it together.</p>
<p>Message Authentication Codes (<strong>MACs</strong>) in acquiring and switching are usually built from the <strong>ISO/IEC 9797-1</strong> mechanisms and the retail banking conventions known as <strong>ANSI X9.9</strong> (single-length DES key) and <strong>ANSI X9.19</strong> (double-length key, the &quot;retail MAC&quot;). This article explains how those names relate, works one message through Algorithm 1 and Algorithm 3 block by block, and lists the mistakes that cause most MAC failures. <strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux with browser versions of its calculators, including the <a href="/tools/app/iso-9797-1-mac">ISO 9797-1 MAC</a>, <a href="/tools/app/retail-mac">Retail MAC</a> and <a href="/tools/app/ansi-x9-9-x9-19-mac">ANSI X9.9/X9.19</a> tools.</p>
<h2 id="what-a-payment-mac-is-doing">What a payment MAC is doing</h2>
<p>A MAC proves <strong>integrity and authenticity</strong> of a message under a shared secret key. Unlike a hash, it depends on the key: without the key, an attacker cannot produce a valid MAC for a modified message.</p>
<p>In ISO 8583 flows, MACs typically protect:</p>
<ul>
<li>The authorization request and response, carried in field 64 (primary bitmap) or field 128 (secondary bitmap)</li>
<li>File and batch exchanges in legacy host protocols</li>
<li>EMV issuer scripts (secure messaging) and HSM command payloads</li>
</ul>
`;var e=`<h2 id="iso-9797-1-the-algorithm-menu">ISO 9797-1: the algorithm menu</h2>
<p>ISO/IEC 9797-1 defines a family of CBC-MAC mechanisms over a block cipher. Payment work uses two of them almost exclusively, both with DES as the cipher.</p>
<h3 id="algorithm-1-plain-cbc-mac">Algorithm 1: plain CBC-MAC</h3>
<p>Encrypt the first block, XOR the result into the next block, encrypt again, and so on. The final cipher block is the MAC. With single DES and padding method 1 this is the <strong>ANSI X9.9</strong> MAC. Single DES is weak by today's standards, but you still meet it on older links.</p>
<h3 id="algorithm-3-the-retail-mac">Algorithm 3: the retail MAC</h3>
<p>Run single-DES CBC with the left key half <strong>K</strong> over every block, then finish the last result with <strong>decrypt under K'</strong> (the right half) and <strong>encrypt under K</strong> again. The final step gives double-length-key strength while the bulk of the work stays at single-DES cost. With padding method 1 this is <strong>ANSI X9.19</strong>; EMV secure messaging uses it with padding method 2.</p>
<p>The initial value is all zeros in both cases unless your specification says otherwise.</p>
<h2 id="padding-methods">Padding methods</h2>
<p>MAC input must be a whole number of 8-byte blocks:</p>
<ul>
<li><strong>Method 1</strong>: append zero bytes until the length is a multiple of 8. A message already aligned gets no padding. Two messages that differ only in trailing zeros get the same MAC, which is why method 2 exists.</li>
<li><strong>Method 2</strong>: append one <code>80</code> byte, then zeros to the block boundary. An aligned message gains a full extra block.</li>
</ul>
<p>Your host specification names the method. If it does not, ask; do not guess.</p>
<h2 id="worked-example-algorithm-1-and-algorithm-3-step-by-step">Worked example: Algorithm 1 and Algorithm 3 step by step</h2>
<p>Inputs (the classic DES test key pair and an ASCII test message):</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>K (left half)</td>
<td><code>0123456789ABCDEF</code></td>
</tr>
<tr>
<td>K' (right half)</td>
<td><code>FEDCBA9876543210</code></td>
</tr>
<tr>
<td>Message D1</td>
<td><code>Now is the time for all </code> (24 bytes, note the trailing space)</td>
</tr>
<tr>
<td>D1 in hex</td>
<td><code>4E6F772069732074 68652074696D6520 666F7220616C6C20</code></td>
</tr>
<tr>
<td>KCV of K / K' / K\u2016K'</td>
<td><code>D5D44F</code> / <code>A68CDC</code> / <code>08D7B4</code></td>
</tr>
</tbody>
</table></div><p>D1 is exactly three blocks, so padding method 1 adds nothing. The CBC chain under K, starting from a zero IV:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Step</th>
<th>Input block</th>
<th>Output</th>
</tr>
</thead>
<tbody>
<tr>
<td>Block 1</td>
<td><code>4E6F772069732074</code></td>
<td><code>3FA40E8A984D4815</code></td>
</tr>
<tr>
<td>Block 2</td>
<td><code>68652074696D6520</code></td>
<td><code>0B2E73F88DC5856A</code></td>
</tr>
<tr>
<td>Block 3</td>
<td><code>666F7220616C6C20</code></td>
<td><code>70A30640CC76DD8B</code></td>
</tr>
</tbody>
</table></div><p><strong>Algorithm 1 MAC = <code>70A30640CC76DD8B</code>.</strong> That is the X9.9-style result.</p>
<p>For <strong>Algorithm 3</strong>, take that last output and finish it:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Step</th>
<th>Operation</th>
<th>Output</th>
</tr>
</thead>
<tbody>
<tr>
<td>4</td>
<td>Decrypt <code>70A30640CC76DD8B</code> under K'</td>
<td><code>B48D36EC7AD5694F</code></td>
</tr>
<tr>
<td>5</td>
<td>Encrypt under K</td>
<td><code>A1C72E74EA3FA9B6</code></td>
</tr>
</tbody>
</table></div><p><strong>Algorithm 3 (retail) MAC = <code>A1C72E74EA3FA9B6</code>.</strong> A host that carries a 4-byte MAC sends the leftmost four bytes: <code>A1C72E74</code>.</p>
<p>Now change only the padding. With method 2 the message gains a fourth block, <code>8000000000000000</code>, and the results become Algorithm 1 <code>10E1F0F108341B6D</code>, Algorithm 3 <code>E9086230CA3BE796</code>. Same key, same text, completely different MAC.</p>
<p>A shorter message shows padding doing real work. D2 = <code>Now is the time for it</code> (22 bytes):</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Padding</th>
<th>Last block</th>
<th>Algorithm 1</th>
<th>Algorithm 3</th>
</tr>
</thead>
<tbody>
<tr>
<td>Method 1</td>
<td><code>666F722069740000</code></td>
<td><code>E45B3AD2B7CC0856</code></td>
<td><code>2E2B1428CC78254F</code></td>
</tr>
<tr>
<td>Method 2</td>
<td><code>666F722069748000</code></td>
<td><code>A924C72136149211</code></td>
<td><code>5A692CE64F404145</code></td>
</tr>
</tbody>
</table></div><p>Every value above was computed with pycryptodome and can be reproduced in the browser tools: paste the key as <code>0123456789ABCDEFFEDCBA9876543210</code>, the message as hex, choose the algorithm and padding, and compare. If your implementation gets blocks 1 and 2 right but not block 3, the bug is in padding. If it matches Algorithm 1 but not Algorithm 3, look at the key halves.</p>
<h2 id="ansi-x9-9-vs-x9-19-names-vs-reality">ANSI X9.9 vs X9.19: names vs reality</h2>
<p>People use the two labels to mean:</p>
<ul>
<li><strong>X9.9</strong>: single-DES CBC-MAC (ISO 9797-1 Algorithm 1, padding method 1)</li>
<li><strong>X9.19</strong>: retail MAC with a double-length key (Algorithm 3, padding method 1)</li>
</ul>
<p>In real projects, vendor documentation is authoritative. Field sizes, which bytes are covered and truncation matter more than the label on a slide.</p>
<h2 id="what-bytes-go-into-the-mac">What bytes go into the MAC</h2>
<p>The most common cause of &quot;MAC invalid&quot; is not the algorithm but the input. Pin down:</p>
<ul>
<li><strong>Coverage</strong>: typically from the MTI through the last data element before field 64/128, but some networks exclude headers, length prefixes or specific fields.</li>
<li><strong>Encoding</strong>: ASCII vs EBCDIC MTI and bitmap, packed BCD vs ASCII numerics. The MAC is over bytes, so the encoding is part of the input.</li>
<li><strong>The MAC field itself</strong>: some specs include field 64 filled with zeros in the bitmap and length but not in the data. Read carefully.</li>
<li><strong>Truncation</strong>: 4 bytes (leftmost) is common; 8 bytes appears too. Some hosts carry the MAC as 8 or 16 ASCII hex characters, others as binary.</li>
</ul>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Swapped key halves.</strong> Algorithm 3 with K and K' reversed gives a different, equally plausible MAC. The KCV of the double-length key (<code>08D7B4</code> here) catches it; the KCVs of the halves tell you which half is which.</li>
<li><strong>Padding method 2 on an aligned message forgotten.</strong> Method 2 always adds a block, even when the data is already a multiple of 8.</li>
<li><strong>MACing the hex text instead of the bytes.</strong> <code>4E6F77...</code> typed as ASCII is 48 bytes, not 24. Every value changes.</li>
<li><strong>Using full TDES CBC-MAC instead of the retail MAC.</strong> Running triple DES on every block is a different algorithm (see the <a href="/tools/app/tdes-cbc-mac">TDES-CBC MAC</a> tool) and produces a different result from the same key.</li>
<li><strong>Truncating from the wrong end.</strong> Payment specs take the leftmost bytes. Taking the rightmost four bytes of <code>A1C72E74EA3FA9B6</code> gives <code>EA3FA9B6</code>, which no host will accept.</li>
<li><strong>Assuming retail MAC = CMAC.</strong> AES-CMAC and TDES-CMAC (NIST SP 800-38B) use subkeys and are a separate family. Vectors do not transfer.</li>
</ul>
<h2 id="a-debugging-sequence-that-works">A debugging sequence that works</h2>
<ol>
<li><strong>Canonicalize bytes</strong>: get an exact hex dump of the MAC input from both sides.</li>
<li><strong>Verify the key</strong>: compare the KCV of the MAC key (and of each half for Algorithm 3).</li>
<li><strong>Compute the MAC</strong> with a trusted tool or HSM, block by block if needed.</li>
<li><strong>Apply truncation</strong> exactly as on the wire.</li>
<li>Only then look at transport and framing.</li>
</ol>
<p>Because the CBC chain is deterministic, a block-by-block trace like the one above points at the first byte that differs. If block 1 already disagrees, the key or the first eight bytes are wrong.</p>
<h2 id="mac-vs-hmac-vs-cmac">MAC vs HMAC vs CMAC</h2>
<p>Retail MAC is not HMAC-SHA256, and it is not AES-CMAC unless your specification moves to a modern profile. If a new gateway supports both, keep separate test suites and do not reuse vectors across families.</p>
<h2 id="faq">FAQ</h2>
<h3 id="is-ansi-x9-19-the-same-as-iso-9797-1-algorithm-3">Is ANSI X9.19 the same as ISO 9797-1 Algorithm 3?</h3>
<p>Yes, with padding method 1. Both run single-DES CBC under the left key half and finish the last block with decrypt under the right half and encrypt under the left half. The worked example above produces <code>A1C72E74EA3FA9B6</code> for both.</p>
<h3 id="why-does-my-mac-match-for-some-messages-but-not-others">Why does my MAC match for some messages but not others?</h3>
<p>Usually padding. With method 1, messages whose length is already a multiple of 8 need no padding, so both sides agree; shorter messages expose a padding disagreement. Test with a message that is not block-aligned, like D2 above.</p>
<h3 id="how-many-bytes-of-the-mac-go-into-field-64">How many bytes of the MAC go into field 64?</h3>
<p>Field 64 is 8 bytes of binary data in ISO 8583:1987. Many networks put the full 8-byte MAC there; others put a 4-byte MAC followed by zeros or carry 4 bytes as 8 hex characters. Your interface specification decides.</p>
<h3 id="can-i-use-algorithm-1-with-a-double-length-key">Can I use Algorithm 1 with a double-length key?</h3>
<p>Not as X9.9. Algorithm 1 with triple DES on every block is a full TDES CBC-MAC, which some hosts do use, but its output differs from the retail MAC with the same key. Name the algorithm, not just the key length.</p>
<h2 id="conclusion">Conclusion</h2>
<p>Retail MAC work is precise engineering: correct bytes, correct key halves, correct padding, correct truncation. Name the standard your network uses, keep a vector like the one above in your regression suite, and diff block by block when it fails.</p>
<p><strong>Download ISO8583Studio</strong> from <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/retail-mac">Retail MAC</a> calculator in your browser, and turn MAC mismatches into byte-level diffs.</p>
`;var o=[{id:`what-a-payment-mac-is-doing`,text:`What a payment MAC is doing`},{id:`iso-9797-1-the-algorithm-menu`,text:`ISO 9797-1: the algorithm menu`},{id:`padding-methods`,text:`Padding methods`},{id:`worked-example-algorithm-1-and-algorithm-3-step-by-step`,text:`Worked example: Algorithm 1 and Algorithm 3 step by step`},{id:`ansi-x9-9-vs-x9-19-names-vs-reality`,text:`ANSI X9.9 vs X9.19: names vs reality`},{id:`what-bytes-go-into-the-mac`,text:`What bytes go into the MAC`},{id:`common-mistakes`,text:`Common mistakes`},{id:`a-debugging-sequence-that-works`,text:`A debugging sequence that works`},{id:`mac-vs-hmac-vs-cmac`,text:`MAC vs HMAC vs CMAC`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var n=[{id:`iso-9797-1-mac`,label:`ISO/IEC 9797-1`,blurb:`Message authentication codes per ISO/IEC 9797-1: algorithms 1 and 3 with padding methods 1 and 2.`,href:`/tools/app/iso-9797-1-mac`},{id:`retail-mac`,label:`Retail MAC Calculator`,blurb:`The retail MAC, ISO/IEC 9797-1 algorithm 3: single DES CBC over the message with a final triple DES block.`,href:`/tools/app/retail-mac`},{id:`ansi-x9-9-x9-19-mac`,label:`ANSI X9.9 & X9.19`,blurb:`ANSI X9.9 single-DES and X9.19 retail MACs for financial messages, including ISO 8583 field 64 and 128 MACs.`,href:`/tools/app/ansi-x9-9-x9-19-mac`}];export{t as html,e as tail,o as toc,n as tools};