var e=`<p>TCP gives you a byte stream, not messages. Before an ISO 8583 host can parse anything, both ends must agree on where one message ends and the next begins. Almost every &quot;the host never answers&quot; ticket on a new link comes down to that agreement: the length header.</p>
<p>This post covers the framing options in ISO8583Studio's <a href="/simulator/host">Host Simulator</a>, shows the same message under each one byte by byte, and gives a short client script you can point at the simulator.</p>
<h2 id="how-a-tcp-payment-link-is-framed">How a TCP payment link is framed</h2>
<p>Each message is sent as:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>[length header][optional TPDU][MTI][bitmap][fields...]
</code></pre></figure>
<p>The receiver reads the header, learns how many bytes follow, and reads exactly that many. The header is not part of ISO 8583, so every network chooses its own. The common choices are:</p>
<ul>
<li><strong>2-byte binary, big-endian</strong>: the most common on host-to-host links.</li>
<li><strong>2-byte, high byte first, BCD-style</strong>: common on POS terminals; <code>00 74</code> means 74.</li>
<li><strong>4 ASCII digits</strong>: <code>0125</code> for 125 bytes; common on ASCII and some EBCDIC links.</li>
<li><strong>2-byte little-endian</strong>: rare, found in some older terminal stacks.</li>
<li><strong>No header</strong>: the receiver relies on the message structure or on one message per connection.</li>
</ul>
<p>In almost every dialect the header counts only the bytes after itself.</p>
`;var t=`<h2 id="the-framing-options-in-the-host-simulator">The framing options in the Host Simulator</h2>
<p>On the configuration's <strong>Transmission Settings</strong> page, <strong>Incoming Message Length</strong> sets the framing for the side that connects to the simulator, and <strong>Outgoing Message Length</strong> sets it for the side the simulator connects to (in Client and Proxy mode). The options are:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Option</th>
<th>Header size</th>
<th>Encoding for a 74-byte message</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>BCD</code> (default)</td>
<td>2 bytes</td>
<td><code>00 74</code> (hundreds in the first byte, last two digits packed in the second)</td>
</tr>
<tr>
<td><code>HEX_HL</code></td>
<td>2 bytes</td>
<td><code>00 4A</code> (binary, high byte first)</td>
</tr>
<tr>
<td><code>HEX_LH</code></td>
<td>2 bytes</td>
<td><code>4A 00</code> (binary, low byte first)</td>
</tr>
<tr>
<td><code>STRING_4</code></td>
<td>4 bytes</td>
<td><code>30 30 37 34</code> (ASCII <code>0074</code>)</td>
</tr>
<tr>
<td><code>NONE</code></td>
<td>0 bytes</td>
<td>nothing</td>
</tr>
</tbody>
</table></div><p>Note that the default, <code>BCD</code>, is not the same as a binary length. Under 100 bytes the two can look alike only when the decimal digits happen to match the hex, which they almost never do: 74 is <code>00 74</code> in BCD-style and <code>00 4A</code> in binary.</p>
<h2 id="worked-example-one-message-five-headers">Worked example: one message, five headers</h2>
<p>This is a 74-byte 0200 purchase in the simulator's default template (TPDU, BCD MTI, binary bitmap, packed numeric fields):</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>60 00 01 00 00 02 00 30 20 05 80 20 C0 00 00 00 00 00 00 00 00 00 25 00 00 01 23 00 21 00 01 00
36 47 61 73 90 01 01 01 19 D2 91 22 01 10 00 00 00 00 00 54 45 52 4D 30 30 30 31 4D 45 52 43 48
41 4E 54 30 30 30 30 30 30 31
</code></pre></figure>
<p>On the wire it starts like this under each option:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>BCD       00 74 60 00 01 00 00 02 00 30 20 ...
HEX_HL    00 4A 60 00 01 00 00 02 00 30 20 ...
HEX_LH    4A 00 60 00 01 00 00 02 00 30 20 ...
STRING_4  30 30 37 34 60 00 01 00 00 02 00 30 20 ...
NONE      60 00 01 00 00 02 00 30 20 ...
</code></pre></figure>
<p>A larger ASCII-dialect message of 125 bytes would be framed as <code>00 7D</code> (binary), <code>01 25</code> (BCD-style) or <code>30 31 32 35</code> (ASCII <code>0125</code>).</p>
<h3 id="what-goes-wrong-when-the-two-sides-disagree">What goes wrong when the two sides disagree</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Sender</th>
<th>Receiver</th>
<th>Result</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>00 74</code> (BCD-style)</td>
<td>binary</td>
<td>Receiver expects 116 bytes, gets 74, waits until it times out</td>
</tr>
<tr>
<td><code>00 4A</code> (binary)</td>
<td>BCD-style</td>
<td><code>4A</code> is not a valid BCD byte; receiver rejects the frame or reads a wrong length</td>
</tr>
<tr>
<td><code>30 30 37 34</code> (ASCII)</td>
<td>binary</td>
<td>Receiver reads <code>30 30</code> = 12,336 bytes and waits</td>
</tr>
<tr>
<td>no header</td>
<td>2-byte header</td>
<td>First two bytes of the TPDU (<code>60 00</code>) are taken as the length</td>
</tr>
</tbody>
</table></div><p>The timeout case is the nastiest because nothing is logged as an error until the timer fires.</p>
<h2 id="a-test-client-in-20-lines">A test client in 20 lines</h2>
<p>This Python script sends the message above with a BCD-style header to a simulator on port 5000 and prints the response. Change <code>frame()</code> to match the option you configured.</p>
<figure class="code-block"><figcaption>python</figcaption><pre><code>import socket

body = bytes.fromhex(
    &quot;600001000002003020058020C0000000000000000000250000012300210001003647&quot;
    &quot;61739001010119D29122011000000000005445524D303030314D45524348414E5430&quot;
    &quot;303030303031&quot;)

def frame(b):                        # BCD-style: hundreds, then last two digits packed
    n = len(b)
    return bytes([n // 100, ((n % 100) // 10) &lt;&lt; 4 | (n % 10)]) + b
    # HEX_HL:   n.to_bytes(2, &quot;big&quot;) + b
    # STRING_4: f&quot;{n:04d}&quot;.encode() + b

with socket.create_connection((&quot;127.0.0.1&quot;, 5000), timeout=30) as s:
    s.sendall(frame(body))
    hdr = s.recv(2)
    n = hdr[0] * 100 + (hdr[1] &gt;&gt; 4) * 10 + (hdr[1] &amp; 0x0F)
    resp = b&quot;&quot;
    while len(resp) &lt; n:
        resp += s.recv(n - len(resp))
    print(hdr.hex(), resp.hex())
</code></pre></figure>
<p>With a 0200 rule configured, the simulator answers with a 0210. See <a href="/blogs/host-simulator-transaction-rules">transaction rules</a> for building that rule.</p>
<h2 id="ports-interfaces-and-connections">Ports, interfaces and connections</h2>
<ul>
<li><strong>Port and IP address.</strong> Set them under <strong>Network Configuration</strong>. If the IP address is filled in, the simulator listens only on that address; leave it blank to listen on all interfaces. Use <code>127.0.0.1</code> when the client runs on the same machine and nothing else should reach it.</li>
<li><strong>Firewall.</strong> On Windows, approve the firewall prompt the first time the simulator listens, or clients on other machines cannot connect. On macOS, allow incoming connections for the app if asked.</li>
<li><strong>Containers.</strong> A client in Docker cannot reach <code>127.0.0.1</code> on the host. Use the host's LAN address (or <code>host.docker.internal</code> on Docker Desktop) and bind the simulator to an address the container can see.</li>
<li><strong>Max Concurrent Connections</strong> limits how many clients the simulator serves at once (default 100). Extra connections wait until a slot frees.</li>
<li><strong>Connection Timeout</strong> (seconds, default 30) is the maximum time the simulator waits for a request or a response before the exchange fails.</li>
<li><strong>Transmission type.</strong> <strong>Synchronous</strong> waits for the response before the next request on a connection. <strong>Asynchronous</strong> processes multiple requests concurrently, as on multiplexed host links.</li>
</ul>
<h2 id="tls">TLS</h2>
<p>The Host Simulator listens on plain TCP. That is what you want for field-level debugging, because the log shows the bytes as sent. If your client insists on TLS, put a TLS terminator such as stunnel or an nginx stream proxy in front of the simulator and point the client at it. Test the TLS handshake (certificate chain, hostname, protocol version) separately from the ISO 8583 dialog so a certificate error is not mistaken for a framing error.</p>
<h2 id="testing-bad-network-behaviour">Testing bad network behaviour</h2>
<p>The simulator's <strong>Simulation settings</strong> (the SIM button on the main tab) can degrade responses on purpose:</p>
<ul>
<li>fixed or random <strong>response delay</strong>, with optional jitter;</li>
<li>a share of requests whose response is <strong>dropped</strong>, or <strong>held</strong> for a set time (default 30 seconds), optionally closing the connection;</li>
<li><strong>connection chaos</strong>: delayed accept, refused connections, mid-stream resets and slow writes (bytes per second).</li>
</ul>
<p>Use these to check your client's read timeout, reconnect logic and reversal handling before a real host does it for you.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Assuming &quot;2-byte length&quot; means binary.</strong> Ask whether it is binary or BCD-style, and which byte comes first. Get a real capture from the other side if you can.</li>
<li><strong>Including the header in the count.</strong> A 74-byte message gets a header of 74, not 76, in nearly every dialect.</li>
<li><strong>Sending two messages in one write</strong> on a synchronous link. The Host Simulator reads what arrives in one burst as one message. Send one framed message, wait for the response, then send the next.</li>
<li><strong>Relying on the simulator to catch a wrong header value.</strong> It skips the configured number of header bytes and parses the rest, so it is more forgiving than most real hosts. Check the header bytes in its raw hex log yourself.</li>
<li><strong>Leaving the TPDU setting inconsistent.</strong> A TPDU on one side only shifts every byte by five.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="which-length-option-should-i-choose">Which length option should I choose?</h3>
<p>The one your counterparty uses. Host-to-host links are most often <code>HEX_HL</code> (2-byte binary big-endian). Many POS terminals use the BCD-style 2-byte header, the simulator's default. ASCII links often use <code>STRING_4</code>.</p>
<h3 id="does-the-length-include-the-tpdu">Does the length include the TPDU?</h3>
<p>Yes. The header counts every byte that follows it, including a TPDU if there is one.</p>
<h3 id="can-the-simulator-listen-and-connect-at-the-same-time">Can the simulator listen and connect at the same time?</h3>
<p>Yes, in <strong>Proxy</strong> mode: it accepts connections on one side and forwards to a destination host on the other, with separate framing settings for each side.</p>
<h3 id="why-does-my-client-connect-but-get-no-response">Why does my client connect but get no response?</h3>
<p>Check, in order: the length header type, whether the client actually sends after connecting, and whether a response rule matches the request's MTI and processing code. The simulator's log says &quot;INPUT DATA IS NULL OR EMPTY&quot; when no rule matched.</p>
<h3 id="does-the-host-simulator-support-rs232-or-rest-instead-of-tcp">Does the Host Simulator support RS232 or REST instead of TCP?</h3>
<p>Yes. The connection type can be TCP/IP, RS232 (COM port and baud rate), Dial-up or REST API. See <a href="/blogs/host-simulator-rest-api-testing">REST API mode</a>.</p>
`;var n=[{id:`how-a-tcp-payment-link-is-framed`,text:`How a TCP payment link is framed`},{id:`the-framing-options-in-the-host-simulator`,text:`The framing options in the Host Simulator`},{id:`worked-example-one-message-five-headers`,text:`Worked example: one message, five headers`},{id:`a-test-client-in-20-lines`,text:`A test client in 20 lines`},{id:`ports-interfaces-and-connections`,text:`Ports, interfaces and connections`},{id:`tls`,text:`TLS`},{id:`testing-bad-network-behaviour`,text:`Testing bad network behaviour`},{id:`common-mistakes`,text:`Common mistakes`},{id:`faq`,text:`FAQ`}];var o=[{id:`/simulator/host`,label:`Host Simulator`,blurb:`An ISO 8583 host in server, client or proxy mode, with transaction rules, templates and a decoded message log.`,href:`/simulator/host`}];export{e as html,t as tail,n as toc,o as tools};