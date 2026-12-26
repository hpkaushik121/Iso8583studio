var e=`<p>This guide takes ISO8583Studio's <a href="/simulator/host">Host Simulator</a> from a fresh install to a running host that approves a POS purchase, with the exact settings and the bytes you should see. It then covers the other two gateway modes, Client and Proxy, and the settings that most often stop a first connection.</p>
<h2 id="choose-the-gateway-mode-by-who-connects-to-whom">Choose the gateway mode by who connects to whom</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Mode</th>
<th>The simulator...</th>
<th>Use it when</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>Server</strong></td>
<td>listens for connections and answers requests from its rules</td>
<td>Your terminal, ATM or middleware needs a host to talk to</td>
</tr>
<tr>
<td><strong>Client</strong></td>
<td>connects out to a host and sends messages you compose</td>
<td>You are testing a host or switch and need a terminal-side sender</td>
</tr>
<tr>
<td><strong>Proxy</strong></td>
<td>listens on one side and forwards to a real host on the other</td>
<td>You want to log, inspect or reformat traffic between two existing systems</td>
</tr>
</tbody>
</table></div><p>Pick the mode by connection direction, not by business role. If your system opens the TCP connection, the simulator is the Server.</p>
`;var t=`<h2 id="worked-example-a-server-for-a-pos-terminal">Worked example: a Server for a POS terminal</h2>
<p>The goal: a terminal on the same machine connects to port 5000, sends a 0200 purchase in a packed-BCD dialect with a TPDU and a 2-byte length header, and gets a 0210 approval.</p>
<h3 id="1-create-the-configuration">1. Create the configuration</h3>
<p>Open <strong>Host Simulator</strong> from the home screen and click <strong>New configuration</strong>. The editor has four pages: <strong>Gateway Type</strong>, <strong>Transmission Settings</strong>, <strong>Log Settings</strong> and <strong>Advanced Options</strong>.</p>
<h3 id="2-gateway-type">2. Gateway Type</h3>
<ul>
<li>Select <strong>Server</strong> (&quot;Accept incoming connections&quot;).</li>
<li><strong>Simulator Name</strong>: <code>POS host 5000</code>. <strong>Description</strong>: what it is for.</li>
</ul>
<h3 id="3-transmission-settings">3. Transmission Settings</h3>
<ul>
<li><strong>Transmission type</strong>: <strong>Synchronous</strong> (wait for the response before the next request). Choose <strong>Asynchronous</strong> for links that carry several requests at once.</li>
<li><strong>Incoming Connections</strong>: connection type <strong>TCP/IP</strong>. Under <strong>Network Configuration</strong>, <strong>IP Address</strong> <code>127.0.0.1</code> and <strong>Port</strong> <code>5000</code>. Leave the IP address blank to listen on every interface (needed if the terminal is another device on the network).</li>
<li><strong>Incoming Message Length</strong>: <code>BCD</code>, the 2-byte header this terminal uses (<code>00 74</code> for a 74-byte message). Use <code>HEX_HL</code> for a 2-byte binary big-endian header, <code>STRING_4</code> for four ASCII digits, <code>HEX_LH</code> for little-endian, <code>NONE</code> for no header.</li>
<li><strong>Additional Settings</strong>: <strong>Connection Timeout</strong> 30 seconds, <strong>Max Concurrent Connections</strong> 100 (the defaults).</li>
</ul>
<h3 id="4-log-settings">4. Log Settings</h3>
<ul>
<li><strong>Logfile name</strong> and <strong>Max size (MB)</strong> (defaults <code>logs.txt</code> and 10).</li>
<li>Tick <strong>Write Raw data</strong> and <strong>Parsed data</strong>. Raw hex is what you will need when the parse looks wrong.</li>
</ul>
<p>Click <strong>Save All Configurations</strong>, then <strong>Launch Host Simulator</strong>.</p>
<h3 id="5-check-the-field-template">5. Check the field template</h3>
<p>In the running simulator, open the <strong>ISO8583 Template</strong> tab. The default template already matches this terminal: TPDU on, packed BCD MTI and numeric fields, <code>AN</code> text fields, one-byte BCD length prefixes. For other dialects, change field definitions here: <strong>Bit Type</strong> (<code>BCD</code>, <code>BINARY</code>, <code>AN</code>, <code>ANS</code>), <strong>Bit Length</strong> (<code>FIXED</code>, <code>LLVAR</code>, <code>LLLVAR</code>), <strong>Max Length</strong>. The advanced options hold <strong>Iso8583 use Ascii</strong> (ASCII MTI and length prefixes) and <strong>Don't use TPDU Header</strong>.</p>
<h3 id="6-add-a-response-rule">6. Add a response rule</h3>
<p>Open the <strong>Settings</strong> tab (<strong>Transaction Simulator</strong>) and add a transaction:</p>
<ul>
<li><strong>Description</strong> <code>Purchase approve</code>, <strong>MTI</strong> <code>0200</code>, <strong>Processing Code</strong> <code>000000</code>.</li>
<li>Fields: 3, 4, 11, 24, 41, 42 = <code>[SV]</code> (copy from request); 12 = <code>[TIME]</code>; 13 = <code>[DATE]</code>; 37 = <code>[AUTO]</code>; 38 = <code>[RAND]</code>; 39 = <code>00</code>.</li>
</ul>
<p>Add a second one for <strong>MTI</strong> <code>0800</code>, <strong>Processing Code</strong> <code>*</code>, fields 11, 24 and 41 = <code>[SV]</code>, 39 = <code>00</code>, so the terminal's echo test is answered. Click <strong>Save All</strong>. The <a href="/blogs/host-simulator-transaction-rules">transaction rules guide</a> explains matching and every placeholder.</p>
<h3 id="7-start-and-send-a-test">7. Start and send a test</h3>
<p>On the <strong>ISO8583 Transaction</strong> tab click <strong>Start</strong>. The status changes from &quot;Gateway Stopped&quot; and the connection count updates as clients connect.</p>
<p>Send this request from the terminal, or from a script (the <a href="/blogs/host-simulator-tcp-connections">TCP connections guide</a> has a 20-line Python client):</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>00 74 60 00 01 00 00 02 00 30 20 05 80 20 C0 00 00 00 00 00 00 00 00 00 25 00 00 01 23 00 21 00
01 00 36 47 61 73 90 01 01 01 19 D2 91 22 01 10 00 00 00 00 00 54 45 52 4D 30 30 30 31 4D 45 52
43 48 41 4E 54 30 30 30 30 30 30 31
</code></pre></figure>
<p>That is a 0200 for 25.00, STAN <code>000123</code>, terminal <code>TERM0001</code>, with fields 3, 4, 11, 22, 24, 25, 35, 41 and 42. The simulator answers with a 0210 like this one (time, date, RRN and authorization code vary):</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>00 74 60 00 00 00 00 02 10 30 38 01 00 0E C0 00 00 00 00 00 00 00 00 00 25 00 00 01 23 26 12 17
10 30 15 12 17 00 01 00 00 00 00 00 01 34 38 32 39 31 33 30 30 54 45 52 4D 30 30 30 31 4D 45 52
43 48 41 4E 54 30 30 30 30 30 30 31
</code></pre></figure>
<p>Field 39 is <code>30 30</code> (<code>00</code>, approved). The tab shows <strong>Formatted Request</strong>, <strong>Formatted Response</strong>, <strong>Raw Request (Hex)</strong> and <strong>Raw Response (Hex)</strong>; the <strong>Logs</strong> tab keeps the history.</p>
<h3 id="8-make-it-misbehave">8. Make it misbehave</h3>
<p>Two controls on the same tab are useful as soon as the happy path works:</p>
<ul>
<li><strong>Hold</strong>: with a number of seconds set (default 60), the simulator holds each response until the timer runs out or you press <strong>Send</strong>. Set it above your terminal's timeout to force the reversal path.</li>
<li><strong>SIM</strong> opens the simulation settings: response delay and jitter, dropped or late responses, refused or reset connections, and a weighted decline mix for field 39 via the <code>[SIMRC]</code> placeholder.</li>
</ul>
<h2 id="client-mode">Client mode</h2>
<p>In <strong>Client</strong> mode the simulator connects out. Under <strong>Outgoing Connections</strong>, set <strong>Destination Server</strong> (IP and port) and <strong>Outgoing Message Length</strong> to match the host you are testing. Then use the <strong>Send Message</strong> tab: compose the MTI, TPDU and fields (the wire hex updates as you edit), or <strong>Paste &amp; Decode</strong> a captured hex. Saved messages can be exported and imported as JSON. In asynchronous mode use <strong>Connect</strong> first to keep one connection open across sends. The <strong>Load Test</strong> tab sends the same message repeatedly to measure the host's throughput and latency.</p>
<h2 id="proxy-mode">Proxy mode</h2>
<p>In <strong>Proxy</strong> mode the simulator listens on the incoming side and forwards each request to the destination, returning the host's response to the client. Incoming and outgoing sides have separate length settings and separate field templates (<strong>Source</strong> and <strong>Destination</strong>), so the proxy can join a terminal using a BCD-style header to a host using a binary one. Every message is logged in both directions, which makes it a good way to capture traffic between two systems you do not control.</p>
<h2 id="other-connection-types">Other connection types</h2>
<p>Besides TCP/IP, each side can be <strong>RS232</strong> (COM port and baud rate), <strong>Dial-up</strong> (phone number) or <strong>REST API</strong>. REST mode carries the message as JSON, XML, hex or plain key-value text over HTTP; see <a href="/blogs/host-simulator-rest-api-testing">REST API mode</a>.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Wrong length header type.</strong> <code>BCD</code> and <code>HEX_HL</code> are both 2 bytes but encode the length differently (<code>00 74</code> versus <code>00 4A</code> for 74). A mismatch usually shows up as the client timing out.</li>
<li><strong>No rule for the request.</strong> If no transaction matches the MTI and processing code, nothing is sent and the log shows &quot;INPUT DATA IS NULL OR EMPTY, CHECK IF CONFIGURATION IS AVAILABLE&quot;.</li>
<li><strong>Listening on 127.0.0.1 for a device on the network.</strong> Clear the IP address or set the machine's LAN address.</li>
<li><strong>Firewall prompt dismissed.</strong> On Windows, allow the app through the firewall the first time it listens, or remote clients will be refused.</li>
<li><strong>TPDU expectations.</strong> The response TPDU is the <strong>Fixed response Header</strong> from the template's advanced options, or <code>60 00 00 00 00</code>. It is not the request TPDU with addresses swapped. Set it if your terminal checks it.</li>
<li><strong>Editing the configuration while running.</strong> Stop the simulator, change and save, then start it again so the new settings are used.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="can-i-run-several-host-simulators-at-once">Can I run several host simulators at once?</h3>
<p>Yes. Each configuration launches in its own tab, and each can listen on its own port. Two configurations cannot share a port.</p>
<h3 id="where-are-configurations-stored-and-can-i-share-them">Where are configurations stored, and can I share them?</h3>
<p>They are saved by the app between sessions. Use the export button in the configuration list to write a profile file, and <strong>Import a profile from file</strong> on another machine. Transaction rules can also be exported on their own from the Settings tab.</p>
<h3 id="does-the-simulator-need-the-terminal-to-send-a-network-management-message-first">Does the simulator need the terminal to send a network management message first?</h3>
<p>No. It answers whatever matches a rule. Add an 0800 rule if your terminal expects an echo or sign-on response before it will transact.</p>
<h3 id="which-port-should-i-use">Which port should I use?</h3>
<p>Any free port above 1024 that your team agrees on. Avoid ports used by other local services. Clients in Docker need the host's LAN address, not <code>127.0.0.1</code>.</p>
<h3 id="is-the-host-simulator-free">Is the Host Simulator free?</h3>
<p>Yes. ISO8583Studio is free and open source under the AGPL v3, for Windows, macOS and Linux, from <a href="/download">the download page</a>.</p>
`;var o=[{id:`choose-the-gateway-mode-by-who-connects-to-whom`,text:`Choose the gateway mode by who connects to whom`},{id:`worked-example-a-server-for-a-pos-terminal`,text:`Worked example: a Server for a POS terminal`},{id:`client-mode`,text:`Client mode`},{id:`proxy-mode`,text:`Proxy mode`},{id:`other-connection-types`,text:`Other connection types`},{id:`common-mistakes`,text:`Common mistakes`},{id:`faq`,text:`FAQ`}];var n=[{id:`/simulator/host`,label:`Host Simulator`,blurb:`An ISO 8583 host in server, client or proxy mode, with transaction rules, templates and a decoded message log.`,href:`/simulator/host`}];export{e as html,t as tail,o as toc,n as tools};