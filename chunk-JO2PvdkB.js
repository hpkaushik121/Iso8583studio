var e=`<p>E-commerce teams call it <strong>CVV2</strong>. Issuers say <strong>CVC2</strong>. Chip people talk about <strong>iCVV</strong>. Your gateway log just says <strong>CVV mismatch</strong>, and you have to work out whether the cause is a typo, tokenization, a key that was never synchronised, or a BIN table that sends traffic to the wrong key.</p>
<p>All of these values come from the same small DES calculation. Once you can run it by hand, with the intermediate blocks in front of you, a CVV failure turns into a short checklist. This article walks through the algorithm, reproduces the widely published Visa test vector step by step, and shows how the CVV1, CVV2 and iCVV variants fall out of one input change. <strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux, and its CVV calculator also runs in the browser at <a href="/tools/app/cvv-calculator">/tools/app/cvv-calculator</a>.</p>
<h2 id="what-cvv-cvc-protects">What CVV/CVC protects</h2>
<p>A card verification value is a short code derived from card data and a secret key pair, the <strong>CVK</strong> (card verification key). Anyone can read the PAN and expiry from a stripe or an embossed card, but without the CVK they cannot compute the matching code. The issuer, or a processor holding the CVK in an HSM, recomputes the value at authorization and compares.</p>
<p>Visa calls it CVV, Mastercard calls it CVC. The calculation is the same; only the names and the key management around it differ.</p>
`;var t=`<h2 id="the-algorithm-step-by-step">The algorithm, step by step</h2>
<p>The scheme uses single DES operations with two 8-byte keys, CVK A and CVK B:</p>
<ol>
<li>Concatenate <strong>PAN \u2016 expiry (YYMM) \u2016 service code</strong>, all as decimal digits.</li>
<li>Right-pad with zeros to 32 digits and split into two 16-digit (8-byte) blocks, B1 and B2.</li>
<li>Encrypt B1 with single DES under CVK A.</li>
<li>XOR the result with B2.</li>
<li>Encrypt with CVK A, decrypt with CVK B, encrypt with CVK A. This is triple DES (EDE) with the 16-byte key A \u2016 B.</li>
<li>Decimalise the 16 hex digits: scan left to right and keep the digits 0\u20139; if you need more, scan again and convert A\u2013F to 0\u20135.</li>
<li>The first three digits are the CVV.</li>
</ol>
<p>For PANs longer than 16 digits the PAN simply pushes everything right. As long as the total stays within 32 digits, the padding rule handles it.</p>
<h2 id="worked-example-the-published-visa-test-vector">Worked example: the published Visa test vector</h2>
<p>The test vector that appears in many HSM manuals and reference implementations uses:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Input</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>CVK A</td>
<td><code>0123456789ABCDEF</code></td>
</tr>
<tr>
<td>CVK B</td>
<td><code>FEDCBA9876543210</code></td>
</tr>
<tr>
<td>PAN</td>
<td><code>4123456789012345</code></td>
</tr>
<tr>
<td>Expiry (YYMM)</td>
<td><code>8701</code></td>
</tr>
<tr>
<td>Service code</td>
<td><code>101</code></td>
</tr>
</tbody>
</table></div><p>Running the steps (computed with pycryptodome, script kept with our verification notes):</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>input            4123456789012345 8701 101 000000000   (32 digits)
block1           4123456789012345
block2           8701101000000000
DES_A(block1)    B76ADDCE71CCC6BE
XOR block2       306BCDDE71CCC6BE
DES_A            A51046A259A4C467
DES^-1_B         90F6DB02A6F7E621
DES_A            5B614982E03C97DD
digits only      56149820397
CVV              561
</code></pre></figure>
<p>The result, <strong>561</strong>, matches the published value. If your implementation gives anything else for these inputs, the bug is in your code, not in the keys.</p>
<h2 id="cvv1-vs-cvv2-vs-icvv-one-input-changes">CVV1 vs CVV2 vs iCVV: one input changes</h2>
<p>The three common variants use the same keys and the same algorithm. Only the service code position changes:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Variant</th>
<th>Where it lives</th>
<th>Service code used in the calculation</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>CVV1 / CVC1</strong></td>
<td>Magnetic stripe track 1 and 2 discretionary data</td>
<td>The real service code on the track (for example 101, 201)</td>
</tr>
<tr>
<td><strong>CVV2 / CVC2</strong></td>
<td>Printed on the card, typed in card-not-present checkouts</td>
<td><code>000</code></td>
</tr>
<tr>
<td><strong>iCVV</strong></td>
<td>Track 2 equivalent data on the chip (tag 57)</td>
<td><code>999</code></td>
</tr>
</tbody>
</table></div><p>For the same test card and keys:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PAN 4123456789012345, expiry 8701, CVK as above

CVV1  (service code 101)   561
CVV2  (service code 000)   636
iCVV  (service code 999)   651
</code></pre></figure>
<p>This is why iCVV exists. If someone copies the chip's track 2 equivalent data onto a stripe, the code in it was computed with <code>999</code> and fails a CVV1 check that uses the real service code. It is also why you cannot reuse stripe test data for chip tests: the discretionary data must carry the iCVV.</p>
<p>A second test card shows the same pattern:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PAN 4111111111111111, expiry 2812, CVK as above

CVV1  (service code 201)   812
CVV2  (service code 000)   590
iCVV  (service code 999)   751
</code></pre></figure>
<p>Dynamic CVV (dCVV) for contactless magstripe mode and Mastercard CVC3 replace the static inputs with a transaction counter and a card-unique key. They are covered in the <a href="/blogs/mastercard-cvc3-calculation">Mastercard CVC3 guide</a>.</p>
<h2 id="generation-vs-validation">Generation vs validation</h2>
<p><strong>Generation</strong> happens once, at card personalisation, inside the bureau's HSM. The CVV1 and iCVV go into the track data, and the CVV2 is printed.</p>
<p><strong>Validation</strong> happens on every authorization that carries a code. The issuer host (or a processor acting for it) recomputes the value from the PAN and expiry in the message and the CVK for that BIN range, then compares. On a payShield-style HSM this is a single verify command that takes the CVK under the LMK, the PAN, expiry, service code and the code to check, and returns only pass or fail.</p>
<p>In a lab you validate algorithmic consistency with test keys. You never check production codes on a developer machine.</p>
<h2 id="validation-workflow-for-integrators">Validation workflow for integrators</h2>
<ol>
<li><strong>Freeze the inputs</strong>: PAN, expiry, service code and the CVK identifier. Write them down in the order the algorithm uses them.</li>
<li><strong>Compute</strong> the expected value independently, with a calculator or a short script.</li>
<li><strong>Compare</strong> with what the client sent and what your host computed.</li>
<li>On a mismatch, check formatting first (expiry order, service code, PAN digits) and keys last.</li>
</ol>
<p>A useful habit is to run the published vector above through every implementation in your chain once. It takes a minute and proves the core algorithm before you start debugging data.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Expiry in MMYY order.</strong> The calculation takes YYMM. Track data stores YYMM, but web forms and APIs often carry MM/YY. Feed the published card with <code>0187</code> instead of <code>8701</code> and you get <strong>889</strong> instead of 561.</li>
<li><strong>Wrong service code for the variant.</strong> Validating a CVV2 with the track service code (or a CVV1 with <code>000</code>) always fails. Decide which variant each message carries before you compute.</li>
<li><strong>Swapping CVK A and CVK B.</strong> The algorithm is asymmetric in the keys. A key pair entered in the wrong order gives a stable but wrong result for every card.</li>
<li><strong>Decimalisation shortcuts.</strong> Some homemade implementations take the first three hex characters and map A\u2013F to digits directly. That only works when the first three characters happen to be digits.</li>
<li><strong>Mixed key tables.</strong> If failures affect only some BINs, the host is probably selecting the wrong CVK for those ranges rather than computing incorrectly.</li>
</ul>
<div class="table-wrapper"><table><thead>
<tr>
<th>Symptom</th>
<th>Usually caused by</th>
</tr>
</thead>
<tbody>
<tr>
<td>Every code fails</td>
<td>Expiry order, swapped CVK halves, wrong variant</td>
</tr>
<tr>
<td>Fails only for some BINs</td>
<td>Wrong CVK selected for that range</td>
</tr>
<tr>
<td>Chip transactions fail, stripe passes</td>
<td>iCVV checked as CVV1, or the reverse</td>
</tr>
<tr>
<td>Intermittent</td>
<td>Test data mixed from several card templates</td>
</tr>
</tbody>
</table></div><h2 id="relationship-to-pin-mac-and-tokens">Relationship to PIN, MAC and tokens</h2>
<p>CVV validation is not PIN verification and not message authentication. A single authorization may carry a PIN block in field 52, a CVV2 in a private field and a MAC in field 64 or 128, each checked separately. Tokenised transactions usually replace the CVV2 with a token cryptogram, so follow your token service provider's rules rather than assuming the CVV2 path still applies.</p>
<p>The Visa PVV for PIN verification uses a similar &quot;encrypt and decimalise&quot; pattern with a different key and input layout. The <a href="/blogs/pin-offset-ibm3624-method">IBM 3624 offset guide</a> covers the other common PIN verification method.</p>
<h2 id="using-the-iso8583studio-cvv-calculator">Using the ISO8583Studio CVV calculator</h2>
<p>The <a href="/tools/app/cvv-calculator">CVV calculator</a> takes CVK A and CVK B, the PAN, the expiry in YYMM and the service code, then generates the three-digit value or verifies one you paste in. Enter the published vector above and you should see 561. The same code runs in the desktop app and, compiled to WebAssembly, in your browser, so nothing you type leaves the page. Test keys only, as always.</p>
<h2 id="faq">FAQ</h2>
<h3 id="is-the-cvv2-calculated-differently-from-the-cvv-on-the-stripe">Is the CVV2 calculated differently from the CVV on the stripe?</h3>
<p>No. The algorithm and keys are the same. The CVV2 uses service code <code>000</code> in the input, so the result differs from the CVV1 for the same card.</p>
<h3 id="why-does-my-cvv-come-out-wrong-when-the-keys-are-right">Why does my CVV come out wrong when the keys are right?</h3>
<p>The usual cause is input formatting: expiry as MMYY instead of YYMM, the wrong service code for the variant, or a PAN with spaces or a missing digit. Run the published vector (561) through your code to rule out an algorithm bug.</p>
<h3 id="can-a-cvv-be-four-digits">Can a CVV be four digits?</h3>
<p>Visa and Mastercard codes are three digits. American Express uses its own CSC scheme, with a four-digit code on the front of the card, and it is not computed the same way.</p>
<h3 id="does-the-issuer-store-cvv-values">Does the issuer store CVV values?</h3>
<p>It should not. Storing CVV2 after authorization is prohibited by PCI DSS. The issuer recomputes the value from the CVK each time it validates.</p>
<h3 id="what-is-icvv-for">What is iCVV for?</h3>
<p>It stops chip data from being copied onto a magnetic stripe. The chip's track 2 equivalent data carries a code computed with service code <code>999</code>, which fails a stripe CVV1 check.</p>
<h2 id="conclusion">Conclusion</h2>
<p>CVV/CVC looks simple because it is three digits. Underneath it is a fixed DES function of PAN, expiry and service code under a key pair. Reproduce the published vector, keep the variant and expiry order explicit, and most CVV mismatches resolve in minutes.</p>
<p><strong>Download ISO8583Studio</strong> from <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/cvv-calculator">CVV calculator</a> in your browser, and keep CVV validation a repeatable lab procedure.</p>
`;var i=[{id:`what-cvv-cvc-protects`,text:`What CVV/CVC protects`},{id:`the-algorithm-step-by-step`,text:`The algorithm, step by step`},{id:`worked-example-the-published-visa-test-vector`,text:`Worked example: the published Visa test vector`},{id:`cvv1-vs-cvv2-vs-icvv-one-input-changes`,text:`CVV1 vs CVV2 vs iCVV: one input changes`},{id:`generation-vs-validation`,text:`Generation vs validation`},{id:`validation-workflow-for-integrators`,text:`Validation workflow for integrators`},{id:`common-mistakes`,text:`Common mistakes`},{id:`relationship-to-pin-mac-and-tokens`,text:`Relationship to PIN, MAC and tokens`},{id:`using-the-iso8583studio-cvv-calculator`,text:`Using the ISO8583Studio CVV calculator`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var a=[{id:`cvv-calculator`,label:`CVV Calculator`,blurb:`Generate and verify CVV, CVV2 and iCVV from PAN, expiry and service code under the CVK pair.`,href:`/tools/app/cvv-calculator`}];export{e as html,t as tail,i as toc,a as tools};