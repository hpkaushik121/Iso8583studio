var t=`<p>Cryptograms are where <strong>EMV</strong> stops being smart-card TLV and becomes real cryptography: the chip proves it took part in a computation over the transaction data with a secret key that never leaves the card. If you build issuer authentication or debug chip declines, you need to understand <strong>ARQC</strong>, <strong>ARPC</strong> and the application cryptogram lifecycle at byte level. <strong>ISO8583Studio</strong> is a free desktop app for Windows, macOS and Linux, and its <a href="/tools/app/emv-4-2-crypto">EMV 4.2</a> and <a href="/tools/app/emv-4-1-crypto">EMV 4.1</a> cryptogram calculators also run in the browser.</p>
<p>This article explains the concepts, then walks through a complete ARQC and ARPC calculation in which every intermediate value is shown.</p>
<h2 id="application-cryptograms-tc-arqc-aac">Application cryptograms: TC, ARQC, AAC</h2>
<p>After the terminal has read the card and performed its risk checks, it sends GENERATE AC. The card answers with one of three application cryptograms in tag <a href="/reference/emv-tags/9f26">9F26</a>, and the cryptogram information data (tag 9F27) says which:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Cryptogram</th>
<th>9F27</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>AAC</strong> (application authentication cryptogram)</td>
<td><code>00</code></td>
<td>Card declines offline</td>
</tr>
<tr>
<td><strong>TC</strong> (transaction certificate)</td>
<td><code>40</code></td>
<td>Card approves offline</td>
</tr>
<tr>
<td><strong>ARQC</strong> (authorization request cryptogram)</td>
<td><code>80</code></td>
<td>Card wants the issuer to decide online</td>
</tr>
</tbody>
</table></div><p>All three are computed the same way: a MAC over the transaction data under a session key derived from the card's unique key. Only the meaning differs.</p>
`;var e=`<h2 id="arqc-what-the-issuer-recomputes">ARQC: what the issuer recomputes</h2>
<p>To verify an ARQC, the issuer (normally inside an HSM) repeats the card's calculation:</p>
<ol>
<li><strong>Derive the card key</strong> (UDK, or ICC master key) from the issuer master key (IMK), the PAN and the PAN sequence number, using EMV Option A for PANs up to 16 digits.</li>
<li><strong>Derive the session key</strong> from the UDK and the ATC. EMV 4.2 defines a common session key method; older card profiles use scheme-specific methods, or none at all.</li>
<li><strong>Assemble the input data</strong> exactly as the card did: the CDOL1 values the terminal sent, plus the card's own data (AIP, ATC and issuer application data, as the cryptogram version defines).</li>
<li><strong>Compute the MAC</strong>: ISO 9797-1 MAC algorithm 3 (retail MAC) with single-DES chaining and a 3DES final step, using padding method 1 or 2 as the cryptogram version requires.</li>
<li><strong>Compare</strong> the 8-byte result with 9F26.</li>
</ol>
<h2 id="arpc-the-issuer-s-answer">ARPC: the issuer's answer</h2>
<p>If the issuer wants the card to authenticate the response, it returns an <strong>ARPC</strong> in the issuer authentication data (tag 91). Two methods are defined:</p>
<ul>
<li><strong>Method 1</strong>: ARPC = 3DES(SK, ARQC XOR (ARC \u2016 six zero bytes)), where ARC is the 2-byte authorisation response code. The result is 8 bytes.</li>
<li><strong>Method 2</strong>: a 4-byte MAC over the ARQC, a card status update (CSU) and optional proprietary data.</li>
</ul>
<p>The card checks the ARPC in the second GENERATE AC (or EXTERNAL AUTHENTICATE) and records the result for the issuer.</p>
<h2 id="worked-example-from-imk-to-arqc-and-arpc">Worked example: from IMK to ARQC and ARPC</h2>
<p>These are the test values used on the ISO8583Studio <a href="/end-to-end">end-to-end walkthrough</a>. Every number below was recomputed independently in Python with pycryptodome and matches the known-answer test inside the ISO8583Studio engine.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Input</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>IMK (test)</td>
<td><code>0123456789ABCDEFFEDCBA9876543210</code>, KCV <code>08D7B4</code></td>
</tr>
<tr>
<td>PAN</td>
<td><code>4111111111111111</code></td>
</tr>
<tr>
<td>PAN sequence number</td>
<td><code>01</code></td>
</tr>
<tr>
<td>ATC</td>
<td><code>0001</code></td>
</tr>
</tbody>
</table></div><p><strong>Step 1: UDK (Option A)</strong></p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>Y  = rightmost 16 digits of PAN||PSN     1111111111111101
ZL = 3DES(IMK, Y)                        A669CF9F1551FCE3
ZR = 3DES(IMK, Y xor FFFFFFFFFFFFFFFF)   A55A4C7C3CE9DD52
UDK (odd parity)                         A768CE9E1551FDE3 A45B4C7C3DE9DC52
</code></pre></figure>
<p><strong>Step 2: common session key (EMV 4.2 Annex A1.3)</strong></p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>R_L = ATC || F0 || 0000000000     0001F00000000000
R_R = ATC || 0F || 0000000000     00010F0000000000
SK  = 3DES(UDK, R_L) || 3DES(UDK, R_R)
    = 882FA5A6F8C9AAC6 464EBF5DD63FCAD5
</code></pre></figure>
<p>The tool shows the session key without parity adjustment. Parity bits are ignored by DES, so the MAC is the same either way.</p>
<p><strong>Step 3: input data (37 bytes)</strong></p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Tag</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>Amount, authorised</td>
<td>9F02</td>
<td><code>000000001000</code> (10.00)</td>
</tr>
<tr>
<td>Amount, other</td>
<td>9F03</td>
<td><code>000000000000</code></td>
</tr>
<tr>
<td>Terminal country</td>
<td>9F1A</td>
<td><code>0840</code></td>
</tr>
<tr>
<td>TVR</td>
<td>95</td>
<td><code>0000048000</code></td>
</tr>
<tr>
<td>Transaction currency</td>
<td>5F2A</td>
<td><code>0840</code></td>
</tr>
<tr>
<td>Transaction date</td>
<td>9A</td>
<td><code>261217</code></td>
</tr>
<tr>
<td>Transaction type</td>
<td>9C</td>
<td><code>00</code></td>
</tr>
<tr>
<td>Unpredictable number</td>
<td>9F37</td>
<td><code>1A2B3C4D</code></td>
</tr>
<tr>
<td>AIP</td>
<td>82</td>
<td><code>3900</code></td>
</tr>
<tr>
<td>ATC</td>
<td>9F36</td>
<td><code>0001</code></td>
</tr>
<tr>
<td>CVR (from 9F10 <code>06010A03A00000</code>)</td>
<td></td>
<td><code>03A00000</code></td>
</tr>
</tbody>
</table></div><p>The first eight fields are the 29 bytes of CDOL1 data the terminal sent; the last three come from the card.</p>
<p><strong>Step 4: retail MAC with padding method 2</strong></p>
<p>Append <code>80</code> and zero-fill to a multiple of 8 bytes, then chain single DES under the left half of SK:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>block 0000000010000000  -&gt;  6DBABB0C16C3A32E
block 0000000008400000  -&gt;  8A8AB8B990DF5696
block 0480000840261217  -&gt;  E8A01D76D962EDCB
block 001A2B3C4D390000  -&gt;  7C95521B1DA23423
block 0103A00000800000  -&gt;  4742CFEC7CABFDB6
decrypt with SK right half, encrypt with SK left half
ARQC                         10EE8AF59DAE87C3
</code></pre></figure>
<p><strong>Step 5: ARPC, method 1</strong></p>
<p>For an approval with ARC <code>00</code> (ASCII <code>3030</code>):</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>ARQC XOR 3030000000000000   then 3DES(SK)
ARPC                        431FCE1A036342BB
</code></pre></figure>
<p>For a decline with ARC <code>05</code> (<code>3035</code>), the ARPC is <code>649B795ACA32F9BF</code>.</p>
<h2 id="negative-tests-what-a-mismatch-tells-you">Negative tests: what a mismatch tells you</h2>
<p>A good validator must fail when anything changes. With the same keys:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>amount 10.01 instead of 10.00                 8165370F7B9024D4
session key for ATC 0002, data still 0001     A746C771E390E40C
padding method 1 instead of 2                 7F5003431AA3ED8A
PSN 00 instead of 01                          946D5C7BB82C3C4C
expected                                      10EE8AF59DAE87C3
</code></pre></figure>
<p>Every wrong input gives an unrelated-looking result. A MAC does not tell you which input was wrong, so the debugging method is to change one assumption at a time and recompute. Start with the cheapest: PSN, padding method, ATC, then the data fields one by one.</p>
<p>The same data under a Visa CVN 10 style rule (UDK used directly, no session key, padding method 1) gives <code>8712DA036307EE04</code>. This is why the cryptogram version number in tag 9F10 matters before anything else.</p>
<h2 id="emv-4-1-vs-4-2-and-cryptogram-versions">EMV 4.1 vs 4.2 and cryptogram versions</h2>
<p>&quot;EMV 4.1 vs 4.2&quot; in practice means session key methods. EMV 4.2 Book 2 Annex A1.3 defines the common session key derivation used above. Scheme profiles then pick a combination of key derivation, padding, input data and ARPC method, identified by the cryptogram version number (CVN) in the issuer application data:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Profile</th>
<th>Session key</th>
<th>Padding</th>
<th>Card data in the MAC</th>
</tr>
</thead>
<tbody>
<tr>
<td>Visa CVN 10</td>
<td>None (UDK used directly)</td>
<td>Method 1</td>
<td>AIP, ATC, CVR</td>
</tr>
<tr>
<td>Visa CVN 18</td>
<td>EMV common session key</td>
<td>Method 2</td>
<td>AIP, ATC, full IAD</td>
</tr>
<tr>
<td>Mastercard M/Chip (CVN 10, 16)</td>
<td>Mastercard session key derivation (ATC and UN)</td>
<td>Method 2</td>
<td>AIP, ATC, CVR</td>
</tr>
</tbody>
</table></div><p>The <a href="/tools/app/vsdc-crypto">VSDC</a> and <a href="/tools/app/mastercard-crypto">M/Chip</a> calculators implement these profiles. Always confirm the CVN from 9F10 first.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Wrong PSN.</strong> If the card has no PSN (tag 5F34), most issuers use <code>00</code>. If it has one, it must be used. One digit changes the UDK and every cryptogram.</li>
<li><strong>Data not in CDOL1 order.</strong> The MAC input follows the card's CDOL1, not the order fields appear in field 55. Read the CDOL1 from the card's records.</li>
<li><strong>Amount format.</strong> 9F02 is 6 bytes of BCD with implied decimals. A host that sends <code>000000000010</code> for 10.00 has dropped the minor unit.</li>
<li><strong>Padding method.</strong> Method 1 (zeros) and method 2 (<code>80</code> then zeros) give different MACs. The CVN decides which one.</li>
<li><strong>Wrong ARC encoding for the ARPC.</strong> The ARC is the two ASCII characters of field 39, so <code>00</code> becomes <code>3030</code>, not <code>0000</code>.</li>
</ul>
<div class="table-wrapper"><table><thead>
<tr>
<th>Symptom</th>
<th>Likely cause</th>
</tr>
</thead>
<tbody>
<tr>
<td>ARQC never verifies for a card range</td>
<td>IMK, derivation option or CVN wrong</td>
</tr>
<tr>
<td>ARQC fails for one card only</td>
<td>PSN, or card personalised with a different key</td>
</tr>
<tr>
<td>Fails only above some amount</td>
<td>Amount encoding in the MAC input</td>
</tr>
<tr>
<td>ARPC rejected by the card</td>
<td>ARC encoding, ARPC method, or wrong session key</td>
</tr>
</tbody>
</table></div><h2 id="how-iso8583studio-fits-your-bench">How ISO8583Studio fits your bench</h2>
<p>The cryptogram calculators derive the UDK and session key, generate or verify ARQC, TC and AAC values, and build method 1 and method 2 ARPCs. The <a href="/tools/app/emv-data-parser">EMV data parser</a> splits field 55 into tags so you can copy the exact CDOL values. The desktop app adds a host simulator for the authorization flow. Its HSM simulator answers KQ (ARQC verification and ARPC generation) for the Visa scheme and Mastercard proprietary session keys. It does not answer KW, so for an ARQC built on the EMV common session key use the calculators.</p>
<h2 id="faq">FAQ</h2>
<h3 id="what-is-the-difference-between-an-arqc-and-a-tc">What is the difference between an ARQC and a TC?</h3>
<p>Both are application cryptograms computed the same way. An ARQC asks the issuer to decide online. A TC records an approved transaction, offline or after an online approval.</p>
<h3 id="can-i-verify-an-arqc-without-the-issuer-master-key">Can I verify an ARQC without the issuer master key?</h3>
<p>No. You need the IMK, or the card's UDK, to recompute the MAC. In production that key lives in the issuer's HSM.</p>
<h3 id="why-does-my-arqc-verify-but-the-card-rejects-the-arpc">Why does my ARQC verify but the card rejects the ARPC?</h3>
<p>Check the ARC encoding (ASCII), the ARPC method required by the card profile, and that you used the same session key as the ARQC.</p>
<h3 id="where-do-i-find-the-cryptogram-version">Where do I find the cryptogram version?</h3>
<p>In the issuer application data, tag 9F10. For Visa it is the third byte (<code>0A</code> for CVN 10, <code>12</code> for CVN 18).</p>
<h2 id="conclusion">Conclusion</h2>
<p>ARQC and ARPC validation is byte-exact work. Derive the keys step by step, assemble the input in CDOL1 order, match the padding and CVN, and use negative tests to prove your validator can fail. The worked example above gives you a full set of intermediate values to compare against.</p>
<p><strong>Download ISO8583Studio</strong> for free at <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/emv-4-2-crypto">EMV 4.2 cryptogram calculator</a> in your browser.</p>
`;var n=[{id:`application-cryptograms-tc-arqc-aac`,text:`Application cryptograms: TC, ARQC, AAC`},{id:`arqc-what-the-issuer-recomputes`,text:`ARQC: what the issuer recomputes`},{id:`arpc-the-issuer-s-answer`,text:`ARPC: the issuer's answer`},{id:`worked-example-from-imk-to-arqc-and-arpc`,text:`Worked example: from IMK to ARQC and ARPC`},{id:`negative-tests-what-a-mismatch-tells-you`,text:`Negative tests: what a mismatch tells you`},{id:`emv-4-1-vs-4-2-and-cryptogram-versions`,text:`EMV 4.1 vs 4.2 and cryptogram versions`},{id:`common-mistakes`,text:`Common mistakes`},{id:`how-iso8583studio-fits-your-bench`,text:`How ISO8583Studio fits your bench`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var o=[{id:`emv-4-2-crypto`,label:`EMV 4.2 Crypto`,blurb:`The EMV 4.2 common session key method end to end: UDK derivation, session keys from the ATC, ARQC generation and verification, and ARPC methods 1 and 2.`,href:`/tools/app/emv-4-2-crypto`},{id:`emv-4-1-crypto`,label:`EMV 4.1 Crypto`,blurb:`Derive UDK and session keys, generate and verify ARQC, TC and AAC cryptograms and build ARPC responses the way EMV 4.1 Book 2 specifies.`,href:`/tools/app/emv-4-1-crypto`}];export{t as html,e as tail,n as toc,o as tools};