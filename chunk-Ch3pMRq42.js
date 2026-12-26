var e=`<p>When a chip transaction fails, someone pastes a hex blob into chat and asks what it means. Without a solid <strong>TLV</strong> model you guess. With <strong>BER-TLV</strong> literacy and a good <strong>tag parser</strong> you answer with evidence. <strong>ISO8583Studio</strong> is a free desktop app for Windows, macOS and Linux. Its <a href="/tools/app/emv-data-parser">EMV data parser</a>, <a href="/tools/app/emv-tag-decoder">EMV tag decoder</a> and <a href="/tools/app/emv-tag-dictionary">tag dictionary</a> also run in the browser.</p>
<p>This guide explains the BER-TLV encoding rules EMV uses, then parses a complete field 55, a GPO response and a record with long-form lengths byte by byte.</p>
<h2 id="why-tlv-shows-up-everywhere-in-emv">Why TLV shows up everywhere in EMV</h2>
<p>Tag-Length-Value encoding packs typed fields into one byte stream:</p>
<ul>
<li>The <strong>tag</strong> identifies the data object (9F02 is the amount, 9F26 the application cryptogram).</li>
<li>The <strong>length</strong> says how many value bytes follow.</li>
<li>The <strong>value</strong> is either data or, for a <strong>constructed</strong> tag, more TLV objects.</li>
</ul>
<p>Card responses (records, GPO, GENERATE AC), the FCI returned by SELECT and ISO 8583 field 55 all use it. EMV follows the BER-TLV rules of ISO/IEC 8825-1, with a few EMV-specific constraints in Book 3 Annex B.</p>
`;var t=`<h2 id="reading-the-tag">Reading the tag</h2>
<p>The first tag byte carries three pieces of information:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Bits</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>b8\u2013b7</td>
<td>Class: <code>00</code> universal, <code>01</code> application, <code>10</code> context-specific, <code>11</code> private</td>
</tr>
<tr>
<td>b6</td>
<td><code>0</code> primitive, <code>1</code> constructed</td>
</tr>
<tr>
<td>b5\u2013b1</td>
<td><code>11111</code> means the tag continues in the next byte; anything else is the whole tag number</td>
</tr>
</tbody>
</table></div><p>In subsequent tag bytes, b8 = 1 means &quot;another byte follows&quot;. In EMV, tags are one or two bytes in practice.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>First byte</th>
<th>Binary</th>
<th>Reading</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>9F</code></td>
<td>1001 1111</td>
<td>Context-specific, primitive, tag continues (9F02, 9F26, 9F37\u2026)</td>
</tr>
<tr>
<td><code>5F</code></td>
<td>0101 1111</td>
<td>Application, primitive, tag continues (5F2A, 5F24, 5F34\u2026)</td>
</tr>
<tr>
<td><code>BF</code></td>
<td>1011 1111</td>
<td>Context-specific, constructed, tag continues (BF0C in the FCI)</td>
</tr>
<tr>
<td><code>77</code></td>
<td>0111 0111</td>
<td>Application, constructed, single byte (response template format 2)</td>
</tr>
<tr>
<td><code>70</code></td>
<td>0111 0000</td>
<td>Application, constructed, single byte (record template)</td>
</tr>
<tr>
<td><code>82</code></td>
<td>1000 0010</td>
<td>Context-specific, primitive, single byte (AIP)</td>
</tr>
</tbody>
</table></div><p>A parser that assumes every tag is one byte reads <code>9F</code> as a tag and <code>26</code> as a length, and everything after it is wrong.</p>
<h2 id="reading-the-length">Reading the length</h2>
<ul>
<li><strong>Short form</strong>: one byte, <code>00</code> to <code>7F</code>, is the length itself.</li>
<li><strong>Long form</strong>: the first byte is <code>8n</code>, and the next <em>n</em> bytes hold the length. EMV uses <code>81 xx</code> for 128\u2013255 bytes and <code>82 xxxx</code> for longer values.</li>
</ul>
<p>Long lengths appear in records that carry RSA certificates. A parser that only handles short lengths works on field 55 and fails on the first certificate record.</p>
<h2 id="worked-example-1-a-complete-field-55">Worked example 1: a complete field 55</h2>
<p>This is the chip data from the <a href="/end-to-end">end-to-end walkthrough</a>, with the ARQC computed in the <a href="/blogs/emv-cryptogram-validation">EMV cryptogram guide</a>. The whole field is 84 bytes, so in ISO 8583 it is sent with the length prefix <code>084</code>:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>9F260810EE8AF59DAE87C39F2701809F100706010A03A000009F37041A2B3C4D
9F36020001950500000480009A032612179C01009F02060000000010005F2A02
0840820239009F1A0208409F0306000000000000
</code></pre></figure>
<p>Parsed:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Tag</th>
<th>Length</th>
<th>Value</th>
<th>Name</th>
</tr>
</thead>
<tbody>
<tr>
<td>9F26</td>
<td>08</td>
<td><code>10EE8AF59DAE87C3</code></td>
<td>Application cryptogram (ARQC)</td>
</tr>
<tr>
<td>9F27</td>
<td>01</td>
<td><code>80</code></td>
<td>Cryptogram information data: ARQC</td>
</tr>
<tr>
<td>9F10</td>
<td>07</td>
<td><code>06010A03A00000</code></td>
<td>Issuer application data</td>
</tr>
<tr>
<td>9F37</td>
<td>04</td>
<td><code>1A2B3C4D</code></td>
<td>Unpredictable number</td>
</tr>
<tr>
<td>9F36</td>
<td>02</td>
<td><code>0001</code></td>
<td>Application transaction counter</td>
</tr>
<tr>
<td>95</td>
<td>05</td>
<td><code>0000048000</code></td>
<td>Terminal verification results</td>
</tr>
<tr>
<td>9A</td>
<td>03</td>
<td><code>261217</code></td>
<td>Transaction date (YYMMDD)</td>
</tr>
<tr>
<td>9C</td>
<td>01</td>
<td><code>00</code></td>
<td>Transaction type: purchase</td>
</tr>
<tr>
<td>9F02</td>
<td>06</td>
<td><code>000000001000</code></td>
<td>Amount, authorised: 10.00</td>
</tr>
<tr>
<td>5F2A</td>
<td>02</td>
<td><code>0840</code></td>
<td>Transaction currency: USD</td>
</tr>
<tr>
<td>82</td>
<td>02</td>
<td><code>3900</code></td>
<td>Application interchange profile</td>
</tr>
<tr>
<td>9F1A</td>
<td>02</td>
<td><code>0840</code></td>
<td>Terminal country: United States</td>
</tr>
<tr>
<td>9F03</td>
<td>06</td>
<td><code>000000000000</code></td>
<td>Amount, other</td>
</tr>
</tbody>
</table></div><p>Every object here is primitive, so the structure is flat. The parser does not stop at the tag list, though. Several values are bit fields that need their own decode:</p>
<ul>
<li><strong>TVR <code>0000048000</code></strong>: byte 3 bit 3 (online PIN entered) and byte 4 bit 8 (transaction exceeds floor limit). Decode it in the <a href="/tools/app/tvr-decoder">TVR decoder</a>.</li>
<li><strong>AIP <code>3900</code></strong>: DDA, cardholder verification, terminal risk management and CDA supported. Use the <a href="/tools/app/aip-decoder">AIP decoder</a>.</li>
<li><strong>IAD <code>06010A03A00000</code></strong>: Visa format, length 06, key index 01, cryptogram version <code>0A</code> (CVN 10), CVR <code>03A00000</code>.</li>
</ul>
<h2 id="worked-example-2-a-constructed-gpo-response">Worked example 2: a constructed GPO response</h2>
<p>The card's answer to GET PROCESSING OPTIONS, format 2:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>77 0E 82 02 3900 94 08 08010100 10010301
</code></pre></figure>
<figure class="code-block"><figcaption>text</figcaption><pre><code>77  L=0E  (constructed: response message template format 2)
  82  L=02  3900                AIP
  94  L=08  0801010010010301    AFL
</code></pre></figure>
<p>The AFL is a list of 4-byte entries: SFI (shifted left 3 bits), first record, last record, number of records used for offline data authentication.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>08 01 01 00   SFI 1, record 1 to 1, none signed
10 01 03 01   SFI 2, records 1 to 3, the first one signed
</code></pre></figure>
<p>That is the list of READ RECORD commands the terminal sends next, and the input to <a href="/blogs/emv-sda-verification-guide">SDA and DDA</a>.</p>
<h2 id="worked-example-3-long-form-lengths">Worked example 3: long-form lengths</h2>
<p>A record carrying an issuer public key certificate (176 bytes here):</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>70 81 B6 8F 01 99 90 81 B0 &lt;176 bytes of certificate&gt;
</code></pre></figure>
<figure class="code-block"><figcaption>text</figcaption><pre><code>70  L=81B6 -&gt; 182 bytes  (constructed)
  8F  L=01   99           CA public key index
  90  L=81B0 -&gt; 176 bytes issuer public key certificate
</code></pre></figure>
<p><code>81 B6</code> means &quot;one length byte follows, value B6 = 182&quot;. Inside, 3 bytes for 8F plus 3 + 176 for tag 90 add up to 182. Total record size: 185 bytes.</p>
<h2 id="worked-example-4-a-truncated-stream">Worked example 4: a truncated stream</h2>
<p>Drop the last three bytes of the field 55 above and parse again. The first twelve objects decode normally, then:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>ERROR  tag 9F03 at offset 75 needs 6 bytes, only 3 left
</code></pre></figure>
<p>A good parser fails loudly and gives the offset. A careless one drops 9F03 silently, and a later ARQC check fails with no obvious reason, because 9F03 is part of the CDOL1 data.</p>
<h2 id="dols-tag-lists-without-values">DOLs: tag lists without values</h2>
<p><strong>Data object lists</strong> (PDOL, CDOL1, CDOL2, DDOL) are lists of tag and length pairs with no values: the card's way of saying &quot;send me these fields, in this order, at these lengths&quot;. For example, a CDOL1 of <code>9F0206 9F0306 9F1A02 9505 5F2A02 9A03 9C01 9F3704</code> asks for exactly the 29 bytes the terminal puts into GENERATE AC. Parse DOLs with a DOL parser, not a TLV parser: there are no values, so a TLV parser misreads them.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>One-byte tags only.</strong> Breaks on the first 9F or 5F tag.</li>
<li><strong>Short lengths only.</strong> Breaks on records with certificates (<code>81 xx</code>, <code>82 xxxx</code>).</li>
<li><strong>Flattening into a map.</strong> Some contexts repeat tags, and the same tag can mean different things in different templates. Keep the tree, or a list of (path, tag, value).</li>
<li><strong>Parsing a DOL as TLV.</strong> CDOL1 and PDOL contain no values.</li>
<li><strong>Ignoring padding.</strong> EMV allows <code>00</code> bytes before, between or after TLV objects (for example where data was erased). A parser should skip them, not treat them as tags.</li>
<li><strong>Sharing raw captures.</strong> Mask the PAN (5A), track 2 equivalent data (57) and the cardholder name (5F20) before pasting a trace into a ticket.</li>
</ul>
<h2 id="using-the-iso8583studio-parsers">Using the ISO8583Studio parsers</h2>
<p>Paste the hex into the <a href="/tools/app/emv-data-parser">EMV data parser</a>: spaces, line breaks and lower case are accepted. It shows the tag tree with names, lengths and values, expands constructed templates, and decodes the TVR, TSI, AIP, IAD and CVR bit fields. The <a href="/tools/app/emv-tag-decoder">EMV tag decoder</a> explains a single bit-field tag in detail, and the <a href="/tools/app/emv-tag-dictionary">tag dictionary</a> and the <a href="/reference/emv-tags">EMV tag reference</a> give format, source and template for each tag.</p>
<h2 id="faq">FAQ</h2>
<h3 id="what-is-the-difference-between-a-primitive-and-a-constructed-tag">What is the difference between a primitive and a constructed tag?</h3>
<p>Bit 6 of the first tag byte. If it is set (70, 77, A5, BF0C), the value is a sequence of further TLV objects. If not, the value is data.</p>
<h3 id="how-do-i-know-a-tag-is-two-bytes-long">How do I know a tag is two bytes long?</h3>
<p>If the low five bits of the first byte are all 1 (<code>1F</code>), the tag continues. So any first byte ending in <code>1F</code>, <code>3F</code>, <code>5F</code>, <code>7F</code>, <code>9F</code>, <code>BF</code>, <code>DF</code> or <code>FF</code> starts a multi-byte tag.</p>
<h3 id="why-does-field-55-have-a-length-like-084">Why does field 55 have a length like 084?</h3>
<p>ISO 8583 usually sends field 55 as a variable-length field with a three-digit length prefix (LLLVAR); some networks use a binary length instead. The prefix belongs to the ISO 8583 message, not to the TLV data.</p>
<h3 id="can-emv-data-contain-the-same-tag-twice">Can EMV data contain the same tag twice?</h3>
<p>At the same level it should not, but the same tag can appear in different templates, and some proprietary data repeats tags. Do not assume uniqueness across a whole trace.</p>
<h2 id="conclusion">Conclusion</h2>
<p>EMV TLV parsing is a foundational skill for anyone working on contact or contactless payments. Learn the tag and length rules once, keep the tree rather than a flat map, and make your parser report the offset when data is short. Then hex blobs become evidence.</p>
<p><strong>Download ISO8583Studio</strong> for free at <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/emv-data-parser">EMV data parser</a> in your browser.</p>
`;var n=[{id:`why-tlv-shows-up-everywhere-in-emv`,text:`Why TLV shows up everywhere in EMV`},{id:`reading-the-tag`,text:`Reading the tag`},{id:`reading-the-length`,text:`Reading the length`},{id:`worked-example-1-a-complete-field-55`,text:`Worked example 1: a complete field 55`},{id:`worked-example-2-a-constructed-gpo-response`,text:`Worked example 2: a constructed GPO response`},{id:`worked-example-3-long-form-lengths`,text:`Worked example 3: long-form lengths`},{id:`worked-example-4-a-truncated-stream`,text:`Worked example 4: a truncated stream`},{id:`dols-tag-lists-without-values`,text:`DOLs: tag lists without values`},{id:`common-mistakes`,text:`Common mistakes`},{id:`using-the-iso8583studio-parsers`,text:`Using the ISO8583Studio parsers`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var a=[{id:`emv-data-parser`,label:`EMV Data Parser`,blurb:`Parse BER-TLV EMV data into tags, lengths and values with every tag named, from a GPO or READ RECORD response to an ISO 8583 field 55.`,href:`/tools/app/emv-data-parser`},{id:`emv-tag-decoder`,label:`EMV Tag Decoder`,blurb:`Decode the bit-field EMV tags: terminal verification results (95), transaction status information (9B), application interchange profile (82), terminal capabilities (9F33, 9F40), application usage control (9F07), CVM list and results (8E, 9F34) and the Visa TTQ and CTQ, every bit named.`,href:`/tools/app/emv-tag-decoder`}];export{e as html,t as tail,n as toc,a as tools};