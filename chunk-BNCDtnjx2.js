var e=`<p>A failed ISO 8583 transaction usually reaches you as one word: &quot;declined&quot;, &quot;timeout&quot; or &quot;format error&quot;. The message that caused it is somewhere in a log as hex. This guide gives a fixed order for working through it, a worked example of the most common structural bug, and a table of response codes with their usual causes. For the message layout these checks assume, see <a href="/blogs/understanding-iso8583-message-format">the ISO 8583 message format guide</a>.</p>
<h2 id="split-the-problem-into-three-layers">Split the problem into three layers</h2>
<p>Decide which layer failed before reading any fields.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Layer</th>
<th>Symptoms</th>
<th>First check</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>Transport</strong></td>
<td>Connection refused or reset, no response, response arrives after the timeout</td>
<td>Is the port open? Does the length header match the body?</td>
</tr>
<tr>
<td><strong>Message</strong></td>
<td>Format error (39 = <code>30</code>), parser exception, MAC failure, unknown MTI</td>
<td>Parse the raw hex and check field boundaries</td>
</tr>
<tr>
<td><strong>Business</strong></td>
<td>Well-formed decline: <code>05</code>, <code>51</code>, <code>55</code>, <code>14</code></td>
<td>Card, account and merchant setup at the issuer or host</td>
</tr>
</tbody>
</table></div><p>A well-formed decline is not a message bug, and a format error is not an issuer problem. Most wasted hours come from working on the wrong layer.</p>
`;var t=`<h2 id="worked-example-one-field-one-extra-byte">Worked example: one field, one extra byte</h2>
<p>A terminal sends a 0200 with these fields: 2, 3, 4, 7, 11, 12, 13, 14, 22, 25, 41, 42, 49 and 100 (ASCII dialect, binary bitmap, ASCII LLVAR prefixes). Field 22, POS entry mode, is defined as <code>n 3</code>. After a library update the terminal writes it as four digits: <code>0012</code> instead of <code>012</code>.</p>
<p>The bytes around the problem:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>correct:  32 39 31 32 | 30 31 32 | 30 30 | 54 45 52 4D ...
          DE14 &quot;2912&quot;   DE22 &quot;012&quot; DE25 &quot;00&quot; DE41 &quot;TERM...&quot;

sent:     32 39 31 32 | 30 30 31 32 | 30 30 | 54 45 52 4D ...
          DE14 &quot;2912&quot;   &quot;0012&quot; (4 bytes)
</code></pre></figure>
<p>The host's parser follows its definitions, not the sender's intent. It reads exactly 3 bytes for field 22, and every later field starts one byte early:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Expected</th>
<th>What the host parses</th>
</tr>
</thead>
<tbody>
<tr>
<td>22</td>
<td><code>012</code></td>
<td><code>001</code></td>
</tr>
<tr>
<td>25</td>
<td><code>00</code></td>
<td><code>20</code></td>
</tr>
<tr>
<td>41</td>
<td><code>TERM0001</code></td>
<td><code>0TERM000</code></td>
</tr>
<tr>
<td>42</td>
<td><code>MERCHANT0000001</code></td>
<td><code>1MERCHANT000000</code></td>
</tr>
<tr>
<td>49</td>
<td><code>840</code></td>
<td><code>184</code></td>
</tr>
<tr>
<td>100</td>
<td>LL <code>06</code>, <code>123456</code></td>
<td>LL <code>00</code>, empty</td>
</tr>
<tr>
<td>(end)</td>
<td>end of message</td>
<td>7 bytes left over: <code>6123456</code></td>
</tr>
</tbody>
</table></div><p>Nothing here throws an exception until the end, and some hosts do not check for leftover bytes at all. What you see instead is a decline for an unknown terminal (field 41 is wrong), a currency error (field 49 is <code>184</code>), or response code <code>30</code> format error.</p>
<p>How to find it quickly:</p>
<ol>
<li><strong>Check the total.</strong> The message is 126 bytes, but the fields as defined add up to 125. One byte too many points to a field written longer than its definition.</li>
<li><strong>Find the first field that looks wrong.</strong> Field 25 = <code>20</code> is not a valid POS condition code. The fault is in that field or the one before it.</li>
<li><strong>Compare the field before it with its definition.</strong> Field 22 is defined <code>n 3</code> but has 4 digits on the wire.</li>
</ol>
<p>The same pattern appears when a sender's LLVAR prefix counts bytes and the receiver's counts digits, when a TPDU is present on one side only, or when a bitmap bit is set without the field being sent.</p>
<h2 id="transport-problems">Transport problems</h2>
<h3 id="length-header-mismatch">Length header mismatch</h3>
<p>A TCP receiver reads the length header and then waits for exactly that many bytes. If the header says more than was sent, the receiver waits until its timeout. If it says less, the remaining bytes are read as the start of the next message. Check the header first:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Body length</th>
<th>2-byte binary</th>
<th>2-byte BCD-style</th>
<th>4-byte ASCII</th>
</tr>
</thead>
<tbody>
<tr>
<td>74 bytes</td>
<td><code>00 4A</code></td>
<td><code>00 74</code></td>
<td><code>30 30 37 34</code></td>
</tr>
<tr>
<td>125 bytes</td>
<td><code>00 7D</code></td>
<td><code>01 25</code></td>
<td><code>30 31 32 35</code></td>
</tr>
</tbody>
</table></div><p>A header of <code>00 74</code> read as binary means 116 bytes. If your peer hangs waiting for data, compare its header type with yours. The <a href="/blogs/host-simulator-tcp-connections">TCP connections guide</a> covers the framing options in detail.</p>
<h3 id="timeouts">Timeouts</h3>
<p>When the request reached the host but the response did not reach the terminal, the transaction state is unknown. The terminal must reverse (0400 or 0420) rather than retry blindly as a new purchase. Test this deliberately: the Host Simulator can hold a response for a set number of seconds, or drop a share of responses, so your reversal path runs before production finds it. See <a href="/blogs/host-simulator-unsolicited-messages">unsolicited messages and reversals</a>.</p>
<h2 id="response-codes-and-what-they-usually-mean">Response codes and what they usually mean</h2>
<p>These are the common ISO 8583:1987 field 39 values. Networks add their own meanings, so check your specification, but these are a good first guess.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Code</th>
<th>Meaning</th>
<th>Usual cause in testing</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>00</code></td>
<td>Approved</td>
<td></td>
</tr>
<tr>
<td><code>05</code></td>
<td>Do not honour</td>
<td>Generic issuer decline; test card not set up</td>
</tr>
<tr>
<td><code>12</code></td>
<td>Invalid transaction</td>
<td>Processing code not allowed for this card or merchant</td>
</tr>
<tr>
<td><code>13</code></td>
<td>Invalid amount</td>
<td>Amount format (decimals, exponent) or limit</td>
</tr>
<tr>
<td><code>14</code></td>
<td>Invalid card number</td>
<td>Wrong PAN, failed Luhn check, or field 2 / track 2 misparsed</td>
</tr>
<tr>
<td><code>30</code></td>
<td>Format error</td>
<td>Structural problem: lengths, bitmap or field encoding</td>
</tr>
<tr>
<td><code>51</code></td>
<td>Insufficient funds</td>
<td>Test account balance</td>
</tr>
<tr>
<td><code>54</code></td>
<td>Expired card</td>
<td>Expiry in field 14 or track 2 in the past, or YYMM sent as MMYY</td>
</tr>
<tr>
<td><code>55</code></td>
<td>Incorrect PIN</td>
<td>Wrong PIN, or PIN block built with the wrong format, PAN or key</td>
</tr>
<tr>
<td><code>91</code></td>
<td>Issuer or switch inoperative</td>
<td>Downstream link down; also used for timeouts</td>
</tr>
<tr>
<td><code>94</code></td>
<td>Duplicate transmission</td>
<td>Same STAN, terminal and date sent twice</td>
</tr>
<tr>
<td><code>96</code></td>
<td>System malfunction</td>
<td>Host-side error; read the host's log</td>
</tr>
</tbody>
</table></div><p>The <a href="/blogs/iso8583-response-codes-reference">response code reference</a> lists the full set. For <code>55</code>, rebuild the PIN block with the <a href="/tools/app/pin-block-calculator">PIN Block Calculator</a> using the same PAN and test key and compare it with field 52.</p>
<h2 id="reading-the-host-simulator-log">Reading the Host Simulator log</h2>
<p>When you test against the <a href="/simulator/host">Host Simulator</a>, its log shows each request and response as parsed fields and as raw hex. A few messages point straight at the cause:</p>
<ul>
<li><strong>INPUT DATA IS NULL OR EMPTY, CHECK IF CONFIGURATION IS AVAILABLE</strong>: the request parsed, but no response rule matched its MTI and processing code, so there was nothing to send. Add a rule or fix the request's field 3.</li>
<li><strong>NO REQUEST RECEIVED</strong>: a client connected but sent nothing before the timeout. Check that the client actually writes after connecting, and that it is not waiting for the host to speak first.</li>
<li><strong>CONNECTION MAY BE CLOSED BY REMOTE COMPUTER/TERMINAL</strong>: the client closed the socket before or during the exchange. Common with clients that close after a short read timeout.</li>
</ul>
<h2 id="logs-that-make-this-faster">Logs that make this faster</h2>
<p>For every transaction, log:</p>
<ul>
<li>STAN (11), RRN (37), terminal (41) and merchant (42), so you can join request, response and reversal.</li>
<li>The raw hex of request and response, with PAN, track and PIN block masked.</li>
<li>Timestamps for connect, send, first response byte and complete response.</li>
<li>Response code (39) and the processing code (3).</li>
</ul>
<p>A screenshot of a pretty-printed message is not a log. You cannot recount its bytes.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Reading field 39 from a misaligned parse.</strong> Check the message length and the last field boundary before trusting any value.</li>
<li><strong>Retrying instead of reversing</strong> after a timeout, which can charge the customer twice.</li>
<li><strong>Changing two things at once</strong> (library version and specification change) and not knowing which one broke the format.</li>
<li><strong>Computing a MAC over parsed values</strong> instead of the exact wire bytes.</li>
<li><strong>Testing only approvals.</strong> Configure declines (<code>05</code>, <code>51</code>, <code>55</code>, <code>91</code>) on purpose and check each path.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="how-do-i-tell-a-format-problem-from-a-business-decline">How do I tell a format problem from a business decline?</h3>
<p>A format problem shows as response code <code>30</code>, a parser error, or field values that make no sense (letters in a numeric field). A business decline comes back well formed with a code such as <code>05</code> or <code>51</code> and every echoed field correct.</p>
<h3 id="why-does-the-host-say-invalid-terminal-when-the-terminal-id-is-right">Why does the host say &quot;invalid terminal&quot; when the terminal ID is right?</h3>
<p>The terminal ID may be right in your log but read from the wrong offset by the host. Check whether a field before 41 has a different length on the wire than in the host's definition.</p>
<h3 id="what-should-a-terminal-do-after-a-timeout">What should a terminal do after a timeout?</h3>
<p>Send a reversal (0400 or 0420 by local rules) that references the original STAN, date and amount, and keep resending it until it is acknowledged. Do not resend the original purchase as a new transaction.</p>
<h3 id="how-can-i-reproduce-a-production-failure-locally">How can I reproduce a production failure locally?</h3>
<p>Take the raw hex from the log, paste it into the Host Simulator's message analyser to confirm how it parses, then replay it from the <strong>Send Message</strong> tab against your own host, or point your terminal at the simulator with a rule that returns the response you need.</p>
<h3 id="which-code-should-a-simulator-return-for-testing-timeouts">Which code should a simulator return for testing timeouts?</h3>
<p>None. To test a timeout, the simulator must not answer: hold or drop the response. Code <code>91</code> tests a different path, an explicit &quot;issuer unavailable&quot; reply.</p>
`;var n=[{id:`split-the-problem-into-three-layers`,text:`Split the problem into three layers`},{id:`worked-example-one-field-one-extra-byte`,text:`Worked example: one field, one extra byte`},{id:`transport-problems`,text:`Transport problems`},{id:`response-codes-and-what-they-usually-mean`,text:`Response codes and what they usually mean`},{id:`reading-the-host-simulator-log`,text:`Reading the Host Simulator log`},{id:`logs-that-make-this-faster`,text:`Logs that make this faster`},{id:`common-mistakes`,text:`Common mistakes`},{id:`faq`,text:`FAQ`}];var o=[{id:`bitmap-calculator`,label:`Bitmap Calculator`,blurb:`Decode an ISO 8583 primary and secondary bitmap into the fields present, or build the bitmap from a field list.`,href:`/tools/app/bitmap-calculator`},{id:`/simulator/host`,label:`Host Simulator`,blurb:`An ISO 8583 host in server, client or proxy mode, with transaction rules, templates and a decoded message log.`,href:`/simulator/host`}];export{e as html,t as tail,n as toc,o as tools};