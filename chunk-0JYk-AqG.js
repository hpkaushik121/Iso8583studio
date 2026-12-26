var e=`<p>Every switch, issuer host and acquirer host that touches PINs, MACs or card verification values calls a hardware security module. During development that HSM is usually shared, remote, or not there yet. ISO8583Studio's <a href="/simulator/hsm">HSM Simulator</a> answers Thales payShield-style host commands over TCP so the application can be built and tested before it ever sees the real device. This post explains what the HSM does in a payment flow, what a host command looks like on the wire, and works one PIN translation through by hand.</p>
<h2 id="what-the-hsm-does-in-a-payment-flow">What the HSM does in a payment flow</h2>
<p>An HSM keeps keys inside tamper-resistant hardware and performs operations with them on request. The host application never sees a clear key. In card payments the common jobs are:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Job</th>
<th>Typical payShield command</th>
<th>When it runs</th>
</tr>
</thead>
<tbody>
<tr>
<td>Translate a PIN from terminal key to zone key</td>
<td><code>CA</code></td>
<td>Acquirer receives a PIN block from a terminal and forwards it</td>
</tr>
<tr>
<td>Translate a DUKPT PIN to a zone key</td>
<td><code>CI</code>, <code>G0</code></td>
<td>Acquirer receives a PIN block encrypted with a DUKPT key from a terminal</td>
</tr>
<tr>
<td>Verify a PIN</td>
<td><code>DA</code> (IBM offset), <code>DC</code> (Visa PVV)</td>
<td>Issuer checks the PIN against an offset or PVV</td>
</tr>
<tr>
<td>Generate and verify MACs</td>
<td><code>M6</code>, <code>M8</code></td>
<td>Message authentication on host-to-host links</td>
</tr>
<tr>
<td>Generate keys</td>
<td><code>A0</code></td>
<td>Key set-up and rotation</td>
</tr>
<tr>
<td>Diagnostics</td>
<td><code>NC</code>, <code>NO</code></td>
<td>Health checks, start-up</td>
</tr>
</tbody>
</table></div><p>Keys sent to and from the HSM are encrypted under the <strong>LMK</strong> (Local Master Key), which never leaves the device. A key &quot;under LMK&quot; is just ciphertext to the host application, which stores it in a database and passes it back with each command.</p>
`;var t=`<h2 id="why-simulate-it">Why simulate it</h2>
<ul>
<li><strong>Availability.</strong> A shared lab HSM is a queue. A simulator per developer, per CI job, is not.</li>
<li><strong>Observability.</strong> A real HSM tells you <code>15</code> or <code>24</code>. The simulator logs each step: which key was decrypted with which LMK pair, the clear PIN block, the format conversion.</li>
<li><strong>Negative tests.</strong> Errors, delays and timeouts can be produced on purpose.</li>
<li><strong>No key ceremony.</strong> Test LMKs and test keys are generated in seconds.</li>
</ul>
<p>What it does not replace: production key custody, the device's physical security, or the final test against the real HSM model and firmware your production uses.</p>
<h2 id="what-the-simulator-implements">What the simulator implements</h2>
<p>The simulator has a Thales payShield personality (payShield 9000/10K command set) and its host command set includes: <code>NC</code>, <code>NO</code>, <code>VR</code>, <code>VT</code>, <code>GK</code>, <code>GC</code>, <code>FK</code>, <code>A0</code>, <code>A6</code>, <code>A8</code>, <code>BU</code>, <code>KA</code>, <code>BW</code>, <code>BG</code>, <code>BA</code>, <code>BC</code>, <code>CA</code>, <code>CI</code>, <code>G0</code>, <code>JC</code>, <code>JE</code>, <code>JG</code>, <code>NG</code>, <code>DA</code>, <code>DC</code>, <code>DE</code>, <code>DG</code>, <code>EE</code>, <code>M0</code>, <code>M2</code>, <code>M4</code>, <code>M6</code>, <code>M8</code>, <code>MY</code>, <code>GW</code>, <code>GM</code>, <code>EI</code>, <code>EO</code>, <code>EW</code>, <code>EY</code>, <code>PM</code>, <code>LA</code>, <code>LE</code>, <code>LD</code>. A code it does not implement gets error <code>80</code>.</p>
<p>The running simulator has five tabs: <strong>HSM Handler</strong> (start/stop and live traffic), <strong>Key Management</strong> (generate or regenerate the LMK per slot, choosing scheme and algorithm), <strong>Host Commands</strong>, <strong>Secure Commands</strong> and <strong>Logs</strong>.</p>
<h2 id="the-wire-format">The wire format</h2>
<p>With default settings a request is:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>[2-byte length, optional] [message header, 4 chars] [command code, 2 chars] [fields] [%LMK id, optional]
</code></pre></figure>
<p>and the response is:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>[2-byte length, optional] [same header] [response code] [error code, 2 digits] [fields]
</code></pre></figure>
<p>The response code is the command code with the second letter advanced by one: <code>NO</code> \u2192 <code>NP</code>, <code>CA</code> \u2192 <code>CB</code>, <code>A0</code> \u2192 <code>A1</code>. The header is echoed so the host can match responses to requests.</p>
<p>Two settings on the configuration's <strong>Network</strong> tab decide the framing and must match your client:</p>
<ul>
<li><strong>TCP/IP Length Header</strong>: when on, each message is preceded by a 2-byte big-endian length. Off by default.</li>
<li><strong>Message Header Length</strong>: default 4 characters, 0 to 12.</li>
</ul>
<p>The default listening address is <code>127.0.0.1</code> port 8080.</p>
<h2 id="worked-example-1-health-check-with-no">Worked example 1: health check with <code>NO</code></h2>
<p>The client sends the HSM status command with length header on:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>00 08 30 30 30 30 4E 4F 30 30
      0  0  0  0  N  O  0  0
</code></pre></figure>
<p><code>00 08</code>: 8 bytes follow. <code>0000</code>: header. <code>NO</code>: command. <code>00</code>: mode flag (return status information).</p>
<p>The simulator answers:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>00 1A 30 30 30 30 4E 50 30 30 33 31 36 34 31 34 34 38 2D 30 30 30 31 31 39 31 30 30
      0  0  0  0  N  P  0  0  3  1  6  4  1  4  4  8  -  0  0  0  1  1  9  1  0  0
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>Part</th>
<th>Value</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>Length</td>
<td><code>00 1A</code></td>
<td>26 bytes</td>
</tr>
<tr>
<td>Header</td>
<td><code>0000</code></td>
<td>Echoed</td>
</tr>
<tr>
<td>Response code</td>
<td><code>NP</code></td>
<td><code>NO</code> + 1</td>
</tr>
<tr>
<td>Error code</td>
<td><code>00</code></td>
<td>No error</td>
</tr>
<tr>
<td>I/O buffer size</td>
<td><code>3</code></td>
<td></td>
</tr>
<tr>
<td>Ethernet type</td>
<td><code>1</code></td>
<td></td>
</tr>
<tr>
<td>TCP sockets</td>
<td><code>64</code></td>
<td></td>
</tr>
<tr>
<td>Firmware number</td>
<td><code>1448-0001</code></td>
<td></td>
</tr>
<tr>
<td>DSP fitted</td>
<td><code>1</code></td>
<td></td>
</tr>
<tr>
<td>DSP firmware</td>
<td><code>9100</code></td>
<td></td>
</tr>
</tbody>
</table></div><p><code>NO</code>, <code>NC</code>, <code>VR</code>, <code>VT</code> and <code>GK</code> work before an LMK is loaded. Every other command returns error <code>15</code> until the LMK slot it uses has a key, for example <code>0000CB15</code> for a <code>CA</code>. Generate the LMK on <strong>Key Management</strong> first.</p>
<h2 id="worked-example-2-what-a-ca-pin-translation-does">Worked example 2: what a <code>CA</code> PIN translation does</h2>
<p>A terminal encrypts PIN <code>1234</code> for card <code>4761739001010119</code> under its TPK and sends it to the acquirer. The acquirer asks the HSM to re-encrypt it under the ZPK it shares with the network.</p>
<p><strong>The request fields, in order:</strong></p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Example</th>
<th>Notes</th>
</tr>
</thead>
<tbody>
<tr>
<td>Header + command</td>
<td><code>0000CA</code></td>
<td></td>
</tr>
<tr>
<td>Source TPK</td>
<td><code>U</code> + 32 hex</td>
<td>TPK encrypted under the LMK, <code>U</code> = double length</td>
</tr>
<tr>
<td>Destination ZPK</td>
<td><code>U</code> + 32 hex</td>
<td>ZPK encrypted under the LMK</td>
</tr>
<tr>
<td>Maximum PIN length</td>
<td><code>12</code></td>
<td></td>
</tr>
<tr>
<td>Source PIN block</td>
<td>16 hex</td>
<td>The block from the terminal, under the TPK</td>
</tr>
<tr>
<td>Source format</td>
<td><code>01</code></td>
<td>ISO 9564 format 0</td>
</tr>
<tr>
<td>Destination format</td>
<td><code>01</code></td>
<td>ISO 9564 format 0</td>
</tr>
<tr>
<td>Account number</td>
<td><code>173900101011</code></td>
<td>12 rightmost PAN digits excluding the check digit</td>
</tr>
</tbody>
</table></div><p><strong>The response:</strong> <code>0000CB00</code> + PIN length (<code>04</code>) + the new 16-hex PIN block under the ZPK + destination format (<code>01</code>).</p>
<p><strong>The PIN block arithmetic inside</strong>, which you can check by hand with clear test keys:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PIN field     041234FFFFFFFFFF      0, length 4, PIN, F padding
PAN field     0000173900101011      0000 + account number
Clear block   041223C6FFEFEFEE      XOR of the two
</code></pre></figure>
<p>Encrypted with triple DES under a ZPK of <code>0123456789ABCDEF FEDCBA9876543210</code> (check value <code>08D7B4</code>), the block becomes <code>AC0708A3C923D34D</code>. Repeat both steps in the browser with the <a href="/tools/app/pin-block-calculator">PIN Block Calculator</a> and the <a href="/tools/app/des-calculator">DES Calculator</a>.</p>
<p>In the simulator, the <strong>Logs</strong> tab shows each stage of this for a real <code>CA</code>: the parsed fields, the TPK and ZPK decrypted under their LMK pairs, the clear PIN block, and the output, which is what you need when the issuer says &quot;PIN incorrect&quot; and you suspect the translation.</p>
<p>The encrypted keys in a <code>CA</code> must come from the same simulator instance and LMK, for example from an <code>A0</code> (generate key) command. Key cryptograms from a real HSM, or from a simulator with a different LMK, will decrypt to different keys.</p>
<h2 id="sending-commands-by-hand">Sending commands by hand</h2>
<p>The <a href="/simulator/hsm-command-console">HSM console</a> (HSM Host Console in the app) is the client side: it connects to an HSM, simulated or real, and has <strong>Console</strong>, <strong>Parser</strong>, <strong>Scenario</strong>, <strong>Load Test</strong> and <strong>Logs</strong> tabs. Use it to send a <code>NO</code> before pointing your application at the simulator, to replay a scenario of commands, or to measure throughput.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Length header mismatch.</strong> If the client sends a 2-byte length and the simulator expects none (or the reverse), the command code is read from the wrong offset.</li>
<li><strong>Wrong header length.</strong> A 6-character header against a 4-character setting shifts every field by two.</li>
<li><strong>No LMK loaded.</strong> Everything except the diagnostic commands answers error <code>15</code>.</li>
<li><strong>Account number with the check digit.</strong> payShield commands take the 12 rightmost digits <em>excluding</em> the check digit.</li>
<li><strong>Mixing key cryptograms between HSMs.</strong> Keys under one LMK mean nothing under another.</li>
<li><strong>Expecting binary fields as hex.</strong> Some commands carry binary data; check the command's field definition.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="is-the-simulator-a-certified-payshield-replacement">Is the simulator a certified payShield replacement?</h3>
<p>No. It implements the host command protocol for development and testing. Final testing belongs on the HSM model and firmware you run in production.</p>
<h3 id="which-port-does-it-listen-on">Which port does it listen on?</h3>
<p><code>127.0.0.1:8080</code> by default. Change it on the <strong>Network</strong> tab of the configuration; set the address to <code>0.0.0.0</code> or the machine's LAN address to accept connections from other machines.</p>
<h3 id="what-does-error-80-mean">What does error 80 mean?</h3>
<p>The simulator does not implement that command code. Error <code>15</code> means the LMK slot is empty or the command failed to process.</p>
<h3 id="can-i-use-lmk-identifiers-other-than-00">Can I use LMK identifiers other than 00?</h3>
<p>Yes. Append <code>%</code> and the two-digit LMK id to a command to select a slot, as on a real payShield with multiple LMKs.</p>
<h3 id="does-it-support-futurex-or-other-vendors">Does it support Futurex or other vendors?</h3>
<p>The host command implementation described here is the Thales payShield one. For key calculations for other vendors, see the browser tools such as the <a href="/tools/app/thales-keys">Thales key tools</a> and the key block calculators.</p>
`;var o=[{id:`what-the-hsm-does-in-a-payment-flow`,text:`What the HSM does in a payment flow`},{id:`why-simulate-it`,text:`Why simulate it`},{id:`what-the-simulator-implements`,text:`What the simulator implements`},{id:`the-wire-format`,text:`The wire format`},{id:`worked-example-1-health-check-with-no`,text:`Worked example 1: health check with NO`},{id:`worked-example-2-what-a-ca-pin-translation-does`,text:`Worked example 2: what a CA PIN translation does`},{id:`sending-commands-by-hand`,text:`Sending commands by hand`},{id:`common-mistakes`,text:`Common mistakes`},{id:`faq`,text:`FAQ`}];var d=[{id:`/simulator/hsm`,label:`HSM Simulator`,blurb:`A Thales payShield 10K emulator: send host commands over TCP and read the decoded request and response.`,href:`/simulator/hsm`}];export{e as html,t as tail,o as toc,d as tools};