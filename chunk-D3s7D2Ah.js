var t=`<p>You have the PIN encryption key, the terminal is online, and the host still returns &quot;PIN verification failed&quot;. Before you open a severity-1 call, the quickest check is often a <strong>PIN block calculator</strong>: a deterministic way to prove whether your terminal, gateway and HSM agree on exactly the same plaintext layout, PAN and key.</p>
<p>This guide shows how to use a calculator to <strong>generate reproducible test vectors</strong>, <strong>validate</strong> blocks from third parties and <strong>move from triple-DES formats to AES format 4</strong>. Every value below was computed with a script, so you can paste the inputs into any tool and expect the same outputs. <strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux. Its <a href="/tools/app/pin-block-calculator">PIN block calculator</a> and <a href="/tools/app/pin-block-aes">AES PIN block tool</a> also run in the browser.</p>
<h2 id="what-a-pin-block-calculator-does">What a PIN block calculator does</h2>
<p>A PIN block is the PIN packed into a fixed-size field, optionally combined with the PAN, then encrypted. A calculator takes:</p>
<ul>
<li>the <strong>PIN</strong> (4 to 12 digits)</li>
<li>the <strong>ISO 9564 format</strong>: 0, 1, 2, 3 or 4</li>
<li>the <strong>PAN</strong>, for the formats that bind to it (0, 3 and 4)</li>
<li>for the encrypted block, the <strong>key</strong> and algorithm (TDES for formats 0 to 3, AES for format 4)</li>
</ul>
<p>and returns the <strong>clear PIN block</strong> and, if you supply a key, the <strong>encrypted block</strong> that goes into field 52 or an HSM command. A calculator that hides the intermediate fields is of limited use for debugging. You want to see the PIN field, the PAN field and the XOR.</p>
`;var e=`<h2 id="the-iso-9564-formats-in-one-table">The ISO 9564 formats in one table</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Format</th>
<th>Size</th>
<th>PIN field</th>
<th>PAN bound?</th>
<th>Fill</th>
</tr>
</thead>
<tbody>
<tr>
<td>0 (ANSI X9.8, VISA-1)</td>
<td>8 bytes</td>
<td><code>0</code> \u2016 length \u2016 PIN \u2016 <code>F</code> fill</td>
<td>Yes, rightmost 12 digits excluding check digit</td>
<td><code>F</code></td>
</tr>
<tr>
<td>1</td>
<td>8 bytes</td>
<td><code>1</code> \u2016 length \u2016 PIN \u2016 fill</td>
<td>No</td>
<td>Random 0\u2013F (or a transaction field)</td>
</tr>
<tr>
<td>2</td>
<td>8 bytes</td>
<td><code>2</code> \u2016 length \u2016 PIN \u2016 <code>F</code> fill</td>
<td>No</td>
<td><code>F</code>, used only between chip and terminal for offline PIN</td>
</tr>
<tr>
<td>3</td>
<td>8 bytes</td>
<td><code>3</code> \u2016 length \u2016 PIN \u2016 fill</td>
<td>Yes, as format 0</td>
<td>Random A\u2013F</td>
</tr>
<tr>
<td>4</td>
<td>16 bytes</td>
<td><code>4</code> \u2016 length \u2016 PIN \u2016 <code>A</code> fill \u2016 8 random bytes</td>
<td>Yes, full PAN in a separate field</td>
<td><code>A</code>, then random</td>
</tr>
</tbody>
</table></div><h2 id="worked-example-1-iso-format-0-under-a-tdes-key">Worked example 1: ISO format 0 under a TDES key</h2>
<p>Inputs (test values only):</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Input</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>PIN</td>
<td><code>1234</code></td>
</tr>
<tr>
<td>PAN</td>
<td><code>4111111111111111</code></td>
</tr>
<tr>
<td>ZPK (double-length TDES)</td>
<td><code>0123456789ABCDEFFEDCBA9876543210</code></td>
</tr>
<tr>
<td>ZPK KCV</td>
<td><code>08D7B4</code></td>
</tr>
</tbody>
</table></div><p><strong>Build the PIN field.</strong> Control nibble <code>0</code>, length <code>4</code>, the PIN, then <code>F</code> to 16 nibbles:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PIN field   0 4 1234 FFFFFFFFFF   =  041234FFFFFFFFFF
</code></pre></figure>
<p><strong>Build the PAN field.</strong> Drop the check digit (the last <code>1</code>), take the rightmost 12 of what remains, prefix four zeros:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PAN without check digit   411111111111111
rightmost 12              111111111111
PAN field                 0000111111111111
</code></pre></figure>
<p><strong>XOR and encrypt.</strong></p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PIN field        041234FFFFFFFFFF
PAN field        0000111111111111
clear PIN block  041225EEEEEEEEEE
3DES(ZPK)        2A3D408A1977DDE9
</code></pre></figure>
<p><code>2A3D408A1977DDE9</code> is what the terminal sends. To verify a partner's block, decrypt it under the same ZPK, XOR with the PAN field and check that you get back <code>04 1234 FFFFFFFFFF</code>.</p>
<p>Two more cases under the same key, useful as regression fixtures:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PIN 1234,   PAN 4123456789012345  -&gt;  clear 041200A9876FEDCB  enc DDDED427C7FC1DC9
PIN 123456, PAN 4111111111111111  -&gt;  clear 06122547EEEEEEEE  enc AE5F5FAADA187925
</code></pre></figure>
<h3 id="what-a-wrong-pan-looks-like">What a wrong PAN looks like</h3>
<p>Decrypting <code>2A3D408A1977DDE9</code> correctly but XORing with a different PAN does not produce garbage. It produces a PIN field with the right length and PIN but corrupted fill, which is a very recognisable signature:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>correct PAN 4111111111111111   -&gt;  041234FFFFFFFFFF   valid
PAN 4111111111111234           -&gt;  041234FFFFFFFFCD   fill broken: PAN mismatch
PAN 5111111111111111           -&gt;  041234FFFFFFFFFF   valid: same 12 digits used
</code></pre></figure>
<p>The last line matters: format 0 only uses 12 PAN digits, so two PANs that share them produce the same block. A decrypt under the wrong key, by contrast, gives random-looking output (<code>C956337C05428FA4</code> here) with an impossible control nibble.</p>
<h2 id="formats-1-and-3-random-fill">Formats 1 and 3: random fill</h2>
<p>Formats 1 and 3 add random fill, so the same PIN gives a different block on every transaction. With the fill fixed for testing:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>ISO 1, PIN 1234, fill A5C3F0E1B2                 -&gt;  141234A5C3F0E1B2
ISO 3, PIN 1234, fill DBAFCEBDAC, PAN as above   -&gt;  PIN field 341234DBAFCEBDAC
                                                     clear     341225CABEDFACBD
                                                     3DES(ZPK) 95297C48FBDB9660
</code></pre></figure>
<p>When you build regression tests for formats 1, 3 or 4, either fix the random source in the test or compare the decrypted PIN rather than the ciphertext.</p>
<h2 id="worked-example-2-aes-pin-block-iso-format-4">Worked example 2: AES PIN block, ISO format 4</h2>
<p>Format 4 is not format 0 with a longer key. It has a 16-byte PIN field, a separate 16-byte PAN field that holds the full PAN, and two AES encryptions:</p>
<ol>
<li>PIN field = <code>4</code> \u2016 length \u2016 PIN \u2016 <code>A</code> fill to 16 nibbles \u2016 8 random bytes</li>
<li>PAN field = (PAN length \u2212 12) \u2016 PAN \u2016 <code>0</code> fill to 32 nibbles</li>
<li>Block = AES(K, AES(K, PIN field) XOR PAN field)</li>
</ol>
<p>Inputs:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Input</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>PIN</td>
<td><code>1234</code></td>
</tr>
<tr>
<td>PAN</td>
<td><code>4111111111111111</code></td>
</tr>
<tr>
<td>AES-128 key</td>
<td><code>000102030405060708090A0B0C0D0E0F</code></td>
</tr>
<tr>
<td>Random fill (fixed for the test)</td>
<td><code>0123456789ABCDEF</code></td>
</tr>
</tbody>
</table></div><figure class="code-block"><figcaption>text</figcaption><pre><code>PIN field              441234AAAAAAAAAA 0123456789ABCDEF
PAN field              4 4111111111111111 000000000000000
AES(K, PIN field)      F112E3EDB5FB6524AAC8525F020748A2
XOR PAN field          B503F2FCA4EA7435BAC8525F020748A2
AES(K, ...)            70487881E82D3F1EF3A87678147EDAA7
</code></pre></figure>
<p><code>70487881E82D3F1EF3A87678147EDAA7</code> is the format 4 block. Decrypting, XORing with the PAN field and decrypting again returns the PIN field above. With a different random fill (<code>FEDCBA9876543210</code>) the same PIN and PAN give <code>FFDD24343C1AB864C277834175388915</code>, which is why you compare PINs, not blocks.</p>
<h3 id="what-changes-when-you-migrate-to-aes">What changes when you migrate to AES</h3>
<ul>
<li><strong>Field sizes.</strong> Field 52 and internal structures that assumed 8 bytes must carry 16. Older gateways often truncate silently.</li>
<li><strong>Key check values.</strong> AES KCVs are usually computed with AES-CMAC over a zero block (5 bytes) rather than by encrypting zeros. For the key above, the CMAC KCV is <code>BE7ED6AE78</code>; the older &quot;encrypt zeros&quot; method gives <code>C6A13B</code>. Agree which one each party uses before you compare.</li>
<li><strong>Key blocks.</strong> AES keys are normally exchanged in TR-31 or similar key blocks, not as bare components.</li>
<li><strong>PAN length.</strong> Format 4 encodes the PAN length, so a 19-digit PAN and its 16-digit truncation produce different blocks. Format 0 might not notice.</li>
</ul>
<h2 id="validating-pin-blocks-from-partners">Validating PIN blocks from partners</h2>
<ol>
<li><strong>Identify the format and algorithm</strong>: ISO 0, 3 or 4; TDES or AES.</li>
<li><strong>Confirm the key</strong> by comparing KCVs, not by eye.</li>
<li><strong>Decrypt</strong> in a test environment and inspect the clear block.</li>
<li><strong>Check the structure</strong>: control nibble, length between 4 and 12, PIN digits, valid fill.</li>
<li><strong>Re-encrypt</strong> from the recovered PIN with your own calculator and compare (for format 0 this must match exactly).</li>
</ol>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Including the check digit in the PAN field.</strong> Format 0 uses the 12 digits to the left of the check digit. Taking the last 12 digits of the PAN is the single most common format 0 bug.</li>
<li><strong>Wrong format selected.</strong> ISO 0 and ISO 3 differ only in the control nibble and fill. A host expecting format 0 rejects a format 3 block even though the PIN is correct.</li>
<li><strong>Digits in ISO 3 fill.</strong> Format 3 fill must be A\u2013F. Fill containing 0\u20139 makes the block ambiguous and some HSMs reject it.</li>
<li><strong>Comparing random-fill blocks byte for byte.</strong> Formats 1, 3 and 4 change every time. Compare decrypted PINs.</li>
<li><strong>Mismatched AES KCV method.</strong> Two parties with the same AES key can still report different KCVs if one uses CMAC and the other encrypts zeros.</li>
</ul>
<div class="table-wrapper"><table><thead>
<tr>
<th>Symptom</th>
<th>Likely cause</th>
</tr>
</thead>
<tbody>
<tr>
<td>Correct PIN, fill bytes corrupted</td>
<td>PAN mismatch (check digit, truncation, different card)</td>
</tr>
<tr>
<td>Control nibble not 0\u20134</td>
<td>Wrong key or block not decrypted</td>
</tr>
<tr>
<td>Length nibble wrong</td>
<td>Format mismatch or truncated field</td>
</tr>
<tr>
<td>Works in lab, fails in UAT</td>
<td>PAN formatting differs between systems</td>
</tr>
</tbody>
</table></div><h2 id="building-a-repeatable-test-pack">Building a repeatable test pack</h2>
<p>For each release, keep a CSV or JSON file with PIN, PAN, key (test only), format, fixed fill where relevant, expected clear block and expected ciphertext. The values in this article make a good first set. Store the file next to your automated tests so calculator outputs become regression fixtures, not screenshots.</p>
<h2 id="using-iso8583studio">Using ISO8583Studio</h2>
<p>The <a href="/tools/app/pin-block-calculator">PIN block calculator</a> builds and decodes clear blocks in formats 0 to 4 and shows the PIN and PAN fields. For TDES encryption of a clear block, use the <a href="/tools/app/des-calculator">DES calculator</a> with a test key. The <a href="/tools/app/pin-block-aes">AES PIN block tool</a> does the full format 4 encode and decode with an AES key. The desktop app also includes PIN translation and the <a href="/blogs/hsm-simulator-pin-operations">HSM simulator</a> for end-to-end PIN flows.</p>
<h2 id="faq">FAQ</h2>
<h3 id="why-does-iso-format-0-drop-the-pan-check-digit">Why does ISO format 0 drop the PAN check digit?</h3>
<p>The check digit is derived from the other digits, so it adds no information. The standard takes the 12 digits immediately to its left.</p>
<h3 id="can-i-tell-the-pin-from-a-clear-pin-block">Can I tell the PIN from a clear PIN block?</h3>
<p>For format 0 you need the PAN, then XOR it back out. For formats 1 and 2 the PIN is visible in the clear block. That is why clear blocks must never leave a secure environment.</p>
<h3 id="is-iso-format-4-mandatory">Is ISO format 4 mandatory?</h3>
<p>PCI PIN security requirements push AES and format 4 for new AES-based deployments. Many networks still accept format 0 under TDES during migration. Check your network's timeline.</p>
<h3 id="why-do-two-systems-give-different-format-4-blocks-for-the-same-pin">Why do two systems give different format 4 blocks for the same PIN?</h3>
<p>The 8 random bytes in the PIN field change on every encryption. Decrypt both and compare the PIN fields instead.</p>
<h2 id="conclusion">Conclusion</h2>
<p>A PIN block calculator is a contract verification tool. Build vectors with visible intermediate fields, recognise the signatures of wrong PANs and wrong keys, and treat AES migration as a field-size and KCV project as much as a cryptography one.</p>
<p><strong>Download ISO8583Studio</strong> from <a href="https://iso8583.studio">iso8583.studio</a> and verify PIN blocks with evidence instead of guesses.</p>
`;var o=[{id:`what-a-pin-block-calculator-does`,text:`What a PIN block calculator does`},{id:`the-iso-9564-formats-in-one-table`,text:`The ISO 9564 formats in one table`},{id:`worked-example-1-iso-format-0-under-a-tdes-key`,text:`Worked example 1: ISO format 0 under a TDES key`},{id:`formats-1-and-3-random-fill`,text:`Formats 1 and 3: random fill`},{id:`worked-example-2-aes-pin-block-iso-format-4`,text:`Worked example 2: AES PIN block, ISO format 4`},{id:`validating-pin-blocks-from-partners`,text:`Validating PIN blocks from partners`},{id:`common-mistakes`,text:`Common mistakes`},{id:`building-a-repeatable-test-pack`,text:`Building a repeatable test pack`},{id:`using-iso8583studio`,text:`Using ISO8583Studio`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var n=[{id:`pin-block-calculator`,label:`PIN Block Calculator`,blurb:`Build and decode clear ISO 9564 PIN blocks in formats 0 to 4 from PIN and PAN, plus the ANSI X9.8, ECI, IBM and Visa layouts.`,href:`/tools/app/pin-block-calculator`}];export{t as html,e as tail,o as toc,n as tools};