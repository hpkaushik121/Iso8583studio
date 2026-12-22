var e=`<p>Chip cards promise integrity of critical application data offline, without a call to the issuer. <strong>Static Data Authentication (SDA)</strong> is the oldest EMV offline data authentication method. It proves that selected static records were signed by the issuer and have not been altered since personalisation, using a two-level public key chain anchored in the terminal's CA public keys. If you maintain terminals, kernels or issuer data preparation, you need to know what SDA guarantees, what it does not, and how verification works byte by byte.</p>
<p><strong>ISO8583Studio</strong> is a free desktop app for Windows, macOS and Linux. Its <a href="/tools/app/sda-verification">SDA verification tool</a> also runs in the browser and performs the full chain described below.</p>
<h2 id="what-sda-proves-and-what-it-does-not">What SDA proves, and what it does not</h2>
<p>SDA proves that the static data the terminal read (PAN, expiry, CVM list, usage control and so on) is exactly what the issuer signed. A criminal who edits the expiry date or the CVM list on a counterfeit card breaks the signature.</p>
<p>SDA does <strong>not</strong> prove the card is genuine. The signature is static, so a perfect copy of the card data, signature included, passes SDA. That is why DDA and CDA, which require the card to sign fresh data with its own private key, replaced SDA. Schemes have been retiring SDA for years, but you still meet it on legacy cards, in kernel certification tests and in data preparation reviews. The <a href="/blogs/emv-dda-verification-guide">DDA guide</a> covers the dynamic methods.</p>
`;var t=`<h2 id="the-data-objects-involved">The data objects involved</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Tag</th>
<th>Name</th>
<th>Source</th>
</tr>
</thead>
<tbody>
<tr>
<td>8F</td>
<td>CA public key index</td>
<td>Card</td>
</tr>
<tr>
<td>90</td>
<td>Issuer public key certificate</td>
<td>Card</td>
</tr>
<tr>
<td>92</td>
<td>Issuer public key remainder</td>
<td>Card (when the key does not fit in the certificate)</td>
</tr>
<tr>
<td>9F32</td>
<td>Issuer public key exponent</td>
<td>Card</td>
</tr>
<tr>
<td>93</td>
<td>Signed static application data (SSAD)</td>
<td>Card</td>
</tr>
<tr>
<td>9F4A</td>
<td>Static data authentication tag list</td>
<td>Card (usually <code>82</code>, meaning include the AIP)</td>
</tr>
<tr>
<td>AFL (94)</td>
<td>Which records are signed</td>
<td>Card, in the GPO response</td>
</tr>
<tr>
<td>CAPK</td>
<td>CA public key (modulus, exponent) for RID + index</td>
<td>Terminal</td>
</tr>
</tbody>
</table></div><h2 id="verification-steps">Verification steps</h2>
<ol>
<li><strong>Find the CA public key</strong> using the RID (first 5 bytes of the AID) and the index in tag 8F.</li>
<li><strong>Recover the issuer certificate.</strong> Raise tag 90 to the CA exponent modulo the CA modulus. The result must start with <code>6A</code>, end with <code>BC</code> and have format <code>02</code>.</li>
<li><strong>Check the issuer certificate hash.</strong> SHA-1 over the recovered fields from the format byte through the issuer key part, then the remainder (92) and the exponent (9F32), must equal the 20-byte hash inside the certificate. Also check the issuer identifier against the PAN and the expiry date against today.</li>
<li><strong>Rebuild the issuer public key</strong> as the key part from the certificate followed by the remainder.</li>
<li><strong>Recover the SSAD.</strong> Raise tag 93 to the issuer exponent modulo the issuer modulus. It must start <code>6A 03</code> and end <code>BC</code>.</li>
<li><strong>Build the static data to be authenticated</strong> from the AFL records marked for offline authentication, then append the values of the tags in 9F4A.</li>
<li><strong>Check the SSAD hash.</strong> SHA-1 over the recovered fields from the format byte through the padding, followed by the static data, must match the hash in the SSAD.</li>
</ol>
<p>If any step fails, the terminal sets &quot;SDA failed&quot; in the TVR (byte 1, bit 7) and continues to terminal action analysis.</p>
<h2 id="worked-example-with-self-generated-test-keys">Worked example with self-generated test keys</h2>
<p>Real CA private keys are, of course, not available, and test CAPKs are only useful with matching test cards. To show every step with real numbers, this example uses <strong>RSA keys generated for this article</strong> from a fixed seed: a 1536-bit &quot;CA&quot; key, a 1280-bit issuer key, public exponent 3. They are not scheme keys. The script builds the certificate and SSAD exactly as EMV Book 2 lays them out, then verifies them. The full certificates (192 and 160 bytes) are long, so they are shortened here; the script prints them in full.</p>
<h3 id="the-static-data">The static data</h3>
<p>The card has one signed record in SFI 1. As read from the card:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>70 32
   5A 08 4111111111111111          PAN
   5F24 03 281231                  expiry 2028-12-31
   5F25 03 230101                  effective date
   5F28 02 0840                    issuer country
   9F07 02 FF00                    application usage control
   8E 0C 000000000000000042031E03  CVM list
   9F4A 01 82                      SDA tag list: include AIP
</code></pre></figure>
<p>For records in SFI 1 to 10, the template tag <code>70</code> and its length are <strong>not</strong> hashed. Only the contents are. Then the AIP value (<code>5C00</code>, SDA supported) is appended because 9F4A lists tag 82:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>5A0841111111111111115F24032812315F25032301015F280208409F0702FF00
8E0C000000000000000042031E039F4A0182 5C00          (52 bytes)
</code></pre></figure>
<h3 id="step-2-4-the-issuer-certificate">Step 2\u20134: the issuer certificate</h3>
<figure class="code-block"><figcaption>text</figcaption><pre><code>tag 90 (192 bytes)  0699C98BF0BEC3CAF0B07D73 ... E15BFD74EF520651
recovered           6A 02 411111FF 1230 000001 01 01 A0 01 &lt;issuer key part, 156 bytes&gt; &lt;hash&gt; BC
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
<td>Header</td>
<td><code>6A</code></td>
<td>Recovered data header</td>
</tr>
<tr>
<td>Format</td>
<td><code>02</code></td>
<td>Issuer public key certificate</td>
</tr>
<tr>
<td>Issuer identifier</td>
<td><code>411111FF</code></td>
<td>Leftmost PAN digits, padded with F</td>
</tr>
<tr>
<td>Expiry</td>
<td><code>1230</code></td>
<td>December 2030 (MMYY)</td>
</tr>
<tr>
<td>Serial number</td>
<td><code>000001</code></td>
<td></td>
</tr>
<tr>
<td>Hash / key algorithm</td>
<td><code>01</code> / <code>01</code></td>
<td>SHA-1 / RSA</td>
</tr>
<tr>
<td>Issuer key length</td>
<td><code>A0</code></td>
<td>160 bytes</td>
</tr>
<tr>
<td>Exponent length</td>
<td><code>01</code></td>
<td>1 byte (exponent <code>03</code>)</td>
</tr>
</tbody>
</table></div><p>The issuer key is 160 bytes, but only 192 \u2212 36 = 156 bytes fit in the certificate, so the last 4 bytes come from tag 92.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>SHA-1(02 ... key part || remainder 92 || exponent 03)
hash in certificate   DEA8EE2897D8EBAF36D77EEC736E2886EF087B05
hash computed         DEA8EE2897D8EBAF36D77EEC736E2886EF087B05   match
</code></pre></figure>
<h3 id="step-5-7-the-signed-static-application-data">Step 5\u20137: the signed static application data</h3>
<figure class="code-block"><figcaption>text</figcaption><pre><code>tag 93 (160 bytes)  A92FFC5BE35F532CA58D42BA ... C8077BDEFA445C13
recovered           6A 03 01 4D2A BBBB...BB (134 bytes) &lt;hash&gt; BC
</code></pre></figure>
<p><code>03</code> is the SSAD format, <code>01</code> is SHA-1, <code>4D2A</code> is the data authentication code (DAC) the issuer chose, and the <code>BB</code> bytes pad the block to the issuer key length.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>SHA-1(03 01 4D2A BB..BB || static data)
hash in SSAD     B9F3A4406964EFEC299A38F744F6AE71E1A06003
hash computed    B9F3A4406964EFEC299A38F744F6AE71E1A06003   match: SDA successful
</code></pre></figure>
<h3 id="the-tamper-test">The tamper test</h3>
<p>Change the expiry in the record from <code>281231</code> to <code>291231</code> and keep everything else:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>hash computed    500A5FB7DD6FA8AA4B08F869E0505646ECF2054B   mismatch: SDA failed
</code></pre></figure>
<p>That is what SDA protects against: editing signed data. It cannot detect a card that copies all of the data unchanged.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Hashing the <code>70</code> template.</strong> For SFI 1 to 10 only the record contents are hashed. For SFI 11 to 30 the whole record, including <code>70</code> and length, is hashed. Getting this backwards gives a mismatch on every card.</li>
<li><strong>Forgetting the AIP.</strong> If 9F4A contains <code>82</code>, the AIP value is appended to the static data. Leaving it out, or appending the full TLV <code>82 02 5C00</code> instead of just <code>5C00</code>, breaks the hash.</li>
<li><strong>Wrong CAPK.</strong> The RID and index select the key. Test cards need test CAPKs, and a terminal loaded with production keys fails every test card, and the reverse.</li>
<li><strong>Ignoring the remainder.</strong> When the issuer key is longer than the certificate allows, tag 92 carries the rest. Hashing without it, or rebuilding the key without it, fails.</li>
<li><strong>Skipping the expiry check.</strong> An expired issuer certificate fails SDA even when the signature is fine.</li>
<li><strong>Wrong AFL records.</strong> Only records the AFL marks for offline data authentication are signed. Including extra records, or missing one, breaks the hash.</li>
</ul>
<h2 id="operational-testing-tips">Operational testing tips</h2>
<ul>
<li>Keep a <strong>CAPK matrix</strong>: RID, index, modulus length, exponent, expiry and checksum.</li>
<li>Track which <strong>test card</strong> belongs to which CAPK set and personalisation batch.</li>
<li>Log the <strong>TVR</strong> next to the cryptographic result. SDA passing does not mean the transaction is approved; terminal action analysis and the issuer still decide.</li>
</ul>
<h2 id="using-iso8583studio">Using ISO8583Studio</h2>
<p>The <a href="/tools/app/sda-verification">SDA verification tool</a> lets you select a CA public key by RID and index, or paste a modulus and exponent; paste tags 90, 92 and 9F32 to recover the issuer key; then paste tag 93 and the static data to check the hash. It shows the recovered fields so you can see which step failed. Pair it with the <a href="/tools/app/emv-data-parser">EMV data parser</a> to pull the right records and tags out of a card trace.</p>
<h2 id="faq">FAQ</h2>
<h3 id="does-sda-prove-the-card-is-genuine">Does SDA prove the card is genuine?</h3>
<p>No. It proves the static data has not been changed since the issuer signed it. A complete copy of the data passes. DDA and CDA add a card-generated signature to close that gap.</p>
<h3 id="what-is-the-dac-in-the-ssad">What is the DAC in the SSAD?</h3>
<p>The data authentication code: two bytes chosen by the issuer and signed with the static data. After a successful SDA the terminal stores it in tag 9F45, and it can be sent to the issuer.</p>
<h3 id="why-does-the-issuer-certificate-need-a-remainder">Why does the issuer certificate need a remainder?</h3>
<p>The certificate is the size of the CA key, and 36 bytes of it are used by the header, hash and trailer. A longer issuer key does not fit, so the last bytes go in tag 92.</p>
<h3 id="is-sda-still-used">Is SDA still used?</h3>
<p>It is deprecated in favour of DDA and CDA, and most schemes no longer allow SDA-only cards to be issued. It still appears in legacy portfolios and kernel tests.</p>
<h2 id="conclusion">Conclusion</h2>
<p>SDA is PKI applied to a chip's static profile: a CA key recovers the issuer key, the issuer key recovers a hash, and the hash must match the records the card presented. Most failures come from building the static data wrongly, not from the RSA step. The worked example gives a complete set of values to compare your implementation against.</p>
<p><strong>Download ISO8583Studio</strong> for free at <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/sda-verification">SDA verification tool</a> in your browser.</p>
`;var n=[{id:`what-sda-proves-and-what-it-does-not`,text:`What SDA proves, and what it does not`},{id:`the-data-objects-involved`,text:`The data objects involved`},{id:`verification-steps`,text:`Verification steps`},{id:`worked-example-with-self-generated-test-keys`,text:`Worked example with self-generated test keys`},{id:`common-mistakes`,text:`Common mistakes`},{id:`operational-testing-tips`,text:`Operational testing tips`},{id:`using-iso8583studio`,text:`Using ISO8583Studio`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var i=[{id:`sda-verification`,label:`SDA Verification`,blurb:`Recover the issuer public key from its certificate and verify the signed static application data, the full EMV static data authentication chain.`,href:`/tools/app/sda-verification`}];export{e as html,t as tail,n as toc,i as tools};