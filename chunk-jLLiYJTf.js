var e=`<p>A host simulator that always approves teaches your client nothing about declines, reversals or slow hosts. ISO8583Studio's <a href="/simulator/host">Host Simulator</a> answers each request from a list of <strong>transactions</strong>: response templates selected by the request's MTI and processing code, with placeholders that copy or generate field values. This post shows exactly how matching works, builds a rule set for a POS terminal, and traces one request through to the bytes of its response.</p>
<h2 id="how-a-request-is-matched">How a request is matched</h2>
<p>When a request arrives, the simulator:</p>
<ol>
<li>Parses it with the incoming field template.</li>
<li>Walks the transaction list <strong>from top to bottom</strong> and takes the <strong>first</strong> transaction whose <strong>MTI</strong> equals the request MTI and whose <strong>Processing Code</strong> equals the request's field 3. A processing code of <code>*</code> matches any field 3.</li>
<li>Builds the response from that transaction's fields, resolving placeholders.</li>
<li>Sets the response MTI to the request MTI plus 10 (<code>0200</code> \u2192 <code>0210</code>, <code>0800</code> \u2192 <code>0810</code>), whatever MTI the rule holds.</li>
<li>Applies any simulation settings (delay, drop, hold) and sends it.</li>
</ol>
<p>If nothing matches, no response is sent and the log shows <strong>INPUT DATA IS NULL OR EMPTY, CHECK IF CONFIGURATION IS AVAILABLE</strong>. A client waiting on that request will time out, which is useful when that is what you want to test, and confusing when it is not.</p>
<p>For TCP and RS232 traffic, MTI and processing code are the only match keys. Amount, PAN or terminal ID do not select a rule. (In REST mode you can also match on HTTP path, method, query parameters, headers and body keys; see <a href="/blogs/host-simulator-rest-api-testing">REST API mode</a>.)</p>
`;var t=`<h2 id="where-rules-live">Where rules live</h2>
<p>Open a Host Simulator configuration and go to the <strong>Settings</strong> tab, titled <strong>Transaction Simulator</strong>. Each transaction has a <strong>Description</strong>, an <strong>MTI</strong> and a <strong>Processing Code</strong>. Its <strong>Fields</strong> tab lists the response fields; <strong>Add Fields</strong> picks them from the template. Each field shows its type, maximum length and length type from the template, and takes a value: a literal or a placeholder.</p>
<p><strong>Export</strong> and <strong>Import</strong> move the transaction list as a file, which is how you keep rule sets in version control next to your tests. <strong>Duplicate</strong> copies a transaction to make a variant.</p>
<h2 id="placeholders">Placeholders</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Placeholder</th>
<th>Result</th>
<th>Example in a 6-digit field</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>[SV]</code></td>
<td>Copies the same field from the request</td>
<td>request STAN <code>000123</code> \u2192 <code>000123</code></td>
</tr>
<tr>
<td><code>[TIME]</code></td>
<td>Current time, format by field length: 6 \u2192 <code>HHmmss</code>, 10 \u2192 <code>MMddHHmmss</code>, 12 \u2192 <code>yyMMddHHmmss</code></td>
<td><code>103015</code></td>
</tr>
<tr>
<td><code>[DATE]</code></td>
<td>Current date: 4 \u2192 <code>MMdd</code>, 6 \u2192 <code>yyMMdd</code>, 8 \u2192 <code>yyyyMMdd</code></td>
<td><code>261217</code></td>
</tr>
<tr>
<td><code>[RAND]</code></td>
<td>Random digits filling the field (first digit non-zero)</td>
<td><code>482913</code></td>
</tr>
<tr>
<td><code>[AUTO]</code></td>
<td>Counter shared by all fields, zero-padded, +1 per use</td>
<td><code>000001</code>, <code>000002</code>, ...</td>
</tr>
<tr>
<td><code>[GUID]</code></td>
<td>Random hex characters filling the field</td>
<td><code>9F3A0C</code></td>
</tr>
<tr>
<td><code>[SIMRC]</code></td>
<td>Response code from the simulation settings: success code, or a weighted decline</td>
<td><code>00</code> or <code>05</code></td>
</tr>
</tbody>
</table></div><p>Placeholders are case-insensitive. <code>[SV]</code> on a field the request did not send leaves that field out of the response, so you can safely put <code>[SV]</code> on optional echo fields.</p>
<h2 id="worked-example-a-rule-set-for-a-pos-terminal">Worked example: a rule set for a POS terminal</h2>
<p>The terminal sends purchases (0200, processing code <code>000000</code>), refunds (0200, <code>200000</code>), and echo tests (0800). The host should approve purchases, decline refunds with <code>12</code>, and answer echoes.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Order</th>
<th>Description</th>
<th>MTI</th>
<th>Proc. code</th>
<th>Response fields</th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td>Purchase approve</td>
<td>0200</td>
<td>000000</td>
<td>3 <code>[SV]</code>, 4 <code>[SV]</code>, 11 <code>[SV]</code>, 12 <code>[TIME]</code>, 13 <code>[DATE]</code>, 24 <code>[SV]</code>, 37 <code>[AUTO]</code>, 38 <code>[RAND]</code>, 39 <code>00</code>, 41 <code>[SV]</code>, 42 <code>[SV]</code></td>
</tr>
<tr>
<td>2</td>
<td>Refund decline</td>
<td>0200</td>
<td>200000</td>
<td>3, 4, 11, 24, 41, 42 <code>[SV]</code>, 37 <code>[AUTO]</code>, 39 <code>12</code></td>
</tr>
<tr>
<td>3</td>
<td>Other 0200</td>
<td>0200</td>
<td><code>*</code></td>
<td>3, 4, 11, 41, 42 <code>[SV]</code>, 39 <code>30</code></td>
</tr>
<tr>
<td>4</td>
<td>Echo</td>
<td>0800</td>
<td><code>*</code></td>
<td>11 <code>[SV]</code>, 24 <code>[SV]</code>, 39 <code>00</code>, 41 <code>[SV]</code></td>
</tr>
</tbody>
</table></div><p>Order matters: rule 3 has a wildcard, so it must sit below rules 1 and 2 or it will catch every 0200.</p>
<h3 id="tracing-one-request">Tracing one request</h3>
<p>The terminal sends this purchase (default template: BCD-style length header, TPDU, packed BCD numerics, ASCII text fields):</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>00 74 60 00 01 00 00 02 00 30 20 05 80 20 C0 00 00 00 00 00 00 00 00 00 25 00 00 01 23 00 21 00
01 00 36 47 61 73 90 01 01 01 19 D2 91 22 01 10 00 00 00 00 00 54 45 52 4D 30 30 30 31 4D 45 52
43 48 41 4E 54 30 30 30 30 30 30 31
</code></pre></figure>
<p>MTI <code>0200</code>, bitmap <code>30 20 05 80 20 C0 00 00</code> (fields 3, 4, 11, 22, 24, 25, 35, 41, 42), field 3 = <code>000000</code>. Rule 1 matches. The response (first rule hit after the simulator started, at 10:30:15 on 17 December 2026, with <code>[RAND]</code> producing <code>482913</code>):</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>00 74 60 00 00 00 00 02 10 30 38 01 00 0E C0 00 00 00 00 00 00 00 00 00 25 00 00 01 23 26 12 17
10 30 15 12 17 00 01 00 00 00 00 00 01 34 38 32 39 31 33 30 30 54 45 52 4D 30 30 30 31 4D 45 52
43 48 41 4E 54 30 30 30 30 30 30 31
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>Part</th>
<th>Bytes</th>
<th>Source</th>
</tr>
</thead>
<tbody>
<tr>
<td>Length</td>
<td><code>00 74</code></td>
<td>74 bytes follow</td>
</tr>
<tr>
<td>TPDU</td>
<td><code>60 00 00 00 00</code></td>
<td>default response header (see below)</td>
</tr>
<tr>
<td>MTI</td>
<td><code>02 10</code></td>
<td>request MTI + 10</td>
</tr>
<tr>
<td>Bitmap</td>
<td><code>30 38 01 00 0E C0 00 00</code></td>
<td>fields 3, 4, 11, 12, 13, 24, 37, 38, 39, 41, 42</td>
</tr>
<tr>
<td>3</td>
<td><code>00 00 00</code></td>
<td><code>[SV]</code></td>
</tr>
<tr>
<td>4</td>
<td><code>00 00 00 00 25 00</code></td>
<td><code>[SV]</code></td>
</tr>
<tr>
<td>11</td>
<td><code>00 01 23</code></td>
<td><code>[SV]</code></td>
</tr>
<tr>
<td>12</td>
<td><code>26 12 17 10 30 15</code></td>
<td><code>[TIME]</code>, 12 digits \u2192 <code>yyMMddHHmmss</code></td>
</tr>
<tr>
<td>13</td>
<td><code>12 17</code></td>
<td><code>[DATE]</code>, 4 digits \u2192 <code>MMdd</code></td>
</tr>
<tr>
<td>24</td>
<td><code>00 01</code></td>
<td><code>[SV]</code></td>
</tr>
<tr>
<td>37</td>
<td><code>00 00 00 00 00 01</code></td>
<td><code>[AUTO]</code>, first use</td>
</tr>
<tr>
<td>38</td>
<td><code>34 38 32 39 31 33</code></td>
<td><code>[RAND]</code>, ASCII <code>482913</code></td>
</tr>
<tr>
<td>39</td>
<td><code>30 30</code></td>
<td>literal <code>00</code></td>
</tr>
<tr>
<td>41</td>
<td><code>54 45 52 4D 30 30 30 31</code></td>
<td><code>[SV]</code></td>
</tr>
<tr>
<td>42</td>
<td><code>4D 45 52 ... 30 31</code></td>
<td><code>[SV]</code></td>
</tr>
</tbody>
</table></div><p>Note the TPDU: the request came in with <code>60 00 01 00 00</code> but the response carries <code>60 00 00 00 00</code>. The simulator does not swap the TPDU addresses; it sends the <strong>Fixed response Header</strong> from the <strong>ISO8583 Template</strong> tab's advanced options, or <code>60 00 00 00 00</code> if that is empty. If your terminal checks the TPDU, set the fixed header to what it expects, for example <code>6000000001</code>.</p>
<h2 id="a-realistic-approve-and-decline-mix">A realistic approve and decline mix</h2>
<p>For load and soak tests, put <code>[SIMRC]</code> in field 39 instead of <code>00</code>. Then open <strong>Simulation settings</strong> (the SIM button), turn on <strong>Enable simulation</strong>, and in <strong>Response Code Simulation</strong> set:</p>
<ul>
<li><strong>Success code</strong>: <code>00</code>.</li>
<li><strong>Decline rate</strong>: the share of responses that decline, for example 10%.</li>
<li><strong>Decline codes (drawn by weight)</strong>: the default pool is <code>05</code> (weight 3), <code>91</code> (weight 2) and <code>96</code> (weight 1). Add <code>51</code> or <code>55</code> if your client handles them differently.</li>
<li><strong>Random seed</strong> under <strong>Reproducibility</strong>: any non-zero value makes the sequence repeat exactly on the next run, so a failing load test can be replayed.</li>
</ul>
<p>With simulation off, <code>[SIMRC]</code> always returns the success code, so the same rule set works for functional tests.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Wildcard rule above specific rules.</strong> First match wins; a <code>*</code> rule at the top hides everything below it with the same MTI.</li>
<li><strong>Expecting amount-based rules.</strong> For ISO traffic the simulator selects by MTI and processing code only. Use distinct processing codes for distinct outcomes, or <code>[SIMRC]</code> for a statistical mix.</li>
<li><strong>Short literal values in fixed fields.</strong> A value shorter than a fixed field is left-padded with zeros, and that includes <code>AN</code> fields: <code>TERM1</code> in an 8-character field 41 goes out as <code>000TERM1</code>. Type the full width, spaces included.</li>
<li><strong>Forgetting the echo rule.</strong> Terminals that send 0800 at start-up and get no answer often refuse to transact.</li>
<li><strong>Using <code>[SV]</code> for fields the response must always carry.</strong> If the request omits the field, so does the response.</li>
<li><strong>Not checking the TPDU.</strong> See the fixed response header note above.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="can-a-rule-return-a-different-mti-than-request-10">Can a rule return a different MTI than request + 10?</h3>
<p>No. The response MTI is always computed as the request MTI plus 10. The MTI on a rule is only used for matching.</p>
<h3 id="how-do-i-make-the-simulator-decline-a-specific-test-card">How do I make the simulator decline a specific test card?</h3>
<p>Matching does not look at the PAN. Use a processing code the terminal sends only for that test, switch field 39 on the rule between runs, or use <code>[SIMRC]</code> with a 100% decline rate and a single decline code in the pool.</p>
<h3 id="does-auto-reset-between-runs">Does <code>[AUTO]</code> reset between runs?</h3>
<p>The counter is shared by all <code>[AUTO]</code> fields and runs for as long as the app is open. Restart the app to start again from 1.</p>
<h3 id="what-happens-to-request-fields-that-the-rule-does-not-list">What happens to request fields that the rule does not list?</h3>
<p>They are not echoed. The response contains exactly the fields on the rule (minus any <code>[SV]</code> fields the request did not send).</p>
<h3 id="can-i-see-which-rule-matched">Can I see which rule matched?</h3>
<p>The log shows the parsed request and the parsed response side by side, and the <strong>ISO8583 Transaction</strong> tab shows the last request and response in formatted and raw hex form. Compare the response's field 39 and description fields to tell rules apart.</p>
`;var d=[{id:`how-a-request-is-matched`,text:`How a request is matched`},{id:`where-rules-live`,text:`Where rules live`},{id:`placeholders`,text:`Placeholders`},{id:`worked-example-a-rule-set-for-a-pos-terminal`,text:`Worked example: a rule set for a POS terminal`},{id:`a-realistic-approve-and-decline-mix`,text:`A realistic approve and decline mix`},{id:`common-mistakes`,text:`Common mistakes`},{id:`faq`,text:`FAQ`}];var o=[{id:`/simulator/host`,label:`Host Simulator`,blurb:`An ISO 8583 host in server, client or proxy mode, with transaction rules, templates and a decoded message log.`,href:`/simulator/host`}];export{e as html,t as tail,d as toc,o as tools};