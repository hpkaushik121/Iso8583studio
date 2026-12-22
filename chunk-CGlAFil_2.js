var e=`<p>Most payment teams start testing &quot;manually&quot;: a hex editor, the acquirer's spec PDF, a spreadsheet mapping field numbers to meanings, and a folder of scripts someone wrote three projects ago. It works, slowly, until the bug is one wrong nibble and nobody knows which step introduced it.</p>
<p>This post compares that approach with doing the same work in <strong>ISO8583Studio</strong>, using two jobs every payment developer meets: testing one <strong>0200/0210 authorization</strong> end to end, and checking one <strong>PIN translation</strong> from a terminal key to a zone key. Every value below is a reproducible test value you can check in the app or in <a href="/tools/app">the browser tools</a>.</p>
<h2 id="why-payment-testing-is-slow-by-hand">Why payment testing is slow by hand</h2>
<p>The difficulty is rarely the standard itself. It is that the truth is spread across too many places:</p>
<ul>
<li><strong>Representation.</strong> The same field is ASCII in one log, hex in another and BCD on the wire. A length prefix read as hex instead of decimal shifts every field after it, and the parser fails three fields later, not where the mistake is.</li>
<li><strong>Dialects.</strong> ISO 8583 leaves field formats to each network, and every host has its own reading of the spec.</li>
<li><strong>Hidden counterparts.</strong> You cannot test a terminal without a host, or a host without an HSM, and the shared test environment has a queue.</li>
<li><strong>Unrepeatable evidence.</strong> A debugging session made of clipboard steps cannot be replayed for a partner who asks what exactly you sent.</li>
</ul>
`;var t=`<h2 id="walkthrough-1-a-0200-purchase-and-its-0210-response">Walkthrough 1: a 0200 purchase and its 0210 response</h2>
<p>Goal: confirm that a terminal or acquirer client sends a well-formed 0200 purchase request with an online PIN, and handles both an approval and a decline in the 0210.</p>
<p>The request we will test:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Name</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>MTI</td>
<td>Message type</td>
<td><code>0200</code></td>
</tr>
<tr>
<td>2</td>
<td>PAN</td>
<td><code>4111111111111111</code> (test card)</td>
</tr>
<tr>
<td>3</td>
<td>Processing code</td>
<td><code>000000</code> (purchase, default accounts)</td>
</tr>
<tr>
<td>4</td>
<td>Amount</td>
<td><code>000000001000</code> (10.00)</td>
</tr>
<tr>
<td>7</td>
<td>Transmission date/time</td>
<td><code>1217143052</code></td>
</tr>
<tr>
<td>11</td>
<td>STAN</td>
<td><code>000123</code></td>
</tr>
<tr>
<td>12 / 13</td>
<td>Local time / date</td>
<td><code>143052</code> / <code>1217</code></td>
</tr>
<tr>
<td>14</td>
<td>Expiry</td>
<td><code>2812</code></td>
</tr>
<tr>
<td>22</td>
<td>POS entry mode</td>
<td><code>011</code> (manual entry, PIN capable)</td>
</tr>
<tr>
<td>25</td>
<td>POS condition code</td>
<td><code>00</code></td>
</tr>
<tr>
<td>41 / 42</td>
<td>Terminal / merchant ID</td>
<td><code>TERM0001</code> / <code>MERCHANT0000001</code></td>
</tr>
<tr>
<td>49</td>
<td>Currency</td>
<td><code>840</code></td>
</tr>
<tr>
<td>52</td>
<td>PIN block</td>
<td><code>2A3D408A1977DDE9</code></td>
</tr>
</tbody>
</table></div><p>Those fields give the primary bitmap <code>723C048000C09000</code>. Field 52 is the encrypted ISO format 0 PIN block for PIN <code>1234</code> on this PAN; walkthrough 2 shows where it comes from.</p>
<h3 id="before-by-hand">Before: by hand</h3>
<ol>
<li>Decode the bitmap nibble by nibble on paper: <code>7</code> is 0111, so fields 2, 3 and 4; <code>2</code> is 0010, so field 7; and so on through sixteen hex digits.</li>
<li>Walk the hex dump field by field, reading each LLVAR length (field 2 is <code>16</code>, then sixteen digits) and counting bytes for the fixed fields from the spec.</li>
<li>To test the client's response handling, write a small server script that listens on a port, copies fields 3, 4, 7, 11 and 41 from the request, makes up 37 and 38, sets 39 and rebuilds the bitmap.</li>
<li>To test a decline, edit the script and restart it. To test a timeout, add a sleep and restart it again.</li>
</ol>
<p>Each step is simple, but each is a place to slip, and the script is one more thing to debug.</p>
<h3 id="after-with-the-host-simulator">After: with the Host Simulator</h3>
<ol>
<li><strong>Template.</strong> In the <a href="/simulator/host">Host Simulator</a>, create a <strong>Server</strong> configuration on a free port, open the <strong>ISO8583 Template</strong> tab and import the host's spec as YAML (or define the bits by hand: format, length type and maximum length per field). The same template parses the request and builds the response.</li>
<li><strong>Rule.</strong> In the <strong>Settings</strong> tab, add a transaction with MTI <code>0200</code> and processing code <code>000000</code>, then in the <strong>Fields</strong> tab set the response:</li>
</ol>
<figure class="code-block"><pre><code>Field 3  (Processing code)  [SV]
Field 4  (Amount)           [SV]
Field 7  (Transmission)     [SV]
Field 11 (STAN)             [SV]
Field 12 (Local time)       [TIME]
Field 13 (Local date)       [TIME]
Field 37 (RRN)              [RAND]
Field 38 (Auth code)        [RAND]
Field 39 (Response code)    00
Field 41 (Terminal ID)      [SV]
Field 49 (Currency)         [SV]
</code></pre></figure>
<p><code>[SV]</code> copies the request's value, <code>[TIME]</code> fills the current time at the field's length and <code>[RAND]</code> generates digits, so the STAN and amount match without any code.
3. <strong>Run.</strong> Open the <strong>ISO8583 Transaction</strong> tab, press <strong>Start</strong> and point the client at the port. If you do not have a client yet, open a second Host Simulator in <strong>Client</strong> mode and send the message from its <strong>Send Message</strong> tab.
4. <strong>Read.</strong> The request and response appear side by side, formatted and as raw hex. Field 52 shows as 8 bytes, field 22 as <code>011</code>, and the 0210 carries bitmap <code>323800000E808000</code> (fields 3, 4, 7, 11, 12, 13, 37, 38, 39, 41 and 49). Each field is shown with its decoded value, so a wrong length or format is visible at the field where it happens instead of leaving you counting bytes.</p>
<p>To check a bitmap without the app, paste it into the <a href="/tools/app/bitmap-calculator">Bitmap Calculator</a>.</p>
<h3 id="testing-the-paths-that-break-clients">Testing the paths that break clients</h3>
<p>The approval is the easy case. A simulator earns its keep on the outcomes a real test host rarely gives on demand:</p>
<ul>
<li><strong>Decline.</strong> Change field 39 to <code>55</code> (incorrect PIN) or <code>51</code> (insufficient funds) and press <strong>Save All</strong>. Check the terminal shows the right message and does not print an approved receipt. The <a href="/blogs/iso8583-response-codes-reference">response code reference</a> lists the codes worth covering.</li>
<li><strong>Timeout and reversal.</strong> Turn on <strong>Hold Message</strong>. The simulator now waits instead of answering, so the client's timeout fires. A correct client sends a reversal (<code>0400</code> or <code>0420</code>, depending on the spec) for the STAN it gave up on. Add a rule for that MTI so the reversal is answered too.</li>
<li><strong>Several transaction types.</strong> Add rules for refunds or balance enquiries with their own processing codes. Rules are checked in order and the first match wins, so put exact processing codes above a <code>*</code> wildcard.</li>
</ul>
<p>The configuration is saved, so a colleague reruns the same test by loading it. The <a href="/blogs/host-simulator-transaction-rules">transaction rules guide</a> covers the rule options in more depth.</p>
<h2 id="walkthrough-2-translating-a-pin-block-from-tpk-to-zpk">Walkthrough 2: translating a PIN block from TPK to ZPK</h2>
<p>Goal: confirm that the PIN block a terminal encrypts under its <strong>terminal PIN key (TPK)</strong> comes out correctly re-encrypted under the <strong>zone PIN key (ZPK)</strong> the acquirer shares with the network, which is what an HSM's <code>CA</code> command does.</p>
<p>Test values (test keys only; never use these anywhere real):</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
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
<td>TPK (double-length TDES)</td>
<td><code>0123456789ABCDEFFEDCBA9876543210</code>, KCV <code>08D7B4</code></td>
</tr>
<tr>
<td>ZPK (double-length TDES)</td>
<td><code>FEDCBA98765432100123456789ABCDEF</code>, KCV <code>7B8358</code></td>
</tr>
<tr>
<td>PIN block format</td>
<td>ISO 9564 format 0, in and out</td>
</tr>
</tbody>
</table></div><h3 id="before-by-hand-2">Before: by hand</h3>
<ol>
<li>Build the PIN field: <code>0</code> (format), <code>4</code> (length), <code>1234</code>, padded with <code>F</code>: <code>041234FFFFFFFFFF</code>.</li>
<li>Build the PAN field: four zeros plus the rightmost 12 PAN digits excluding the check digit: <code>0000111111111111</code>.</li>
<li>XOR them: <code>041225EEEEEEEEEE</code>.</li>
<li>Encrypt with 3DES in ECB mode under the TPK, extending the double-length key to K1-K2-K1. Expect <code>2A3D408A1977DDE9</code>.</li>
<li>Decrypt that under the TPK, check the clear block, and encrypt it under the ZPK. Expect <code>09955680A3423446</code>.</li>
<li>Compare with what the HSM returned, and if they differ, start checking key parity, key order, ECB versus CBC, and whether your crypto library silently treated the 16-byte key as AES.</li>
</ol>
<p>The final comparison tells you only that something is wrong, not where.</p>
<h3 id="after-with-iso8583studio">After: with ISO8583Studio</h3>
<ol>
<li><strong>Check the keys first.</strong> Paste each key into the <a href="/tools/app/des-calculator">DES Calculator</a>; it shows the key check value alongside every operation. <code>08D7B4</code> and <code>7B8358</code> confirm both keys were typed correctly, which rules out the most common cause of a mismatch before any PIN is involved.</li>
<li><strong>Build the clear block.</strong> In the <a href="/tools/app/pin-block-calculator">PIN Block Calculator</a>, choose ISO format 0 and enter PIN <code>1234</code> and PAN <code>4111111111111111</code>. It returns the clear PIN block <code>041225EEEEEEEEEE</code> and, beside it, the PAN block <code>0000111111111111</code> it was XORed with.</li>
<li><strong>Encrypt under the TPK.</strong> Back in the DES Calculator, encrypt the clear block in ECB mode under the TPK: <code>2A3D408A1977DDE9</code>. That is the field 52 value used in walkthrough 1.</li>
<li><strong>Translate.</strong> In the desktop app, the <strong>Translate PIN Block</strong> tab of the AS2805 Calculator (listed in the catalogue as PIN Block Translation) takes the encrypted block, the PAN, the TPK and the ZPK and returns <code>09955680A3423446</code> under the ZPK. In the browser, decrypt under the TPK and encrypt under the ZPK in the DES Calculator; the result is the same.</li>
<li><strong>Compare with the HSM.</strong> Load the same two keys into the <a href="/simulator/hsm">HSM Simulator</a> and send a <code>CA</code> (translate PIN from TPK to ZPK). A <code>CB</code> response with error code <code>00</code> should carry the block you computed in step 4. The <a href="/blogs/thales-payshield-host-commands-complete-list">payShield command reference</a> lists <code>CA</code> and the key-handling commands around it.</li>
</ol>
<p>Every intermediate value is on screen, so a difference points at a step, not at &quot;the crypto&quot;.</p>
<h3 id="the-bug-this-catches-the-wrong-pan-digits">The bug this catches: the wrong PAN digits</h3>
<p>Take the test PAN <code>4761739001010010</code>. The correct PAN field uses the 12 digits before the check digit: <code>0000173900101001</code>. A terminal that takes the last 12 digits including the check digit builds <code>0000739001010010</code> instead.</p>
<ul>
<li>The terminal's clear block becomes <code>0412476FFEFEFFEF</code> instead of the correct <code>041223C6FFEFEFFE</code>. Encrypted, it looks like any other PIN block; nothing on the wire shows the mistake.</li>
<li>The HSM decrypts it and XORs with the correct PAN field, recovering <code>04125056FEEEEFEE</code>: a PIN of <code>1250</code> with fill digits that are not <code>F</code>.</li>
<li>A strict HSM rejects it (payShield error <code>20</code>, &quot;PIN block does not contain valid values&quot;). A lenient one verifies PIN <code>1250</code>, and the issuer declines with response code <code>55</code>.</li>
</ul>
<p>By hand, this is a day of &quot;the keys are definitely right&quot;. With the tools it is two checks: the PIN Block Calculator shows the PAN block it used next to the clear block, so you can compare it with the terminal's, and decoding the terminal's clear block with the correct PAN gives <code>1250</code>, not <code>1234</code>. The <a href="/blogs/pin-block-formats-complete-list">PIN block formats list</a> gives the layout and a worked example for every format.</p>
<h2 id="other-everyday-jobs-side-by-side">Other everyday jobs, side by side</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Job</th>
<th>By hand</th>
<th>In ISO8583Studio</th>
</tr>
</thead>
<tbody>
<tr>
<td>Read a raw ISO 8583 message</td>
<td>Count bytes in a hex dump</td>
<td>ISO 8583 Message Parser (desktop) splits it into fields against your template</td>
</tr>
<tr>
<td>Decode a TVR or TSI from a declined chip transaction</td>
<td>Bit tables in the EMV book</td>
<td><a href="/tools/app/emv-tag-decoder">EMV Tag Decoder</a>, bit by bit</td>
</tr>
<tr>
<td>Check an ARQC during certification</td>
<td>Script the session key derivation</td>
<td><a href="/tools/app/emv-4-1-crypto">EMV 4.1 Crypto</a> shows the UDK, the session key and the expected ARQC</td>
</tr>
<tr>
<td>Read a TR-31 key block after a key ceremony</td>
<td>Parse the header by eye</td>
<td><a href="/tools/app/tr31-key-blocks">TR-31 Key Blocks</a> decodes the header fields</td>
</tr>
<tr>
<td>Verify a CVV against the issuer's vector</td>
<td>One-off script</td>
<td><a href="/tools/app/cvv-calculator">CVV Calculator</a> generates or verifies CVV, CVV2 and iCVV under the CVK pair</td>
</tr>
<tr>
<td>Get test PANs for a scheme</td>
<td>Copy from an old email</td>
<td><a href="/tools/app/test-card-generator">Test Card Generator</a>, Luhn-valid by scheme or BIN</td>
</tr>
</tbody>
</table></div><h2 id="when-manual-testing-still-matters">When manual testing still matters</h2>
<p>Some things remain your job. You still choose the test scope, read the network's specification, run end-to-end tests against the real acquirer or network test host before going live, and pass the scheme's certification. ISO8583Studio does not certify anything. Its job is to make sure that when you reach those stages, the message format, the keys and the PIN blocks are already right, so the expensive test windows are spent on real integration questions.</p>
<p>A practical pattern: prove each component locally, save the configurations and test values with the code they test, then rerun the same vectors in the partner's test environment and keep the logs as evidence.</p>
<p>To try it, <a href="/download">download ISO8583Studio</a> for Windows, macOS or Linux, or read <a href="/blogs/what-is-iso8583-studio">What is ISO8583Studio?</a> for a tour of every simulator and tool.</p>
<h2 id="faq">FAQ</h2>
<h3 id="can-iso8583studio-replace-our-acquirer-s-test-host">Can ISO8583Studio replace our acquirer's test host?</h3>
<p>For development, yes: the Host Simulator answers your 0200s with whatever responses you configure, including declines and timeouts. Before going live you still need to test against the acquirer's or network's own test environment and pass their certification.</p>
<h3 id="does-the-host-simulator-decline-based-on-amount">Does the Host Simulator decline based on amount?</h3>
<p>Rules match on MTI and processing code, and the first matching rule builds the response. To test a decline, change field 39 in the rule, or keep separate rules for each outcome and change their order.</p>
<h3 id="why-use-the-pin-tools-if-our-hsm-already-translates-pins">Why use the PIN tools if our HSM already translates PINs?</h3>
<p>Because the HSM only tells you the result. The PIN Block Calculator shows the clear block and the PAN block, and the DES Calculator shows each encryption with the key check value, so when the HSM's answer differs from what you expected, you can see which input is wrong.</p>
<h3 id="is-it-safe-to-enter-pins-and-keys-into-these-tools">Is it safe to enter PINs and keys into these tools?</h3>
<p>Use test PINs, test PANs and test keys only. The browser tools send nothing off the page and the desktop app runs locally, but production keys and real card data do not belong in any development tool. See the <a href="/blogs/pci-compliance-testing-tools">PCI testing guide</a>.</p>
<h3 id="can-i-automate-these-tests">Can I automate these tests?</h3>
<p>Automated client tests can point at a running Host Simulator. Keep the walkthrough values as expected results in your unit tests: <code>2A3D408A1977DDE9</code> under the TPK, <code>09955680A3423446</code> under the ZPK.</p>
<h3 id="which-tools-here-need-the-desktop-app">Which tools here need the desktop app?</h3>
<p>The Host Simulator, the HSM Simulator, the ISO 8583 Message Parser and the PIN Block Translation tool. The bitmap, PIN block, DES, EMV, TR-31, CVV and test card tools also run in the browser at <a href="/tools/app">/tools/app</a>.</p>
`;var o=[{id:`why-payment-testing-is-slow-by-hand`,text:`Why payment testing is slow by hand`},{id:`walkthrough-1-a-0200-purchase-and-its-0210-response`,text:`Walkthrough 1: a 0200 purchase and its 0210 response`},{id:`walkthrough-2-translating-a-pin-block-from-tpk-to-zpk`,text:`Walkthrough 2: translating a PIN block from TPK to ZPK`},{id:`other-everyday-jobs-side-by-side`,text:`Other everyday jobs, side by side`},{id:`when-manual-testing-still-matters`,text:`When manual testing still matters`},{id:`faq`,text:`FAQ`}];var n=[{id:`bitmap-calculator`,label:`Bitmap Calculator`,blurb:`Decode an ISO 8583 primary and secondary bitmap into the fields present, or build the bitmap from a field list.`,href:`/tools/app/bitmap-calculator`},{id:`pin-block-calculator`,label:`PIN Block Calculator`,blurb:`Build and decode clear ISO 9564 PIN blocks in formats 0 to 4 from PIN and PAN, plus the ANSI X9.8, ECI, IBM and Visa layouts.`,href:`/tools/app/pin-block-calculator`},{id:`/simulator/host`,label:`Host Simulator`,blurb:`An ISO 8583 host in server, client or proxy mode, with transaction rules, templates and a decoded message log.`,href:`/simulator/host`},{id:`/simulator/hsm`,label:`HSM Simulator`,blurb:`A Thales payShield 10K emulator: send host commands over TCP and read the decoded request and response.`,href:`/simulator/hsm`}];export{e as html,t as tail,o as toc,n as tools};