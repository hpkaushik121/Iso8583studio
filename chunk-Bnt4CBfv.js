var e=`<p>The <strong>Message Type Indicator (MTI)</strong> is the first four digits of every <strong>ISO 8583</strong> message. It says which conversation the message belongs to (authorization, financial, reversal, network management), whether it is a request, a response or an advice, and who sent it. A parser reads it before anything else, because the MTI decides which fields are mandatory and which reply is legal. The MTI is the first of the three parts of every message; <a href="/blogs/understanding-iso8583-message-format">the ISO 8583 message format guide</a> shows how it sits with the bitmap and the data elements.</p>
<p>This guide decodes the four digits, walks through a network management exchange and a reversal byte by byte, and lists every MTI of the 1987 edition with its reply.</p>
<h2 id="what-is-an-iso-8583-0200-message">What is an ISO 8583 0200 message?</h2>
<p>An ISO 8583 <strong>0200</strong> is a <strong>financial transaction request</strong>: the message an acquirer sends to an issuer to ask for a transaction to be approved and posted to the account in one step (a <strong>0100</strong> is the authorization-only request). Its four digits decompose as version <code>0</code> (ISO 8583:1987), message class <code>2</code> (financial transaction), message function <code>0</code> (request) and originator <code>0</code> (acquirer). The issuer answers with a <strong>0210</strong>, the financial transaction response, which carries the decision in Field 39. The request/response pair is therefore <code>0200 \u2192 0210</code>.</p>
<p>Related MTIs in the same family: <code>0220</code> financial advice, <code>0221</code> advice repeat, <code>0230</code> advice response, <code>0400</code> reversal request, <code>0410</code> reversal response, <code>0800</code> network management request (sign-on, sign-off, echo test) and <code>0810</code> its response. Networks restrict which MTIs they accept and add their own, but the <code>0200/0210</code> pairing comes from the ISO 8583:1987 base standard.</p>
`;var t=`<h2 id="the-four-digits-version-class-function-origin">The four digits: version, class, function, origin</h2>
<ol>
<li><strong>Version</strong>: <code>0</code> = ISO 8583:1987, <code>1</code> = ISO 8583:1993, <code>2</code> = ISO 8583:2003. Almost all card networks still use <code>0</code>.</li>
<li><strong>Message class</strong>: <code>1</code> authorization, <code>2</code> financial, <code>3</code> file action, <code>4</code> reversal / chargeback, <code>5</code> reconciliation, <code>6</code> administrative, <code>7</code> fee collection, <code>8</code> network management.</li>
<li><strong>Message function</strong>: <code>0</code> request, <code>1</code> request response, <code>2</code> advice, <code>3</code> advice response, <code>4</code> notification, <code>5</code> notification acknowledgement.</li>
<li><strong>Originator</strong>: <code>0</code> acquirer, <code>1</code> acquirer repeat, <code>2</code> issuer, <code>3</code> issuer repeat, <code>4</code> other, <code>5</code> other repeat.</li>
</ol>
<p>Reading <code>0421</code> with that table: 1987 edition, reversal class, advice, acquirer repeat. It is the acquirer sending a reversal advice again because the <code>0430</code> never arrived.</p>
<p>The reply to a request or an advice is the same MTI with the function digit raised by one and the repeat bit dropped: <code>0200</code> and <code>0201</code> are both answered by <code>0210</code>, <code>0420</code> and <code>0421</code> by <code>0430</code>.</p>
<h2 id="a-network-management-exchange-byte-by-byte">A network management exchange, byte by byte</h2>
<p>The shortest real ISO 8583 conversation is the echo test a host sends to prove the link is alive. The dump below shows the message as text: MTI and fields in ASCII, the bitmap as hex characters.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>0800822000000000000004000000000000001217093000000001301
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>Offset</th>
<th>Characters</th>
<th>Element</th>
<th>Value and meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>0</td>
<td><code>0800</code></td>
<td>MTI</td>
<td>1987, network management, request, acquirer</td>
</tr>
<tr>
<td>4</td>
<td><code>8220000000000000</code></td>
<td>Primary bitmap</td>
<td>Bits 1, 7 and 11: a secondary bitmap follows, DE 7 and DE 11 are present</td>
</tr>
<tr>
<td>20</td>
<td><code>0400000000000000</code></td>
<td>Secondary bitmap (DE 1)</td>
<td>Bit 70</td>
</tr>
<tr>
<td>36</td>
<td><code>1217093000</code></td>
<td>DE 7, transmission date and time</td>
<td>17 December, 09:30:00 UTC (<code>MMDDhhmmss</code>)</td>
</tr>
<tr>
<td>46</td>
<td><code>000001</code></td>
<td>DE 11, STAN</td>
<td>System trace audit number 1</td>
</tr>
<tr>
<td>52</td>
<td><code>301</code></td>
<td>DE 70, network management information code</td>
<td>Echo test</td>
</tr>
</tbody>
</table></div><p>The reply keeps DE 7, DE 11 and DE 70 and adds the response code:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>081082200000020000000400000000000000121709300000000100301
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>Offset</th>
<th>Characters</th>
<th>Element</th>
<th>Value and meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>0</td>
<td><code>0810</code></td>
<td>MTI</td>
<td>Network management, request response</td>
</tr>
<tr>
<td>4</td>
<td><code>8220000002000000</code></td>
<td>Primary bitmap</td>
<td>Bits 1, 7, 11 and now 39 (byte 5 = <code>02</code>)</td>
</tr>
<tr>
<td>20</td>
<td><code>0400000000000000</code></td>
<td>Secondary bitmap</td>
<td>Bit 70</td>
</tr>
<tr>
<td>36</td>
<td><code>1217093000</code></td>
<td>DE 7</td>
<td>Echoed from the request</td>
</tr>
<tr>
<td>46</td>
<td><code>000001</code></td>
<td>DE 11</td>
<td>Echoed from the request</td>
</tr>
<tr>
<td>52</td>
<td><code>00</code></td>
<td>DE 39, response code</td>
<td>Approved: the link is up</td>
</tr>
<tr>
<td>54</td>
<td><code>301</code></td>
<td>DE 70</td>
<td>Echoed from the request</td>
</tr>
</tbody>
</table></div><p>Two things in this pair are worth checking on any trace. The function digit moved from <code>0</code> to <code>1</code> and nothing else in the MTI changed. And the response is matched to its request on DE 7 and DE 11 together, not on the MTI: a host that sends two echo tests in the same second tells the replies apart by STAN.</p>
<p>A sign-on is the same message with DE 70 = <code>001</code>; a sign-off carries <code>002</code>. The MTI stays <code>0800</code>, which is why a handler that routes on MTI alone cannot tell an echo from a sign-on and has to read DE 70 as well. The same holds on a binary link: there the bitmap is 16 raw bytes instead of 32 hex characters, and on a BCD link the MTI packs into the two bytes <code>08 00</code>.</p>
<p>To check a bitmap like <code>8220000000000000 0400000000000000</code> without counting bits by hand, paste it into the <a href="/tools/app/bitmap-calculator">bitmap calculator</a>.</p>
<h2 id="pairing-requests-and-responses">Pairing requests and responses</h2>
<p>A response is correlated to its request by the fields it echoes, and the MTI tells you which pairing to expect:</p>
<ul>
<li>A <strong>request</strong> (<code>xx00</code>, <code>xx01</code>) waits for its response and times out if none arrives. After a timeout on a <code>0200</code> the acquirer does not know whether the issuer debited the account, so it sends a reversal.</li>
<li>An <strong>advice</strong> (<code>xx20</code>, <code>xx21</code>) reports something that has already happened. The receiver cannot decline it; the advice response only acknowledges receipt, and the sender repeats the advice until it gets one.</li>
<li>A <strong>repeat</strong> (<code>xx01</code>, <code>xx21</code>) carries the same STAN and local date and time as the original, so the receiver can recognise it as a duplicate and answer it once.</li>
</ul>
<h2 id="complete-list-of-iso-8583-1987-message-type-indicators">Complete list of ISO 8583:1987 message type indicators</h2>
<p>Every MTI the 1987 edition defines, in the <code>0xxx</code> version. Requests end in <code>0</code>, repeats in <code>1</code>, responses in <code>0</code> of the next function digit; advices (<code>x2x</code>) tell the other side something already happened and expect only an acknowledgement.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>MTI</th>
<th>Meaning</th>
<th>Reply</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>0100</code></td>
<td>Authorization request</td>
<td><code>0110</code></td>
</tr>
<tr>
<td><code>0101</code></td>
<td>Authorization request repeat</td>
<td><code>0110</code></td>
</tr>
<tr>
<td><code>0110</code></td>
<td>Authorization response</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>0120</code></td>
<td>Authorization advice</td>
<td><code>0130</code></td>
</tr>
<tr>
<td><code>0121</code></td>
<td>Authorization advice repeat</td>
<td><code>0130</code></td>
</tr>
<tr>
<td><code>0130</code></td>
<td>Authorization advice response</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>0200</code></td>
<td>Financial transaction request</td>
<td><code>0210</code></td>
</tr>
<tr>
<td><code>0201</code></td>
<td>Financial transaction request repeat</td>
<td><code>0210</code></td>
</tr>
<tr>
<td><code>0202</code></td>
<td>Financial transaction completion</td>
<td><code>0212</code></td>
</tr>
<tr>
<td><code>0203</code></td>
<td>Financial completion repeat</td>
<td><code>0212</code></td>
</tr>
<tr>
<td><code>0210</code></td>
<td>Financial transaction response</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>0212</code></td>
<td>Financial completion response</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>0220</code></td>
<td>Financial advice (offline approval, forced post)</td>
<td><code>0230</code></td>
</tr>
<tr>
<td><code>0221</code></td>
<td>Financial advice repeat</td>
<td><code>0230</code></td>
</tr>
<tr>
<td><code>0230</code></td>
<td>Financial advice response</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>0300</code></td>
<td>File action request</td>
<td><code>0310</code></td>
</tr>
<tr>
<td><code>0310</code></td>
<td>File action response</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>0320</code></td>
<td>File action advice</td>
<td><code>0330</code></td>
</tr>
<tr>
<td><code>0330</code></td>
<td>File action advice response</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>0400</code></td>
<td>Reversal request</td>
<td><code>0410</code></td>
</tr>
<tr>
<td><code>0401</code></td>
<td>Reversal request repeat</td>
<td><code>0410</code></td>
</tr>
<tr>
<td><code>0410</code></td>
<td>Reversal response</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>0420</code></td>
<td>Reversal advice</td>
<td><code>0430</code></td>
</tr>
<tr>
<td><code>0421</code></td>
<td>Reversal advice repeat</td>
<td><code>0430</code></td>
</tr>
<tr>
<td><code>0430</code></td>
<td>Reversal advice response</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>0500</code></td>
<td>Reconciliation request</td>
<td><code>0510</code></td>
</tr>
<tr>
<td><code>0510</code></td>
<td>Reconciliation response</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>0520</code></td>
<td>Reconciliation advice</td>
<td><code>0530</code></td>
</tr>
<tr>
<td><code>0521</code></td>
<td>Reconciliation advice repeat</td>
<td><code>0530</code></td>
</tr>
<tr>
<td><code>0530</code></td>
<td>Reconciliation advice response</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>0600</code></td>
<td>Administrative request</td>
<td><code>0610</code></td>
</tr>
<tr>
<td><code>0610</code></td>
<td>Administrative response</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>0620</code></td>
<td>Administrative advice</td>
<td><code>0630</code></td>
</tr>
<tr>
<td><code>0630</code></td>
<td>Administrative advice response</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>0800</code></td>
<td>Network management request (sign-on, echo, key exchange)</td>
<td><code>0810</code></td>
</tr>
<tr>
<td><code>0801</code></td>
<td>Network management request repeat</td>
<td><code>0810</code></td>
</tr>
<tr>
<td><code>0810</code></td>
<td>Network management response</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>0820</code></td>
<td>Network management advice</td>
<td><code>0830</code></td>
</tr>
<tr>
<td><code>0830</code></td>
<td>Network management advice response</td>
<td>\u2014</td>
</tr>
</tbody>
</table></div><h3 id="the-1993-and-2003-equivalents">The 1993 and 2003 equivalents</h3>
<p>The second digit keeps its meaning and the first becomes <code>1</code> (1993) or <code>2</code> (2003). Origin digits <code>4</code> (other) and <code>5</code> (other, repeat) come into regular use here, which is why network management is <code>1804</code> rather than <code>1800</code> on many 1993 links. The ones that matter in practice:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>MTI</th>
<th>Meaning</th>
<th>Reply</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>1100</code></td>
<td>Authorization request</td>
<td><code>1110</code></td>
</tr>
<tr>
<td><code>1120</code></td>
<td>Authorization advice</td>
<td><code>1130</code></td>
</tr>
<tr>
<td><code>1200</code></td>
<td>Financial request</td>
<td><code>1210</code></td>
</tr>
<tr>
<td><code>1220</code></td>
<td>Financial advice</td>
<td><code>1230</code></td>
</tr>
<tr>
<td><code>1240</code></td>
<td>Financial notification (clearing; Mastercard IPM)</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>1304</code></td>
<td>File action request, other originator</td>
<td><code>1314</code></td>
</tr>
<tr>
<td><code>1420</code></td>
<td>Reversal advice</td>
<td><code>1430</code></td>
</tr>
<tr>
<td><code>1422</code></td>
<td>Reversal advice, repeat</td>
<td><code>1430</code></td>
</tr>
<tr>
<td><code>1500</code></td>
<td>Reconciliation request</td>
<td><code>1510</code></td>
</tr>
<tr>
<td><code>1604</code></td>
<td>Administrative request</td>
<td><code>1614</code></td>
</tr>
<tr>
<td><code>1644</code></td>
<td>Administrative notification (Mastercard IPM)</td>
<td>\u2014</td>
</tr>
<tr>
<td><code>1804</code></td>
<td>Network management request, other originator</td>
<td><code>1814</code></td>
</tr>
<tr>
<td><code>1814</code></td>
<td>Network management response</td>
<td>\u2014</td>
</tr>
</tbody>
</table></div><p>Networks layer their own rules on top: Mastercard uses <code>0100</code>/<code>0110</code> for authorization and <code>1240</code> for clearing, Visa restricts which classes a given endpoint may send, domestic switches often use <code>0200</code> for everything financial. Your implementation guide tells you which of these a given endpoint accepts; it does not redefine what the digits mean. The <a href="/blogs/iso8583-data-elements-complete-list">complete list of ISO 8583 data elements</a> shows which fields each class usually carries.</p>
<h2 id="the-mti-inside-a-reversal-de-90">The MTI inside a reversal: DE 90</h2>
<p>A reversal has to say which message it undoes, and it does that by quoting the original MTI. DE 90, original data elements, is 42 digits:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>020000012312170930150000012345600000000000
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>Position</th>
<th>Digits</th>
<th>Sub-element</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>1 to 4</td>
<td><code>0200</code></td>
<td>Original MTI</td>
<td>The financial request being reversed</td>
</tr>
<tr>
<td>5 to 10</td>
<td><code>000123</code></td>
<td>Original STAN (DE 11)</td>
<td>Trace number of the original</td>
</tr>
<tr>
<td>11 to 20</td>
<td><code>1217093015</code></td>
<td>Original transmission date and time (DE 7)</td>
<td>17 December, 09:30:15</td>
</tr>
<tr>
<td>21 to 31</td>
<td><code>00000123456</code></td>
<td>Original acquiring institution (DE 32)</td>
<td><code>123456</code>, right-justified and zero-filled</td>
</tr>
<tr>
<td>32 to 42</td>
<td><code>00000000000</code></td>
<td>Original forwarding institution (DE 33)</td>
<td>None</td>
</tr>
</tbody>
</table></div><p>The <code>0400</code> that carries it has its own, new STAN and transmission time; only DE 90 points back. Its bitmap is <code>F238000108C08000 0000004000000000</code>: bit 1 for the secondary bitmap, and bit 90 as <code>40</code> in the fourth byte of the secondary. An issuer that cannot find a <code>0200</code> with that STAN, time and acquirer answers <code>0410</code> with response code <code>25</code>, unable to locate record.</p>
<h2 id="reading-order-for-a-trace">Reading order for a trace</h2>
<ol>
<li><strong>MTI</strong>: which conversation is this, and is it a request, a response or an advice?</li>
<li><strong>Bitmap</strong>: which fields are present?</li>
<li><strong>Fields</strong>: parsed in field-number order with the lengths your specification gives.</li>
</ol>
<p>If the first four digits of a capture are not a valid MTI, the capture probably still has its transport header: a two-byte length prefix or a TPDU in front of the ISO 8583 payload. Strip that before decoding.</p>
<h2 id="conclusion">Conclusion</h2>
<p>The MTI sets the message class, the function and the originator before any field is read, and it fixes which reply is legal. The digit model is the same on every network; which MTIs an endpoint accepts is in its implementation guide. The <a href="/simulator/host">host simulator</a> answers a <code>0200</code> or an <code>0800</code> with a scripted reply, which is a quick way to see these pairings on a live link.</p>
`;var d=[{id:`what-is-an-iso-8583-0200-message`,text:`What is an ISO 8583 0200 message?`},{id:`the-four-digits-version-class-function-origin`,text:`The four digits: version, class, function, origin`},{id:`a-network-management-exchange-byte-by-byte`,text:`A network management exchange, byte by byte`},{id:`pairing-requests-and-responses`,text:`Pairing requests and responses`},{id:`complete-list-of-iso-8583-1987-message-type-indicators`,text:`Complete list of ISO 8583:1987 message type indicators`},{id:`the-mti-inside-a-reversal-de-90`,text:`The MTI inside a reversal: DE 90`},{id:`reading-order-for-a-trace`,text:`Reading order for a trace`},{id:`conclusion`,text:`Conclusion`}];var n=[{id:`bitmap-calculator`,label:`Bitmap Calculator`,blurb:`Decode an ISO 8583 primary and secondary bitmap into the fields present, or build the bitmap from a field list.`,href:`/tools/app/bitmap-calculator`}];export{e as html,t as tail,d as toc,n as tools};