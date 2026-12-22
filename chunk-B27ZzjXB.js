var e=`<p>Payment integrations rarely fail on the approval path. They fail on the second timeout of the day, on a PIN block built with the wrong PAN digits, or on a reversal that was never sent. This guide lays out a test suite in four layers, gives a concrete case list you can run against simulators on one machine, and works one PIN case through to the exact bytes that should appear in field 52.</p>
<h2 id="test-in-four-layers">Test in four layers</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Layer</th>
<th>What breaks</th>
<th>What proves it works</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>Transport</strong></td>
<td>Length header, TPDU, timeouts, reconnects</td>
<td>The peer reads exactly one message per frame; the client reconnects after a reset</td>
</tr>
<tr>
<td><strong>Message</strong></td>
<td>Bitmap, field lengths, encodings</td>
<td>Every message round-trips: parse, re-pack, identical bytes</td>
</tr>
<tr>
<td><strong>Cryptography</strong></td>
<td>PIN blocks, MACs, keys, cryptograms</td>
<td>Values match an independent calculation with the same test keys</td>
</tr>
<tr>
<td><strong>Business</strong></td>
<td>Response codes, reversals, advices</td>
<td>Each code your client handles has a test that returns it</td>
</tr>
</tbody>
</table></div><p>A suite that only covers the business layer's approval path is a demo.</p>
`;var t=`<h2 id="a-lab-on-one-machine">A lab on one machine</h2>
<p>ISO8583Studio runs the counterparties you usually wait for:</p>
<ul>
<li>the <a href="/simulator/host">Host Simulator</a> as the acquirer or issuer host, over TCP, REST or RS232;</li>
<li>the <a href="/simulator/hsm">HSM Simulator</a>, which answers payShield-style host commands, for systems that call an HSM;</li>
<li>the <a href="/simulator/hsm-command-console">HSM console</a> to send those commands by hand;</li>
<li>the <a href="/simulator/apdu">APDU Simulator</a> to play a contact EMV card for terminal-side testing.</li>
</ul>
<p>Point the system under test at them, keep their configurations in version control (the Host Simulator exports its rules and profiles), and the same suite runs on every developer's laptop.</p>
<h2 id="the-minimum-case-list">The minimum case list</h2>
<p>Each case names what the client sends, how the simulator is set up, and what must happen. Response rules match on MTI and processing code; see <a href="/blogs/host-simulator-transaction-rules">transaction rules</a> for the setup.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>#</th>
<th>Case</th>
<th>Simulator setup</th>
<th>Pass when</th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td>Purchase approved</td>
<td>0200 / <code>000000</code> rule, field 39 <code>00</code></td>
<td>Receipt shows field 38 authorization code and 37 RRN</td>
</tr>
<tr>
<td>2</td>
<td>Echo / sign-on</td>
<td>0800 / <code>*</code> rule, field 39 <code>00</code></td>
<td>Terminal reaches ready state</td>
</tr>
<tr>
<td>3</td>
<td>Do not honour</td>
<td>Rule with field 39 <code>05</code></td>
<td>Decline message, no retry</td>
</tr>
<tr>
<td>4</td>
<td>Incorrect PIN</td>
<td>Rule with field 39 <code>55</code></td>
<td>PIN re-entry prompt, try counter respected</td>
</tr>
<tr>
<td>5</td>
<td>Issuer unavailable</td>
<td>Rule with field 39 <code>91</code></td>
<td>Decline or stand-in per your policy</td>
</tr>
<tr>
<td>6</td>
<td>Host timeout</td>
<td><strong>Hold</strong> above the client timeout, or drop 100%</td>
<td>Client sends a reversal (0400/0420) with the original STAN</td>
</tr>
<tr>
<td>7</td>
<td>Late response</td>
<td>Late answer after the timeout</td>
<td>Client ignores the late 0210, reversal already sent</td>
</tr>
<tr>
<td>8</td>
<td>Connection reset</td>
<td>Connection chaos: reset mid-stream</td>
<td>Client reconnects; no duplicate purchase</td>
</tr>
<tr>
<td>9</td>
<td>Refund</td>
<td>0200 / <code>200000</code> rule</td>
<td>Correct processing code and amount sign handling</td>
</tr>
<tr>
<td>10</td>
<td>Decline mix under load</td>
<td>Field 39 <code>[SIMRC]</code>, decline rate 10%, fixed seed</td>
<td>Error handling holds at your target rate; repeatable with the same seed</td>
</tr>
</tbody>
</table></div><p>Cases 3 to 5 need different response codes for the same MTI. Either give each its own processing code in your test data or change field 39 on the rule between runs. Case 10 uses the weighted decline pool in the simulator's simulation settings (default <code>05</code>, <code>91</code>, <code>96</code>) and a fixed <strong>Random seed</strong> so a failure can be replayed exactly.</p>
<h2 id="worked-example-checking-field-52-before-you-blame-the-host">Worked example: checking field 52 before you blame the host</h2>
<p>Case 4 often fails for the wrong reason: the host returns <code>55</code> because the PIN block is wrong, not because the PIN is. Check the block independently with test values.</p>
<p><strong>Inputs.</strong> PIN <code>1234</code>, PAN <code>4761739001010119</code>, ISO 9564 format 0, test ZPK <code>0123456789ABCDEF FEDCBA9876543210</code> (KCV <code>08D7B4</code>).</p>
<p><strong>Build the clear block.</strong></p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PIN field:  0 4 1 2 3 4 F F F F F F F F F F   -&gt; 041234FFFFFFFFFF
PAN field:  0000 + 12 rightmost PAN digits excluding the check digit
            PAN 476173900101011[9] -&gt; 173900101011 -&gt; 0000173900101011
XOR:        041234FFFFFFFFFF
          ^ 0000173900101011
          = 041223C6FFEFEFEE
</code></pre></figure>
<p><strong>Encrypt</strong> with triple DES (ECB) under the ZPK: <code>AC0708A3C923D34D</code>. That is the value field 52 must carry, as 8 binary bytes (<code>AC 07 08 A3 C9 23 D3 4D</code>) or as 16 hex characters, depending on your dialect.</p>
<p>Reproduce both steps in the browser with the <a href="/tools/app/pin-block-calculator">PIN Block Calculator</a> and the <a href="/tools/app/des-calculator">DES Calculator</a>. If your terminal sends anything else for this PIN, PAN and key, the bug is on your side. The usual causes:</p>
<ul>
<li>PAN digits taken including the check digit (<code>739001010119</code> instead of <code>173900101011</code>);</li>
<li>wrong format (format 1 or 3 instead of 0);</li>
<li>the block encrypted under the TPK when the host expects the ZPK, or the reverse;</li>
<li>a different key than the one whose KCV you checked.</li>
</ul>
<p>The same check applies to MACs: compute the expected value over the exact wire bytes with the <a href="/tools/app/iso-9797-1-mac">ISO/IEC 9797-1</a> or <a href="/tools/app/retail-mac">Retail MAC</a> calculator before suspecting the host.</p>
<h2 id="regression-diff-bytes-not-screenshots">Regression: diff bytes, not screenshots</h2>
<ul>
<li>Store the raw hex of every request your client sends in the suite, with masked PANs.</li>
<li>On each build, compare new captures with the stored ones byte for byte. A one-byte shift in field 22 is invisible in a parsed view and obvious in a diff.</li>
<li>Keep the simulator configuration that produced each golden response next to it, so a rule change shows up in review.</li>
</ul>
<h2 id="certification-packets">Certification packets</h2>
<p>When you prepare for a partner certification, keep for each case: request and response hex, the parsed field list, the expected response code, and the simulator or host version. Include at least one negative integrity case (bad MAC, truncated message, wrong length header) to show the partner's checks reject it. Simulators are for getting ready; the partner's own test host and certification suite still decide.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Testing only approvals.</strong> Every response code your code branches on needs a case that returns it.</li>
<li><strong>Retrying a timed-out purchase.</strong> The correct action is a reversal; test it with case 6.</li>
<li><strong>Test keys without check values.</strong> Always record the KCV of each test key so two people can confirm they use the same one.</li>
<li><strong>Random load tests that cannot be replayed.</strong> Set a seed.</li>
<li><strong>Changing the simulator between runs without saving the config.</strong> A green run you cannot reproduce proves nothing.</li>
<li><strong>Logging full PANs or PIN blocks.</strong> Mask PANs (first 6, last 4) even in test logs; teams copy logs into tickets.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="can-simulators-replace-a-partner-s-certification-environment">Can simulators replace a partner's certification environment?</h3>
<p>No. They let you arrive at certification with a client that already handles every code, timeout and reversal. The partner's host and test cards decide whether you pass.</p>
<h3 id="how-many-response-codes-should-a-suite-cover">How many response codes should a suite cover?</h3>
<p>Every code your client treats differently, at minimum: <code>00</code>, a generic decline (<code>05</code>), <code>51</code>, <code>55</code>, <code>91</code> or <code>96</code>, plus a timeout with no code at all.</p>
<h3 id="where-should-test-pans-come-from">Where should test PANs come from?</h3>
<p>Use the test cards your partner gives you for certification, and the scheme test ranges or generated numbers for local work. The <a href="/tools/app/test-card-generator">Test Card Generator</a> produces Luhn-valid numbers for a BIN.</p>
<h3 id="how-do-i-test-the-hsm-path-without-hardware">How do I test the HSM path without hardware?</h3>
<p>Point your host at the HSM Simulator instead of the hardware HSM. It speaks the payShield host command protocol over TCP. See <a href="/blogs/testing-without-hardware-hsm">testing without a hardware HSM</a>.</p>
<h3 id="do-these-tests-need-network-access">Do these tests need network access?</h3>
<p>No. All the simulators and calculators run locally; the browser tools run in the page and send nothing to a server.</p>
`;var n=[{id:`test-in-four-layers`,text:`Test in four layers`},{id:`a-lab-on-one-machine`,text:`A lab on one machine`},{id:`the-minimum-case-list`,text:`The minimum case list`},{id:`worked-example-checking-field-52-before-you-blame-the-host`,text:`Worked example: checking field 52 before you blame the host`},{id:`regression-diff-bytes-not-screenshots`,text:`Regression: diff bytes, not screenshots`},{id:`certification-packets`,text:`Certification packets`},{id:`common-mistakes`,text:`Common mistakes`},{id:`faq`,text:`FAQ`}];var o=[{id:`/simulator/host`,label:`Host Simulator`,blurb:`An ISO 8583 host in server, client or proxy mode, with transaction rules, templates and a decoded message log.`,href:`/simulator/host`}];export{e as html,t as tail,n as toc,o as tools};