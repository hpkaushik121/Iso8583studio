var e=`<p>A hardware HSM is the right place for production keys and the wrong dependency for everyday development. When the only HSM is a shared lab box, every developer and every CI run waits for it, and a bad key import by one person breaks everyone's tests. This post shows how to move the development and test loop onto ISO8583Studio's <a href="/simulator/hsm">HSM Simulator</a>: connecting a client, getting the framing right, testing failure handling, and what still has to happen on real hardware.</p>
<h2 id="what-changes-and-what-does-not">What changes, and what does not</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th></th>
<th>Shared hardware HSM</th>
<th>HSM Simulator on each machine</th>
</tr>
</thead>
<tbody>
<tr>
<td>Availability</td>
<td>Booked, shared, sometimes down</td>
<td>Starts in seconds, one per developer or CI job</td>
</tr>
<tr>
<td>Keys</td>
<td>Real key ceremony, LMK on smart cards</td>
<td>Test LMK generated per slot on <strong>Key Management</strong></td>
</tr>
<tr>
<td>Visibility</td>
<td>Error code only</td>
<td>Each processing step logged: fields, key decryption, clear PIN blocks</td>
</tr>
<tr>
<td>Failure testing</td>
<td>Hard to provoke</td>
<td>Delays, dropped responses, refused connections, injected error codes</td>
</tr>
<tr>
<td>Cost</td>
<td>Appliance, support, rack space</td>
<td>Free</td>
</tr>
<tr>
<td>Security</td>
<td>Tamper-resistant, certified device</td>
<td>None: clear keys appear in logs. Test data only</td>
</tr>
<tr>
<td>Final validation</td>
<td>Yes</td>
<td>No</td>
</tr>
</tbody>
</table></div><p>The simulator replaces the HSM for writing and debugging the integration. It does not replace a test run against your production HSM model, firmware and LMK before go-live.</p>
`;var t=`<h2 id="worked-example-a-client-that-talks-to-the-simulator">Worked example: a client that talks to the simulator</h2>
<h3 id="1-configure-the-simulator">1. Configure the simulator</h3>
<p>Create an HSM Simulator configuration. On the <strong>Network</strong> tab:</p>
<ul>
<li>address <code>127.0.0.1</code>, port <code>8080</code> (the defaults);</li>
<li><strong>TCP/IP Length Header</strong>: on, if your application frames messages with a 2-byte length (most payShield integrations over TCP do);</li>
<li><strong>Message Header Length</strong>: <code>4</code>, the number of header characters your application sends before the command code.</li>
</ul>
<p>Start it from the <strong>HSM Handler</strong> tab, then open <strong>Key Management</strong> and generate the LMK for slot <code>00</code>. Without an LMK, every command except <code>NC</code>, <code>NO</code>, <code>VR</code>, <code>VT</code> and <code>GK</code> returns error <code>15</code>.</p>
<h3 id="2-send-a-status-command">2. Send a status command</h3>
<p>This Python function frames a command with a 2-byte big-endian length, sends it and reads exactly one response:</p>
<figure class="code-block"><figcaption>python</figcaption><pre><code>import socket, struct

def hsm_call(cmd: str, host=&quot;127.0.0.1&quot;, port=8080, timeout=5.0) -&gt; str:
    body = cmd.encode(&quot;latin-1&quot;)
    with socket.create_connection((host, port), timeout=timeout) as s:
        s.sendall(struct.pack(&quot;&gt;H&quot;, len(body)) + body)
        n = struct.unpack(&quot;&gt;H&quot;, recv_exact(s, 2))[0]
        return recv_exact(s, n).decode(&quot;latin-1&quot;)

def recv_exact(s, n):
    buf = b&quot;&quot;
    while len(buf) &lt; n:
        chunk = s.recv(n - len(buf))
        if not chunk:
            raise ConnectionError(&quot;HSM closed the connection&quot;)
        buf += chunk
    return buf

print(hsm_call(&quot;0000NO00&quot;))   # 0000NP0031641448-000119100
</code></pre></figure>
<p>On the wire:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>request   00 08 30 30 30 30 4E 4F 30 30
response  00 1A 30 30 30 30 4E 50 30 30 33 31 36 34 31 34 34 38 2D 30 30 30 31 31 39 31 30 30
</code></pre></figure>
<p>The response is header <code>0000</code>, response code <code>NP</code> (<code>NO</code> with the second letter advanced by one), error code <code>00</code>, then status data: I/O buffer size <code>3</code>, Ethernet type <code>1</code>, <code>64</code> TCP sockets, firmware <code>1448-0001</code>, DSP fitted <code>1</code>, DSP firmware <code>9100</code>.</p>
<p>Always check characters 7 and 8 (the error code) before reading any data field. A real payShield and the simulator both return only header, response code and error code when the error code is not <code>00</code>.</p>
<h3 id="3-when-the-framing-is-wrong">3. When the framing is wrong</h3>
<p>How the simulator reads a request decides what a mismatch looks like:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Client sends</th>
<th>Simulator setting</th>
<th>What happens</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>00 08</code> + <code>0000NO00</code></td>
<td>Length header on</td>
<td>Correct: reads 2 bytes of length, then exactly 8 bytes</td>
</tr>
<tr>
<td><code>0000NO00</code> (no length)</td>
<td>Length header on</td>
<td>The first two characters <code>00</code> are read as a length of <code>0x3030</code> = 12,336 bytes. The simulator waits for them and the client times out</td>
</tr>
<tr>
<td><code>00 08</code> + <code>0000NO00</code></td>
<td>Length header off</td>
<td>The length bytes become part of the header, every field shifts by two, and the command code is wrong</td>
</tr>
<tr>
<td><code>0000NO00</code></td>
<td>Length header off</td>
<td>Correct: the simulator takes whatever arrived in one read as one command</td>
</tr>
<tr>
<td><code>000000NO00</code> (6-char header)</td>
<td>Header length 4</td>
<td>The command code is read as <code>00</code>; the simulator does not recognise it</td>
</tr>
</tbody>
</table></div><p>The second row is the most common first-day problem: nothing comes back at all. If a client hangs on its very first command, check the length header setting before anything else.</p>
<h3 id="4-a-real-command-flow">4. A real command flow</h3>
<p>With an LMK loaded, a typical acquirer test is:</p>
<ol>
<li><code>A0</code> to generate a TPK and a ZPK (each returned encrypted under the LMK).</li>
<li>Store those cryptograms where your application keeps keys.</li>
<li>Build a PIN block on the test terminal side under the clear TPK, and send <code>CA</code> with both key cryptograms, the PIN block, formats and the 12-digit account number.</li>
<li>Check the <code>CB</code> response: error <code>00</code>, PIN length, new PIN block under the ZPK.</li>
</ol>
<p>Use keys generated by this simulator instance. Key cryptograms from a real HSM, or from a simulator with a different LMK, decrypt to different keys and give wrong results or errors. The <a href="/blogs/hsm-simulator-introduction">HSM simulator introduction</a> walks through the <code>CA</code> fields and the PIN block arithmetic.</p>
<h2 id="testing-failure-handling">Testing failure handling</h2>
<p>The simulator's simulation settings (&quot;Simulation Behaviour&quot;) produce the failures that are hard to get from a real HSM:</p>
<ul>
<li><strong>Response Latency &amp; Jitter</strong>: fixed or random delay per command, to test timeouts and connection pool sizing.</li>
<li><strong>Ramp Profile</strong>: delay that ramps up, holds and ramps down, for load tests.</li>
<li><strong>Timeouts / No Response</strong>: drop the response entirely, or answer after a long delay, optionally closing the connection.</li>
<li><strong>Connection Chaos</strong>: delay or refuse new connections, reset open ones, or write the response slowly.</li>
<li><strong>Error Injection</strong>: answer a share of commands with a payShield error code instead of the real result: <code>01</code> (verification failure), <code>15</code> (invalid input data), <code>42</code> (LMK error) or <code>A2</code> (HSM not authorised), optionally in bursts.</li>
<li><strong>Random seed</strong>: makes the random choices repeat run to run.</li>
</ul>
<p>Useful checks with these: the application gives up after its configured timeout and does not leave a transaction half-processed; it fails over to a second HSM if it has one; it treats <code>01</code> from a PIN verify as &quot;wrong PIN&quot; and other codes as system errors; it reconnects after a reset.</p>
<h2 id="in-ci">In CI</h2>
<p>The HSM Simulator is part of the desktop app, so it runs where the app runs: on a developer machine or a test box with a desktop session. For a CI job, run the app on a test machine reachable from the CI runners, give each pipeline its own port and configuration, and keep the configuration (network settings, simulation settings) exported with the test code. The <a href="/simulator/hsm-command-console">HSM console</a> in the same app can send a scripted scenario and a load test against it, which makes a quick smoke check before the main suite.</p>
<h2 id="before-go-live">Before go-live</h2>
<p>Hand over to the hardware HSM with:</p>
<ul>
<li>the list of commands and error codes your application uses;</li>
<li>captures of each command and response from the simulator;</li>
<li>the expected results for a set of test cards and keys, so the run on real hardware is a comparison, not an exploration.</li>
</ul>
<p>Expect differences in key cryptograms (different LMK), and check that every command your application sends is licensed and enabled on the production HSM.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Length header setting not matching the client.</strong> See the table above.</li>
<li><strong>Running without an LMK.</strong> Most commands return <code>15</code>.</li>
<li><strong>Real keys or card data in the simulator.</strong> Logs show clear keys and PIN blocks; use test values only.</li>
<li><strong>Treating the simulator as proof of production readiness.</strong> Run the same tests on the production HSM model.</li>
<li><strong>Reading data fields from an error response.</strong> Check the error code first; error responses carry no data.</li>
<li><strong>One shared simulator for parallel test runs.</strong> Give each run its own instance and port so tests do not interfere.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="can-the-simulator-run-headless-on-a-server">Can the simulator run headless on a server?</h3>
<p>It runs inside the desktop app, which needs a desktop session. Run it on a test machine or VM with a desktop and connect to it over TCP.</p>
<h3 id="will-my-application-work-unchanged-against-a-real-payshield">Will my application work unchanged against a real payShield?</h3>
<p>If it uses the same commands, framing and header length, the protocol is the same. Key cryptograms and LMK identifiers will differ, and the production HSM may have different commands licensed.</p>
<h3 id="how-do-i-test-hsm-timeouts">How do I test HSM timeouts?</h3>
<p>Turn on simulation, enable <strong>Timeouts / No Response</strong> and choose <strong>Drop response (no reply at all)</strong> or <strong>Answer very late</strong> with a delay longer than your client timeout.</p>
<h3 id="is-it-safe-to-use-real-keys">Is it safe to use real keys?</h3>
<p>No. The simulator is not a secure device and logs clear values for debugging. Use test LMKs, test keys and test cards only.</p>
<h3 id="where-can-i-check-the-cryptography-independently">Where can I check the cryptography independently?</h3>
<p>The browser tools: <a href="/tools/app/pin-block-calculator">PIN Block Calculator</a>, <a href="/tools/app/des-calculator">DES Calculator</a>, <a href="/tools/app/cvv-calculator">CVV Calculator</a> and <a href="/tools/app/thales-keys">Thales key tools</a>.</p>
`;var o=[{id:`what-changes-and-what-does-not`,text:`What changes, and what does not`},{id:`worked-example-a-client-that-talks-to-the-simulator`,text:`Worked example: a client that talks to the simulator`},{id:`testing-failure-handling`,text:`Testing failure handling`},{id:`in-ci`,text:`In CI`},{id:`before-go-live`,text:`Before go-live`},{id:`common-mistakes`,text:`Common mistakes`},{id:`faq`,text:`FAQ`}];var n=[{id:`/simulator/hsm`,label:`HSM Simulator`,blurb:`A Thales payShield 10K emulator: send host commands over TCP and read the decoded request and response.`,href:`/simulator/hsm`}];export{e as html,t as tail,o as toc,n as tools};