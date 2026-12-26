var e=`<p>Payment developers meet PCI DSS in two ways. The first is the rules about <strong>test environments</strong>: which card numbers, keys and logs you are allowed to have outside production. The second is <strong>evidence</strong>: showing that the software handles card data the way the controls say it does. A payment simulator helps with both, but only if you know where its usefulness ends.</p>
<p>This page is a practical guide for engineering teams, not legal advice. Your QSA (or your acquirer, for a self-assessment) decides what applies to your environment. Requirement numbers below refer to <strong>PCI DSS v4.0.1</strong>, the version in force; the requirements that were future-dated to 31 March 2025 now apply in full.</p>
<h2 id="the-short-answer">The short answer</h2>
<p>A simulator such as the <a href="/simulator/host">Host Simulator</a> or <a href="/simulator/hsm">HSM Simulator</a> in <strong>ISO8583Studio</strong> lets you prove, with test data, that your software formats PIN blocks correctly, verifies MACs, rejects tampered messages, masks PANs and keeps sensitive data out of its logs. It does not make a system compliant, it does not replace a certified HSM, and it stays out of PCI scope only as long as <strong>no real card data or production keys ever reach it</strong>.</p>
`;var t=`<h2 id="rule-1-no-live-pans-outside-production">Rule 1: no live PANs outside production</h2>
<p>PCI DSS requirement <strong>6.5.5</strong> says live PANs are not used in pre-production environments, unless that environment is itself inside the cardholder data environment and protected like it. Requirement <strong>6.5.6</strong> says test data and test accounts are removed before a system goes into production.</p>
<p>In practice:</p>
<ul>
<li><strong>Use published test cards.</strong> Card schemes and acquirers issue test card numbers for their test hosts, often with matching test keys and expected responses. These are the safest numbers to use because they are known not to belong to anyone.</li>
<li><strong>Generated PANs need care.</strong> The <a href="/tools/app/test-card-generator">Test Card Generator</a> produces Luhn-valid numbers by scheme or BIN, which is what most parsers and validators need. A Luhn-valid number inside a live BIN range can still collide with a real card, so generate under BINs your acquirer has designated for testing, or under ranges that are not issued.</li>
<li><strong>Do not copy production traces into test.</strong> A &quot;real failing transaction&quot; pasted into a bug ticket is a live PAN in pre-production. Reproduce the failure with a test card instead: the field layout is what matters, not the number.</li>
<li><strong>Make test data recognisable.</strong> Use a small, fixed set of test PANs and values. It makes Rule 2 testable, and it makes leftover test accounts easy to find before go-live.</li>
</ul>
<h2 id="rule-2-sensitive-authentication-data-is-never-stored">Rule 2: sensitive authentication data is never stored</h2>
<p>Requirement <strong>3.3.1</strong> says sensitive authentication data is not kept after authorization, even encrypted: the full track data (3.3.1.1), the card verification code such as CVV2 (3.3.1.2), and the <strong>PIN and PIN block</strong> (3.3.1.3). Logs, crash dumps and debug traces are storage.</p>
<p>This is where a simulator gives you real evidence. Run a full transaction from your application against the Host Simulator using distinctive test values, then search everything your application wrote: log files, databases, queues, crash reports. For example, with the 0200 from the <a href="/blogs/iso8583-studio-vs-manual-testing">manual-testing walkthrough</a>:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Search your app's output for</th>
<th>Should find</th>
</tr>
</thead>
<tbody>
<tr>
<td>The test PAN <code>4111111111111111</code></td>
<td>Nothing in clear; masked or tokenised only (see Rule 3)</td>
</tr>
<tr>
<td>The PIN block <code>2A3D408A1977DDE9</code> (field 52)</td>
<td>Nothing, anywhere, after authorization</td>
</tr>
<tr>
<td>The test CVV2 or track 2 data you sent</td>
<td>Nothing after authorization</td>
</tr>
<tr>
<td>The STAN and RRN</td>
<td>Present, if you log them for tracing</td>
</tr>
</tbody>
</table></div><p>Because the values are fixed and unusual, a plain text search is reliable. Turn it into an automated check that runs after your integration tests, so a debug log line added next year fails the build instead of the next assessment.</p>
<p>Remember that the simulator's own logs are a different matter. With logging set to parsed data, the Host Simulator writes the decoded fields it receives to its log file; treat that file as containing everything you sent, field 52 included. That is exactly what you want while debugging with test data. It is also why production traffic must never be pointed at it, and why <strong>Proxy mode</strong> placed in front of a real host would record real card data. Keep simulators on test networks with test data only.</p>
<h2 id="rule-3-pan-masking-and-rendering">Rule 3: PAN masking and rendering</h2>
<p>Requirement <strong>3.4.1</strong> limits a displayed PAN to at most the BIN and the last four digits, unless someone has a documented business need to see more. Requirement <strong>3.5.1</strong> requires a stored PAN to be unreadable: truncated, tokenised, hashed with a key, or encrypted.</p>
<p>Both are testable against a simulator: drive approvals and declines through your terminal or application, then check every screen, receipt, report and export for the test PAN. Include the failure paths. Decline screens, timeout messages and reversal logs are where unmasked PANs tend to hide, and they are exactly the outcomes a simulator can produce on demand.</p>
<h2 id="rule-4-test-keys-only">Rule 4: test keys only</h2>
<p>Requirements <strong>3.6</strong> and <strong>3.7</strong> cover key management: generating keys securely, storing them in approved places, rotating them, and using split knowledge and dual control for any manual clear-text key operation.</p>
<ul>
<li><strong>The HSM Simulator uses test LMKs by design.</strong> It ships with the standard Thales test LMK set, so examples from the payShield documentation reproduce. Those LMKs are public. Any key encrypted under them is effectively in the clear, which is fine for test keys and unacceptable for anything else.</li>
<li><strong>Never load production key components</strong> into a simulator, a calculator or a developer laptop. If a production key has to be checked, compare key check values (KCVs) computed by the real HSM; the KCV identifies a key without exposing it.</li>
<li><strong>Practise the procedures with test keys.</strong> The <a href="/tools/app/keyshare-generator">Keyshare Generator</a> splits a test key into components and recombines them, which is useful for rehearsing a key ceremony script or checking that your import code combines components in the right order, before the real ceremony with real custodians on a real HSM.</li>
</ul>
<h2 id="what-a-simulator-covers-and-what-it-doesn-t">What a simulator covers, and what it doesn't</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>A simulator can show</th>
<th>A simulator cannot show</th>
</tr>
</thead>
<tbody>
<tr>
<td>PIN blocks are built in the right format and translate correctly from TPK to ZPK</td>
<td>That your production HSM is certified (PCI PTS HSM or FIPS 140-2/140-3 Level 3)</td>
</tr>
<tr>
<td>MACs are generated and verified, and tampered messages are rejected</td>
<td>That your network segmentation and scope are correct</td>
</tr>
<tr>
<td>Field 52 is present when field 22 says a PIN was entered, and absent otherwise</td>
<td>Quarterly external ASV scans (11.3.2) or penetration testing (11.4)</td>
</tr>
<tr>
<td>Declines, timeouts and reversals are handled correctly</td>
<td>That key ceremonies follow split knowledge and dual control in practice</td>
</tr>
<tr>
<td>PANs are masked on screens, receipts and logs</td>
<td>Production access control, audit logging and monitoring (Requirements 7, 8 and 10)</td>
</tr>
<tr>
<td>No PIN block, CVV2 or track data is left in your app's output</td>
<td>PCI PIN Security, PTS POI device approval or P2PE validation</td>
</tr>
<tr>
<td>Test keys and their KCVs match between components</td>
<td>Anything about real cardholder data</td>
</tr>
</tbody>
</table></div><p>The left column is <strong>functional security testing</strong> of your own software, the kind requirement 6 expects as part of secure development. The right column belongs to your infrastructure, your operations and your assessor.</p>
<h2 id="negative-tests-worth-automating">Negative tests worth automating</h2>
<p>Most PCI-relevant bugs show up on the unhappy path. With the Host Simulator answering as the host and the HSM Simulator answering as the HSM, these become repeatable tests:</p>
<ol>
<li><strong>Tampered MAC.</strong> Flip one bit of a MACed field and resend. The receiver must reject it, and must not log the full message with the PIN block while doing so. The <a href="/blogs/mac-calculation-iso9797">MAC calculation guide</a> shows how to compute the expected MAC.</li>
<li><strong>PIN block built with the wrong PAN digits.</strong> A terminal that uses the last 12 PAN digits including the check digit produces a block the HSM cannot decode correctly. Expect payShield error <code>20</code> from a strict HSM, or a decline with response code <code>55</code>. The <a href="/blogs/iso8583-studio-vs-manual-testing">walkthrough</a> has values to reproduce it.</li>
<li><strong>Wrong key.</strong> Encrypt with a TPK whose KCV does not match the one configured. The failure should be clean, with no clear PIN material in any error message.</li>
<li><strong>Timeout.</strong> Hold the response in the Host Simulator until the client gives up. The client must send a reversal and must not record the transaction as approved.</li>
<li><strong>Malformed lengths.</strong> Send an LLVAR field whose length prefix overruns the message. The parser must reject it without crashing or dumping the raw buffer to a log.</li>
<li><strong>Decline paths.</strong> Return <code>05</code>, <code>51</code>, <code>55</code> and <code>91</code> and check what the user sees, what is printed and what is logged for each.</li>
</ol>
<p>Each of these is a small test case, and each one gives an assessor something concrete: a test that ran and passed, not a statement that the behaviour is correct.</p>
<h2 id="evidence-you-can-hand-over">Evidence you can hand over</h2>
<p>Because everything above runs on test data, its output can be shared without redaction. For each release, keep:</p>
<ul>
<li>the test vectors and expected outputs (PIN blocks, MACs, KCVs) under version control with the code they test;</li>
<li>the simulator configurations (templates and transaction rules) used for the run;</li>
<li>the test reports and the log-scan results from Rule 2.</li>
</ul>
<p>This is ordinary engineering hygiene that happens to answer assessment questions. It also catches regressions: a refactor that reintroduces PIN blocks into a debug log fails the scan the same day.</p>
<h2 id="faq">FAQ</h2>
<h3 id="is-iso8583studio-pci-dss-certified">Is ISO8583Studio PCI DSS certified?</h3>
<p>No. Tools are not PCI DSS certified; organisations and their systems are assessed. ISO8583Studio is a development and testing tool, meant to be used with test data outside the cardholder data environment.</p>
<h3 id="can-i-use-real-card-numbers-in-a-test-environment-if-it-is-secured">Can I use real card numbers in a test environment if it is secured?</h3>
<p>Only if that environment is part of your cardholder data environment and meets every applicable requirement (6.5.5). For almost every team, the right answer is test cards from the scheme or acquirer.</p>
<h3 id="are-numbers-from-a-test-card-generator-safe-to-use">Are numbers from a test card generator safe to use?</h3>
<p>They are Luhn-valid, which is what parsers and validators check. Being Luhn-valid does not make a number fictional. Generate under test BINs your acquirer provides, or use published test cards.</p>
<h3 id="can-the-hsm-simulator-be-used-for-production-key-ceremonies">Can the HSM Simulator be used for production key ceremonies?</h3>
<p>No. It uses the public Thales test LMKs and holds keys in ordinary memory. Production keys belong in a certified HSM under split knowledge and dual control.</p>
<h3 id="does-the-simulator-keep-card-data-out-of-its-own-logs">Does the simulator keep card data out of its own logs?</h3>
<p>Assume it does not. With parsed logging on, the Host Simulator records the fields it receives, which is what makes it useful for debugging. That is safe with test data and a reason never to route production traffic through it.</p>
<h3 id="does-testing-with-a-simulator-reduce-our-pci-scope">Does testing with a simulator reduce our PCI scope?</h3>
<p>Not directly. Scope is set by where cardholder data flows in production. Keeping development and test free of real card data, which simulators make practical, does keep those environments out of scope.</p>
<h3 id="where-can-i-learn-more-about-the-tools-mentioned-here">Where can I learn more about the tools mentioned here?</h3>
<p><a href="/blogs/what-is-iso8583-studio">What is ISO8583Studio?</a> describes every simulator and tool, and <a href="/blogs/testing-without-hardware-hsm">testing without a hardware HSM</a> covers the HSM Simulator in more depth.</p>
`;var n=[{id:`the-short-answer`,text:`The short answer`},{id:`rule-1-no-live-pans-outside-production`,text:`Rule 1: no live PANs outside production`},{id:`rule-2-sensitive-authentication-data-is-never-stored`,text:`Rule 2: sensitive authentication data is never stored`},{id:`rule-3-pan-masking-and-rendering`,text:`Rule 3: PAN masking and rendering`},{id:`rule-4-test-keys-only`,text:`Rule 4: test keys only`},{id:`what-a-simulator-covers-and-what-it-doesn-t`,text:`What a simulator covers, and what it doesn't`},{id:`negative-tests-worth-automating`,text:`Negative tests worth automating`},{id:`evidence-you-can-hand-over`,text:`Evidence you can hand over`},{id:`faq`,text:`FAQ`}];var s=[{id:`test-card-generator`,label:`Test Card Generator`,blurb:`Generate Luhn-valid test card numbers behind the real scheme prefixes or your own BIN, with a random future expiry and CVV, in batches of up to a thousand. Test values only: they pass format checks and nothing else.`,href:`/tools/app/test-card-generator`},{id:`keyshare-generator`,label:`Keyshare Generator`,blurb:`Split a key into XOR components for a key ceremony, or combine components back into the key, each with its KCV.`,href:`/tools/app/keyshare-generator`},{id:`/simulator/host`,label:`Host Simulator`,blurb:`An ISO 8583 host in server, client or proxy mode, with transaction rules, templates and a decoded message log.`,href:`/simulator/host`},{id:`/simulator/hsm`,label:`HSM Simulator`,blurb:`A Thales payShield 10K emulator: send host commands over TCP and read the decoded request and response.`,href:`/simulator/hsm`}];export{e as html,t as tail,n as toc,s as tools};