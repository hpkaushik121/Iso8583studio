var e=`<p>One wrong length prefix turns an ISO 8583 message into plausible nonsense: every field after it is shifted, and field 39 shows a &quot;response code&quot; that is really two bytes of the terminal ID. This tutorial parses a real capture twice, first by hand so you know what the parser is doing, then in ISO8583Studio's Host Simulator, which parses pasted hex live against an editable field template. If the layout itself is new to you, start with <a href="/blogs/understanding-iso8583-message-format">the ISO 8583 message format guide</a>.</p>
<h2 id="what-you-need">What you need</h2>
<ul>
<li>The raw message as hex, exactly as it went over the wire, including the length header.</li>
<li>The field definitions for your link: type, length type and maximum length for each field. If you have no specification, start from the Host Simulator's default template and adjust it until the message parses cleanly.</li>
</ul>
<p>Hex from logs often has spaces, line breaks or offsets. The parser in ISO8583Studio drops any character that is not 0-9 or A-F, so spaced hex pastes fine, but strip timestamps and ASCII side columns first: the letters <code>A</code> to <code>F</code> inside them are valid hex and will be read as data.</p>
`;var t=`<h2 id="the-capture">The capture</h2>
<p>This is a 0200 purchase from a POS terminal in a packed-BCD dialect with a TPDU, which is also the layout of the Host Simulator's default template (76 bytes):</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>00 74 60 00 01 00 00 02 00 30 20 05 80 20 C0 00 00 00 00 00 00 00 00 00 25 00 00 01 23 00 21 00
01 00 36 47 61 73 90 01 01 01 19 D2 91 22 01 10 00 00 00 00 00 54 45 52 4D 30 30 30 31 4D 45 52
43 48 41 4E 54 30 30 30 30 30 30 31
</code></pre></figure>
<h2 id="step-1-strip-the-length-header">Step 1: Strip the length header</h2>
<p>The first two bytes, <code>00 74</code>, are the length of what follows. In this dialect it is BCD-style: <code>00 74</code> means 74 bytes, and 2 + 74 = 76 matches the capture. If the same link used a binary big-endian header the bytes would be <code>00 4A</code>. If the count does not match, you have a truncated capture or two messages run together. Fix that before going further.</p>
<h2 id="step-2-read-the-tpdu">Step 2: Read the TPDU</h2>
<p>POS protocols often put a 5-byte TPDU before the MTI: <code>60 00 01 00 00</code>.</p>
<ul>
<li><code>60</code>: TPDU ID (transaction).</li>
<li><code>00 01</code>: destination address, the NII the terminal is calling (001).</li>
<li><code>00 00</code>: originator address.</li>
</ul>
<p>Host-to-host links usually have no TPDU. If your parser expects one and the message has none, the MTI is read from bitmap bytes.</p>
<h2 id="step-3-read-the-mti">Step 3: Read the MTI</h2>
<p><code>02 00</code> in packed BCD is <code>0200</code>: version 1987, financial, request, from the acquirer side. An ASCII dialect would send <code>30 32 30 30</code> instead.</p>
<h2 id="step-4-decode-the-bitmap">Step 4: Decode the bitmap</h2>
<p>The next 8 bytes are the primary bitmap: <code>30 20 05 80 20 C0 00 00</code>.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Byte</th>
<th>Hex</th>
<th>Binary</th>
<th>Fields</th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td>30</td>
<td>0011 0000</td>
<td>3, 4</td>
</tr>
<tr>
<td>2</td>
<td>20</td>
<td>0010 0000</td>
<td>11</td>
</tr>
<tr>
<td>3</td>
<td>05</td>
<td>0000 0101</td>
<td>22, 24</td>
</tr>
<tr>
<td>4</td>
<td>80</td>
<td>1000 0000</td>
<td>25</td>
</tr>
<tr>
<td>5</td>
<td>20</td>
<td>0010 0000</td>
<td>35</td>
</tr>
<tr>
<td>6</td>
<td>C0</td>
<td>1100 0000</td>
<td>41, 42</td>
</tr>
<tr>
<td>7</td>
<td>00</td>
<td>0000 0000</td>
<td>none</td>
</tr>
<tr>
<td>8</td>
<td>00</td>
<td>0000 0000</td>
<td>none</td>
</tr>
</tbody>
</table></div><p>Bit 1 (the top bit of byte 1) is off, so there is no secondary bitmap. You can check the list with the <a href="/tools/app/bitmap-calculator">Bitmap Calculator</a> in the browser.</p>
<h2 id="step-5-walk-the-fields">Step 5: Walk the fields</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Definition</th>
<th>Bytes</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>3</td>
<td>n 6, BCD</td>
<td><code>00 00 00</code></td>
<td><code>000000</code> purchase</td>
</tr>
<tr>
<td>4</td>
<td>n 12, BCD</td>
<td><code>00 00 00 00 25 00</code></td>
<td>25.00</td>
</tr>
<tr>
<td>11</td>
<td>n 6, BCD</td>
<td><code>00 01 23</code></td>
<td>STAN <code>000123</code></td>
</tr>
<tr>
<td>22</td>
<td>n 3, BCD</td>
<td><code>00 21</code></td>
<td><code>021</code> (magnetic stripe read, terminal can accept a PIN)</td>
</tr>
<tr>
<td>24</td>
<td>n 3, BCD</td>
<td><code>00 01</code></td>
<td>NII <code>001</code></td>
</tr>
<tr>
<td>25</td>
<td>n 2, BCD</td>
<td><code>00</code></td>
<td><code>00</code> normal</td>
</tr>
<tr>
<td>35</td>
<td>LLVAR z..37, BCD</td>
<td><code>36</code> + 18 bytes</td>
<td>36 digits: <code>4761739001010119D2912201100000000000</code></td>
</tr>
<tr>
<td>41</td>
<td>ans 8</td>
<td><code>54 45 52 4D 30 30 30 31</code></td>
<td><code>TERM0001</code></td>
</tr>
<tr>
<td>42</td>
<td>ans 15</td>
<td><code>4D 45 52 43 48 41 4E 54 30 30 30 30 30 30 31</code></td>
<td><code>MERCHANT0000001</code></td>
</tr>
</tbody>
</table></div><p>Field 35 is the one to watch. Its prefix <code>36</code> is one packed byte meaning 36 <strong>digits</strong>, which occupy 18 bytes. The <code>D</code> nibble is the track 2 separator; after it come expiry <code>2912</code>, service code <code>201</code> and discretionary data.</p>
<p>The last byte of field 42 is the last byte of the message. If your walk ends early or runs past the end, one of the definitions is wrong.</p>
<h2 id="step-6-parse-it-in-iso8583studio">Step 6: Parse it in ISO8583Studio</h2>
<ol>
<li>Open the <strong>Host Simulator</strong> and create or open a configuration. On the <strong>Transmission Settings</strong> page, set <strong>Incoming Message Length</strong> to match your header: <code>BCD</code> for this capture, <code>HEX_HL</code> for a 2-byte binary big-endian header, <code>HEX_LH</code> for little-endian, <code>STRING_4</code> for 4 ASCII digits, <code>NONE</code> for no header.</li>
<li>Open the <strong>Unsolicited Message</strong> tab. Despite its name it is a message analyser. The toggle at the top selects the <strong>Source</strong> (incoming) or <strong>Destination</strong> template.</li>
<li>Paste the hex into <strong>Raw ISO8583 Message (Hex)</strong>. Parsing runs as you type. The header shows the MTI, the TPDU and the field count. The <strong>Bitmap Analysis</strong> card shows which of the 64 bits are set.</li>
<li>Click a field to see its type, length type and value. Field 22 gets a POS entry mode breakdown, field 25 a condition code breakdown, field 35 a track 2 split (PAN, expiry, service code), and field 55 an EMV tag list.</li>
</ol>
<p>If the message does not parse, adjust the template rather than the hex: open the <strong>ISO8583 Template</strong> tab and fix the field's <strong>Bit Type</strong> (<code>BCD</code>, <code>BINARY</code>, <code>AN</code>, <code>ANS</code>), <strong>Bit Length</strong> (<code>FIXED</code>, <code>LLVAR</code>, <code>LLLVAR</code>) or <strong>Max Length</strong>. For an ASCII dialect, tick <strong>Iso8583 use Ascii</strong> (ASCII MTI and length prefixes). For a link without a TPDU, tick <strong>Don't use TPDU Header</strong>.</p>
<h2 id="step-7-go-deeper-on-de-55-and-macs">Step 7: Go deeper on DE 55 and MACs</h2>
<p>Field 55 is TLV. Copy its value into the <a href="/tools/app/emv-data-parser">EMV Data Parser</a> to list tags such as 9F26 (cryptogram), 9F36 (ATC) and 95 (TVR), then decode the TVR with the <a href="/tools/app/tvr-decoder">TVR Decoder</a>.</p>
<p>If the message carries a MAC in field 64 or 128, recompute it over the exact bytes your specification names, using the <a href="/tools/app/iso-9797-1-mac">ISO/IEC 9797-1 MAC</a> or <a href="/tools/app/retail-mac">Retail MAC</a> calculator with a test key. The most common MAC failure is computing over the parsed values instead of the wire bytes.</p>
<h2 id="step-8-keep-the-evidence">Step 8: Keep the evidence</h2>
<p>For a defect report or certification query, keep:</p>
<ul>
<li>The raw hex including the length header.</li>
<li>The parsed field table.</li>
<li>The template settings you parsed it with: length header type, TPDU on or off, ASCII or BCD prefixes.</li>
<li>For MAC questions, the MAC input bytes and the test key's check value, never the key itself.</li>
</ul>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Pasting without the length header</strong> when the template expects one, or with it when the length type is <code>NONE</code>. The parser skips a fixed number of header bytes (2 for <code>BCD</code>, <code>HEX_HL</code> and <code>HEX_LH</code>, 4 for <code>STRING_4</code>), so the MTI lands in the wrong place.</li>
<li><strong>Leaving the TPDU setting wrong.</strong> Five bytes off and the bitmap is read from field data.</li>
<li><strong>Trusting a parse that &quot;worked&quot;.</strong> A parser will often produce values even when misaligned. Check that the last field ends exactly at the last byte.</li>
<li><strong>Fixing hex instead of definitions.</strong> If a field will not parse, its definition is wrong for this link. Change the template and keep the capture untouched.</li>
<li><strong>Mixing up Source and Destination templates</strong> in proxy setups. The two can differ.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="does-the-parser-need-the-length-header-in-the-pasted-hex">Does the parser need the length header in the pasted hex?</h3>
<p>Yes, when the incoming length type is anything other than <code>NONE</code>. The parser skips the header bytes before reading the TPDU or MTI. Set the length type to <code>NONE</code> if you want to paste just the ISO payload.</p>
<h3 id="can-i-parse-messages-with-a-secondary-bitmap">Can I parse messages with a secondary bitmap?</h3>
<p>Yes. When bit 1 is set, fields 65 to 128 are read using the same template. Make sure the fields you expect above 64 are defined in it.</p>
<h3 id="why-does-field-35-show-a-d-in-the-middle">Why does field 35 show a <code>D</code> in the middle?</h3>
<p>In BCD dialects the track 2 separator is the nibble <code>D</code>, because <code>=</code> cannot be packed into BCD. ASCII dialects send <code>=</code> (<code>3D</code>) instead.</p>
<h3 id="can-i-parse-a-message-without-running-the-simulator">Can I parse a message without running the simulator?</h3>
<p>Yes. The Unsolicited Message tab parses against the saved template without starting the listener.</p>
<h3 id="is-there-a-browser-version-of-the-parser">Is there a browser version of the parser?</h3>
<p>The full message parser is in the desktop app. The browser tools at <a href="/tools/app">/tools/app</a> cover the pieces: bitmap, BCD, track 2, EMV data and MAC calculators.</p>
`;var n=[{id:`what-you-need`,text:`What you need`},{id:`the-capture`,text:`The capture`},{id:`step-1-strip-the-length-header`,text:`Step 1: Strip the length header`},{id:`step-2-read-the-tpdu`,text:`Step 2: Read the TPDU`},{id:`step-3-read-the-mti`,text:`Step 3: Read the MTI`},{id:`step-4-decode-the-bitmap`,text:`Step 4: Decode the bitmap`},{id:`step-5-walk-the-fields`,text:`Step 5: Walk the fields`},{id:`step-6-parse-it-in-iso8583studio`,text:`Step 6: Parse it in ISO8583Studio`},{id:`step-7-go-deeper-on-de-55-and-macs`,text:`Step 7: Go deeper on DE 55 and MACs`},{id:`step-8-keep-the-evidence`,text:`Step 8: Keep the evidence`},{id:`common-mistakes`,text:`Common mistakes`},{id:`faq`,text:`FAQ`}];var d=[{id:`bitmap-calculator`,label:`Bitmap Calculator`,blurb:`Decode an ISO 8583 primary and secondary bitmap into the fields present, or build the bitmap from a field list.`,href:`/tools/app/bitmap-calculator`}];export{e as html,t as tail,n as toc,d as tools};