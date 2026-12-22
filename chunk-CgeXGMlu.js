var t=`<p>The <strong>bitmap</strong> is the part of an <strong>ISO 8583</strong> message that says which fields follow. A parser cannot find a single field without it, and one misread bit does more than lose one field: every field after it is read from the wrong offset, and the result often still looks like plausible data. For where the bitmap sits between the MTI and the fields, see <a href="/blogs/understanding-iso8583-message-format">the ISO 8583 message format guide</a>.</p>
<p>This article explains the primary and secondary bitmaps, decodes a complete <code>0200</code> message bit by bit and field by field, and shows what a one-bit error does to the same message.</p>
<h2 id="what-the-bitmap-is-for">What the bitmap is for</h2>
<p>ISO 8583 defines up to 128 data elements (192 with a tertiary bitmap), and a given message carries perhaps fifteen of them. Instead of sending every field, the message sends a presence map: one bit per data element, set when that element is in the message. The fields then follow in ascending field-number order with nothing between them, so the bitmap is the only thing that says where each one starts.</p>
`;var e=`<h2 id="the-specification-in-four-lines">The specification in four lines</h2>
<ul>
<li>The <strong>primary bitmap</strong> is 64 bits (8 bytes; 16 hex characters in ASCII encodings, 8 raw bytes in binary ones). Bit <code>n</code> set means data element <code>n</code> is present, for <code>n</code> = 1 to 64.</li>
<li><strong>Bit 1 set</strong> means a <strong>secondary bitmap</strong> follows: another 64 bits covering data elements 65 to 128.</li>
<li>Bits are numbered from the most significant bit of the first byte: bit 1 is the top bit of byte 1, bit 8 its bottom bit, bit 9 the top bit of byte 2, and so on.</li>
<li>The bit-to-field-number mapping is fixed by ISO 8583. What each field <em>contains</em> (its format and meaning) is where networks differ.</li>
</ul>
<h2 id="a-complete-0200-decoded">A complete 0200, decoded</h2>
<p>A card-present purchase of 125.50 USD on a test PAN. The message is shown as text: MTI and fields in ASCII, the bitmap as 16 hex characters.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>0200723C448008C08000164111111111111111000000000000012550121709301500012309301512172812541105100635109000123TERM0001MERCHANT0000001840
</code></pre></figure>
<p>The bitmap is characters 5 to 20, <code>723C448008C08000</code>. Byte by byte:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Byte</th>
<th>Hex</th>
<th>Bits</th>
<th>Bit numbers covered</th>
<th>Fields present</th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td><code>72</code></td>
<td><code>0111 0010</code></td>
<td>1 to 8</td>
<td>2, 3, 4, 7</td>
</tr>
<tr>
<td>2</td>
<td><code>3C</code></td>
<td><code>0011 1100</code></td>
<td>9 to 16</td>
<td>11, 12, 13, 14</td>
</tr>
<tr>
<td>3</td>
<td><code>44</code></td>
<td><code>0100 0100</code></td>
<td>17 to 24</td>
<td>18, 22</td>
</tr>
<tr>
<td>4</td>
<td><code>80</code></td>
<td><code>1000 0000</code></td>
<td>25 to 32</td>
<td>25</td>
</tr>
<tr>
<td>5</td>
<td><code>08</code></td>
<td><code>0000 1000</code></td>
<td>33 to 40</td>
<td>37</td>
</tr>
<tr>
<td>6</td>
<td><code>C0</code></td>
<td><code>1100 0000</code></td>
<td>41 to 48</td>
<td>41, 42</td>
</tr>
<tr>
<td>7</td>
<td><code>80</code></td>
<td><code>1000 0000</code></td>
<td>49 to 56</td>
<td>49</td>
</tr>
<tr>
<td>8</td>
<td><code>00</code></td>
<td><code>0000 0000</code></td>
<td>57 to 64</td>
<td>none</td>
</tr>
</tbody>
</table></div><p>Bit 1 is clear (the first byte starts with <code>0</code>), so there is no secondary bitmap and the first field starts straight after the sixteenth bitmap character. With the field list known, the rest of the message splits cleanly:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Format</th>
<th>Characters in the message</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>MTI</td>
<td>n 4</td>
<td><code>0200</code></td>
<td>Financial transaction request</td>
</tr>
<tr>
<td>Bitmap</td>
<td>b 64</td>
<td><code>723C448008C08000</code></td>
<td>Fields 2, 3, 4, 7, 11, 12, 13, 14, 18, 22, 25, 37, 41, 42, 49</td>
</tr>
<tr>
<td>DE 2</td>
<td>LLVAR n..19</td>
<td><code>16</code> <code>4111111111111111</code></td>
<td>PAN: length prefix 16, then the 16 digits</td>
</tr>
<tr>
<td>DE 3</td>
<td>n 6</td>
<td><code>000000</code></td>
<td>Processing code: purchase, default accounts</td>
</tr>
<tr>
<td>DE 4</td>
<td>n 12</td>
<td><code>000000012550</code></td>
<td>Amount 125.50 (two implied decimals for USD)</td>
</tr>
<tr>
<td>DE 7</td>
<td>n 10</td>
<td><code>1217093015</code></td>
<td>Transmission date and time, 17 December 09:30:15</td>
</tr>
<tr>
<td>DE 11</td>
<td>n 6</td>
<td><code>000123</code></td>
<td>STAN</td>
</tr>
<tr>
<td>DE 12</td>
<td>n 6</td>
<td><code>093015</code></td>
<td>Local transaction time</td>
</tr>
<tr>
<td>DE 13</td>
<td>n 4</td>
<td><code>1217</code></td>
<td>Local transaction date</td>
</tr>
<tr>
<td>DE 14</td>
<td>n 4</td>
<td><code>2812</code></td>
<td>Expiry, December 2028 (<code>YYMM</code>)</td>
</tr>
<tr>
<td>DE 18</td>
<td>n 4</td>
<td><code>5411</code></td>
<td>Merchant category code: grocery stores</td>
</tr>
<tr>
<td>DE 22</td>
<td>n 3</td>
<td><code>051</code></td>
<td>POS entry mode: chip read, PIN entry capable</td>
</tr>
<tr>
<td>DE 25</td>
<td>n 2</td>
<td><code>00</code></td>
<td>POS condition code: normal presentment</td>
</tr>
<tr>
<td>DE 37</td>
<td>an 12</td>
<td><code>635109000123</code></td>
<td>Retrieval reference number</td>
</tr>
<tr>
<td>DE 41</td>
<td>ans 8</td>
<td><code>TERM0001</code></td>
<td>Terminal ID</td>
</tr>
<tr>
<td>DE 42</td>
<td>ans 15</td>
<td><code>MERCHANT0000001</code></td>
<td>Card acceptor ID</td>
</tr>
<tr>
<td>DE 49</td>
<td>n 3</td>
<td><code>840</code></td>
<td>Transaction currency, USD</td>
</tr>
</tbody>
</table></div><p>The message is 133 characters: 4 for the MTI, 16 for the bitmap and 113 of field data. Only DE 2 carries its own length; every other field here is fixed-length, so its width comes from the specification and its presence from the bitmap. You can paste <code>723C448008C08000</code> into the <a href="/tools/app/bitmap-calculator">bitmap calculator</a> to get the same field list, or tick the fields to get the hex back.</p>
<h2 id="what-one-wrong-bit-does">What one wrong bit does</h2>
<p>Change the second bitmap byte from <code>3C</code> to <code>38</code>. That clears bit 14 and nothing else: the bitmap now says DE 14 is absent, but the four characters <code>2812</code> are still in the message. A parser following the bitmap reads on from where DE 13 ended:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Parser reads</th>
<th>Should have been</th>
</tr>
</thead>
<tbody>
<tr>
<td>DE 18</td>
<td><code>2812</code></td>
<td><code>5411</code></td>
</tr>
<tr>
<td>DE 22</td>
<td><code>541</code></td>
<td><code>051</code></td>
</tr>
<tr>
<td>DE 25</td>
<td><code>10</code></td>
<td><code>00</code></td>
</tr>
<tr>
<td>DE 37</td>
<td><code>510063510900</code></td>
<td><code>635109000123</code></td>
</tr>
<tr>
<td>DE 41</td>
<td><code>0123TERM</code></td>
<td><code>TERM0001</code></td>
</tr>
<tr>
<td>DE 42</td>
<td><code>0001MERCHANT000</code></td>
<td><code>MERCHANT0000001</code></td>
</tr>
<tr>
<td>DE 49</td>
<td><code>000</code></td>
<td><code>840</code></td>
</tr>
</tbody>
</table></div><p>Four characters, <code>1840</code>, are left over at the end. Every field up to DE 13 is still correct, every value after it is the right type and length, and nothing fails until a host rejects merchant category <code>2812</code> or currency <code>000</code>. This is why a field that looks wrong should send you back to the bitmap first: the field in question is usually fine and an earlier boundary has moved.</p>
<p>The same thing happens in the other direction when a test message is edited by hand: a field is added to the data and the bitmap is not updated, or the bit is set and the field is not inserted.</p>
<h2 id="field-1-and-the-secondary-bitmap">Field 1 and the secondary bitmap</h2>
<p><strong>Field 1 is the secondary bitmap itself.</strong> Bit 1 of the primary bitmap says whether it is present; when it is, the next 64 bits (fields 65 to 128) follow immediately, before DE 2.</p>
<p>Add DE 102, account identification 1, to the message above:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>0200F23C448008C080000000000004000000164111111111111111000000000000012550121709301500012309301512172812541105100635109000123TERM0001MERCHANT0000001840101234567890
</code></pre></figure>
<p>Three things changed:</p>
<ul>
<li>The first bitmap byte went from <code>72</code> to <code>F2</code>: bit 1 is now set.</li>
<li>Sixteen more characters, <code>0000000004000000</code>, sit between the primary bitmap and DE 2. Byte 5 of the secondary bitmap covers bits 97 to 104, and <code>04</code> is <code>0000 0100</code>, the sixth bit of that byte: bit 102.</li>
<li>DE 102 is appended after DE 49 as <code>10</code> <code>1234567890</code>, an LLVAR length and ten characters.</li>
</ul>
<p>A parser that ignores bit 1 reads <code>0000000004000000</code> as the start of DE 2, takes <code>00</code> as a PAN length of zero, and is lost from there. When a message has sixteen unexplained characters right after the bitmap, check the top bit of the first byte.</p>
<p>A secondary bitmap is present in every network management message for this reason: DE 70, the network management information code, is above 64, so the first bitmap byte of an <code>0800</code> always has its top bit set (<code>82</code> when DE 7 is the only other field in the first eight).</p>
<h2 id="how-the-bitmap-appears-on-the-wire">How the bitmap appears on the wire</h2>
<p>The same 64 bits take two forms, and a specification picks one:</p>
<ul>
<li><strong>Binary</strong>: 8 raw bytes. In a hex dump of the wire they appear as <code>72 3C 44 80 08 C0 80 00</code>.</li>
<li><strong>Hex characters</strong>: 16 ASCII characters, <code>7</code>, <code>2</code>, <code>3</code>, <code>C</code> and so on. In a hex dump of the wire they appear as <code>37 32 33 43 \u2026</code>.</li>
</ul>
<p>A log line that prints <code>723C448008C08000</code> could be either, and the difference decides where DE 2 starts (8 bytes after the MTI, or 16). Check the raw byte count against the specification before trusting a decoded log. Transport framing comes before all of this: a two-byte length prefix or a TPDU header has to be stripped before the MTI.</p>
<h2 id="common-pitfalls">Common pitfalls</h2>
<ul>
<li><strong>Absent is not empty.</strong> Absent means the bit is clear and the field takes no bytes. A variable-length field can be present with length zero, which the standard allows and most implementation guides forbid.</li>
<li><strong>Counting bits from the wrong end.</strong> Bit 1 is the most significant bit of the first byte. Counting from the least significant end turns <code>72</code> into fields 2, 5, 6, 7.</li>
<li><strong>Forgetting bit 1 is a real bit.</strong> <code>F2</code> and <code>72</code> differ by one bit and sixteen characters of message.</li>
<li><strong>Using the wrong dialect.</strong> The bit-to-field mapping never varies, but field lengths do. A bitmap decoded correctly still gives wrong boundaries if the link packs numeric fields in BCD and the parser expects ASCII.</li>
</ul>
<h2 id="conclusion">Conclusion</h2>
<p>The bitmap is a list of flags, read from the most significant bit of the first byte, with bit 1 announcing a second list for fields 65 to 128. Decode it before any field, decode it again when a field looks wrong, and rebuild it whenever a test message gains or loses a field. The <a href="/blogs/iso8583-data-elements-complete-list">complete list of ISO 8583 data elements</a> gives the format of each field the bitmap can announce.</p>
`;var d=[{id:`what-the-bitmap-is-for`,text:`What the bitmap is for`},{id:`the-specification-in-four-lines`,text:`The specification in four lines`},{id:`a-complete-0200-decoded`,text:`A complete 0200, decoded`},{id:`what-one-wrong-bit-does`,text:`What one wrong bit does`},{id:`field-1-and-the-secondary-bitmap`,text:`Field 1 and the secondary bitmap`},{id:`how-the-bitmap-appears-on-the-wire`,text:`How the bitmap appears on the wire`},{id:`common-pitfalls`,text:`Common pitfalls`},{id:`conclusion`,text:`Conclusion`}];var n=[{id:`bitmap-calculator`,label:`Bitmap Calculator`,blurb:`Decode an ISO 8583 primary and secondary bitmap into the fields present, or build the bitmap from a field list.`,href:`/tools/app/bitmap-calculator`}];export{t as html,e as tail,d as toc,n as tools};