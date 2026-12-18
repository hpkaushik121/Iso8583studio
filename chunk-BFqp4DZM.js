var e=`<p>A <strong>Thales payShield</strong> is driven by <strong>host commands</strong>: short ASCII messages sent over TCP, each starting with a two-character command code and answered by a response whose code is one higher. <code>NC</code> is answered by <code>ND</code>, <code>A0</code> by <code>A1</code>, <code>CA</code> by <code>CB</code>. The <strong>ISO8583Studio HSM Simulator</strong> implements 41 of the payShield 10K commands, so the exchanges below can be sent to a laptop instead of a rack.</p>
<p>This article takes three commands that almost every integration uses, <code>NC</code> (diagnostics), <code>A0</code> (generate a key) and <code>CA</code> (translate a PIN block from a terminal key to a zone key), and decodes each one field by field. The keys are the published payShield <strong>test LMK</strong> and made-up test keys; none of the values below protect anything.</p>
<h2 id="how-a-command-is-framed">How a command is framed</h2>
<p>Every command and response on the TCP link has the same envelope:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Part</th>
<th>Size</th>
<th>Content</th>
</tr>
</thead>
<tbody>
<tr>
<td>Length</td>
<td>2 bytes, binary, big-endian</td>
<td>Number of bytes that follow</td>
</tr>
<tr>
<td>Message header</td>
<td>Configured on the HSM, 4 characters here</td>
<td>Any text; the HSM copies it into the response so the host can match replies to requests</td>
</tr>
<tr>
<td>Command code</td>
<td>2 characters</td>
<td><code>NC</code>, <code>A0</code>, <code>CA</code>, \u2026</td>
</tr>
<tr>
<td>Command data</td>
<td>Variable</td>
<td>Fields in a fixed order, no separators unless the command defines one</td>
</tr>
</tbody>
</table></div><p>The diagnostics command with header <code>0001</code> is six characters, <code>0001NC</code>, so the bytes on the wire are:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>00 06 30 30 30 31 4E 43
\u2514\u2500\u252C\u2500\u2518 \u2514\u2500\u2500\u2500\u2500\u252C\u2500\u2500\u2500\u2500\u2518 \u2514\u2500\u252C\u2500\u2518
length   &quot;0001&quot;    &quot;NC&quot;
</code></pre></figure>
<p>Leaving out the two length bytes, or sending the length as ASCII digits, is the most common reason a first connection gets no answer at all: the HSM reads <code>30 30</code> as a length of 12,336 bytes and waits for the rest.</p>
<p>A minimal client, enough to send any command in this article to the simulator or to a real unit on its host port (1500 by default):</p>
<figure class="code-block"><figcaption>python</figcaption><pre><code>import socket, struct

def send(command, host=&quot;127.0.0.1&quot;, port=1500, header=&quot;0001&quot;):
    body = (header + command).encode(&quot;ascii&quot;)
    with socket.create_connection((host, port)) as s:
        s.sendall(struct.pack(&quot;&gt;H&quot;, len(body)) + body)
        length = struct.unpack(&quot;&gt;H&quot;, s.recv(2))[0]
        return s.recv(length).decode(&quot;ascii&quot;)

print(send(&quot;NC&quot;))
</code></pre></figure>
`;var t=`<h2 id="nc-perform-diagnostics">NC: perform diagnostics</h2>
<p><code>NC</code> takes no data. The HSM answers with the check value of its LMK and its firmware number. The Host Programmer's Manual gives this response for a unit loaded with the test LMK (shown here with header <code>0001</code>):</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>0001ND002686047444912422 0007-E000
</code></pre></figure>
<p>(The space is added here for reading; the response has none.)</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Characters</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>Header</td>
<td><code>0001</code></td>
<td>Echoed from the command</td>
</tr>
<tr>
<td>Response code</td>
<td><code>ND</code></td>
<td><code>NC</code> + 1</td>
</tr>
<tr>
<td>Error code</td>
<td><code>00</code></td>
<td>No error</td>
</tr>
<tr>
<td>LMK check value</td>
<td><code>2686047444912422</code></td>
<td>Identifies the LMK loaded in the HSM</td>
</tr>
<tr>
<td>Firmware number</td>
<td><code>0007-E000</code></td>
<td>Firmware installed</td>
</tr>
</tbody>
</table></div><p>Hosts send <code>NC</code> at start-up and as a keep-alive. The check value is the part to compare: if it differs from the one recorded at the key ceremony, the HSM holds a different LMK and every key your application has stored under the old one will fail with a parity error.</p>
<h2 id="a0-generate-a-key">A0: generate a key</h2>
<p><code>A0</code> generates a random DES or TDES key and returns it encrypted under the LMK. This command asks for a double-length <strong>ZPK</strong> (zone PIN key):</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>0001A00001U
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Characters</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>Header</td>
<td><code>0001</code></td>
<td></td>
</tr>
<tr>
<td>Command code</td>
<td><code>A0</code></td>
<td>The second character is a zero</td>
</tr>
<tr>
<td>Mode</td>
<td><code>0</code></td>
<td>Generate the key for use by this HSM only (<code>1</code> would also export it under a ZMK or TMK)</td>
</tr>
<tr>
<td>Key type</td>
<td><code>001</code></td>
<td>ZPK, held under LMK pair 06-07</td>
</tr>
<tr>
<td>Key scheme (LMK)</td>
<td><code>U</code></td>
<td>Double-length TDES key, variant scheme</td>
</tr>
</tbody>
</table></div><p>The response has this shape; the key is random, so the 32 hex characters and the check value are different on every call:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>0001A100U&lt;32 hex characters&gt;&lt;6 hex characters&gt;
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Size</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>Header, response code, error code</td>
<td><code>0001</code>, <code>A1</code>, <code>00</code></td>
<td></td>
</tr>
<tr>
<td>Key under the LMK</td>
<td><code>U</code> + 32 hex</td>
<td>The new ZPK, encrypted under LMK pair 06-07</td>
</tr>
<tr>
<td>Key check value</td>
<td>6 hex</td>
<td>First three bytes of the clear key encrypting eight zero bytes</td>
</tr>
</tbody>
</table></div><p>The clear key never appears. The host stores the <code>U\u2026</code> value and hands it back to the HSM whenever the key is needed, which is exactly what the next command does.</p>
<p>The key type code decides which LMK pair protects the key and therefore which commands will accept it. <code>001</code> is a ZPK (LMK 06-07) and <code>002</code> a TPK (LMK 14-15 in the classic configuration). A key generated as one type and presented as another decrypts to the wrong value and is rejected with error <code>10</code> or <code>11</code>.</p>
<h2 id="ca-translate-a-pin-block-from-tpk-to-zpk">CA: translate a PIN block from TPK to ZPK</h2>
<p>A terminal encrypts the PIN block under its <strong>TPK</strong>. The acquirer cannot forward it like that, because the next hop shares a <strong>ZPK</strong> with the acquirer and knows nothing about the terminal's key. <code>CA</code> asks the HSM to decrypt under one key and re-encrypt under the other, inside the HSM, so the clear PIN never exists on the host.</p>
<p>The example uses these test values:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>PIN, PAN</td>
<td><code>1234</code>, <code>4111111111111111</code></td>
</tr>
<tr>
<td>Clear PIN block, ISO format 0</td>
<td><code>041225EEEEEEEEEE</code></td>
</tr>
<tr>
<td>TPK (clear)</td>
<td><code>C1D0F8FB4958670DBA40AB1F3752EF0D</code>, KCV <code>2DAF03</code></td>
</tr>
<tr>
<td>ZPK (clear)</td>
<td><code>0123456789ABCDEFFEDCBA9876543210</code>, KCV <code>08D7B4</code></td>
</tr>
<tr>
<td>TPK under test LMK pair 14-15</td>
<td><code>U2D099571BF46593E3BAA203C67757FBB</code></td>
</tr>
<tr>
<td>ZPK under test LMK pair 06-07</td>
<td><code>U063A0E7C0F2124E56192A4510F395ED7</code></td>
</tr>
<tr>
<td>PIN block under the TPK</td>
<td><code>542157AB0FFFA058</code></td>
</tr>
</tbody>
</table></div><p>The command, 106 characters (length prefix <code>00 6A</code>):</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>0001CAU2D099571BF46593E3BAA203C67757FBBU063A0E7C0F2124E56192A4510F395ED712542157AB0FFFA0580101111111111111
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>#</th>
<th>Field</th>
<th>Characters</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td>Header</td>
<td><code>0001</code></td>
<td></td>
</tr>
<tr>
<td>2</td>
<td>Command code</td>
<td><code>CA</code></td>
<td></td>
</tr>
<tr>
<td>3</td>
<td>Source TPK</td>
<td><code>U2D099571BF46593E3BAA203C67757FBB</code></td>
<td>The key the PIN block arrived under, itself encrypted under LMK pair 14-15</td>
</tr>
<tr>
<td>4</td>
<td>Destination ZPK</td>
<td><code>U063A0E7C0F2124E56192A4510F395ED7</code></td>
<td>The key to translate to, encrypted under LMK pair 06-07</td>
</tr>
<tr>
<td>5</td>
<td>Maximum PIN length</td>
<td><code>12</code></td>
<td></td>
</tr>
<tr>
<td>6</td>
<td>Source PIN block</td>
<td><code>542157AB0FFFA058</code></td>
<td>As received from the terminal</td>
</tr>
<tr>
<td>7</td>
<td>Source format</td>
<td><code>01</code></td>
<td>payShield code <code>01</code> is ISO 9564-1 format 0</td>
</tr>
<tr>
<td>8</td>
<td>Destination format</td>
<td><code>01</code></td>
<td>Same format out</td>
</tr>
<tr>
<td>9</td>
<td>Account number</td>
<td><code>111111111111</code></td>
<td>The 12 rightmost PAN digits, excluding the check digit</td>
</tr>
</tbody>
</table></div><p>The response, 28 characters:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>0001CB00042A3D408A1977DDE901
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Characters</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>Header</td>
<td><code>0001</code></td>
<td></td>
</tr>
<tr>
<td>Response code</td>
<td><code>CB</code></td>
<td></td>
</tr>
<tr>
<td>Error code</td>
<td><code>00</code></td>
<td>No error</td>
</tr>
<tr>
<td>PIN length</td>
<td><code>04</code></td>
<td>The HSM found a 4-digit PIN in the block</td>
</tr>
<tr>
<td>Destination PIN block</td>
<td><code>2A3D408A1977DDE9</code></td>
<td>The same PIN block, now under the ZPK</td>
</tr>
<tr>
<td>Destination format</td>
<td><code>01</code></td>
<td></td>
</tr>
</tbody>
</table></div><p>The result can be checked outside the HSM because the test keys are known: <code>2A3D408A1977DDE9</code> decrypted with the clear ZPK gives <code>041225EEEEEEEEEE</code> again. With real keys only the HSM can do that. The <a href="/tools/app/pin-block-calculator">PIN block calculator</a> builds and decrypts the block, and the <a href="/tools/app/thales-keys">Thales key calculator</a> reproduces the two <code>U\u2026</code> values from the clear keys and the test LMK.</p>
<p>Two details of this command cause most of the failed translations:</p>
<ul>
<li><strong>The format code is not the ISO format number.</strong> payShield <code>01</code> is ISO format 0. ISO format 1 is payShield <code>05</code>, and ISO format 3 is payShield <code>47</code>.</li>
<li><strong>The account number is twelve digits, not the PAN.</strong> Sending the leftmost twelve, or including the check digit, makes the HSM remove the wrong PAN from the block. The digits it recovers are then not a valid PIN and the command returns error <code>20</code>.</li>
</ul>
<p>On a unit configured for PCI HSM compliance a TPK is held under LMK pair 36-37 variant 7 rather than 14-15, so the <code>U\u2026</code> value for the same clear TPK is different. The command layout does not change.</p>
<h2 id="reading-the-error-code">Reading the error code</h2>
<p>The two characters after the response code are part of the interface. The ones these three commands return most often:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Error</th>
<th>Meaning</th>
<th>Usual cause</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>00</code></td>
<td>No error</td>
<td></td>
</tr>
<tr>
<td><code>10</code></td>
<td>Source key parity error</td>
<td>The TPK was encrypted under a different LMK, or is not a TPK</td>
</tr>
<tr>
<td><code>11</code></td>
<td>Destination key parity error</td>
<td>The same, for the ZPK</td>
</tr>
<tr>
<td><code>15</code></td>
<td>Invalid input data</td>
<td>A field is short, long or contains a non-hex character; the fields after it are misaligned</td>
</tr>
<tr>
<td><code>20</code></td>
<td>PIN block does not contain valid values</td>
<td>Wrong key, wrong account number or wrong source format</td>
</tr>
<tr>
<td><code>23</code></td>
<td>Invalid PIN block format code</td>
<td>A format the HSM does not support or has disabled</td>
</tr>
<tr>
<td><code>24</code></td>
<td>PIN is fewer than 4 or more than 12 digits long</td>
<td>Usually the same causes as <code>20</code></td>
</tr>
<tr>
<td><code>68</code></td>
<td>Command has been disabled</td>
<td>Switched off in the HSM's security settings</td>
</tr>
</tbody>
</table></div><p><code>10</code> and <code>11</code> point at keys and <code>15</code> at message construction, so they are fixed in different places: the first two in the key store, the last in the code that builds the command. The <a href="/blogs/thales-payshield-host-commands-complete-list">complete list of payShield host commands</a> has every command the simulator answers and the full error table.</p>
<h2 id="when-a-command-fails">When a command fails</h2>
<ol>
<li>Check the length prefix and the header length first. A header one character longer than the HSM is configured for shifts the command code, and the HSM answers with an error for a command you did not send.</li>
<li>Send <code>NC</code> and compare the LMK check value. If it is not the one you expect, stop: no stored key will work.</li>
<li>Count the characters of each field against the table for the command. Error <code>15</code> almost always means one field is the wrong width.</li>
<li>Recompute the key check value of each key from its clear test value and compare it with the one recorded when the key was created.</li>
<li>Only then look at the PIN block, the format codes and the account number.</li>
</ol>
<h2 id="conclusion">Conclusion</h2>
<p>A payShield host command is a length, a header, a two-character code and fields in a fixed order; the response is the code plus one, a two-character error code and the result. <code>NC</code> proves the link and the LMK, <code>A0</code> creates keys that only the HSM can read, and <code>CA</code> moves a PIN block from one key to another without exposing the PIN. The <a href="/simulator/hsm">HSM Simulator</a> answers all three over TCP with the test LMK, so each table above can be reproduced before any hardware is involved.</p>
`;var d=[{id:`how-a-command-is-framed`,text:`How a command is framed`},{id:`nc-perform-diagnostics`,text:`NC: perform diagnostics`},{id:`a0-generate-a-key`,text:`A0: generate a key`},{id:`ca-translate-a-pin-block-from-tpk-to-zpk`,text:`CA: translate a PIN block from TPK to ZPK`},{id:`reading-the-error-code`,text:`Reading the error code`},{id:`when-a-command-fails`,text:`When a command fails`},{id:`conclusion`,text:`Conclusion`}];var n=[{id:`/simulator/hsm`,label:`HSM Simulator`,blurb:`A Thales payShield 10K emulator: send host commands over TCP and read the decoded request and response.`,href:`/simulator/hsm`},{id:`thales-keys`,label:`Thales Keys`,blurb:`Thales payShield key handling: encrypt and decrypt keys under LMK variants, derive types such as ZMK, ZPK and TMK, and check KCVs.`,href:`/tools/app/thales-keys`},{id:`pin-block-calculator`,label:`PIN Block Calculator`,blurb:`Build and decode clear ISO 9564 PIN blocks in formats 0 to 4 from PIN and PAN, plus the ANSI X9.8, ECI, IBM and Visa layouts.`,href:`/tools/app/pin-block-calculator`}];export{e as html,t as tail,d as toc,n as tools};