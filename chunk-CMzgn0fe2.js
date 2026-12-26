var t=`<p>Dynamic Data Authentication (DDA) is one of the cornerstones of chip-card security in EMV. Unlike static authentication, DDA proves that the card's chip holds a private key and can sign fresh data supplied by the terminal, so a copy of the card's static data cannot pass a terminal that performs DDA. For engineers building terminals, kernels, certification test suites or issuer data preparation, understanding DDA end to end, at byte level, saves a lot of time.</p>
<p>This guide covers what DDA protects, the three-level key chain, the exact layout of the ICC certificate and the signed dynamic data, and a complete worked example in which every hash is computed. <strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux, and its <a href="/tools/app/dda-verification">DDA verification tool</a> also runs in the browser.</p>
<h2 id="what-dda-solves">What DDA solves</h2>
<p><a href="/blogs/emv-sda-verification-guide">Static Data Authentication</a> proves that the card's static records were signed by the issuer, but the signature never changes, so a perfect copy passes. DDA adds a third key pair that belongs to the card itself. The terminal sends an unpredictable number, the card signs it with its private key, and the terminal verifies the signature with the card's public key. A cloned card without the private key cannot produce that signature.</p>
<p>CDA (combined DDA/application cryptogram generation) uses the same keys and certificates but has the card sign the application cryptogram inside the GENERATE AC response. Everything below about certificates applies to CDA too. Only the signed data differs.</p>
`;var e=`<h2 id="the-key-chain-and-data-objects">The key chain and data objects</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Level</th>
<th>Key</th>
<th>Certified by</th>
<th>Card tags</th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td>CA (payment system)</td>
<td>Itself; the terminal holds it as a CAPK</td>
<td>Index in 8F</td>
</tr>
<tr>
<td>2</td>
<td>Issuer</td>
<td>CA private key</td>
<td>90, 92, 9F32</td>
</tr>
<tr>
<td>3</td>
<td>ICC (the card)</td>
<td>Issuer private key</td>
<td>9F46, 9F48, 9F47</td>
</tr>
</tbody>
</table></div><p>The signed dynamic application data (SDAD) comes back in tag 9F4B, in the response to INTERNAL AUTHENTICATE. The data the terminal sends in that command is defined by the card's DDOL (tag 9F49), or the terminal's default DDOL, which is normally just the unpredictable number: <code>9F37 04</code>.</p>
<p>The AIP (tag 82) must have byte 1 bit 6 (<code>20</code>) set for DDA support.</p>
<h2 id="verification-steps">Verification steps</h2>
<ol>
<li><strong>Recover the issuer public key</strong> from tag 90 with the CA public key, exactly as for SDA, and check its hash, issuer identifier and expiry.</li>
<li><strong>Recover the ICC certificate.</strong> Raise tag 9F46 to the issuer exponent modulo the issuer modulus. The result must start <code>6A 04</code> and end <code>BC</code>.</li>
<li><strong>Check the ICC certificate hash.</strong> SHA-1 over the format byte through the ICC key part, then the ICC remainder (9F48), the ICC exponent (9F47) and the <strong>static data to be authenticated</strong>, must match the hash in the certificate. The PAN in the certificate must match tag 5A, and the expiry must be in the future.</li>
<li><strong>Rebuild the ICC public key</strong> from the key part and the remainder.</li>
<li><strong>Send INTERNAL AUTHENTICATE</strong> with the DDOL data and receive the SDAD.</li>
<li><strong>Recover the SDAD</strong> with the ICC public key. It must start <code>6A 05</code> and end <code>BC</code>.</li>
<li><strong>Check the SDAD hash.</strong> SHA-1 over the format byte through the padding, followed by the DDOL data the terminal sent, must match the hash in the SDAD.</li>
</ol>
<p>Note that the static data is checked inside the ICC certificate in step 3. A DDA card does not need tag 93.</p>
<p>EMV uses raw RSA with message recovery: the terminal raises the signature to the public exponent and reads the recovered block directly. There is no PKCS#1 v1.5 padding. Verifying an EMV signature with a PKCS#1 library always fails.</p>
<h2 id="worked-example-with-self-generated-test-keys">Worked example with self-generated test keys</h2>
<p>To show real numbers, this example uses <strong>RSA keys generated for this article</strong> from a fixed seed, not scheme keys: a 1536-bit CA key, a 1280-bit issuer key and a 1024-bit ICC key, all with exponent 3. The script builds every certificate the way EMV Book 2 lays it out, then verifies it. Long values are shortened; the script prints them in full. The issuer certificate step is identical to the <a href="/blogs/emv-sda-verification-guide">SDA example</a>, so it is not repeated here.</p>
<h3 id="static-data-for-this-card">Static data for this card</h3>
<p>The same record as in the SDA example (PAN <code>4111111111111111</code>, expiry 2028-12-31, CVM list, 9F4A = <code>82</code>), contents only, followed by the AIP. This time the AIP is <code>3C00</code>: DDA supported, cardholder verification, terminal risk management and issuer authentication.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>5A0841111111111111115F24032812315F25032301015F280208409F0702FF00
8E0C000000000000000042031E039F4A0182 3C00          (52 bytes)
</code></pre></figure>
<h3 id="step-2-4-the-icc-public-key-certificate">Step 2\u20134: the ICC public key certificate</h3>
<figure class="code-block"><figcaption>text</figcaption><pre><code>tag 9F46 (160 bytes)  0092D5523088CE9D291743A1 ... 943B246FA6CCB048
recovered             6A 04 4111111111111111FFFF 1230 000002 01 01 80 01 &lt;ICC key part, 118 bytes&gt; &lt;hash&gt; BC
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Value</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>Format</td>
<td><code>04</code></td>
<td>ICC public key certificate</td>
</tr>
<tr>
<td>Application PAN</td>
<td><code>4111111111111111FFFF</code></td>
<td>PAN padded with F to 10 bytes</td>
</tr>
<tr>
<td>Expiry</td>
<td><code>1230</code></td>
<td>December 2030</td>
</tr>
<tr>
<td>Serial number</td>
<td><code>000002</code></td>
<td></td>
</tr>
<tr>
<td>Hash / key algorithm</td>
<td><code>01</code> / <code>01</code></td>
<td>SHA-1 / RSA</td>
</tr>
<tr>
<td>ICC key length</td>
<td><code>80</code></td>
<td>128 bytes</td>
</tr>
<tr>
<td>Exponent length</td>
<td><code>01</code></td>
<td>exponent <code>03</code> in 9F47</td>
</tr>
</tbody>
</table></div><p>The ICC key is 128 bytes, but only 160 \u2212 42 = 118 bytes fit, so tag 9F48 carries the remaining 10.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>SHA-1(04 ... ICC key part || 9F48 || 9F47 || static data)
hash in certificate   FE834E3DFA38FDFA8911407C2EB28C5A6324392B
hash computed         FE834E3DFA38FDFA8911407C2EB28C5A6324392B   match
</code></pre></figure>
<h3 id="step-5-7-internal-authenticate-and-the-sdad">Step 5\u20137: INTERNAL AUTHENTICATE and the SDAD</h3>
<p>The terminal sends <code>00 88 00 00 04 1A2B3C4D 00</code>: INTERNAL AUTHENTICATE with the 4-byte unpredictable number from the default DDOL. The card returns the SDAD in tag 9F4B:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>tag 9F4B (128 bytes)  9C9E23BC114FF72B1E99EC12 ... 8B554E76FC312FC7
recovered             6A 05 01 09 08 A3F01C2D5E6B7788 BBBB...BB (94 bytes) &lt;hash&gt; BC
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Value</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>Format</td>
<td><code>05</code></td>
<td>Signed dynamic application data</td>
</tr>
<tr>
<td>Hash algorithm</td>
<td><code>01</code></td>
<td>SHA-1</td>
</tr>
<tr>
<td>LDD</td>
<td><code>09</code></td>
<td>Length of ICC dynamic data</td>
</tr>
<tr>
<td>ICC dynamic data</td>
<td><code>08 A3F01C2D5E6B7788</code></td>
<td>Length 8, then the ICC dynamic number</td>
</tr>
<tr>
<td>Padding</td>
<td><code>BB</code> \xD7 94</td>
<td>Fills the block to the ICC key length</td>
</tr>
</tbody>
</table></div><p>The ICC dynamic number is a value the card generates per transaction. After a successful DDA the terminal stores it in tag 9F4C.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>SHA-1(05 01 09 08A3F01C2D5E6B7788 BB..BB || 1A2B3C4D)
hash in SDAD     872188CE73A6BE5062ACAE4F5E366ACB4E648439
hash computed    872188CE73A6BE5062ACAE4F5E366ACB4E648439   match: DDA successful
</code></pre></figure>
<h3 id="the-replay-test">The replay test</h3>
<p>Suppose an attacker recorded this SDAD and replays it in a new transaction where the terminal sends a different unpredictable number. With UN <code>00000000</code>:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>hash computed    F8331F1AA9EE4CB5EF926251AF4100FB3CD17E26   mismatch: DDA failed
</code></pre></figure>
<p>This is the property SDA lacks. The signature only verifies for the UN it was made for, and only a chip holding the ICC private key can make a new one.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Using PKCS#1 verification.</strong> EMV signatures use message recovery without PKCS#1 padding. Recover the block with the public exponent and parse it yourself.</li>
<li><strong>Wrong DDOL data.</strong> The hash covers the exact bytes sent in INTERNAL AUTHENTICATE. If the card has its own DDOL (9F49), use that, not the terminal default. A UN logged after it was regenerated produces a mismatch.</li>
<li><strong>Leaving the static data out of the ICC certificate hash.</strong> For DDA the static records and AIP are covered by the ICC certificate hash, not by a separate SSAD.</li>
<li><strong>Forgetting 9F48.</strong> If the ICC key does not fit in 9F46, the remainder must be appended both to the key and to the hash input.</li>
<li><strong>PAN mismatch.</strong> The PAN in the ICC certificate must match tag 5A, after removing the F padding. Personalisation mix-ups show up here.</li>
<li><strong>Mixing contact and contactless rules.</strong> Contactless kernels mostly use CDA or fast DDA (fDDA for Visa) with different signed data. Check the kernel specification for the interface you are testing.</li>
</ul>
<div class="table-wrapper"><table><thead>
<tr>
<th>Symptom</th>
<th>Inspect first</th>
</tr>
</thead>
<tbody>
<tr>
<td>ICC certificate recovers but hash fails</td>
<td>Static data build, AIP, 9F48</td>
</tr>
<tr>
<td>Recovered block does not start with 6A</td>
<td>Wrong issuer key, or issuer step failed</td>
</tr>
<tr>
<td>SDAD hash fails</td>
<td>DDOL data actually sent</td>
</tr>
<tr>
<td>Passes in tool, fails on terminal</td>
<td>Terminal CAPK set or kernel configuration</td>
</tr>
</tbody>
</table></div><h2 id="map-the-result-to-the-terminal-s-decision">Map the result to the terminal's decision</h2>
<p>A DDA failure sets TVR byte 1 bit 4 (<code>08</code>). What happens next depends on terminal and issuer action codes: decline offline, go online, or continue. In certification you usually need to show both the success path and controlled failure cases (wrong CAPK, corrupted certificate, wrong UN). Generate those deliberately rather than waiting for them.</p>
<h2 id="using-iso8583studio">Using ISO8583Studio</h2>
<p>The <a href="/tools/app/dda-verification">DDA verification tool</a> walks the full chain: select the CA public key, paste tags 90, 92 and 9F32 to recover the issuer key, paste 9F46, 9F48 and 9F47 to recover the ICC key, then paste the INTERNAL AUTHENTICATE response and the DDOL data. It shows the recovered fields and the ICC dynamic number, so you can see which step failed. Use the <a href="/tools/app/emv-data-parser">EMV data parser</a> to pull these tags out of a card trace first. The calculators run locally, in the desktop app or in your browser, so test data does not leave your machine.</p>
<h2 id="faq">FAQ</h2>
<h3 id="what-is-the-difference-between-dda-and-cda">What is the difference between DDA and CDA?</h3>
<p>Both use the ICC key pair. DDA signs the terminal's unpredictable number in a separate INTERNAL AUTHENTICATE command. CDA signs the application cryptogram inside the GENERATE AC response, so one signature covers both the card and the cryptogram.</p>
<h3 id="why-does-a-dda-card-not-need-tag-93">Why does a DDA card not need tag 93?</h3>
<p>The static data is already covered by the hash in the ICC public key certificate, which the issuer signed. That gives the same protection SDA's tag 93 provides.</p>
<h3 id="what-is-the-icc-dynamic-number">What is the ICC dynamic number?</h3>
<p>A value the card generates for each DDA, included in the signed data. The terminal stores it in tag 9F4C. It is not the unpredictable number, which comes from the terminal.</p>
<h3 id="can-i-verify-dda-without-a-card">Can I verify DDA without a card?</h3>
<p>Yes, if you have the card's certificates, the INTERNAL AUTHENTICATE response, the DDOL data and the right CAPK. That is exactly what the verification tool does with data from a trace.</p>
<h2 id="conclusion">Conclusion</h2>
<p>DDA verification is deterministic once the inputs are right: recover each key in turn, hash exactly the bytes the specification lists, and use the DDOL data the terminal actually sent. The worked example above gives a full set of hashes to test your implementation against.</p>
<p><strong>Download ISO8583Studio</strong> from <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/dda-verification">DDA verification tool</a> in your browser.</p>
`;var a=[{id:`what-dda-solves`,text:`What DDA solves`},{id:`the-key-chain-and-data-objects`,text:`The key chain and data objects`},{id:`verification-steps`,text:`Verification steps`},{id:`worked-example-with-self-generated-test-keys`,text:`Worked example with self-generated test keys`},{id:`common-mistakes`,text:`Common mistakes`},{id:`map-the-result-to-the-terminal-s-decision`,text:`Map the result to the terminal's decision`},{id:`using-iso8583studio`,text:`Using ISO8583Studio`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var n=[{id:`dda-verification`,label:`DDA Verification`,blurb:`Recover issuer and ICC public keys and verify the signed dynamic application data an INTERNAL AUTHENTICATE returns, for DDA and CDA.`,href:`/tools/app/dda-verification`}];export{t as html,e as tail,a as toc,n as tools};