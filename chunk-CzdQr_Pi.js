var t=`<p>The Answer-to-Reset (ATR) is the first thing a contact smart card sends after the reader powers it up and releases reset. It tells the reader which transmission protocols the card supports, how fast it may talk, and what timing to use, and it usually carries a few <strong>historical bytes</strong> that identify the chip or its operating system. For payment engineers the ATR is not the transaction, but misreading it leads to the wrong protocol (T=0 instead of T=1), the wrong bit rate, or hours spent on &quot;communication errors&quot; that are really negotiation failures.</p>
<p><strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux, and its <a href="/tools/app/atr-parser">ATR parser</a> also runs in the browser. This article explains the ATR layout byte by byte and decodes three real-format examples, including one that is invalid and why.</p>
<h2 id="why-the-atr-matters-in-payment-projects">Why the ATR matters in payment projects</h2>
<p>EMV contact transactions run over ISO 7816-3 command/response pairs (APDUs). Before the first SELECT, the reader must:</p>
<ol>
<li>Apply the right voltage and clock.</li>
<li>Choose the transmission protocol, T=0 (byte-oriented) or T=1 (block-oriented).</li>
<li>Set the bit rate, guard time and waiting times the card can handle.</li>
</ol>
<p>The ATR carries the parameters for all three. A test harness that logs the ATR as hex without parsing it hides useful information. Contactless cards do not send an ATR at all; PC/SC readers synthesise one for them, so do not draw conclusions from a contactless &quot;ATR&quot;.</p>
`;var e=`<h2 id="the-structure">The structure</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Byte(s)</th>
<th>Purpose</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>TS</strong></td>
<td>Initial character: <code>3B</code> direct convention, <code>3F</code> inverse convention</td>
</tr>
<tr>
<td><strong>T0</strong></td>
<td>High nibble: which of TA1, TB1, TC1, TD1 follow. Low nibble: number of historical bytes (0\u201315)</td>
</tr>
<tr>
<td><strong>TAi, TBi, TCi</strong></td>
<td>Interface parameters (bit rate, guard time, block sizes, waiting times)</td>
</tr>
<tr>
<td><strong>TDi</strong></td>
<td>High nibble: which of TA(i+1)\u2026TD(i+1) follow. Low nibble: protocol number T</td>
</tr>
<tr>
<td><strong>Historical bytes</strong></td>
<td>Up to 15 bytes chosen by the card or chip maker</td>
</tr>
<tr>
<td><strong>TCK</strong></td>
<td>Check byte, present when any protocol other than T=0 is offered</td>
</tr>
</tbody>
</table></div><p>The interface bytes form a chain: each TD byte announces the next group. A parser must walk the chain bit by bit; you cannot find the historical bytes by counting from the end.</p>
<h2 id="ts-the-convention">TS: the convention</h2>
<p><code>3B</code> means direct convention: logic 1 is the high level and the least significant bit is sent first, which is what PC-side tools expect. <code>3F</code> means inverse convention, where levels and bit order are reversed. Almost every reader and PC/SC driver converts inverse-convention cards before you see the bytes, so a captured ATR normally starts with <code>3B</code> or <code>3F</code> and the rest is already readable.</p>
<h2 id="t0-what-follows">T0: what follows</h2>
<p>Take <code>T0 = E9</code>. The high nibble <code>E</code> (binary 1110) says TB1, TC1 and TD1 are present and TA1 is not. The low nibble <code>9</code> says there are nine historical bytes. Everything that follows is located from these two nibbles and the TD chain.</p>
<h2 id="ta1-bit-rate">TA1: bit rate</h2>
<p>TA1 encodes the clock rate conversion factor Fi (high nibble) and the bit rate adjustment factor Di (low nibble). The number of clock cycles per bit (the elementary time unit, etu) is Fi / Di. If TA1 is absent, the default is Fi = 372, Di = 1.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>TA1</th>
<th>Fi</th>
<th>Di</th>
<th>Clocks per etu</th>
<th>Bit rate at 4 MHz</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>11</code> (default)</td>
<td>372</td>
<td>1</td>
<td>372</td>
<td>10,753 bit/s</td>
</tr>
<tr>
<td><code>13</code></td>
<td>372</td>
<td>4</td>
<td>93</td>
<td>43,011 bit/s</td>
</tr>
<tr>
<td><code>18</code></td>
<td>372</td>
<td>12</td>
<td>31</td>
<td>129,032 bit/s</td>
</tr>
<tr>
<td><code>95</code></td>
<td>512</td>
<td>16</td>
<td>32</td>
<td>125,000 bit/s</td>
</tr>
<tr>
<td><code>96</code></td>
<td>512</td>
<td>32</td>
<td>16</td>
<td>250,000 bit/s</td>
</tr>
</tbody>
</table></div><p>Values computed from the ISO 7816-3 Fi and Di tables. The reader starts at the default rate and only switches to the faster one after a PPS exchange (or immediately, in specific mode, signalled by TA2). EMV restricts what a payment card may ask for: EMV Book 1 limits TA1 to Fi = 372 with Di of 1, 2 or 4. A card requesting <code>96</code> works on a generic PC/SC reader but can be rejected by an EMV-approved terminal.</p>
<h2 id="tb1-tc1-td-and-the-t-1-parameters">TB1, TC1, TD and the T=1 parameters</h2>
<ul>
<li><strong>TB1</strong> described programming voltage on old cards. EMV cards send <code>00</code> (no Vpp).</li>
<li><strong>TC1</strong> is the extra guard time N, in etu, added between characters from reader to card. <code>00</code> means none.</li>
<li><strong>TD1, TD2</strong> announce protocols and the next interface group.</li>
<li><strong>TA3</strong> (for T=1) is the IFSC: the largest information field the card accepts in a block.</li>
<li><strong>TB3</strong> (for T=1) holds the block waiting time integer BWI (high nibble) and character waiting time integer CWI (low nibble).</li>
</ul>
<h2 id="historical-bytes">Historical bytes</h2>
<p>If the first historical byte is <code>80</code>, the rest are COMPACT-TLV objects: a nibble tag and a nibble length per object. Some chips use other layouts, and many simply put an ASCII name of the chip operating system there. Historical bytes are useful for lab inventory and for spotting that two &quot;identical&quot; test cards run different chip software. They say nothing about the payment application. Use SELECT and the FCI for that.</p>
<h2 id="tck-the-check-byte">TCK: the check byte</h2>
<p>When any protocol other than T=0 is announced, the ATR ends with TCK. The XOR of every byte from T0 through TCK must be <code>00</code>. A bad TCK means a bad physical read, a convention error or a truncated capture.</p>
<h2 id="worked-examples">Worked examples</h2>
<p>All three were decoded with the same parser logic the ATR tool uses (script kept with our verification notes).</p>
<h3 id="example-1-an-emv-basic-atr-for-t-1">Example 1: an EMV basic ATR for T=1</h3>
<figure class="code-block"><figcaption>text</figcaption><pre><code>3B E9 00 00 81 31 FE 45 4A 43 4F 50 34 31 56 32 32 A7
</code></pre></figure>
<figure class="code-block"><figcaption>text</figcaption><pre><code>TS   3B   direct convention
T0   E9   TB1, TC1, TD1 present; 9 historical bytes
TB1  00   no Vpp
TC1  00   no extra guard time
TD1  81   TD2 follows; protocol T=1
TD2  31   TA3, TB3 follow; protocol T=1
TA3  FE   IFSC = 254 bytes
TB3  45   BWI = 4, CWI = 5
hist 4A 43 4F 50 34 31 56 32 32   ASCII &quot;JCOP41V22&quot;
TCK  A7   XOR(T0..last historical byte) = A7: valid
</code></pre></figure>
<p>The interface bytes <code>00 00 81 31 FE 45</code> match the shape of the basic T=1 ATR in EMV Book 1. No TA1, so the card runs at the default 372 clocks per bit. The historical bytes are an ASCII chip operating system name. Change the last byte to <code>A6</code> and the parser reports a TCK error: the expected value is still <code>A7</code>.</p>
<h3 id="example-2-a-t-0-atr-with-compact-tlv-historical-bytes">Example 2: a T=0 ATR with COMPACT-TLV historical bytes</h3>
<figure class="code-block"><figcaption>text</figcaption><pre><code>3B 6E 00 00 80 31 80 66 B0 84 12 01 6E 01 83 00 90 00
</code></pre></figure>
<figure class="code-block"><figcaption>text</figcaption><pre><code>TS   3B   direct convention
T0   6E   TB1, TC1 present; 14 historical bytes
TB1  00
TC1  00
hist 80                      category indicator: COMPACT-TLV follows
     31 80                   tag 3, length 1: card service data
     66 B0 84 12 01 6E 01    tag 6, length 6: pre-issuing data
     83 00 90 00             tag 8, length 3: status (life cycle 00, SW 9000)
</code></pre></figure>
<p>No TD1, so only T=0 is offered and there is no TCK. The <code>3B 6x 00 00</code> start matches the EMV basic ATR for T=0.</p>
<h3 id="example-3-a-truncated-capture">Example 3: a truncated capture</h3>
<figure class="code-block"><figcaption>text</figcaption><pre><code>3B 6E 00 00 80 31 80 66 B0 84 12 01 6E 82 90 00
</code></pre></figure>
<p>T0 says 14 historical bytes, but only 12 bytes follow TC1. The ATR is 16 bytes long where the structure requires 18. A parser that splits the bytes by eye might happily report &quot;historical bytes 80 \u2026 90 00&quot; and move on. A structured parser reports a length mismatch, which points to a capture tool that dropped bytes or a log that was copied incompletely.</p>
<h2 id="practical-parsing-workflow">Practical parsing workflow</h2>
<ol>
<li>Capture the raw ATR in hex from the reader log or PC/SC.</li>
<li>Read TS and confirm the convention.</li>
<li>Walk T0 and the TD chain, consuming each TA, TB, TC and TD in order.</li>
<li>Read exactly K historical bytes.</li>
<li>If any protocol other than T=0 appeared, read and check TCK.</li>
<li>Confirm that the byte count matches. Extra or missing bytes mean the capture is wrong.</li>
<li>Compare TA1 and the protocols with what your terminal actually selected.</li>
</ol>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Counting historical bytes from the end.</strong> The TD chain decides where they start. Counting backwards hides truncation and misplaces TCK.</li>
<li><strong>Expecting TCK on T=0-only cards.</strong> It is absent when only T=0 is offered. Treating the last historical byte as TCK corrupts the decode.</li>
<li><strong>Assuming TA1 means the card is running fast.</strong> TA1 is an offer. The rate changes only after PPS or in specific mode.</li>
<li><strong>Using a contactless &quot;ATR&quot;.</strong> PC/SC readers build a pseudo-ATR for contactless cards. It does not describe the card's real interface.</li>
<li><strong>Identifying the payment application from historical bytes.</strong> They describe the chip, not the AID. Use SELECT and the FCI.</li>
</ul>
<h2 id="using-iso8583studio-alongside-atr-analysis">Using ISO8583Studio alongside ATR analysis</h2>
<p>The <a href="/tools/app/atr-parser">ATR parser</a> decodes TS, T0, every interface byte with its meaning, the historical bytes and the TCK, and tells you whether the ATR is valid for T=0 or T=1. Once the card is talking, the <a href="/tools/app/apdu-response-query">APDU response tool</a> explains status words and the <a href="/tools/app/emv-data-parser">EMV data parser</a> decodes the TLV data the card returns. The desktop app also includes an APDU simulator for scripting card exchanges.</p>
<h2 id="faq">FAQ</h2>
<h3 id="what-is-the-difference-between-t-0-and-t-1">What is the difference between T=0 and T=1?</h3>
<p>T=0 sends commands byte by byte with procedure bytes for flow control. T=1 sends blocks with their own addressing and error detection. Many EMV cards support T=0; dual-interface and JavaCard-based cards often offer T=1.</p>
<h3 id="why-do-some-atrs-have-no-tck">Why do some ATRs have no TCK?</h3>
<p>TCK is only required when the ATR announces a protocol other than T=0. A T=0-only ATR ends with the last historical byte.</p>
<h3 id="does-the-atr-identify-the-card-brand-or-issuer">Does the ATR identify the card brand or issuer?</h3>
<p>No. It describes the chip's transmission parameters and, in the historical bytes, often the chip or operating system. The payment application is identified by its AID after SELECT.</p>
<h3 id="what-does-3b-at-the-start-mean">What does &quot;3B&quot; at the start mean?</h3>
<p>Direct convention. <code>3F</code> means inverse convention. Readers usually convert inverse-convention bytes before showing them to you.</p>
<h2 id="conclusion">Conclusion</h2>
<p>The ATR is a compact specification of how the reader and card will talk at the wire level. Parsing it properly, chain and check byte included, removes a whole class of false leads from EMV debugging.</p>
<p><strong>Get ISO8583Studio</strong> at <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/atr-parser">ATR parser</a> in your browser.</p>
`;var n=[{id:`why-the-atr-matters-in-payment-projects`,text:`Why the ATR matters in payment projects`},{id:`the-structure`,text:`The structure`},{id:`ts-the-convention`,text:`TS: the convention`},{id:`t0-what-follows`,text:`T0: what follows`},{id:`ta1-bit-rate`,text:`TA1: bit rate`},{id:`tb1-tc1-td-and-the-t-1-parameters`,text:`TB1, TC1, TD and the T=1 parameters`},{id:`historical-bytes`,text:`Historical bytes`},{id:`tck-the-check-byte`,text:`TCK: the check byte`},{id:`worked-examples`,text:`Worked examples`},{id:`practical-parsing-workflow`,text:`Practical parsing workflow`},{id:`common-mistakes`,text:`Common mistakes`},{id:`using-iso8583studio-alongside-atr-analysis`,text:`Using ISO8583Studio alongside ATR analysis`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var o=[{id:`atr-parser`,label:`ATR Parser`,blurb:`Decode a smart card answer to reset: protocol, interface bytes, historical bytes and the check byte, as ISO 7816-3 defines them.`,href:`/tools/app/atr-parser`}];export{t as html,e as tail,n as toc,o as tools};