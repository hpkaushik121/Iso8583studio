var e=`<p>A chip card transaction is a short conversation of command and response APDUs between terminal and card. This post decodes one complete exchange, from selecting the payment application to reading the card's records, byte by byte, using the built-in <strong>Visa Credit (Test)</strong> profile of ISO8583Studio's <a href="/simulator/apdu">APDU Simulator</a>. Every response below is what the simulator returns for that profile, so you can reproduce it.</p>
<h2 id="apdu-structure-in-one-table">APDU structure in one table</h2>
<p>A command APDU (ISO/IEC 7816-4, short form):</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Byte(s)</th>
<th>Name</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td>CLA</td>
<td>Class. <code>00</code> for ISO commands, <code>80</code> for EMV proprietary ones (GPO, GET DATA, GENERATE AC)</td>
</tr>
<tr>
<td>2</td>
<td>INS</td>
<td>Instruction: <code>A4</code> SELECT, <code>A8</code> GET PROCESSING OPTIONS, <code>B2</code> READ RECORD, <code>CA</code> GET DATA, <code>20</code> VERIFY, <code>AE</code> GENERATE AC, <code>84</code> GET CHALLENGE</td>
</tr>
<tr>
<td>3-4</td>
<td>P1 P2</td>
<td>Parameters for the instruction</td>
</tr>
<tr>
<td>5</td>
<td>Lc</td>
<td>Length of the data that follows (absent if no data)</td>
</tr>
<tr>
<td>...</td>
<td>Data</td>
<td>Command data</td>
</tr>
<tr>
<td>last</td>
<td>Le</td>
<td>Expected response length; <code>00</code> means &quot;up to 256 bytes&quot;</td>
</tr>
</tbody>
</table></div><p>A response APDU is optional data followed by two status bytes, SW1 SW2. <code>90 00</code> is success. The ones you will meet most in EMV testing:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>SW1 SW2</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>90 00</code></td>
<td>Success</td>
</tr>
<tr>
<td><code>6A 82</code></td>
<td>File or application not found</td>
</tr>
<tr>
<td><code>6A 83</code></td>
<td>Record not found</td>
</tr>
<tr>
<td><code>6A 86</code></td>
<td>Incorrect P1 or P2</td>
</tr>
<tr>
<td><code>6A 88</code></td>
<td>Referenced data (GET DATA tag) not found</td>
</tr>
<tr>
<td><code>69 85</code></td>
<td>Conditions of use not satisfied (for example, GPO before SELECT)</td>
</tr>
<tr>
<td><code>69 83</code></td>
<td>Authentication method blocked (PIN try limit reached)</td>
</tr>
<tr>
<td><code>63 Cx</code></td>
<td>Wrong PIN, <code>x</code> tries left</td>
</tr>
<tr>
<td><code>6D 00</code></td>
<td>Instruction not supported</td>
</tr>
<tr>
<td><code>61 xx</code> / <code>6C xx</code></td>
<td>T=0 transport: fetch <code>xx</code> bytes with GET RESPONSE / resend with Le = <code>xx</code></td>
</tr>
</tbody>
</table></div>`;var t=`<h2 id="the-test-card">The test card</h2>
<p>The <strong>Visa Credit (Test)</strong> profile: AID <code>A0000000031010</code>, label <code>VISA CREDIT</code>, PAN <code>4111111111111111</code>, expiry December 2029, AIP <code>19 80</code>, AFL <code>08 01 01 00</code>, ATR <code>3B 65 00 00 20 63 CB 68 00</code>. All values are public test data.</p>
<h2 id="worked-example-a-contact-emv-read-step-by-step">Worked example: a contact EMV read, step by step</h2>
<h3 id="step-1-select-the-ppse">Step 1: SELECT the PPSE</h3>
<p>The terminal asks which payment applications the card has by selecting the directory <code>2PAY.SYS.DDF01</code>.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>C: 00 A4 04 00 0E 32 50 41 59 2E 53 59 53 2E 44 44 46 30 31 00
R: 6F 30 84 0E 32 50 41 59 2E 53 59 53 2E 44 44 46 30 31 A5 1E BF 0C 1B
   61 19 4F 07 A0 00 00 00 03 10 10 50 0B 56 49 53 41 20 43 52 45 44 49 54
   87 01 01 90 00
</code></pre></figure>
<p>Command: CLA <code>00</code>, INS <code>A4</code> (SELECT), P1 <code>04</code> (select by name), P2 <code>00</code> (first occurrence), Lc <code>0E</code> (14 bytes), the name in ASCII, Le <code>00</code>.</p>
<p>Response, as BER-TLV:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>6F 30                          FCI template, 48 bytes
  84 0E 32 50 41 ... 31        DF name &quot;2PAY.SYS.DDF01&quot;
  A5 1E                        FCI proprietary template
    BF 0C 1B                   FCI issuer discretionary data
      61 19                    Directory entry
        4F 07 A0000000031010   AID
        50 0B 56 49 53 41 ...  Label &quot;VISA CREDIT&quot;
        87 01 01               Priority 1
90 00                          Success
</code></pre></figure>
<p>Tag <code>BF 0C</code> is a two-byte tag: the low five bits of <code>BF</code> are all ones, which means &quot;the tag continues in the next byte&quot;. Parsers that treat every tag as one byte break here.</p>
<h3 id="step-2-select-the-application">Step 2: SELECT the application</h3>
<figure class="code-block"><figcaption>text</figcaption><pre><code>C: 00 A4 04 00 07 A0 00 00 00 03 10 10 00
R: 6F 39 84 07 A0 00 00 00 03 10 10 A5 2E 50 0B 56 49 53 41 20 43 52 45 44
   49 54 87 01 01 9F 38 1B 9F 66 04 9F 02 06 9F 03 06 9F 1A 02 95 05 5F 2A
   02 9A 03 9C 01 9F 37 04 9F 4E 14 90 00
</code></pre></figure>
<p>The new element is the <strong>PDOL</strong>, tag <code>9F 38</code>, 27 bytes. It is a list of tag and length pairs with no values; it tells the terminal what to send in the next command:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Tag</th>
<th>Length</th>
<th>Data element</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>9F66</code></td>
<td>4</td>
<td>Terminal transaction qualifiers</td>
</tr>
<tr>
<td><code>9F02</code></td>
<td>6</td>
<td>Amount, authorised</td>
</tr>
<tr>
<td><code>9F03</code></td>
<td>6</td>
<td>Amount, other</td>
</tr>
<tr>
<td><code>9F1A</code></td>
<td>2</td>
<td>Terminal country code</td>
</tr>
<tr>
<td><code>95</code></td>
<td>5</td>
<td>Terminal verification results</td>
</tr>
<tr>
<td><code>5F2A</code></td>
<td>2</td>
<td>Transaction currency code</td>
</tr>
<tr>
<td><code>9A</code></td>
<td>3</td>
<td>Transaction date</td>
</tr>
<tr>
<td><code>9C</code></td>
<td>1</td>
<td>Transaction type</td>
</tr>
<tr>
<td><code>9F37</code></td>
<td>4</td>
<td>Unpredictable number</td>
</tr>
<tr>
<td><code>9F4E</code></td>
<td>20</td>
<td>Merchant name and location</td>
</tr>
</tbody>
</table></div><p>The lengths add up to 53 bytes.</p>
<h3 id="step-3-get-processing-options">Step 3: GET PROCESSING OPTIONS</h3>
<p>The terminal concatenates the PDOL values in order and wraps them in tag <code>83</code>:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>C: 80 A8 00 00 37 83 35 36 00 00 00 00 00 00 00 25 00 00 00 00 00 00 00 08
   40 00 00 00 00 00 08 40 26 12 17 00 1A 2B 3C 4D 54 45 53 54 20 4D 45 52
   43 48 41 4E 54 20 20 20 20 20 20 20 00
R: 80 06 19 80 08 01 01 00 90 00
</code></pre></figure>
<p>Command: Lc <code>37</code> (55) = tag <code>83</code> + length <code>35</code> (53) + 53 bytes of values: TTQ <code>36000000</code>, amount <code>000000002500</code> (25.00), other amount zero, country <code>0840</code>, TVR zeros, currency <code>0840</code>, date <code>261217</code>, type <code>00</code> (purchase), unpredictable number <code>1A2B3C4D</code>, merchant <code>TEST MERCHANT</code> padded to 20.</p>
<p>Response format 1 (tag <code>80</code>): <strong>AIP</strong> <code>19 80</code> followed by the <strong>AFL</strong> <code>08 01 01 00</code>.</p>
<ul>
<li>AIP byte 1 <code>19</code> = <code>0001 1001</code>: cardholder verification supported (bit 4), terminal risk management to be performed (bit 3), CDA supported (bit 0). Decode it with the <a href="/tools/app/aip-decoder">AIP Decoder</a>.</li>
<li>AFL entries are 4 bytes: SFI in the top five bits of byte 1 (<code>08</code> &gt;&gt; 3 = SFI 1), first record <code>01</code>, last record <code>01</code>, and <code>00</code> records used for offline data authentication.</li>
</ul>
<p>The simulator returns <code>69 85</code> if GPO arrives before an application is selected.</p>
<h3 id="step-4-read-record">Step 4: READ RECORD</h3>
<p>The AFL says: read SFI 1, record 1. P2 carries the SFI in its top five bits and <code>100</code> in the low three bits (&quot;P1 is a record number&quot;): (1 &lt;&lt; 3) | 4 = <code>0C</code>.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>C: 00 B2 01 0C 00
R: 70 77 5A 08 41 11 11 11 11 11 11 11 5F 24 03 29 12 31 5F 20 09 54 45 53
   54 2F 56 49 53 41 57 13 41 11 11 11 11 11 11 11 D2 91 22 01 10 00 00 00
   00 00 0F 8C 21 9F 02 06 9F 03 06 9F 1A 02 95 05 5F 2A 02 9A 03 9C 01 9F
   37 04 9F 35 01 9F 45 02 9F 4C 08 9F 34 03 8D 0C 91 0A 8A 02 95 05 9F 37
   04 9F 4C 08 8E 0E 00 00 00 00 00 00 00 00 42 03 41 03 1E 03 9F 08 02 00
   8C 90 00
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>Tag</th>
<th>Value</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>5A</code></td>
<td><code>4111111111111111</code></td>
<td>PAN</td>
</tr>
<tr>
<td><code>5F24</code></td>
<td><code>291231</code></td>
<td>Expiry 31 December 2029</td>
</tr>
<tr>
<td><code>5F20</code></td>
<td><code>TEST/VISA</code></td>
<td>Cardholder name</td>
</tr>
<tr>
<td><code>57</code></td>
<td><code>4111111111111111D29122011000000000000F</code></td>
<td>Track 2 equivalent: PAN, separator <code>D</code>, YYMM <code>2912</code>, service code <code>201</code>, discretionary data, pad <code>F</code></td>
</tr>
<tr>
<td><code>8C</code></td>
<td>33 bytes</td>
<td>CDOL1: what the terminal sends in the first GENERATE AC</td>
</tr>
<tr>
<td><code>8D</code></td>
<td>12 bytes</td>
<td>CDOL2: for the second GENERATE AC</td>
</tr>
<tr>
<td><code>8E</code></td>
<td>14 bytes</td>
<td>CVM list: amounts X and Y zero, then rules <code>42 03</code> (enciphered PIN online), <code>41 03</code> (plaintext PIN by ICC), <code>1E 03</code> (signature), each &quot;if terminal supports&quot;</td>
</tr>
<tr>
<td><code>9F08</code></td>
<td><code>008C</code></td>
<td>Application version number</td>
</tr>
</tbody>
</table></div><p>Track 2 equivalent data from tag <code>57</code> is what goes into ISO 8583 field 35 for a chip transaction; the <a href="/tools/app/track2-codec">Track 2 codec</a> splits it. Paste the whole response into the <a href="/tools/app/emv-data-parser">EMV Data Parser</a> to get the same breakdown.</p>
<h3 id="step-5-get-data-and-beyond">Step 5: GET DATA and beyond</h3>
<figure class="code-block"><figcaption>text</figcaption><pre><code>C: 80 CA 9F 36 05
R: 9F 36 02 00 00 90 00
</code></pre></figure>
<p>The ATC (Application Transaction Counter) is <code>0000</code> on a fresh profile. The simulator also answers GET DATA for <code>9F13</code> (last online ATC) and <code>9F17</code> (PIN try counter), and returns <code>6A 88</code> for other tags.</p>
<p>From here a terminal would run VERIFY for offline PIN (the simulator compares the plaintext PIN with the profile and returns <code>63 Cx</code> with tries left, then <code>69 83</code> when blocked) and GENERATE AC (<code>80 AE</code>) with the CDOL1 data. GENERATE AC increments the ATC and returns a format 2 response (tag <code>77</code>) with the cryptogram information data <code>9F27</code>, ATC <code>9F36</code>, application cryptogram <code>9F26</code> and issuer application data <code>9F10</code>. Check the cryptogram against the profile's issuer master key with the <a href="/tools/app/emv-4-2-crypto">EMV 4.2 crypto</a> or <a href="/tools/app/vsdc-crypto">VSDC crypto</a> tools.</p>
<h2 id="running-this-in-the-simulator">Running this in the simulator</h2>
<ol>
<li>Open the <strong>APDU Simulator</strong>, create a configuration and pick the <strong>Visa Credit (Test)</strong> profile (profiles are stored under <code>~/.iso8583studio/card-profiles</code> and can be edited or copied).</li>
<li>On the <strong>Mode &amp; Transport</strong> tab choose <strong>Loopback (software-only)</strong>: the card runs inside the app, no hardware needed. <strong>Reader (PC/SC)</strong> drives a real card through a reader; <strong>Card emulator (USB-CDC to STM32)</strong> presents the profile to a real terminal through an STM32 board connected over USB.</li>
<li>On the <strong>Card Session</strong> tab, use <strong>Quick actions</strong> (SELECT, GPO, READ RECORD, GET DATA, VERIFY, GENERATE AC, GET CHALLENGE), each with a dialog that builds the APDU, or type hex into the <strong>Raw APDU composer</strong>.</li>
<li>The <strong>Trace Log</strong> tab keeps every command and response; <strong>Test Plans</strong> runs a scripted sequence and produces a report.</li>
</ol>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Wrong P2 in READ RECORD.</strong> <code>(SFI &lt;&lt; 3) | 4</code>, not the raw SFI. SFI 1 is <code>0C</code>, SFI 2 is <code>14</code>. The simulator answers <code>6A 86</code> if the low three bits are not <code>100</code>.</li>
<li><strong>PDOL data in the wrong order or length.</strong> Values must follow the PDOL exactly; a 5-byte amount instead of 6 shifts everything after it.</li>
<li><strong>Forgetting the <code>83</code> wrapper in GPO.</strong> The data field is <code>83 len values</code>, not the bare values.</li>
<li><strong>One-byte tag parsing.</strong> <code>9F38</code>, <code>5F24</code>, <code>BF0C</code> are two-byte tags.</li>
<li><strong>Ignoring <code>61 xx</code> on T=0 readers.</strong> Real readers often return <code>61 xx</code>; the terminal must send GET RESPONSE (<code>00 C0 00 00 xx</code>).</li>
<li><strong>Treating the AFL &quot;records for ODA&quot; byte as a count to skip.</strong> It says how many records are signed for offline data authentication; all listed records are still read.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="do-i-need-a-smart-card-reader">Do I need a smart card reader?</h3>
<p>No. Loopback mode runs the card inside the app. A PC/SC reader is only needed to talk to physical cards.</p>
<h3 id="why-select-the-ppse-2pay-sys-ddf01-and-not-the-pse-1pay-sys-ddf01">Why select the PPSE (<code>2PAY.SYS.DDF01</code>) and not the PSE (<code>1PAY.SYS.DDF01</code>)?</h3>
<p>PPSE is the contactless directory and is what most current terminals try first; PSE is the contact equivalent. The simulator answers both. Many terminals skip the directory and select AIDs from their own list directly.</p>
<h3 id="what-is-the-difference-between-gpo-response-format-1-and-format-2">What is the difference between GPO response format 1 and format 2?</h3>
<p>Format 1 (tag <code>80</code>) is AIP and AFL concatenated without tags, as above. Format 2 (tag <code>77</code>) is a constructed template with tagged elements (<code>82</code> AIP, <code>94</code> AFL and others) and is common in contactless kernels.</p>
<h3 id="can-i-change-the-card-data">Can I change the card data?</h3>
<p>Yes. Edit the profile: PAN, expiry, AIP, AFL, records, PIN, keys. Copy the built-in profile first so you keep the original.</p>
<h3 id="how-do-i-decode-a-status-word-i-do-not-recognise">How do I decode a status word I do not recognise?</h3>
<p>Use the <a href="/tools/app/apdu-response-query">APDU Response Query</a> tool: enter SW1 SW2 and it returns the ISO 7816 or EMV meaning.</p>
`;var o=[{id:`apdu-structure-in-one-table`,text:`APDU structure in one table`},{id:`the-test-card`,text:`The test card`},{id:`worked-example-a-contact-emv-read-step-by-step`,text:`Worked example: a contact EMV read, step by step`},{id:`running-this-in-the-simulator`,text:`Running this in the simulator`},{id:`common-mistakes`,text:`Common mistakes`},{id:`faq`,text:`FAQ`}];var d=[{id:`apdu-response-query`,label:`APDU Response Query`,blurb:`Explain any APDU status word, from 9000 to the 6A and 6D families, with what the card is telling you.`,href:`/tools/app/apdu-response-query`}];export{e as html,t as tail,o as toc,d as tools};