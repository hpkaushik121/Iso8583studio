var t=`<p><strong>ISO8583Studio</strong> is a free, open-source (AGPL v3) desktop application for people who build and test card payment systems. It combines two things that usually live in separate places: <strong>simulators</strong> that stand in for the other side of a connection (an ISO 8583 host, a Thales payShield 10K HSM, a POS terminal, a smart card), and <strong>77 calculators and decoders</strong> for the EMV, PIN, key, MAC and encoding work that surrounds every authorization. It runs on Windows, macOS and Linux, and 63 of the 77 tools also run in the browser at <a href="/tools/app">/tools/app</a> with nothing to install.</p>
<p>This page is the overview: what ships, what is still in development, how the desktop app and the browser tools relate, and what the app is not.</p>
<h2 id="the-short-version">The short version</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th></th>
<th></th>
</tr>
</thead>
<tbody>
<tr>
<td>What it is</td>
<td>A desktop workbench for ISO 8583, EMV, HSM and payment-crypto testing</td>
</tr>
<tr>
<td>Price and licence</td>
<td>Free, open source under AGPL v3, source on <a href="https://github.com/hpkaushik121/Iso8583studio" target="_blank" rel="noopener">GitHub</a></td>
</tr>
<tr>
<td>Platforms</td>
<td>Windows 10+, macOS (Intel and Apple silicon), Linux</td>
</tr>
<tr>
<td>Current release</td>
<td>1.0.18 (December 2026)</td>
</tr>
<tr>
<td>Simulators</td>
<td>9 in the catalogue: 5 you can use today, 4 in development</td>
</tr>
<tr>
<td>Tools</td>
<td>77 in the desktop app, 63 of which also run in the browser</td>
</tr>
<tr>
<td>Built with</td>
<td>Kotlin and Compose Multiplatform</td>
</tr>
</tbody>
</table></div>`;var e=`<h2 id="who-it-is-for">Who it is for</h2>
<p>ISO8583Studio is built for the people who end up staring at hex when a transaction fails:</p>
<ul>
<li><strong>Acquirer, processor and switch engineers</strong> who need a host to point a terminal at, or a client to fire messages at a host they are building.</li>
<li><strong>POS and terminal developers</strong> working through EMV data, PIN entry and the authorization fields a host expects.</li>
<li><strong>HSM and key-management engineers</strong> checking key check values, key blocks and PIN translation before anything touches production hardware.</li>
<li><strong>QA and integration testers</strong> who need the same input to give the same answer on every machine, with the intermediate values visible.</li>
</ul>
<p>If your work involves <strong>ISO 8583 messages</strong>, <strong>EMV chip data</strong> or <strong>payment cryptography</strong>, it is meant for you.</p>
<h2 id="the-simulators">The simulators</h2>
<p>The <a href="/simulator">simulators</a> replace the counterpart you would otherwise wait for: a test host slot, a lab HSM, a terminal on a desk. Five are usable now; four are listed in the catalogue but still being built.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Simulator</th>
<th>State</th>
<th>What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><a href="/simulator/host">Host Simulator</a></td>
<td>Available</td>
<td>ISO 8583 host in Server, Client or Proxy mode over TCP/IP, REST or serial, with transaction rules and a live request/response view</td>
</tr>
<tr>
<td><a href="/simulator/hsm">HSM Simulator</a></td>
<td>Available</td>
<td>Emulates a Thales payShield 10K: 44 host commands over TCP, with the standard Thales test LMK set</td>
</tr>
<tr>
<td><a href="/simulator/hsm-command-console">HSM Command Console</a></td>
<td>Beta</td>
<td>A host-command client for sending payShield commands and reading decoded responses</td>
</tr>
<tr>
<td><a href="/simulator/pos">POS Simulator</a></td>
<td>Beta</td>
<td>Terminal side of a transaction, including EMV and contactless flows</td>
</tr>
<tr>
<td><a href="/simulator/apdu">APDU Simulator</a></td>
<td>Beta</td>
<td>Card session and TLV: command/response pairs between terminal and card</td>
</tr>
<tr>
<td>Switch, Issuer, ATM, ECR</td>
<td>In development</td>
<td>Listed on the site; not ready for use yet</td>
</tr>
</tbody>
</table></div><h3 id="host-simulator">Host Simulator</h3>
<p>The Host Simulator is the most used part of the app. In <strong>Server</strong> mode it binds to a port and answers whatever connects to it; in <strong>Client</strong> mode it connects out and sends messages you build; in <strong>Proxy</strong> mode it sits between two systems and shows you every message passing through. Responses come from <strong>transaction rules</strong>: each rule matches an MTI and a processing code (field 3, with <code>*</code> as a wildcard), and the first match wins. Response fields can be literal values or placeholders: <code>[SV]</code> echoes the request value (for the STAN, RRN or amount), <code>[TIME]</code> fills a timestamp at the field's length, and <code>[RAND]</code> generates digits for an authorization code. The ISO 8583 template that defines every bit can be imported as YAML, so the simulator parses exactly the dialect your partner uses.</p>
<p>There is a worked example of a full 0200/0210 test in <a href="/blogs/iso8583-studio-vs-manual-testing">ISO8583Studio vs manual testing</a>.</p>
<h3 id="hsm-simulator">HSM Simulator</h3>
<p>The HSM Simulator answers Thales payShield 10K host commands over TCP: key generation and import (<code>A0</code>, <code>A6</code>), PIN translation (<code>CA</code>, <code>CI</code>, <code>G0</code>), PIN verification (<code>DA</code>, <code>DC</code>), MAC and data encryption, and more. All 44 implemented commands are listed in <a href="/blogs/thales-payshield-host-commands-complete-list">the payShield command reference</a>. Because it ships with the standard Thales <strong>test</strong> LMK set, examples from the Thales documentation reproduce, and nothing it holds is a real secret. It is for development and integration, not a replacement for a certified HSM in production.</p>
<h2 id="the-77-tools">The 77 tools</h2>
<p>The tools are grouped the way payment engineers work. Counts below are for the whole desktop catalogue; the browser column shows how many of each group also run at <a href="/tools/app">/tools/app</a>.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Group</th>
<th>What is in it</th>
<th>Browser</th>
</tr>
</thead>
<tbody>
<tr>
<td><a href="/tools/emv-tools">EMV &amp; Card Tools</a></td>
<td>Cryptogram validation (EMV 4.1, 4.2, Mastercard, VSDC), SDA and DDA verification, CAP tokens, ATR parser, EMV data parser and tag dictionary, TVR/TSI/AIP/CVM/TTQ decoders; desktop adds issuer-script secure messaging, HCE keys, M/Chip data storage keys and ICC dynamic number</td>
<td>18 of 23</td>
</tr>
<tr>
<td><a href="/tools/cipher-tools">Cryptographic Tools</a></td>
<td>AES, DES/3DES, RSA, ECDSA, hashes, Thales RSA, format-preserving encryption</td>
<td>7 of 7</td>
</tr>
<tr>
<td><a href="/tools/key-tools">Key Management</a></td>
<td>DEA keys, key shares, Thales keys and key blocks, TR-31, certificates, RSA DER, ASN.1; desktop adds Futurex, Atalla and SafeNet key calculators</td>
<td>8 of 11</td>
</tr>
<tr>
<td><a href="/tools/pin-tools">PIN Block &amp; Payment Utilities</a></td>
<td>PIN blocks (TDES and AES), IBM 3624 offset, Visa PVV, bitmap calculator, POS data decoders; desktop adds the ISO 8583 message parser, PIN block translation, DUKPT PIN, AS2805 and ZKA calculators</td>
<td>9 of 14</td>
</tr>
<tr>
<td><a href="/tools/card-validation">Card Validation</a></td>
<td>CVV, Mastercard CVC3, test card generator, CAVV/AAV decoder; desktop adds Amex CSC</td>
<td>4 of 5</td>
</tr>
<tr>
<td><a href="/tools/dukpt-tools">DUKPT Tools</a></td>
<td>DUKPT with TDES and AES (ANSI X9.24-3)</td>
<td>2 of 2</td>
</tr>
<tr>
<td><a href="/tools/mac-tools">MAC Tools</a></td>
<td>ISO/IEC 9797-1, ANSI X9.9/X9.19, AS2805.4.1, TDES-CBC, HMAC, CMAC, retail MAC</td>
<td>7 of 7</td>
</tr>
<tr>
<td><a href="/tools/utility-tools">Data Converters</a></td>
<td>Base64, Base94, BCD, character encodings, check digits, Track 2, Julian dates, bitwise operations</td>
<td>8 of 8</td>
</tr>
</tbody>
</table></div><p>Every tool shows its inputs, the intermediate values and the result, so you can compare step by step with your own implementation rather than only seeing &quot;match&quot; or &quot;no match&quot;. Where a standard publishes test vectors, the tools reproduce them: the AES DUKPT derivation in release 1.0.18, for example, follows ANSI X9.24-3 and matches its published vectors.</p>
<h2 id="desktop-app-or-browser-tools">Desktop app or browser tools?</h2>
<p>The 63 browser tools are not a separate product. They are the desktop app's own Kotlin code compiled to WebAssembly, so a calculation gives the same answer in both. Nothing you type into a browser tool leaves the page.</p>
<p>Use the <strong>browser</strong> for a one-off check: decode a TVR, build a PIN block, verify a CVV against a test vector, compute a bitmap. Use the <strong>desktop app</strong> when you need:</p>
<ul>
<li>any <strong>simulator</strong> (they open network ports, which a web page cannot);</li>
<li>the <strong>14 desktop-only tools</strong>, including the ISO 8583 message parser, PIN block translation between a terminal key and a zone key, DUKPT PIN, the Futurex, Atalla and SafeNet key calculators, AS2805, ZKA and Amex CSC;</li>
<li>saved configurations, templates and logs that persist between sessions.</li>
</ul>
<h2 id="runs-the-same-on-windows-macos-and-linux">Runs the same on Windows, macOS and Linux</h2>
<p>Payment teams rarely share one operating system. Backend engineers are on Linux, terminal and mobile developers on macOS, operations and partner banks on Windows. A tool that works on only one of them leads to duplicated scripts and screenshots that do not match.</p>
<p>ISO8583Studio is one Kotlin and Compose Multiplatform codebase, so the parser, the crypto and the simulators are the same code on every platform. A PIN block or a MAC computed on a Windows laptop matches the one computed on a Linux build server, and a bug report can include the exact inputs for anyone to reproduce.</p>
<p>At release 1.0.18 the downloads are:</p>
<ul>
<li><strong>Windows:</strong> an <code>.exe</code> installer that bundles its own Java runtime.</li>
<li><strong>macOS:</strong> a <code>.dmg</code> for Intel and a separate one for Apple silicon, both with a bundled runtime.</li>
<li><strong>Linux:</strong> a <code>.deb</code> for Debian and Ubuntu (amd64). Other distributions build from source with JDK 17 or newer and one Gradle task.</li>
</ul>
<p>The <a href="/download">download page</a> always lists the current installers with their SHA-256 checksums, and the <a href="/blogs/getting-started-installation-guide">installation guide</a> covers first launch on each platform.</p>
<h2 id="what-it-is-not">What it is not</h2>
<p>Knowing the boundaries saves time:</p>
<ul>
<li><strong>Not a certification tool.</strong> It does not replace a card scheme's or acquirer's certification test suite, and passing a test here is not a scheme approval.</li>
<li><strong>Not a production HSM.</strong> The HSM Simulator uses test LMKs and holds keys in ordinary memory. Production keys belong in a certified HSM.</li>
<li><strong>Not a payment switch.</strong> The Host Simulator answers from rules you write. It does not route to issuers, hold balances or settle.</li>
<li><strong>Not a compliance shortcut.</strong> It helps you test cryptography and message handling with test data; it does not make a system PCI DSS compliant. See <a href="/blogs/pci-compliance-testing-tools">PCI DSS and payment testing</a> for where a simulator fits.</li>
</ul>
<h2 id="getting-started">Getting started</h2>
<ol>
<li>Download the installer for your platform from <a href="/download">/download</a>.</li>
<li>Open <strong>Host Simulator</strong>, create a Server configuration on a free port and load or build an ISO 8583 template.</li>
<li>Add one transaction rule (MTI <code>0200</code>, processing code <code>000000</code>, field 39 <code>00</code>) and press <strong>Start</strong>.</li>
<li>Point your terminal or client at it, or open a second Host Simulator in Client mode and send a message from the <strong>Send Message</strong> tab.</li>
</ol>
<p>For a single calculation, skip the install and open <a href="/tools/app">the browser tools</a>.</p>
<h2 id="faq">FAQ</h2>
<h3 id="is-iso8583studio-free">Is ISO8583Studio free?</h3>
<p>Yes. It is free to download and use, and the source is published on GitHub under the AGPL v3 licence.</p>
<h3 id="how-many-tools-does-iso8583studio-have">How many tools does ISO8583Studio have?</h3>
<p>The desktop catalogue has 77 tools across EMV, cryptography, key management, PIN and payment utilities, card validation, DUKPT, MAC and data conversion. 63 of them also run in the browser. The simulators are counted separately: five are usable today and four are in development.</p>
<h3 id="does-it-work-on-linux-and-apple-silicon-macs">Does it work on Linux and Apple silicon Macs?</h3>
<p>Yes. Release 1.0.18 publishes a <code>.deb</code> for Debian and Ubuntu and a native Apple silicon <code>.dmg</code> alongside the Intel one. Other Linux distributions can build it from source with JDK 17 or newer.</p>
<h3 id="do-i-need-java-installed">Do I need Java installed?</h3>
<p>Not for the Windows and macOS installers, which bundle their own runtime. Building from source needs JDK 17 or newer.</p>
<h3 id="can-i-use-it-without-installing-anything">Can I use it without installing anything?</h3>
<p>For the 63 browser tools, yes: open <a href="/tools/app">/tools/app</a>. The simulators and the 14 desktop-only tools need the desktop app.</p>
<h3 id="does-the-hsm-simulator-replace-a-real-payshield">Does the HSM Simulator replace a real payShield?</h3>
<p>For development and integration testing, it answers the 44 payShield 10K host commands it implements, using the Thales test LMKs. It is not a certified device and must never hold production keys.</p>
<h3 id="does-my-data-leave-my-machine">Does my data leave my machine?</h3>
<p>The browser tools compute in the page and send nothing. The desktop simulators talk only to the addresses and ports you configure. Use test cards and test keys in any case; see the <a href="/blogs/pci-compliance-testing-tools">PCI testing guide</a> for test-data rules.</p>
<h3 id="is-iso8583studio-the-same-as-other-tools-called-iso-8583-studio">Is ISO8583Studio the same as other tools called &quot;ISO 8583 Studio&quot;?</h3>
<p>No. This is the desktop app and site at iso8583.studio, published by AiCortex Solutions. Other products with similar names are unrelated.</p>
`;var o=[{id:`the-short-version`,text:`The short version`},{id:`who-it-is-for`,text:`Who it is for`},{id:`the-simulators`,text:`The simulators`},{id:`the-77-tools`,text:`The 77 tools`},{id:`desktop-app-or-browser-tools`,text:`Desktop app or browser tools?`},{id:`runs-the-same-on-windows-macos-and-linux`,text:`Runs the same on Windows, macOS and Linux`},{id:`what-it-is-not`,text:`What it is not`},{id:`getting-started`,text:`Getting started`},{id:`faq`,text:`FAQ`}];var n=[{id:`/tools/app`,label:`Browser tools`,blurb:`The calculators and decoders of the desktop app, running in the browser with nothing to install.`,href:`/tools/app`},{id:`/simulator/host`,label:`Host Simulator`,blurb:`An ISO 8583 host in server, client or proxy mode, with transaction rules, templates and a decoded message log.`,href:`/simulator/host`},{id:`/simulator/hsm`,label:`HSM Simulator`,blurb:`A Thales payShield 10K emulator: send host commands over TCP and read the decoded request and response.`,href:`/simulator/hsm`}];export{t as html,e as tail,o as toc,n as tools};