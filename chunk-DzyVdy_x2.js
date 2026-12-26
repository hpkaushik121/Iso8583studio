var t=`<p>An <strong>APDU status word</strong> is the two bytes, SW1 and SW2, a smart card appends to every response: <code>9000</code> means the command succeeded, <code>6A82</code> that the file or application was not found, <code>63Cx</code> that a PIN try failed with x attempts left. ISO/IEC 7816-4 defines the general meanings; EMV narrows them for payment applications and adds what a terminal must do next. This table is the full ISO 7816-4 set with the EMV reading beside it, the same list the ISO8583Studio APDU Response Query tool answers from.</p>
<p>Status words come in five classes: <code>9000</code> and <code>61xx</code> are success, <code>62xx</code>/<code>63xx</code> are warnings (the command ran, with a caveat), <code>64xx</code>/<code>65xx</code> are execution errors, <code>66xx</code> to <code>6Fxx</code> are checking errors (the card refused the command before running it). Where the second byte is variable it is shown as <code>XX</code> or <code>x</code>.</p>
<h2 id="complete-list-of-apdu-status-words">Complete list of APDU status words</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>SW1 SW2</th>
<th>Class</th>
<th>ISO 7816-4 meaning</th>
<th>EMV meaning / what to do</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>9000</code></td>
<td>Normal processing</td>
<td>Command successfully executed.</td>
<td>success.</td>
</tr>
<tr>
<td><code>61XX</code></td>
<td>Normal processing</td>
<td>Command completed; XX more response bytes are available. Send GET RESPONSE with Le = XX (T=0 only).</td>
<td>The terminal issues GET RESPONSE to fetch the data.</td>
</tr>
<tr>
<td><code>6200</code></td>
<td>Warning, NVM unchanged</td>
<td>No information given (NV-Ram not changed).</td>
<td></td>
</tr>
<tr>
<td><code>6281</code></td>
<td>Warning, NVM unchanged</td>
<td>Part of returned data may be corrupted.</td>
<td></td>
</tr>
<tr>
<td><code>6282</code></td>
<td>Warning, NVM unchanged</td>
<td>End of file/record reached before reading Le bytes.</td>
<td>READ RECORD past the last record of an SFI.</td>
</tr>
<tr>
<td><code>6283</code></td>
<td>Warning, NVM unchanged</td>
<td>Selected file invalidated.</td>
<td>application blocked (SELECT returned 6283) - the terminal may still select it to report the block.</td>
</tr>
<tr>
<td><code>6284</code></td>
<td>Warning, NVM unchanged</td>
<td>FCI not formatted according to ISO 7816-4.</td>
<td></td>
</tr>
<tr>
<td><code>6285</code></td>
<td>Warning, NVM unchanged</td>
<td>Selected file is in termination state.</td>
<td></td>
</tr>
<tr>
<td><code>6286</code></td>
<td>Warning, NVM unchanged</td>
<td>No input data available from a sensor on the card.</td>
<td></td>
</tr>
<tr>
<td><code>6300</code></td>
<td>Warning, NVM changed</td>
<td>No information given (NV-Ram changed).</td>
<td>VERIFY failed with no retry counter reported (some cards).</td>
</tr>
<tr>
<td><code>6381</code></td>
<td>Warning, NVM changed</td>
<td>File filled up by the last write.</td>
<td></td>
</tr>
<tr>
<td><code>63CX</code></td>
<td>Warning, NVM changed</td>
<td>Counter: X (0 to 15) retries remain.</td>
<td>Offline PIN VERIFY failed; X PIN tries are left. 63C0 means the PIN is now blocked.</td>
</tr>
<tr>
<td><code>6400</code></td>
<td>Execution error, NVM unchanged</td>
<td>Execution error.</td>
<td></td>
</tr>
<tr>
<td><code>6401</code></td>
<td>Execution error, NVM unchanged</td>
<td>Immediate response required by the card.</td>
<td></td>
</tr>
<tr>
<td><code>6500</code></td>
<td>Execution error, NVM changed</td>
<td>No information given; non-volatile memory has changed.</td>
<td></td>
</tr>
<tr>
<td><code>6581</code></td>
<td>Execution error, NVM changed</td>
<td>Memory failure.</td>
<td>Personalisation or write error; the card may be damaged.</td>
</tr>
<tr>
<td><code>6600</code></td>
<td>Security</td>
<td>Security-related issue (reserved).</td>
<td></td>
</tr>
<tr>
<td><code>6700</code></td>
<td>Checking error</td>
<td>Wrong length; no further indication.</td>
<td>wrong length - Lc does not match the data, common when the CDOL data was built with the wrong lengths.</td>
</tr>
<tr>
<td><code>6800</code></td>
<td>Checking error, CLA</td>
<td>Functions in CLA not supported; no information given.</td>
<td></td>
</tr>
<tr>
<td><code>6881</code></td>
<td>Checking error, CLA</td>
<td>Logical channel not supported.</td>
<td></td>
</tr>
<tr>
<td><code>6882</code></td>
<td>Checking error, CLA</td>
<td>Secure messaging not supported.</td>
<td></td>
</tr>
<tr>
<td><code>6883</code></td>
<td>Checking error, CLA</td>
<td>Last command of the chain expected.</td>
<td></td>
</tr>
<tr>
<td><code>6884</code></td>
<td>Checking error, CLA</td>
<td>Command chaining not supported.</td>
<td></td>
</tr>
<tr>
<td><code>6900</code></td>
<td>Checking error, command not allowed</td>
<td>Command not allowed; no information given.</td>
<td></td>
</tr>
<tr>
<td><code>6981</code></td>
<td>Checking error, command not allowed</td>
<td>Command incompatible with file structure.</td>
<td>READ RECORD on a transparent file, or wrong P2 reference control.</td>
</tr>
<tr>
<td><code>6982</code></td>
<td>Checking error, command not allowed</td>
<td>Security status not satisfied.</td>
<td>The operation needs a prior VERIFY or secure messaging; common when an issuer script runs without the right MAC.</td>
</tr>
<tr>
<td><code>6983</code></td>
<td>Checking error, command not allowed</td>
<td>Authentication method blocked.</td>
<td>authentication method blocked - the PIN is blocked (PIN Try Counter is 0).</td>
</tr>
<tr>
<td><code>6984</code></td>
<td>Checking error, command not allowed</td>
<td>Referenced data invalidated.</td>
<td>referenced data invalidated - the PIN is blocked and cannot be used until unblocked by issuer script.</td>
</tr>
<tr>
<td><code>6985</code></td>
<td>Checking error, command not allowed</td>
<td>Conditions of use not satisfied.</td>
<td>conditions of use not satisfied - for example GET PROCESSING OPTIONS rejected because the card is not in the right state, or VERIFY/PIN blocked.</td>
</tr>
<tr>
<td><code>6986</code></td>
<td>Checking error, command not allowed</td>
<td>Command not allowed (no current EF).</td>
<td></td>
</tr>
<tr>
<td><code>6987</code></td>
<td>Checking error, command not allowed</td>
<td>Expected SM data objects missing.</td>
<td>Issuer script command sent without its MAC (tag 9F18 / secure messaging).</td>
</tr>
<tr>
<td><code>6988</code></td>
<td>Checking error, command not allowed</td>
<td>SM data objects incorrect.</td>
<td>Secure messaging MAC check failed on an issuer script.</td>
</tr>
<tr>
<td><code>6A00</code></td>
<td>Checking error, wrong parameters</td>
<td>Wrong parameters P1-P2; no information given.</td>
<td></td>
</tr>
<tr>
<td><code>6A80</code></td>
<td>Checking error, wrong parameters</td>
<td>Incorrect parameters in the data field.</td>
<td>Malformed TLV in the data (bad length, unknown tag the card rejects).</td>
</tr>
<tr>
<td><code>6A81</code></td>
<td>Checking error, wrong parameters</td>
<td>Function not supported.</td>
<td>function not supported - returned by VERIFY when the PIN is blocked on some cards, and by unsupported commands.</td>
</tr>
<tr>
<td><code>6A82</code></td>
<td>Checking error, wrong parameters</td>
<td>File not found.</td>
<td>file not found - the AID is not on the card (application selection should try the next candidate).</td>
</tr>
<tr>
<td><code>6A83</code></td>
<td>Checking error, wrong parameters</td>
<td>Record not found.</td>
<td>record not found - READ RECORD beyond the AFL / SFI range.</td>
</tr>
<tr>
<td><code>6A84</code></td>
<td>Checking error, wrong parameters</td>
<td>Not enough memory space in the file.</td>
<td></td>
</tr>
<tr>
<td><code>6A85</code></td>
<td>Checking error, wrong parameters</td>
<td>Lc inconsistent with TLV structure.</td>
<td></td>
</tr>
<tr>
<td><code>6A86</code></td>
<td>Checking error, wrong parameters</td>
<td>Incorrect parameters P1-P2.</td>
<td>Wrong record number or SFI in READ RECORD, or wrong P1 in GENERATE AC.</td>
</tr>
<tr>
<td><code>6A87</code></td>
<td>Checking error, wrong parameters</td>
<td>Lc inconsistent with P1-P2.</td>
<td></td>
</tr>
<tr>
<td><code>6A88</code></td>
<td>Checking error, wrong parameters</td>
<td>Referenced data not found.</td>
<td>referenced data not found - GET DATA for a tag the card does not hold (e.g. 9F17 PIN Try Counter).</td>
</tr>
<tr>
<td><code>6A89</code></td>
<td>Checking error, wrong parameters</td>
<td>File already exists.</td>
<td></td>
</tr>
<tr>
<td><code>6A8A</code></td>
<td>Checking error, wrong parameters</td>
<td>DF name already exists.</td>
<td></td>
</tr>
<tr>
<td><code>6B00</code></td>
<td>Checking error</td>
<td>Wrong parameters P1-P2.</td>
<td></td>
</tr>
<tr>
<td><code>6CXX</code></td>
<td>Checking error</td>
<td>Wrong Le; XX is the exact length available. Repeat the command with Le = XX.</td>
<td>T=0 cards answer a SELECT or GET DATA this way when Le was 00 and the data is shorter than 256.</td>
</tr>
<tr>
<td><code>6D00</code></td>
<td>Checking error</td>
<td>Instruction code not supported or invalid.</td>
<td>The INS byte is unknown to the card.</td>
</tr>
<tr>
<td><code>6E00</code></td>
<td>Checking error</td>
<td>Class not supported.</td>
<td>Wrong CLA byte (for example 80 where 00 is expected).</td>
</tr>
<tr>
<td><code>6F00</code></td>
<td>Checking error</td>
<td>No precise diagnosis.</td>
<td>Generic failure; some cards answer this to any malformed command.</td>
</tr>
<tr>
<td><code>9XXX</code></td>
<td>Proprietary</td>
<td>Codes 9000 aside, 9xxx are proprietary to the card issuer or application.</td>
<td>Some legacy cards signal application-specific states here.</td>
</tr>
</tbody>
</table></div>`;var e=`<h2 id="reading-a-status-word-during-an-emv-transaction">Reading a status word during an EMV transaction</h2>
<ul>
<li><strong>During SELECT:</strong> <code>6A82</code> is normal while the terminal walks its candidate list; <code>6283</code> means the application is blocked; <code>6A81</code> on a PSE SELECT means the card has no PSE and the terminal must try AIDs directly.</li>
<li><strong>During READ RECORD:</strong> <code>6A83</code> ends the loop over an SFI. Anything else on a record the AFL named is a real error.</li>
<li><strong>During VERIFY (offline PIN):</strong> <code>63Cx</code> reports the remaining tries, <code>6983</code> that the PIN is blocked, <code>9000</code> success. <code>6984</code> says the PIN itself is unusable.</li>
<li><strong>During GENERATE AC:</strong> <code>6985</code> if the card refuses a second GENERATE AC or the sequence is wrong; <code>6700</code>/<code>6A80</code> if the CDOL data does not match the lengths the card expects.</li>
<li><strong>During issuer script processing:</strong> <code>6982</code>, <code>6987</code> and <code>6988</code> all point at secure messaging: a missing or wrong MAC, or the wrong session key.</li>
</ul>
<h2 id="how-to-use-this-with-the-tools">How to use this with the tools</h2>
<ul>
<li><strong>Look one up:</strong> type the two bytes into the <a href="/tools/app/apdu-response-query">APDU Response Query</a>; it decodes the retry counter in <code>63Cx</code> and gives the EMV-specific reading.</li>
<li><strong>See them in a live dialogue:</strong> the <a href="/simulator/apdu">APDU simulator</a> traces every command and response, status word included, against a card profile, a PC/SC reader or an STM32 emulation.</li>
<li><strong>Decode what came back with <code>9000</code>:</strong> paste the response data into the <a href="/tools/app/emv-data-parser">EMV Data Parser</a>.</li>
</ul>
<h2 id="frequently-asked-questions">Frequently asked questions</h2>
<h3 id="what-does-9000-mean-in-an-apdu-response">What does 9000 mean in an APDU response?</h3>
<p>Success, with nothing further to say. On a T=0 card a successful command that has data to return answers <code>61xx</code> instead, and the terminal fetches the xx bytes with GET RESPONSE.</p>
<h3 id="what-does-6a82-mean">What does 6A82 mean?</h3>
<p>File or application not found. In EMV it is the usual reply to a SELECT for an AID the card does not carry; the terminal simply tries the next AID. It is only an error if the card should have had the application.</p>
<h3 id="what-does-63c2-mean">What does 63C2 mean?</h3>
<p>A VERIFY (offline PIN) failed and two tries remain. The low nibble of SW2 is the retry counter: <code>63C1</code> is the last try, <code>63C0</code> means the PIN is now blocked, after which the card answers <code>6983</code>.</p>
<h3 id="why-does-the-card-answer-6700">Why does the card answer 6700?</h3>
<p>Wrong length: Lc or Le does not match what the card expects for that command, usually because the command data (a CDOL or PDOL list) was built one byte short or long. Rebuild the data from the DOL and check each tag's length.</p>
<h3 id="what-is-the-difference-between-6982-and-6985">What is the difference between 6982 and 6985?</h3>
<p><code>6982</code> is a security condition: the card wanted a prior authentication (PIN or secure messaging) that it did not get. <code>6985</code> is a sequencing condition: the command is not allowed at this point of the transaction, regardless of security.</p>
<p>Related: <a href="/blogs/emv-tags-complete-list">EMV tags, complete list</a>, <a href="/blogs/apdu-simulator-smart-card-commands">APDU simulator and smart card commands</a>, <a href="/blogs/emv-atr-parser-smart-card">EMV ATR parser</a>.</p>
`;var n=[{id:`complete-list-of-apdu-status-words`,text:`Complete list of APDU status words`},{id:`reading-a-status-word-during-an-emv-transaction`,text:`Reading a status word during an EMV transaction`},{id:`how-to-use-this-with-the-tools`,text:`How to use this with the tools`},{id:`frequently-asked-questions`,text:`Frequently asked questions`}];var d=[{id:`apdu-response-query`,label:`APDU Response Query`,blurb:`Explain any APDU status word, from 9000 to the 6A and 6D families, with what the card is telling you.`,href:`/tools/app/apdu-response-query`}];export{t as html,e as tail,n as toc,d as tools};