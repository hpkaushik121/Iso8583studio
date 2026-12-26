var t=`<p>Mainframe-era PIN systems still run a large share of issuer processing. When engineers first meet <strong>IBM 3624 PIN offset</strong>, the documentation reads like banking folklore: &quot;decimalisation table&quot;, &quot;natural PIN&quot;, &quot;validation data&quot;, and an offset that lets customers choose their own PIN without the issuer storing it.</p>
<p>If you test issuer-side PIN change, ATM PIN set or host PIN verification, you need a precise model of what 3624 computes, which parameters must match across systems, and where implementations quietly differ. This article walks through the method with a complete worked example. <strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux, and its <a href="/tools/app/pin-offset-ibm-3624">IBM 3624 PIN offset calculator</a> also runs in the browser.</p>
<h2 id="the-idea-in-one-paragraph">The idea in one paragraph</h2>
<p>The issuer encrypts some account data (the <strong>validation data</strong>) under a secret <strong>PIN verification key</strong> (PVK, also called the PIN derivation key, PDK). It turns the ciphertext into decimal digits with a <strong>decimalisation table</strong> and takes the first few digits: that is the <strong>natural PIN</strong>. If the customer is happy with the natural PIN, the offset is all zeros. If the customer chooses a different PIN, the issuer stores the <strong>offset</strong>, the digit-by-digit difference modulo 10. The offset alone reveals nothing without the PVK, so the issuer never needs to store the PIN.</p>
`;var e=`<h2 id="the-parameters-that-must-match">The parameters that must match</h2>
<p>Every system that generates or verifies a 3624 offset must agree on all of these:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Parameter</th>
<th>Typical value</th>
<th>What goes wrong if it differs</th>
</tr>
</thead>
<tbody>
<tr>
<td>PVK</td>
<td>Double-length TDES key (test: <code>0123456789ABCDEFFEDCBA9876543210</code>)</td>
<td>Every offset wrong</td>
</tr>
<tr>
<td>Validation data</td>
<td>16 hex digits built from the PAN</td>
<td>Every offset wrong for that card</td>
</tr>
<tr>
<td>Start position and length in the PAN</td>
<td>For example digits 1 to 11</td>
<td>Systematic failures</td>
</tr>
<tr>
<td>Pad character</td>
<td><code>0</code> or <code>F</code></td>
<td>Systematic failures</td>
</tr>
<tr>
<td>Decimalisation table</td>
<td><code>0123456789012345</code></td>
<td>Wrong for many PINs, right for some</td>
</tr>
<tr>
<td>PIN length (check length)</td>
<td>4</td>
<td>Extra or missing digits</td>
</tr>
</tbody>
</table></div><p>The decimalisation table is the one most often treated as a constant. It is configuration, and it should be versioned like a key.</p>
<h2 id="step-by-step">Step by step</h2>
<ol>
<li><strong>Build the validation data.</strong> Take the agreed digits from the PAN and pad them to 16 hex digits with the pad character.</li>
<li><strong>Encrypt</strong> the 8-byte validation data with 3DES under the PVK.</li>
<li><strong>Decimalise.</strong> Replace each of the 16 hex digits of the result by the digit at that position in the table. With <code>0123456789012345</code>, 0\u20139 stay as they are and A\u2013F become 0\u20135.</li>
<li><strong>Natural PIN.</strong> Take the leftmost <em>n</em> digits, where <em>n</em> is the PIN length.</li>
<li><strong>Offset.</strong> For each position, offset = (customer PIN \u2212 natural PIN) mod 10.</li>
<li><strong>Verify later.</strong> Recompute the natural PIN, add the stored offset digit by digit mod 10, and compare with the PIN the customer entered.</li>
</ol>
<h2 id="worked-example">Worked example</h2>
<p>Inputs (test values; the PVK is a widely used test key, never a production key):</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Input</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>PVK</td>
<td><code>0123456789ABCDEFFEDCBA9876543210</code> (KCV <code>08D7B4</code>)</td>
</tr>
<tr>
<td>PAN</td>
<td><code>4123456789012345</code></td>
</tr>
<tr>
<td>Validation data</td>
<td>PAN digits 1\u201311, padded with <code>0</code></td>
</tr>
<tr>
<td>Decimalisation table</td>
<td><code>0123456789012345</code></td>
</tr>
<tr>
<td>PIN length</td>
<td>4</td>
</tr>
<tr>
<td>Customer PIN</td>
<td><code>1234</code></td>
</tr>
</tbody>
</table></div><p><strong>Validation data</strong></p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PAN digits 1-11     41234567890
padded to 16        4123456789000000
</code></pre></figure>
<p><strong>Encrypt and decimalise</strong></p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>3DES(PVK, 4123456789000000)   D004B15CF3E969B7
decimalisation table          0123456789012345
                              (A-&gt;0 B-&gt;1 C-&gt;2 D-&gt;3 E-&gt;4 F-&gt;5)
decimalised                   3004115253496917
natural PIN (4 digits)        3004
</code></pre></figure>
<p><strong>Offset for the customer PIN</strong></p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>customer PIN   1 2 3 4
natural PIN    3 0 0 4
difference     -2 2 3 0
mod 10         8 2 3 0      -&gt;  offset 8230
</code></pre></figure>
<p><strong>Verification</strong></p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>natural PIN    3 0 0 4
offset         8 2 3 0
sum mod 10     1 2 3 4      -&gt;  matches the entered PIN
</code></pre></figure>
<p>These values were computed with an independent Python script (pycryptodome) and match the known-answer test inside the ISO8583Studio engine: natural PIN <strong>3004</strong>, offset <strong>8230</strong>. Enter the same inputs in the calculator and you should get the same two numbers.</p>
<h3 id="more-cases-for-your-test-pack">More cases for your test pack</h3>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PAN 4111111111111111, validation data 4111111111100000
  3DES        F322FC2F4BD89D00
  decimalised 5322522541389300
  natural PIN 5322
  offset for PIN 1234  -&gt;  6912
  offset for PIN 9876  -&gt;  4554

PAN 4123456789012345, PIN length 6
  natural PIN 300411
  offset for PIN 123456  -&gt;  823045
</code></pre></figure>
<h2 id="how-small-parameter-changes-break-everything">How small parameter changes break everything</h2>
<p>Using the first card and keeping everything else the same:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>baseline (table 0123456789012345, pad 0)        natural 3004
pad character F (validation 41234567890FFFFF)    natural 5220
table 8351296477461538                           natural 5882
validation data from PAN digits 4-15             natural 9418
</code></pre></figure>
<p>Each of these produces a valid-looking four-digit natural PIN, and the offset computed from it is just as valid-looking. Nothing tells you a parameter is wrong until a real customer PIN fails. This is why you should cross-check the natural PIN, not only the final verify result, when bringing up a new system.</p>
<h2 id="verification-in-an-hsm">Verification in an HSM</h2>
<p>In production the PVK never leaves an HSM. On a payShield-style HSM the issuer host sends the encrypted PIN block, the PVK (encrypted under the LMK), the decimalisation table, the validation data, the PIN length and the stored offset. The HSM decrypts the PIN block, recomputes the natural PIN, applies the offset and returns only &quot;verified&quot; or &quot;not verified&quot;. The ISO8583Studio HSM simulator implements the matching commands for generating an offset (DE), deriving a PIN from an offset (EE) and verifying a terminal PIN against an offset (DA). See the <a href="/blogs/hsm-simulator-pin-operations">HSM PIN operations guide</a> for that flow.</p>
<p>A security note: the decimalisation table is an input to these commands, and published research (the &quot;decimalisation table attack&quot;) showed that an HSM accepting arbitrary tables can leak PINs. Production HSMs restrict which tables are allowed. Your test environment may not, so do not copy its settings to production.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Using the last 12 PAN digits by habit.</strong> That is the ISO format 0 PIN block rule, not the 3624 rule. 3624 uses whatever start and length your issuer configured.</li>
<li><strong>Pad character drift.</strong> One system pads with <code>0</code>, another with <code>F</code>. Both give plausible natural PINs, so the mismatch shows up only as failed verifications.</li>
<li><strong>Treating the decimalisation table as fixed.</strong> Some issuers use a non-standard table. Get it from the key ceremony documents or HSM configuration, not from a blog.</li>
<li><strong>Subtracting the wrong way.</strong> The offset is customer PIN minus natural PIN, mod 10. Natural minus customer gives the complement (2870 instead of 8230 in the example) and fails every time.</li>
<li><strong>Confusing 3624 with Visa PVV.</strong> Both &quot;verify a PIN&quot;, but PVV encrypts a different block and stores a 4-digit PVV, not an offset. Mixing them in a single key table is a frequent integration bug.</li>
</ul>
<h2 id="relationship-to-pin-blocks-and-pvv">Relationship to PIN blocks and PVV</h2>
<p>The ISO PIN block (field 52) is how the PIN travels from terminal to issuer. The 3624 offset is how the issuer checks it at the end. They meet inside the HSM: the PIN block is decrypted and the PIN inside it is compared with natural PIN plus offset. The <a href="/blogs/pin-block-calculator-guide">PIN block calculator guide</a> covers the transport side.</p>
<h2 id="using-the-iso8583studio-calculator">Using the ISO8583Studio calculator</h2>
<p>The <a href="/tools/app/pin-offset-ibm-3624">PIN offset calculator</a> takes the PVK, PAN, decimalisation table and PIN length, with optional start, length, pad and mask settings for the validation data. The Offset tab computes the offset for a customer PIN, and the PIN tab recovers the PIN from an offset. Its defaults (digits 1\u201311, pad <code>0</code>) match the worked example above.</p>
<h2 id="faq">FAQ</h2>
<h3 id="what-is-a-natural-pin">What is a natural PIN?</h3>
<p>The PIN the card would have with an all-zero offset: the first <em>n</em> decimalised digits of the validation data encrypted under the PVK.</p>
<h3 id="does-the-issuer-store-the-pin">Does the issuer store the PIN?</h3>
<p>No. It stores only the offset, which is useless without the PVK. Verification recomputes the natural PIN inside the HSM.</p>
<h3 id="can-the-offset-be-longer-than-the-natural-pin">Can the offset be longer than the natural PIN?</h3>
<p>The offset covers the check length, usually 4 digits. Some implementations allow longer customer PINs and check only the first <em>n</em> digits. Confirm the rule for your issuer.</p>
<h3 id="why-does-my-verification-fail-when-the-offset-is-right">Why does my verification fail when the offset is right?</h3>
<p>Usually one of the parameters differs: validation data positions, pad character, decimalisation table or PIN length. Compare natural PINs between the two systems first.</p>
<h3 id="is-ibm-3624-still-used">Is IBM 3624 still used?</h3>
<p>Yes. Many issuers and ATM networks still use 3624 offsets, often alongside Visa PVV for different card portfolios.</p>
<h2 id="conclusion">Conclusion</h2>
<p>IBM 3624 is manageable once you treat it like any other cryptographic configuration: explicit validation data, explicit tables, explicit pad characters. Build vectors with the natural PIN visible, compare at that level, and only then chase network or message issues.</p>
<p><strong>Download ISO8583Studio</strong> from <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/pin-offset-ibm-3624">PIN offset calculator</a> in your browser.</p>
`;var n=[{id:`the-idea-in-one-paragraph`,text:`The idea in one paragraph`},{id:`the-parameters-that-must-match`,text:`The parameters that must match`},{id:`step-by-step`,text:`Step by step`},{id:`worked-example`,text:`Worked example`},{id:`how-small-parameter-changes-break-everything`,text:`How small parameter changes break everything`},{id:`verification-in-an-hsm`,text:`Verification in an HSM`},{id:`common-mistakes`,text:`Common mistakes`},{id:`relationship-to-pin-blocks-and-pvv`,text:`Relationship to PIN blocks and PVV`},{id:`using-the-iso8583studio-calculator`,text:`Using the ISO8583Studio calculator`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var a=[{id:`pin-offset-ibm-3624`,label:`PIN Offset (IBM 3624)`,blurb:`Generate PIN offsets and recover natural PINs with the IBM 3624 method, PVK and decimalisation table included.`,href:`/tools/app/pin-offset-ibm-3624`}];export{t as html,e as tail,n as toc,a as tools};