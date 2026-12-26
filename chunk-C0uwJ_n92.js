var e=`<p>PIN processing is where payment integrations get serious. A small formatting mistake becomes a systematic decline, or a silent interoperability problem between terminal, acquirer and issuer. <strong>ISO8583Studio</strong> is a free desktop application for Windows, macOS and Linux with an <a href="/simulator/hsm">HSM simulator</a> that speaks a payShield 10K-compatible host command protocol. It lets you rehearse <strong>PIN translation</strong>, <strong>PIN verification</strong> and <strong>PIN block format</strong> choices with test keys before you get time on real hardware.</p>
<p>This article explains what the HSM actually does inside a translate or verify command, with a worked example in which every value is computed, and lists the checks that find most PIN failures quickly.</p>
<h2 id="pin-block-formats-the-contract-between-devices">PIN block formats: the contract between devices</h2>
<p>A PIN block is not the PIN as ASCII. It is a structured 8- or 16-byte field agreed between terminal firmware, acquirer host and HSM. The common formats, with the two-digit codes payShield host commands use for them:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Format</th>
<th>payShield code</th>
<th>Structure</th>
<th>PAN bound?</th>
</tr>
</thead>
<tbody>
<tr>
<td>ISO 0 (ANSI X9.8)</td>
<td><code>01</code></td>
<td><code>0</code> \u2016 length \u2016 PIN \u2016 <code>F</code> fill, XOR PAN field</td>
<td>Yes</td>
</tr>
<tr>
<td>ISO 1</td>
<td><code>05</code></td>
<td><code>1</code> \u2016 length \u2016 PIN \u2016 random fill</td>
<td>No</td>
</tr>
<tr>
<td>ISO 3</td>
<td><code>47</code></td>
<td><code>3</code> \u2016 length \u2016 PIN \u2016 random A\u2013F fill, XOR PAN field</td>
<td>Yes</td>
</tr>
<tr>
<td>ISO 4 (AES)</td>
<td><code>48</code></td>
<td>16-byte PIN field and PAN field, two AES encryptions</td>
<td>Yes</td>
</tr>
</tbody>
</table></div><p>The PAN field for formats 0 and 3 is four zeros followed by the 12 PAN digits to the left of the check digit. In HSM commands this is the 12-digit <strong>account number</strong> field. If your POS simulator and your HSM call build that field from different PAN digits, verification fails on every transaction for that card. The <a href="/blogs/pin-block-calculator-guide">PIN block calculator guide</a> walks through the formats in detail.</p>
`;var t=`<h2 id="pin-translation-moving-between-key-domains">PIN translation: moving between key domains</h2>
<p><strong>Translation</strong> re-encrypts a PIN block from one key to another without exposing the clear PIN outside the HSM. The typical acquirer case: the terminal encrypts under its <strong>TPK</strong> (terminal PIN key), and the acquirer must forward the block to the network under a <strong>ZPK</strong> (zone PIN key) it shares with that network. On a payShield this is the <a href="/reference/payshield-commands/ca">CA command</a> (TPK to ZPK).</p>
<p>Inside the HSM, CA does four things:</p>
<ol>
<li>Decrypts the TPK and ZPK from their LMK-encrypted form.</li>
<li>Decrypts the source PIN block under the TPK.</li>
<li>Checks the structure (control nibble, length, fill) against the source format and the account number, and reformats if the destination format differs.</li>
<li>Encrypts the result under the ZPK and returns it with the PIN length.</li>
</ol>
<h3 id="worked-example-ca-translation-step-by-step">Worked example: CA translation, step by step</h3>
<p>Test keys and data only:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Input</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>TPK (clear, test)</td>
<td><code>0123456789ABCDEFFEDCBA9876543210</code>, KCV <code>08D7B4</code></td>
</tr>
<tr>
<td>ZPK (clear, test)</td>
<td><code>89ABCDEF0123456776543210FEDCBA98</code>, KCV <code>EB7A8D</code></td>
</tr>
<tr>
<td>PIN</td>
<td><code>1234</code></td>
</tr>
<tr>
<td>PAN</td>
<td><code>4111111111111111</code></td>
</tr>
<tr>
<td>Account number field (12N)</td>
<td><code>111111111111</code></td>
</tr>
<tr>
<td>Source format</td>
<td><code>01</code> (ISO 0)</td>
</tr>
<tr>
<td>Destination format</td>
<td><code>01</code> (ISO 0)</td>
</tr>
</tbody>
</table></div><p>The terminal sends this block in field 52:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PIN field         041234FFFFFFFFFF
PAN field         0000111111111111
clear block       041225EEEEEEEEEE
3DES(TPK)         2A3D408A1977DDE9     &lt;- source PIN block
</code></pre></figure>
<p>The HSM processes CA:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>decrypt under TPK      041225EEEEEEEEEE
XOR PAN field          041234FFFFFFFFFF   control 0, length 4, fill all F: valid
re-encrypt under ZPK   58B583E21EEB26B5   &lt;- destination PIN block
</code></pre></figure>
<p>The response carries <code>CB</code>, error code <code>00</code>, PIN length <code>04</code>, the destination block <code>58B583E21EEB26B5</code> and the destination format code. If the destination format were <code>47</code> (ISO 3), the HSM would rebuild the PIN field with random A\u2013F fill first. With the fill fixed at <code>DBAFCEBDAC</code> for the test, the clear ISO 3 block is <code>341225CABEDFACBD</code> and the result under the ZPK is <code>280DABCEF2C62CEC</code>.</p>
<p>In the actual command the TPK and ZPK travel encrypted under the HSM's LMK, not in the clear. The clear values above are what the HSM works with internally, shown so you can check each step with a <a href="/tools/app/des-calculator">DES calculator</a> and the <a href="/tools/app/pin-block-calculator">PIN block calculator</a>.</p>
<h3 id="what-a-wrong-key-looks-like">What a wrong key looks like</h3>
<p>If the TPK in the command does not match the key the terminal used (here, the same key with its halves swapped), the HSM decrypts to:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>decrypt under wrong TPK   C956226D14539EB5
XOR PAN field             C956337C05428FA4   control nibble C: not a valid format
</code></pre></figure>
<p>A real payShield rejects this with a PIN block error rather than translating garbage. The KCV of each key is the fastest way to rule this out before you look at anything else.</p>
<p>The simulator also implements the related translation commands: JC (TPK to LMK), JE (ZPK to LMK), JG (LMK to ZPK), and CI and G0 for blocks encrypted under DUKPT keys.</p>
<h2 id="pin-verification-comparing-without-revealing">PIN verification: comparing without revealing</h2>
<p><strong>Verification</strong> answers one question: does the PIN in this block match what the issuer expects? The HSM returns only yes or no. Common methods and the payShield commands the simulator implements for them:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Method</th>
<th>Command</th>
<th>What the issuer stores</th>
</tr>
</thead>
<tbody>
<tr>
<td>IBM 3624 offset</td>
<td>DA (verify terminal PIN), DE (generate offset), EE (derive PIN)</td>
<td>4\u201312 digit offset</td>
</tr>
<tr>
<td>Visa PVV</td>
<td>DC (verify terminal PIN), DG (generate PVV)</td>
<td>4-digit PVV</td>
</tr>
<tr>
<td>Comparison</td>
<td>BC (verify terminal PIN against a stored LMK-encrypted PIN)</td>
<td>PIN under LMK</td>
</tr>
</tbody>
</table></div><p>For an IBM offset verify, the HSM decrypts the PIN block, recomputes the natural PIN from the PVK, validation data and decimalisation table, adds the stored offset and compares. With the test PVK <code>0123456789ABCDEFFEDCBA9876543210</code>, PAN <code>4123456789012345</code> and the standard table, the natural PIN is <code>3004</code>, so a customer PIN of <code>1234</code> is stored as offset <code>8230</code>. The <a href="/blogs/pin-offset-ibm3624-method">IBM 3624 offset guide</a> shows that calculation step by step.</p>
<p>When verification fails, compare inputs in this order: <strong>PAN / account number</strong>, <strong>PIN block format</strong>, <strong>PIN key KCV</strong>, <strong>PVK KCV</strong>, <strong>decimalisation table and validation data</strong>, <strong>stored offset or PVV</strong>.</p>
<h2 id="hsm-context-commands-enforce-policy">HSM context: commands enforce policy</h2>
<p>PayShield-style HSMs enforce key usage. A key encrypted for MAC use is rejected by a PIN command, and an LMK mismatch returns a hard error code. Treat error codes as structured API errors and map them to readable messages in your middleware logs, without logging secrets.</p>
<p>Two scope notes for the ISO8583Studio simulator. Its LMK handling is a test model, so LMK-encrypted values do not match a real payShield's. Keys you encrypt in the simulator are only for use with the simulator. And it answers KQ (ARQC verification and ARPC generation) for the Visa and Mastercard session key schemes but not KW, so for an ARQC built on the EMV common session key use the <a href="/blogs/emv-cryptogram-validation">EMV cryptogram tools</a>.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Account number built from the wrong digits.</strong> The 12-digit field excludes the check digit. Taking the last 12 digits of the PAN breaks every format 0 and 3 translation and verify.</li>
<li><strong>Wrong format code.</strong> Sending <code>01</code> for a block the terminal built as ISO 3 makes the HSM reject a correctly encrypted PIN. Confirm the terminal's format from its configuration, not from a guess.</li>
<li><strong>TPK and ZPK swapped in the command.</strong> The block decrypts to garbage and the HSM returns a PIN block error. Check field order against the command definition.</li>
<li><strong>Comparing translated blocks byte for byte.</strong> Translation to ISO 1 or ISO 3 adds random fill, so the output changes every time. Compare by verifying, not by ciphertext.</li>
<li><strong>Logging PIN blocks to debug.</strong> Log KCVs, key identifiers, format codes and error codes instead. A useful log line answers &quot;what failed?&quot; without secrets.</li>
</ul>
<h2 id="safe-testing-practices">Safe testing practices</h2>
<ul>
<li>Use synthetic PINs and test PANs only.</li>
<li>Never log full PIN blocks or clear PINs. Redact aggressively.</li>
<li>Keep PCI DSS and PCI PIN scope in mind. A simulator reduces risk but does not remove governance.</li>
</ul>
<h2 id="end-to-end-pin-test-matrix">End-to-end PIN test matrix</h2>
<p>Keep a small table with columns for PAN, PIN length, source and destination format, TPK and ZPK KCVs, and expected result. Run at least:</p>
<ul>
<li>Happy-path translation, TPK to ZPK</li>
<li>Wrong ZPK (must fail deterministically)</li>
<li>Format mismatch (ISO 0 block sent as ISO 3)</li>
<li>Minimum and maximum PIN lengths your terminals allow</li>
<li>Verify with correct and incorrect offsets or PVVs</li>
</ul>
<p>The <a href="/end-to-end">end-to-end walkthrough</a> shows where the CA step sits in a full card-to-issuer transaction.</p>
<h2 id="faq">FAQ</h2>
<h3 id="what-is-the-difference-between-a-tpk-and-a-zpk">What is the difference between a TPK and a ZPK?</h3>
<p>Both are PIN encryption keys. A TPK is shared between one terminal and the acquirer. A ZPK is shared between two hosts, such as an acquirer and a network. Translation moves a PIN block from the first to the second.</p>
<h3 id="does-pin-translation-expose-the-pin">Does PIN translation expose the PIN?</h3>
<p>Not outside the HSM. The PIN is in the clear only inside the HSM's secure boundary for the time it takes to reformat and re-encrypt it.</p>
<h3 id="why-does-ca-need-the-account-number">Why does CA need the account number?</h3>
<p>Formats 0 and 3 XOR the PIN field with PAN digits. Without the account number the HSM cannot check the source block or build a PAN-bound destination block.</p>
<h3 id="can-the-simulator-replace-a-real-hsm">Can the simulator replace a real HSM?</h3>
<p>No. It is a development and test tool for command sequencing, field layouts and error handling. Production PIN processing needs a certified HSM.</p>
<h2 id="conclusion">Conclusion</h2>
<p>PIN translation, verification and PIN block formats are fiddly, which also makes them deterministic once the specifications line up. Work through the clear-key math once, compare KCVs before anything else, and keep a regression matrix of failure cases.</p>
<p><strong>Download ISO8583Studio</strong> for free at <a href="https://iso8583.studio">iso8583.studio</a> and rehearse PIN paths with the same rigour you apply to authorization response codes.</p>
`;var n=[{id:`pin-block-formats-the-contract-between-devices`,text:`PIN block formats: the contract between devices`},{id:`pin-translation-moving-between-key-domains`,text:`PIN translation: moving between key domains`},{id:`pin-verification-comparing-without-revealing`,text:`PIN verification: comparing without revealing`},{id:`hsm-context-commands-enforce-policy`,text:`HSM context: commands enforce policy`},{id:`common-mistakes`,text:`Common mistakes`},{id:`safe-testing-practices`,text:`Safe testing practices`},{id:`end-to-end-pin-test-matrix`,text:`End-to-end PIN test matrix`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var o=[{id:`/simulator/hsm`,label:`HSM Simulator`,blurb:`A Thales payShield 10K emulator: send host commands over TCP and read the decoded request and response.`,href:`/simulator/hsm`},{id:`pin-block-calculator`,label:`PIN Block Calculator`,blurb:`Build and decode clear ISO 9564 PIN blocks in formats 0 to 4 from PIN and PAN, plus the ANSI X9.8, ECI, IBM and Visa layouts.`,href:`/tools/app/pin-block-calculator`}];export{e as html,t as tail,n as toc,o as tools};