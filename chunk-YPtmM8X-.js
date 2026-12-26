var e=`<p>Retail payments spent decades inside DES-shaped boxes. Modern systems increasingly use <strong>HMAC</strong> with SHA-2 and <strong>CMAC</strong> with AES: partly for strength, partly to fit API gateways and AES key hierarchies, partly because both have clean official test vectors.</p>
<p>But modern does not mean interchangeable. <strong>HMAC-SHA256</strong> and <strong>CMAC-AES</strong> differ in construction, key handling and, most importantly, in what your counterpart actually implements. Pick the wrong family and you will produce perfectly valid tags for some protocol that is not yours.</p>
<p>This article compares the two, then works through the official RFC 4231 and NIST SP 800-38B examples, including the intermediate values each tool should show. <strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux; its <a href="/tools/app/hmac">HMAC</a> and <a href="/tools/app/cmac">CMAC</a> calculators also run in the browser.</p>
<h2 id="hmac-sha256-keyed-hashing-done-carefully">HMAC-SHA256: keyed hashing done carefully</h2>
<p><strong>HMAC</strong> (RFC 2104) wraps a hash function around a secret key in two passes:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>HMAC(K, m) = H( (K' XOR opad) || H( (K' XOR ipad) || m ) )
</code></pre></figure>
<p>K' is the key padded with zeros to the hash block size (64 bytes for SHA-256; keys longer than that are hashed first). <code>ipad</code> is the byte <code>36</code> repeated and <code>opad</code> is <code>5C</code> repeated.</p>
<p>Where you meet it in payments:</p>
<ul>
<li>REST and webhook APIs that sign request bodies</li>
<li>Tokenization services and some terminal management protocols</li>
<li>Batch and file specifications that name HMAC explicitly</li>
</ul>
<p>What to watch: the exact bytes signed (JSON canonicalization, line endings, header inclusion), the tag length, and whether the key is given as hex or as text.</p>
`;var t=`<h2 id="cmac-aes-a-block-cipher-mac-for-aes-stacks">CMAC-AES: a block-cipher MAC for AES stacks</h2>
<p><strong>CMAC</strong> (NIST SP 800-38B, also called OMAC1) is a CBC-MAC with a fix for variable-length messages. It derives two subkeys from the key:</p>
<ol>
<li>L = AES(K, 0\xB9\xB2\u2078)</li>
<li>K1 = L shifted left one bit, XORed with <code>87</code> in the last byte if the top bit of L was set</li>
<li>K2 = K1 shifted the same way</li>
</ol>
<p>The last message block is XORed with K1 if it is complete, or padded with <code>80 00...</code> and XORed with K2 if it is not. Then it is an ordinary CBC-MAC with a zero IV.</p>
<p>CMAC fits ecosystems that are already AES-centric: TR-31 version D key blocks, AES DUKPT, AES PIN encryption. A TDES variant with 8-byte blocks (constant <code>1B</code>) protects TR-31 version B key blocks.</p>
<h2 id="worked-example-1-hmac-sha256-from-rfc-4231">Worked example 1: HMAC-SHA256 from RFC 4231</h2>
<p>RFC 4231 publishes HMAC-SHA-2 test cases. Test case 2 is the most useful for debugging because the key is short text:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>Key</td>
<td><code>Jefe</code> (hex <code>4A656665</code>)</td>
</tr>
<tr>
<td>Data</td>
<td><code>what do ya want for nothing?</code></td>
</tr>
<tr>
<td>K' XOR ipad (first 8 bytes)</td>
<td><code>7C53505336363636</code></td>
</tr>
<tr>
<td>K' XOR opad (first 8 bytes)</td>
<td><code>16393A395C5C5C5C</code></td>
</tr>
<tr>
<td>Inner hash</td>
<td><code>a2e485863d27f9d864ac8d802432a1ed477d8c4c6f349d16d4e7e917c629cad7</code></td>
</tr>
<tr>
<td>HMAC-SHA256</td>
<td><code>5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843</code></td>
</tr>
</tbody>
</table></div><p>The final value matches RFC 4231. The inner hash is SHA-256 over the 64-byte ipad block followed by the data; the outer hash is SHA-256 over the opad block followed by the 32-byte inner hash. If your result is wrong and your inner hash is right, you are probably hashing the inner result as hex text instead of bytes.</p>
<p>RFC 4231 test case 1 is a quick second check: key <code>0b</code> repeated 20 times, data <code>Hi There</code>, HMAC-SHA256 <code>b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7</code>. If you instead feed the 40 characters <code>0b0b0b...</code> as an ASCII key, you get a tag starting <code>0dff03eeb5bca6b9</code>: the hex-vs-text key mistake, in one line.</p>
<p>In the HMAC tool, enter the key as hex (<code>4A656665</code>), choose ASCII input for the data, pick SHA-256 and compare.</p>
<h2 id="worked-example-2-aes-cmac-from-nist-sp-800-38b">Worked example 2: AES-CMAC from NIST SP 800-38B</h2>
<p>SP 800-38B gives AES-128 examples with the key <code>2B7E151628AED2A6ABF7158809CF4F3C</code>:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>L = AES(K, 0)</td>
<td><code>7DF76B0C1AB899B33E42F047B91B546F</code></td>
</tr>
<tr>
<td>K1</td>
<td><code>FBEED618357133667C85E08F7236A8DE</code></td>
</tr>
<tr>
<td>K2</td>
<td><code>F7DDAC306AE266CCF90BC11EE46D513B</code></td>
</tr>
<tr>
<td>CMAC, empty message</td>
<td><code>BB1D6929E95937287FA37D129B756746</code></td>
</tr>
<tr>
<td>CMAC, 16 bytes <code>6BC1BEE22E409F96E93D7E117393172A</code></td>
<td><code>070A16B46B4D4144F79BDD9DD04A287C</code></td>
</tr>
<tr>
<td>CMAC, 40 bytes</td>
<td><code>DFA66747DE9AE63030CA32611497C827</code></td>
</tr>
<tr>
<td>CMAC, 64 bytes</td>
<td><code>51F0BEBF7E3B9D92FC49741779363CFE</code></td>
</tr>
</tbody>
</table></div><p>All match the published examples. The 16-byte case is easy to check by hand: the message is one complete block, so CMAC = AES(K, M XOR K1). The empty message is padded to <code>80 00...00</code> and XORed with K2. The 40-byte message (two and a half blocks) uses K2; the 64-byte message (four full blocks) uses K1.</p>
<p>The CMAC tool shows K1 and K2 alongside the tag, so a mismatch in subkey derivation shows up before you compare tags.</p>
<p>For TDES-CMAC, SP 800-38B's three-key example (key <code>8AA83BF8CBDA10620BC1BF19FBB6CD58BC313D4A371CA8B5</code>) gives <code>B7A688E122FFAF95</code> for the empty message and <code>8E8F293136283797</code> for <code>6BC1BEE22E409F96</code>. Our script reproduces both.</p>
<h2 id="when-to-use-which">When to use which</h2>
<p>Use <strong>HMAC-SHA256</strong> when:</p>
<ul>
<li>Your API or specification requires it</li>
<li>You integrate with web-native systems where HMAC is the default</li>
<li>The key is not an AES key managed in an HSM hierarchy</li>
</ul>
<p>Use <strong>CMAC-AES</strong> when:</p>
<ul>
<li>Your HSM or gateway profile standardizes on AES and names CMAC</li>
<li>You protect AES key blocks or work inside AES DUKPT</li>
<li>Your partner provides AES keys and CMAC vectors</li>
</ul>
<p>If the specification is silent, ask for a reference implementation or official vectors rather than choosing on taste.</p>
<h2 id="side-by-side-comparison">Side-by-side comparison</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Dimension</th>
<th>HMAC-SHA256</th>
<th>CMAC-AES</th>
</tr>
</thead>
<tbody>
<tr>
<td>Core primitive</td>
<td>SHA-256</td>
<td>AES block cipher</td>
</tr>
<tr>
<td>Key</td>
<td>Any length (hashed if over 64 bytes)</td>
<td>16, 24 or 32 bytes</td>
</tr>
<tr>
<td>Full tag</td>
<td>32 bytes</td>
<td>16 bytes</td>
</tr>
<tr>
<td>Common truncation</td>
<td>16 bytes or less, per spec</td>
<td>8 or 4 bytes, per spec</td>
</tr>
<tr>
<td>Typical pitfall</td>
<td>Text vs hex key, JSON byte changes</td>
<td>Wrong subkey on last block, confusion with retail MAC</td>
</tr>
<tr>
<td>Good fit</td>
<td>APIs, webhooks, modern batch specs</td>
<td>AES key blocks, AES DUKPT, AES-first stacks</td>
</tr>
</tbody>
</table></div><h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Text key vs hex key.</strong> <code>Jefe</code> and <code>4A656665</code> are the same key; <code>4A656665</code> typed as eight ASCII characters is not.</li>
<li><strong>Hashing hex text.</strong> HMAC and CMAC work on bytes. Passing a hex string as the message doubles its length and changes everything.</li>
<li><strong>Using K1 where K2 belongs.</strong> A message whose length is a multiple of the block size takes K1 and no padding; everything else (including the empty message) takes padding and K2.</li>
<li><strong>Treating CMAC as the retail MAC.</strong> ISO 9797-1 Algorithm 3 has no subkeys and a different final step. Vectors do not transfer.</li>
<li><strong>Truncating from the right.</strong> Both families keep the leftmost bytes when a tag is shortened.</li>
<li><strong>Non-constant-time comparison.</strong> Compare received tags with a constant-time function in production code.</li>
</ul>
<h2 id="logging-that-makes-mismatches-cheap">Logging that makes mismatches cheap</h2>
<p>Log inputs, not just tags:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>log_hex(&quot;message&quot;, message_bytes)
log_hex(&quot;key_kcv&quot;, kcv_or_key_id)
log_hex(&quot;tag_full&quot;, tag_full)
log_hex(&quot;tag_wire&quot;, tag_truncated)
</code></pre></figure>
<p>When a mismatch appears, diff the message bytes first. It is usually an extra space in JSON, a header included on one side, or a line-ending change.</p>
<h2 id="migrating-from-retail-mac">Migrating from retail MAC</h2>
<p>If you are moving from ISO 9797 retail MAC to HMAC or CMAC, run dual verification in staging for a full cycle, keep the old and new vectors in separate suites, and treat any library upgrade as a contract change until the vectors pass again.</p>
<h2 id="faq">FAQ</h2>
<h3 id="is-cmac-the-same-as-cbc-mac">Is CMAC the same as CBC-MAC?</h3>
<p>No. Plain CBC-MAC is only secure for fixed-length messages. CMAC adds the K1/K2 subkey step on the last block, which makes it safe for variable-length messages. For one full block, CMAC is AES(K, M XOR K1), not AES(K, M).</p>
<h3 id="can-i-truncate-an-hmac-sha256-tag">Can I truncate an HMAC-SHA256 tag?</h3>
<p>Yes, if the protocol says so. RFC 4231 includes a test case truncated to 128 bits, and many APIs carry 16 or fewer bytes. Keep the leftmost bytes and make sure both sides use the same length.</p>
<h3 id="why-does-my-aes-cmac-differ-from-the-nist-example-only-for-some-lengths">Why does my AES-CMAC differ from the NIST example only for some lengths?</h3>
<p>Your last-block handling is wrong. If it fails only for lengths that are multiples of 16 (including 16 itself), check that you are not padding full blocks. If it fails only for other lengths, check the <code>80</code> padding and the use of K2.</p>
<h3 id="what-kcv-goes-with-a-cmac-key">What KCV goes with a CMAC key?</h3>
<p>For AES keys, many systems now use the CMAC of a zero block as the KCV; older ones encrypt a zero block. For the SP 800-38B key above those are <code>7AD386...</code> and <code>7DF76B...</code> respectively. State the method next to the value.</p>
<h2 id="conclusion">Conclusion</h2>
<p>HMAC-SHA256 and CMAC-AES are both modern, and they are not substitutes. Pin the specification, run the RFC 4231 and SP 800-38B vectors first, log exact bytes and truncate exactly. <strong>Download ISO8583Studio</strong> from <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/cmac">CMAC</a> and <a href="/tools/app/hmac">HMAC</a> calculators in your browser, and ship authentication tags with evidence.</p>
`;var n=[{id:`hmac-sha256-keyed-hashing-done-carefully`,text:`HMAC-SHA256: keyed hashing done carefully`},{id:`cmac-aes-a-block-cipher-mac-for-aes-stacks`,text:`CMAC-AES: a block-cipher MAC for AES stacks`},{id:`worked-example-1-hmac-sha256-from-rfc-4231`,text:`Worked example 1: HMAC-SHA256 from RFC 4231`},{id:`worked-example-2-aes-cmac-from-nist-sp-800-38b`,text:`Worked example 2: AES-CMAC from NIST SP 800-38B`},{id:`when-to-use-which`,text:`When to use which`},{id:`side-by-side-comparison`,text:`Side-by-side comparison`},{id:`common-mistakes`,text:`Common mistakes`},{id:`logging-that-makes-mismatches-cheap`,text:`Logging that makes mismatches cheap`},{id:`migrating-from-retail-mac`,text:`Migrating from retail MAC`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var o=[{id:`hmac`,label:`HMAC MAC Calculator`,blurb:`HMAC with MD5, SHA-1 and SHA-2 over ASCII or hex data, keys in hex.`,href:`/tools/app/hmac`},{id:`cmac`,label:`CMAC MAC Calculator`,blurb:`AES and TDES CMAC per NIST SP 800-38B, with the derived subkeys shown.`,href:`/tools/app/cmac`}];export{e as html,t as tail,n as toc,o as tools};