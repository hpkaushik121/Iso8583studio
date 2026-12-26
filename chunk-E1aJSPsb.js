var t=`<p>ISO 8583 defines a framework for card transaction messages, not one fixed wire format. Every network and processor picks a version, an encoding (ASCII, packed BCD, EBCDIC or binary) and its own meaning for the private fields. Two systems can both &quot;speak ISO 8583&quot; and still fail to talk to each other until those choices match.</p>
<p>This post takes one authorization request and its response apart byte by byte. Once you can read this pair by hand, most trace problems become bounded: a wrong length prefix, a bitmap bit that does not match the fields, or an encoding mismatch.</p>
<h2 id="the-four-parts-of-every-message">The four parts of every message</h2>
<p>An ISO 8583 message is, in order:</p>
<ol>
<li><strong>MTI</strong> (message type indicator), four digits that say what the message is.</li>
<li><strong>Bitmap</strong>, 64 bits that say which data elements follow. A second 64-bit bitmap follows when bit 1 is set.</li>
<li><strong>Data elements</strong> (fields) in ascending field number, each either fixed length or prefixed with its length.</li>
<li>Around the message, a <strong>transport header</strong> added by the network layer: usually a 2-byte or 4-byte length, sometimes a TPDU. The header is not part of ISO 8583 itself, but nothing works without it.</li>
</ol>
<h3 id="mti-digits">MTI digits</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Digit</th>
<th>Meaning</th>
<th>Example <code>0200</code></th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td>Version</td>
<td><code>0</code> = ISO 8583:1987</td>
</tr>
<tr>
<td>2</td>
<td>Class</td>
<td><code>2</code> = financial</td>
</tr>
<tr>
<td>3</td>
<td>Function</td>
<td><code>0</code> = request (<code>1</code> = response, <code>2</code> = advice, <code>3</code> = advice response)</td>
</tr>
<tr>
<td>4</td>
<td>Origin</td>
<td><code>0</code> = acquirer</td>
</tr>
</tbody>
</table></div><p>So <code>0100</code> is an authorization request, <code>0110</code> its response, <code>0200</code> a financial request (purchase), <code>0210</code> its response, <code>0420</code> a reversal advice and <code>0800</code> a network management request. The response MTI is the request MTI plus 10. See the <a href="/blogs/iso8583-message-type-indicators">message type indicator guide</a> for the full list.</p>
`;var e=`<h2 id="worked-example-a-0200-purchase-and-its-0210">Worked example: a 0200 purchase and its 0210</h2>
<p>The dialect here is a common one: ASCII MTI, <strong>binary</strong> bitmap, ASCII field data, and ASCII length prefixes (two digits for LLVAR, three for LLLVAR). The values are test values: PAN 4761739001010119, amount 25.00 USD, terminal <code>TERM0001</code>.</p>
<h3 id="the-request-on-the-wire-125-bytes">The request on the wire (125 bytes)</h3>
<figure class="code-block"><figcaption>text</figcaption><pre><code>30 32 30 30 F2 3C 04 80 00 C0 80 00 00 00 00 00 10 00 00 00 31 36 34 37 36 31 37 33 39 30 30 31
30 31 30 31 31 39 30 30 30 30 30 30 30 30 30 30 30 30 30 30 32 35 30 30 31 32 31 37 31 30 33 30
31 35 30 30 30 31 32 33 31 30 33 30 31 35 31 32 31 37 32 39 31 32 30 31 32 30 30 54 45 52 4D 30
30 30 31 4D 45 52 43 48 41 4E 54 30 30 30 30 30 30 31 38 34 30 30 36 31 32 33 34 35 36
</code></pre></figure>
<p><strong>MTI.</strong> <code>30 32 30 30</code> is ASCII <code>0200</code>.</p>
<p><strong>Primary bitmap.</strong> The next 8 bytes are <code>F2 3C 04 80 00 C0 80 00</code>. Read each byte as 8 bits, most significant bit first. Byte 1 holds bits 1 to 8, byte 2 holds bits 9 to 16, and so on.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Byte</th>
<th>Hex</th>
<th>Binary</th>
<th>Bits set</th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td>F2</td>
<td>1111 0010</td>
<td>1, 2, 3, 4, 7</td>
</tr>
<tr>
<td>2</td>
<td>3C</td>
<td>0011 1100</td>
<td>11, 12, 13, 14</td>
</tr>
<tr>
<td>3</td>
<td>04</td>
<td>0000 0100</td>
<td>22</td>
</tr>
<tr>
<td>4</td>
<td>80</td>
<td>1000 0000</td>
<td>25</td>
</tr>
<tr>
<td>5</td>
<td>00</td>
<td>0000 0000</td>
<td>none</td>
</tr>
<tr>
<td>6</td>
<td>C0</td>
<td>1100 0000</td>
<td>41, 42</td>
</tr>
<tr>
<td>7</td>
<td>80</td>
<td>1000 0000</td>
<td>49</td>
</tr>
<tr>
<td>8</td>
<td>00</td>
<td>0000 0000</td>
<td>none</td>
</tr>
</tbody>
</table></div><p><strong>Secondary bitmap.</strong> Bit 1 is set, so 8 more bitmap bytes follow: <code>00 00 00 00 10 00 00 00</code>. Byte 13 of the combined bitmap (the 5th byte here) is <code>10</code> = <code>0001 0000</code>, which is bit 4 of that byte: field 96 + 4 = <strong>field 100</strong>.</p>
<p><strong>Data elements.</strong> With the bitmap known, the parser walks the fields in order:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Name</th>
<th>Format</th>
<th>Bytes on the wire</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>2</td>
<td>PAN</td>
<td>LLVAR n..19</td>
<td><code>31 36</code> + 16 bytes</td>
<td>prefix <code>16</code>, <code>4761739001010119</code></td>
</tr>
<tr>
<td>3</td>
<td>Processing code</td>
<td>n6</td>
<td><code>30 30 30 30 30 30</code></td>
<td><code>000000</code> (purchase, default accounts)</td>
</tr>
<tr>
<td>4</td>
<td>Amount</td>
<td>n12</td>
<td><code>30 30 30 30 30 30 30 30 32 35 30 30</code></td>
<td><code>000000002500</code> = 25.00</td>
</tr>
<tr>
<td>7</td>
<td>Transmission date/time</td>
<td>n10</td>
<td><code>31 32 31 37 31 30 33 30 31 35</code></td>
<td><code>1217103015</code> (MMDDhhmmss)</td>
</tr>
<tr>
<td>11</td>
<td>STAN</td>
<td>n6</td>
<td><code>30 30 30 31 32 33</code></td>
<td><code>000123</code></td>
</tr>
<tr>
<td>12</td>
<td>Local time</td>
<td>n6</td>
<td><code>31 30 33 30 31 35</code></td>
<td><code>103015</code></td>
</tr>
<tr>
<td>13</td>
<td>Local date</td>
<td>n4</td>
<td><code>31 32 31 37</code></td>
<td><code>1217</code></td>
</tr>
<tr>
<td>14</td>
<td>Expiry</td>
<td>n4</td>
<td><code>32 39 31 32</code></td>
<td><code>2912</code> (YYMM)</td>
</tr>
<tr>
<td>22</td>
<td>POS entry mode</td>
<td>n3</td>
<td><code>30 31 32</code></td>
<td><code>012</code> (manual key entry)</td>
</tr>
<tr>
<td>25</td>
<td>POS condition code</td>
<td>n2</td>
<td><code>30 30</code></td>
<td><code>00</code> (normal)</td>
</tr>
<tr>
<td>41</td>
<td>Terminal ID</td>
<td>ans8</td>
<td><code>54 45 52 4D 30 30 30 31</code></td>
<td><code>TERM0001</code></td>
</tr>
<tr>
<td>42</td>
<td>Merchant ID</td>
<td>ans15</td>
<td><code>4D 45 52 43 ... 30 31</code></td>
<td><code>MERCHANT0000001</code></td>
</tr>
<tr>
<td>49</td>
<td>Currency</td>
<td>n3</td>
<td><code>38 34 30</code></td>
<td><code>840</code> (USD)</td>
</tr>
<tr>
<td>100</td>
<td>Receiving institution ID</td>
<td>LLVAR n..11</td>
<td><code>30 36</code> + 6 bytes</td>
<td>prefix <code>06</code>, <code>123456</code></td>
</tr>
</tbody>
</table></div><p>Count it: 4 (MTI) + 16 (two bitmaps) + 105 (fields) = 125 bytes. Over TCP the sender adds a length header: <code>00 7D</code> as a 2-byte binary length, or <code>30 31 32 35</code> (ASCII <code>0125</code>) as a 4-byte ASCII length.</p>
<h3 id="the-response-120-bytes">The response (120 bytes)</h3>
<figure class="code-block"><figcaption>text</figcaption><pre><code>30 32 31 30 72 38 00 00 0E C0 80 00 31 36 34 37 36 31 37 33 39 30 30 31 30 31 30 31 31 39 30 30
30 30 30 30 30 30 30 30 30 30 30 30 32 35 30 30 31 32 31 37 31 30 33 30 31 35 30 30 30 31 32 33
31 30 33 30 31 35 31 32 31 37 34 33 35 31 31 30 30 30 30 31 32 33 41 31 42 32 43 33 30 30 54 45
52 4D 30 30 30 31 4D 45 52 43 48 41 4E 54 30 30 30 30 30 30 31 38 34 30
</code></pre></figure>
<ul>
<li>MTI <code>30 32 31 30</code> = <code>0210</code>.</li>
<li>Bitmap <code>72 38 00 00 0E C0 80 00</code>. Byte 1 is <code>72</code> = <code>0111 0010</code>: bit 1 is <strong>off</strong>, so there is no secondary bitmap, and bits 2, 3, 4 and 7 are on. Byte 2 <code>38</code> gives 11, 12, 13. Byte 5 <code>0E</code> = <code>0000 1110</code> gives 37, 38, 39. Bytes 6 and 7 give 41, 42 and 49.</li>
<li>The host echoes 2, 3, 4, 7, 11, 12, 13, 41, 42 and 49 so the terminal can match the response to its request, and adds three fields: <strong>37</strong> RRN <code>435110000123</code>, <strong>38</strong> authorization code <code>A1B2C3</code>, <strong>39</strong> response code <code>00</code> (approved).</li>
</ul>
<p>Paste either bitmap into the <a href="/tools/app/bitmap-calculator">Bitmap Calculator</a> to check the bit list. It runs in your browser and nothing you type leaves the page.</p>
<h2 id="fixed-and-variable-length-fields">Fixed and variable length fields</h2>
<p>Fixed fields always take the same number of characters or bytes. Numeric fixed fields are left-padded with zeros (<code>000000002500</code>). Alphanumeric fields are usually right-padded with spaces.</p>
<p>Variable fields carry a length prefix:</p>
<ul>
<li><strong>LLVAR</strong>: two length digits, maximum 99. Field 2 above: <code>16</code> then 16 digits.</li>
<li><strong>LLLVAR</strong>: three length digits, maximum 999. Typical for field 55 (EMV data) and private fields 60 to 63.</li>
</ul>
<p>The prefix counts characters for ASCII fields, digits for BCD fields, and bytes for binary fields. Which one applies is a dialect rule, and getting it wrong is the classic way to misparse a message. For the encoding details see <a href="/blogs/iso8583-field-types-and-formats">ISO 8583 field types and formats</a>.</p>
<h2 id="where-real-implementations-differ">Where real implementations differ</h2>
<p>The same 0200 above can look completely different on another network:</p>
<ul>
<li><strong>Packed BCD</strong> numeric fields: field 4 becomes 6 bytes (<code>00 00 00 00 25 00</code>) instead of 12.</li>
<li><strong>EBCDIC</strong> text: <code>TERM0001</code> becomes <code>E3 C5 D9 D4 F0 F0 F0 F1</code>.</li>
<li><strong>Hex-ASCII bitmap</strong>: 16 printable characters (<code>F23C048000C08000</code>) instead of 8 raw bytes.</li>
<li><strong>TPDU</strong> in front of the MTI, common on POS links: 5 bytes such as <code>60 00 01 00 00</code>.</li>
<li><strong>Private fields</strong> (48, 60 to 63, 120 to 127) holding TLV, fixed sub-fields or network-specific structures.</li>
</ul>
<p>None of this is visible in a pretty-printed log. It is visible in the raw hex, which is why you should always keep the hex.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Reading the bitmap least significant bit first.</strong> Bit 1 is the top bit of byte 1 (<code>0x80</code>). Reading it the other way gives a plausible but wrong field list.</li>
<li><strong>Forgetting the secondary bitmap.</strong> If bit 1 is set and your parser skips the next 8 bytes, field 2's length prefix is read from bitmap bytes and everything after it is garbage.</li>
<li><strong>Counting the length header in the message length.</strong> A 2-byte header of <code>00 7D</code> means 125 bytes <em>follow</em>; the header itself is not included in most dialects.</li>
<li><strong>Treating the MTI as a number.</strong> <code>0200</code> and <code>200</code> are different on the wire. Keep it as four characters.</li>
<li><strong>Setting a bitmap bit without sending the field</strong> (or the reverse). The receiver cannot detect the error directly; it just misreads every field after that point.</li>
<li><strong>Assuming field meanings are global.</strong> Field 48 or 63 means something different on every network. Check the specification for your link.</li>
</ul>
<h2 id="try-it-against-a-simulator">Try it against a simulator</h2>
<p>To see these bytes produced and consumed by a real peer, run the <a href="/simulator/host">Host Simulator</a> in ISO8583Studio. It listens on a TCP port, parses incoming requests with a field template you can edit, and answers with response rules you define. Its log shows each message both as raw hex and as a parsed field list, which is the fastest way to confirm that your client builds what you think it builds. The app is free for Windows, macOS and Linux from <a href="/download">the download page</a>.</p>
<h2 id="faq">FAQ</h2>
<h3 id="how-do-i-know-whether-a-message-has-a-secondary-bitmap">How do I know whether a message has a secondary bitmap?</h3>
<p>Look at the first bit of the primary bitmap. If the first bitmap byte is <code>0x80</code> or higher (in binary form) or the first hex-ASCII character is <code>8</code> to <code>F</code>, bit 1 is set and a second 64-bit bitmap follows, covering fields 65 to 128.</p>
<h3 id="why-does-the-response-mti-end-in-10-more-than-the-request">Why does the response MTI end in 10 more than the request?</h3>
<p>The third digit is the message function: <code>0</code> for request, <code>1</code> for response. Adding 10 to <code>0200</code> turns the function digit from 0 to 1, giving <code>0210</code>. The same rule gives <code>0110</code> for <code>0100</code> and <code>0810</code> for <code>0800</code>.</p>
<h3 id="is-field-1-a-real-data-element">Is field 1 a real data element?</h3>
<p>Field 1 is the secondary bitmap. Its presence is signalled by bit 1 of the primary bitmap, and its &quot;value&quot; is the 8 bytes (or 16 hex characters) that follow the primary bitmap.</p>
<h3 id="what-is-the-maximum-size-of-an-iso-8583-message">What is the maximum size of an ISO 8583 message?</h3>
<p>The standard does not set one. In practice the transport header limits it: a 2-byte binary length allows up to 65,535 bytes, a 4-byte ASCII length up to 9,999. Individual fields are limited by their prefix: 99 for LLVAR, 999 for LLLVAR.</p>
<h3 id="which-iso-8583-version-should-i-implement">Which ISO 8583 version should I implement?</h3>
<p>The one your network specifies. Most card networks and processors still use variants of the 1987 version (MTI starting with <code>0</code>); the 1993 and 2003 versions start with <code>1</code> and <code>2</code> and are less common.</p>
`;var d=[{id:`the-four-parts-of-every-message`,text:`The four parts of every message`},{id:`worked-example-a-0200-purchase-and-its-0210`,text:`Worked example: a 0200 purchase and its 0210`},{id:`fixed-and-variable-length-fields`,text:`Fixed and variable length fields`},{id:`where-real-implementations-differ`,text:`Where real implementations differ`},{id:`common-mistakes`,text:`Common mistakes`},{id:`try-it-against-a-simulator`,text:`Try it against a simulator`},{id:`faq`,text:`FAQ`}];var n=[{id:`bitmap-calculator`,label:`Bitmap Calculator`,blurb:`Decode an ISO 8583 primary and secondary bitmap into the fields present, or build the bitmap from a field list.`,href:`/tools/app/bitmap-calculator`}];export{t as html,e as tail,d as toc,n as tools};