var e=`<p>Purchases and their approvals are the easy part of a payment link. The bugs live in the other messages: the echo test a terminal sends before it will transact, the reversal it must send when a response never arrives, and the advice messages that move between hosts without a matching request in your buffer. This post shows how to exercise each of these with ISO8583Studio's <a href="/simulator/host">Host Simulator</a>, with the exact bytes, and is clear about what the simulator does and does not do.</p>
<h2 id="the-message-classes-involved">The message classes involved</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>MTI</th>
<th>Name</th>
<th>Typical sender</th>
<th>Expected answer</th>
</tr>
</thead>
<tbody>
<tr>
<td>0800 / 0810</td>
<td>Network management request / response</td>
<td>Terminal or host</td>
<td>0810 with field 39</td>
</tr>
<tr>
<td>0400 / 0410</td>
<td>Reversal request / response</td>
<td>Terminal or acquirer</td>
<td>0410</td>
</tr>
<tr>
<td>0420 / 0430</td>
<td>Reversal advice / response</td>
<td>Acquirer, switch</td>
<td>0430, and the advice is repeated until acknowledged</td>
</tr>
<tr>
<td>0120 / 0130</td>
<td>Authorization advice / response</td>
<td>Acquirer, switch (stand-in)</td>
<td>0130</td>
</tr>
<tr>
<td>0220 / 0230</td>
<td>Financial advice / response</td>
<td>Acquirer, switch</td>
<td>0230</td>
</tr>
</tbody>
</table></div><p>Field 70 identifies the network management function: <code>001</code> sign-on, <code>002</code> sign-off, <code>301</code> echo test, and key-change codes (often <code>101</code> or <code>161</code>, network-specific).</p>
<p>&quot;Unsolicited&quot; in practice means a message your system did not ask for: an advice, a stand-in notification or a key change pushed by the other side. From the receiver's point of view it is just a request that arrives without a preceding request of its own.</p>
`;var t=`<h2 id="what-the-host-simulator-does-with-these-messages">What the Host Simulator does with these messages</h2>
<ul>
<li><strong>In Server mode it answers them.</strong> Add a transaction rule per MTI. The response MTI is always the request MTI plus 10, so a 0400 rule answers with 0410 and a 0420 rule with 0430.</li>
<li><strong>In Server mode it creates the conditions that cause them.</strong> Holding, dropping or delaying responses makes your terminal time out and send a reversal.</li>
<li><strong>In Client mode it sends them.</strong> The <strong>Send Message</strong> tab composes any MTI, so you can send 0800, 0420 or 0220 to the host or switch you are testing, which is exactly what an &quot;unsolicited&quot; message looks like from that host's side.</li>
</ul>
<p>What it does not do: push a message to a client that is connected to it in Server mode without that client asking first. To test a client's handling of host-initiated traffic, run the simulator in Client mode against the client's listening port, or in Proxy mode between two systems.</p>
<p>Also note that the tab called <strong>Unsolicited Message</strong> is a message analyser: paste raw hex and it decodes the MTI, TPDU, bitmap and fields against the template. It is useful for checking the messages below, but it does not send anything.</p>
<h2 id="worked-example-1-echo-test-with-a-secondary-bitmap">Worked example 1: echo test with a secondary bitmap</h2>
<p>A terminal sends an echo test at start-up (default template: BCD-style length header, TPDU, packed BCD numerics):</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>00 38 60 00 01 00 00 08 00 80 20 01 00 00 80 00 00 04 00 00 00 00 00 00 00
00 02 00 00 01 54 45 52 4D 30 30 30 31 03 01
</code></pre></figure>
<ul>
<li><code>08 00</code>: MTI 0800.</li>
<li>Primary bitmap <code>80 20 01 00 00 80 00 00</code>: bit 1 (secondary bitmap present), 11, 24 and 41.</li>
<li>Secondary bitmap <code>04 00 00 00 00 00 00 00</code>: byte 1 of the secondary map covers fields 65 to 72; <code>04</code> is its sixth bit, so <strong>field 70</strong>.</li>
<li>Fields: 11 = <code>00 02 00</code> (STAN 000200), 24 = <code>00 01</code> (NII 001), 41 = <code>TERM0001</code>, 70 = <code>03 01</code> (<code>301</code>, echo test).</li>
</ul>
<p>Rule: <strong>MTI</strong> <code>0800</code>, <strong>Processing Code</strong> <code>*</code> (an echo has no field 3), fields 11, 24, 41 and 70 = <code>[SV]</code>, 39 = <code>00</code>. The simulator answers:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>00 40 60 00 00 00 00 08 10 80 20 01 00 02 80 00 00 04 00 00 00 00 00 00 00
00 02 00 00 01 30 30 54 45 52 4D 30 30 30 31 03 01
</code></pre></figure>
<p>Bit 39 is now set (byte 5 of the primary bitmap is <code>02</code>), and field 39 is <code>30 30</code>, &quot;00&quot;. Without this rule there is no answer at all, and many terminals refuse to transact until their echo or sign-on succeeds.</p>
<h2 id="worked-example-2-forcing-and-answering-a-reversal">Worked example 2: forcing and answering a reversal</h2>
<p>The flow to test:</p>
<ol>
<li>The terminal sends a 0200 purchase (STAN <code>000123</code>).</li>
<li>The host does not answer within the terminal's timeout.</li>
<li>The terminal sends a 0400 reversal for that purchase, and keeps resending it until it gets a 0410.</li>
</ol>
<p><strong>Step 2 in the simulator.</strong> On the <strong>ISO8583 Transaction</strong> tab, enable <strong>Hold</strong> and set the hold time above the terminal's response timeout, for example 60 seconds against a 30-second timeout. The simulator holds each response until the timer expires or you press <strong>Send</strong>. For an automated run, use the <strong>SIM</strong> settings instead: <strong>Drop response (no reply at all)</strong> at 100%, or <strong>Answer very late</strong> with a late-answer delay above the timeout. Tick <strong>Close the connection when dropping</strong> if you also want to test the terminal's reconnect.</p>
<p><strong>Step 3, the reversal.</strong> A typical 0400:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>00 82 60 00 01 00 00 04 00 B0 20 01 80 00 C0 00 00 00 00 00 40 00 00 00 00
00 00 00 00 00 00 00 25 00 00 01 24 00 01 00 54 45 52 4D 30 30 30 31 4D 45
52 43 48 41 4E 54 30 30 30 30 30 30 31 02 00 00 01 23 12 17 10 30 15 00 00
00 00 00 00 00 00 00 00 00
</code></pre></figure>
<ul>
<li>Primary bitmap <code>B0 20 01 80 00 C0 00 00</code>: bit 1, 3, 4, 11, 24, 25, 41, 42. Secondary bitmap <code>00 00 00 40 00 00 00 00</code>: byte 4 covers fields 89 to 96, and <code>40</code> is its second bit, <strong>field 90</strong>.</li>
<li>Field 11 = <code>000124</code>, the reversal's own STAN.</li>
<li>Field 90 (original data elements, n 42, 21 bytes packed): <code>0200</code> original MTI, <code>000123</code> original STAN, <code>1217103015</code> original transmission date and time, then two 11-digit institution IDs (zeros here).</li>
</ul>
<p>Rule: <strong>MTI</strong> <code>0400</code>, <strong>Processing Code</strong> <code>*</code>, fields 3, 4, 11, 24, 41, 42 = <code>[SV]</code>, 39 = <code>00</code>. The answer is a 0410:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>00 54 60 00 00 00 00 04 10 30 20 01 00 02 C0 00 00 00 00 00 00 00 00 00 25
00 00 01 24 00 01 30 30 54 45 52 4D 30 30 30 31 4D 45 52 43 48 41 4E 54 30
30 30 30 30 30 31
</code></pre></figure>
<p>Turn <strong>Hold</strong> off before the reversal arrives, or the 0410 will be held too and the terminal will keep repeating the reversal. That is itself a useful test: check that the terminal resends with the same field 90 each time, and that it stops after the first 0410.</p>
<p>Many POS protocols skip field 90 and send the reversal with the original STAN and fields instead. The rule is the same; only the request layout differs. Follow your terminal specification.</p>
<h2 id="worked-example-3-sending-advices-to-a-host">Worked example 3: sending advices to a host</h2>
<p>To test a host's handling of a 0420 reversal advice, run a second configuration in <strong>Client</strong> mode pointed at that host. In <strong>Send Message</strong>, set MTI <code>0420</code>, fill fields 3, 4, 11, 41, 42 and 90 as above, and send. Then check:</p>
<ul>
<li>the host answers 0430 with the same STAN;</li>
<li>sending the same 0420 again (a repeat, as networks do when no 0430 arrives) does not reverse twice;</li>
<li>a 0420 for a transaction the host never saw is acknowledged, not rejected, if your network rules require that.</li>
</ul>
<p>Saved messages can be exported as JSON, so the same advice set can be replayed after each host build.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>No 0800 rule.</strong> The terminal's echo or sign-on goes unanswered and every later step fails.</li>
<li><strong>Rule on processing code for a message that has none.</strong> 0800 and many 04xx messages have no field 3. Use <code>*</code>.</li>
<li><strong>Leaving Hold on.</strong> The reversal response is held as well, and the terminal retries forever.</li>
<li><strong>Reversal with a new amount or terminal.</strong> Fields 4, 41 and 42 must match the original; field 90 (or the original STAN) must point at it.</li>
<li><strong>Treating a repeated advice as new.</strong> 0421 and repeated 0420 messages must be idempotent.</li>
<li><strong>Expecting Server mode to push messages.</strong> Use Client or Proxy mode for host-initiated traffic.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="can-the-host-simulator-send-a-message-to-a-terminal-that-is-connected-to-it">Can the Host Simulator send a message to a terminal that is connected to it?</h3>
<p>Not on its own initiative. In Server mode it only answers requests. To send host-initiated messages, run it in Client mode against a system that listens, or in Proxy mode between two systems.</p>
<h3 id="how-do-i-make-the-simulator-never-answer-one-specific-message">How do I make the simulator never answer one specific message?</h3>
<p>Leave it without a matching rule: an unmatched request gets no response, and the log records &quot;INPUT DATA IS NULL OR EMPTY&quot;. For a share of all requests, use the drop setting under SIM.</p>
<h3 id="what-is-the-difference-between-0400-and-0420">What is the difference between 0400 and 0420?</h3>
<p>0400 is a reversal request that expects a reply before the sender considers it done. 0420 is an advice: it tells the receiver something already happened (often stand-in or timeout processing) and is repeated until a 0430 arrives. Which one a terminal or acquirer uses is set by the network specification.</p>
<h3 id="what-does-field-90-contain">What does field 90 contain?</h3>
<p>Original data elements, n 42: original MTI (4), original STAN (6), original transmission date and time (10), acquiring institution ID (11) and forwarding institution ID (11). It lets the receiver find the transaction being reversed.</p>
<h3 id="can-i-see-both-legs-of-a-reversal-flow-in-one-place">Can I see both legs of a reversal flow in one place?</h3>
<p>Yes. The <strong>Logs</strong> tab records every request and response with parsed fields and raw hex in time order, so the 0200, the missing 0210 and the 0400/0410 pair appear together.</p>
`;var s=[{id:`the-message-classes-involved`,text:`The message classes involved`},{id:`what-the-host-simulator-does-with-these-messages`,text:`What the Host Simulator does with these messages`},{id:`worked-example-1-echo-test-with-a-secondary-bitmap`,text:`Worked example 1: echo test with a secondary bitmap`},{id:`worked-example-2-forcing-and-answering-a-reversal`,text:`Worked example 2: forcing and answering a reversal`},{id:`worked-example-3-sending-advices-to-a-host`,text:`Worked example 3: sending advices to a host`},{id:`common-mistakes`,text:`Common mistakes`},{id:`faq`,text:`FAQ`}];var n=[{id:`/simulator/host`,label:`Host Simulator`,blurb:`An ISO 8583 host in server, client or proxy mode, with transaction rules, templates and a decoded message log.`,href:`/simulator/host`}];export{e as html,t as tail,s as toc,n as tools};