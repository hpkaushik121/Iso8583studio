var t=`<p><strong>Field 3</strong>, the <strong>processing code</strong>, tells the receiving system what kind of transaction an <strong>ISO 8583</strong> message is: a purchase, a cash withdrawal, a refund, a balance inquiry, a transfer. It also says which of the cardholder's accounts the money comes from and goes to. A switch routes on it, an issuer picks its authorization rules by it, and a reconciliation system counts by it.</p>
<p>This guide gives the ISO 8583:1987 tables for all six digits, then decodes an ATM withdrawal and a balance inquiry field by field so you can see where DE 3 sits and which other fields it has to agree with. For how Field 3 fits into the rest of the message, see <a href="/blogs/understanding-iso8583-message-format">the ISO 8583 message format guide</a>.</p>
<h2 id="the-structure-three-pairs-of-digits">The structure: three pairs of digits</h2>
<p>DE 3 is six numeric digits, fixed length, in three groups of two:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>TT FF AA
\u2502  \u2502  \u2514\u2500 account type the transaction pays TO
\u2502  \u2514\u2500\u2500\u2500\u2500 account type the transaction draws FROM
\u2514\u2500\u2500\u2500\u2500\u2500\u2500\u2500 transaction type
</code></pre></figure>
<p><code>011000</code> therefore reads as transaction type <code>01</code> (cash withdrawal), from account <code>10</code> (savings), to account <code>00</code> (not applicable). The digits are sent as six ASCII characters, or as three BCD bytes <code>01 10 00</code> on links that pack numeric fields.</p>
`;var e=`<h2 id="the-iso-8583-1987-processing-code-tables">The ISO 8583:1987 processing code tables</h2>
<p>Field 3 is six numeric digits: a transaction type (digits 1 to 2), the account type the transaction draws <strong>from</strong> (digits 3 to 4) and the account type it pays <strong>to</strong> (digits 5 to 6). <code>000000</code> is a purchase from the default account; <code>011000</code> a cash withdrawal from savings; <code>400020</code> a transfer into a cheque account; <code>310000</code> a balance inquiry.</p>
<h3 id="transaction-types">Transaction types</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Digits 1 to 2</th>
<th>Transaction type</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>00</code></td>
<td>Goods and services (purchase)</td>
</tr>
<tr>
<td><code>01</code></td>
<td>Cash withdrawal / cash advance</td>
</tr>
<tr>
<td><code>02</code></td>
<td>Adjustment, debit</td>
</tr>
<tr>
<td><code>03</code></td>
<td>Cheque guarantee</td>
</tr>
<tr>
<td><code>04</code></td>
<td>Cheque verification</td>
</tr>
<tr>
<td><code>09</code></td>
<td>Goods and services with cash disbursement (purchase with cashback)</td>
</tr>
<tr>
<td><code>10</code></td>
<td>Non-cash financial instrument</td>
</tr>
<tr>
<td><code>11</code></td>
<td>Quasi-cash and scrip</td>
</tr>
<tr>
<td><code>20</code></td>
<td>Returns (refund, credit)</td>
</tr>
<tr>
<td><code>21</code></td>
<td>Deposit</td>
</tr>
<tr>
<td><code>22</code></td>
<td>Adjustment, credit</td>
</tr>
<tr>
<td><code>30</code></td>
<td>Available funds inquiry</td>
</tr>
<tr>
<td><code>31</code></td>
<td>Balance inquiry</td>
</tr>
<tr>
<td><code>40</code></td>
<td>Cardholder accounts transfer</td>
</tr>
<tr>
<td><code>50</code></td>
<td>Payment</td>
</tr>
<tr>
<td><code>70</code></td>
<td>PIN change (private-use range, but near-universal)</td>
</tr>
<tr>
<td><code>72</code></td>
<td>PIN unblock (private-use range, common)</td>
</tr>
<tr>
<td><code>90</code></td>
<td>Reserved for private use (90 to 99); mini-statement and loyalty transactions often live here</td>
</tr>
</tbody>
</table></div><p>Types <code>05</code> to <code>08</code>, <code>12</code> to <code>19</code>, <code>23</code> to <code>29</code>, <code>32</code> to <code>39</code>, <code>41</code> to <code>49</code> and <code>51</code> to <code>69</code> are unassigned in the base standard; the schemes and domestic switches assign them, so the same two digits can mean different things on two hosts. Every value from <code>70</code> upward is formally private use.</p>
<h3 id="account-types">Account types</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Digits 3 to 4 and 5 to 6</th>
<th>Account type</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>00</code></td>
<td>Default, unspecified</td>
</tr>
<tr>
<td><code>10</code></td>
<td>Savings account</td>
</tr>
<tr>
<td><code>20</code></td>
<td>Cheque (current) account</td>
</tr>
<tr>
<td><code>30</code></td>
<td>Credit card account</td>
</tr>
<tr>
<td><code>40</code></td>
<td>Universal account</td>
</tr>
<tr>
<td><code>50</code></td>
<td>Investment account</td>
</tr>
<tr>
<td><code>60</code></td>
<td>Reserved for private use (60 to 99)</td>
</tr>
</tbody>
</table></div><p>The same account table serves both positions. A purchase (<code>00</code>) normally carries <code>0000</code> for both accounts; an ATM withdrawal says which account was chosen on the keypad; a transfer (<code>40</code>) needs both. Where ISO 8583 carries no account selection (most card-present purchases), issuers ignore digits 3 to 6 entirely.</p>
<p>See the <a href="/blogs/iso8583-data-elements-complete-list">complete list of ISO 8583 data elements</a> for DE 3 next to the amount and currency fields it must agree with.</p>
<h2 id="worked-codes">Worked codes</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>DE 3</th>
<th>Reads as</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>000000</code></td>
<td>Purchase, default account</td>
</tr>
<tr>
<td><code>090000</code></td>
<td>Purchase with cashback, default account</td>
</tr>
<tr>
<td><code>011000</code></td>
<td>Cash withdrawal from savings</td>
</tr>
<tr>
<td><code>012000</code></td>
<td>Cash withdrawal from the cheque account</td>
</tr>
<tr>
<td><code>200000</code></td>
<td>Refund to the default account</td>
</tr>
<tr>
<td><code>311000</code></td>
<td>Balance inquiry on savings</td>
</tr>
<tr>
<td><code>401020</code></td>
<td>Transfer from savings to the cheque account</td>
</tr>
</tbody>
</table></div><h2 id="an-atm-withdrawal-field-by-field">An ATM withdrawal, field by field</h2>
<p>A withdrawal of 200.00 USD from the savings account, on a test PAN. The message is shown as text, with MTI and fields in ASCII and the bitmap as hex characters. A live ATM request also carries the encrypted PIN block in DE 52, which is eight binary bytes and is left out here so the dump stays readable.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>02007238440000808000164111111111111111011000000000020000121710150000045610150012176011051ATM00001840
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Characters</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>MTI</td>
<td><code>0200</code></td>
<td>Financial transaction request</td>
</tr>
<tr>
<td>Bitmap</td>
<td><code>7238440000808000</code></td>
<td>Fields 2, 3, 4, 7, 11, 12, 13, 18, 22, 41, 49</td>
</tr>
<tr>
<td>DE 2</td>
<td><code>16</code> <code>4111111111111111</code></td>
<td>PAN, with its two-digit length</td>
</tr>
<tr>
<td><strong>DE 3</strong></td>
<td><code>011000</code></td>
<td><strong>Withdrawal (<code>01</code>), from savings (<code>10</code>), to not applicable (<code>00</code>)</strong></td>
</tr>
<tr>
<td>DE 4</td>
<td><code>000000020000</code></td>
<td>Amount 200.00</td>
</tr>
<tr>
<td>DE 7</td>
<td><code>1217101500</code></td>
<td>Transmission date and time</td>
</tr>
<tr>
<td>DE 11</td>
<td><code>000456</code></td>
<td>STAN</td>
</tr>
<tr>
<td>DE 12</td>
<td><code>101500</code></td>
<td>Local time</td>
</tr>
<tr>
<td>DE 13</td>
<td><code>1217</code></td>
<td>Local date</td>
</tr>
<tr>
<td>DE 18</td>
<td><code>6011</code></td>
<td>Merchant category code: automated cash disbursement</td>
</tr>
<tr>
<td>DE 22</td>
<td><code>051</code></td>
<td>POS entry mode: chip read, PIN entry capable</td>
</tr>
<tr>
<td>DE 41</td>
<td><code>ATM00001</code></td>
<td>Terminal ID</td>
</tr>
<tr>
<td>DE 49</td>
<td><code>840</code></td>
<td>Currency, USD</td>
</tr>
</tbody>
</table></div><p>DE 3 always follows DE 2 directly, so in a message with a 16-digit PAN it occupies characters 39 to 44. Three other fields in this message have to tell the same story as DE 3:</p>
<ul>
<li><strong>DE 18</strong> is <code>6011</code>. A withdrawal (<code>01</code>) with a retail MCC, or a purchase (<code>00</code>) with <code>6011</code>, is a contradiction that issuers commonly decline.</li>
<li><strong>DE 4</strong> is non-zero. A withdrawal for <code>000000000000</code> is normally rejected with response code <code>13</code>, invalid amount.</li>
<li><strong>Digits 3 and 4</strong> say savings because the cardholder pressed &quot;savings&quot; on the keypad. If the issuer finds no savings account on the card it answers with response code <code>53</code>, no savings account, and the transaction type was never the problem.</li>
</ul>
<h2 id="a-balance-inquiry-and-its-reply">A balance inquiry and its reply</h2>
<p>The same ATM, a minute later, asking for the savings balance. Only DE 3, the amount and the trace fields change:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>02007238440000808000164111111111111111311000000000000000121710163000045710163012176011051ATM00001840
</code></pre></figure>
<p>DE 3 is <code>311000</code>: balance inquiry (<code>31</code>) on savings (<code>10</code>). DE 4 is all zeros because no money moves. The issuer's reply:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>021072380000028084001641111111111111113110000000000000001217101630000457101630121700ATM000018400401001840C0000001500001002840C000000145000
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Characters</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>MTI</td>
<td><code>0210</code></td>
<td>Financial transaction response</td>
</tr>
<tr>
<td>Bitmap</td>
<td><code>7238000002808400</code></td>
<td>Fields 2, 3, 4, 7, 11, 12, 13, 39, 41, 49, 54</td>
</tr>
<tr>
<td>DE 3</td>
<td><code>311000</code></td>
<td>Echoed unchanged from the request</td>
</tr>
<tr>
<td>DE 39</td>
<td><code>00</code></td>
<td>Approved</td>
</tr>
<tr>
<td>DE 54</td>
<td><code>040</code> <code>1001840C000000150000</code> <code>1002840C000000145000</code></td>
<td>Additional amounts: length 40, then two 20-character balances</td>
</tr>
</tbody>
</table></div><p>DE 54 is where the account-type digits of DE 3 come back. Each 20-character entry is built the same way:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Positions</th>
<th>First entry</th>
<th>Second entry</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>1 to 2</td>
<td><code>10</code></td>
<td><code>10</code></td>
<td>Account type, from the same table as DE 3: savings</td>
</tr>
<tr>
<td>3 to 4</td>
<td><code>01</code></td>
<td><code>02</code></td>
<td>Amount type: <code>01</code> ledger balance, <code>02</code> available balance</td>
</tr>
<tr>
<td>5 to 7</td>
<td><code>840</code></td>
<td><code>840</code></td>
<td>Currency</td>
</tr>
<tr>
<td>8</td>
<td><code>C</code></td>
<td><code>C</code></td>
<td>Credit (<code>D</code> would be a debit balance)</td>
</tr>
<tr>
<td>9 to 20</td>
<td><code>000000150000</code></td>
<td><code>000000145000</code></td>
<td>1,500.00 and 1,450.00</td>
</tr>
</tbody>
</table></div><p>A terminal that prints the wrong balance usually has the right amounts and has picked the entry by position instead of by account type and amount type.</p>
<h2 id="reversals-and-refunds-keep-the-family">Reversals and refunds keep the family</h2>
<p>A reversal (<code>0400</code>) carries the <strong>same</strong> DE 3 as the message it reverses: reversing a <code>011000</code> withdrawal sends <code>011000</code> again, and the MTI is what says &quot;undo&quot;. A refund is different. It is a new transaction with its own type, <code>20</code>, normally sent as a <code>0200</code> with DE 3 = <code>200000</code>. Sending a refund as a purchase with a negative-looking amount, or reversing with a changed processing code, are both common ways to end up with unmatched items at settlement.</p>
<h2 id="common-pitfalls">Common pitfalls</h2>
<ul>
<li><strong>Reusing one acquirer's codes on another host.</strong> The standard types (<code>00</code>, <code>01</code>, <code>20</code>, <code>31</code>, <code>40</code>) are safe. Anything in the unassigned or private ranges means whatever that host says it means.</li>
<li><strong>Hard-coding <code>000000</code>.</strong> It works for card-present purchases and nothing else. ATM, cashback, refund and inquiry flows each need their own type.</li>
<li><strong>Treating DE 3 as one number.</strong> Compare the three pairs separately. <code>011000</code> and <code>012000</code> are the same transaction on two different accounts, and a rule that matches the full six digits will miss one of them.</li>
<li><strong>Leaving the account digits at <code>00</code> on an ATM.</strong> The issuer then picks its default account, which may not be the one the cardholder chose.</li>
</ul>
<h2 id="conclusion">Conclusion</h2>
<p>DE 3 is three two-digit codes: what the transaction is, the account it draws from and the account it pays to. Read it as three values, check it against the MCC, the amount and the MTI, and expect its account digits to reappear in DE 54 on a balance reply. To confirm DE 3 is flagged in a message at all, decode the bitmap with the <a href="/tools/app/bitmap-calculator">bitmap calculator</a>; to decode the POS entry mode beside it, use the <a href="/tools/app/pos-data-decoder">POS data decoder</a>.</p>
`;var d=[{id:`the-structure-three-pairs-of-digits`,text:`The structure: three pairs of digits`},{id:`the-iso-8583-1987-processing-code-tables`,text:`The ISO 8583:1987 processing code tables`},{id:`worked-codes`,text:`Worked codes`},{id:`an-atm-withdrawal-field-by-field`,text:`An ATM withdrawal, field by field`},{id:`a-balance-inquiry-and-its-reply`,text:`A balance inquiry and its reply`},{id:`reversals-and-refunds-keep-the-family`,text:`Reversals and refunds keep the family`},{id:`common-pitfalls`,text:`Common pitfalls`},{id:`conclusion`,text:`Conclusion`}];var n=[{id:`bitmap-calculator`,label:`Bitmap Calculator`,blurb:`Decode an ISO 8583 primary and secondary bitmap into the fields present, or build the bitmap from a field list.`,href:`/tools/app/bitmap-calculator`},{id:`pos-data-decoder`,label:`POS Data Decoder`,blurb:`Decode point-of-sale data position by position: the ISO 8583 POS entry mode (DE 22), the Mastercard IPM point-of-service data element (DE 22, twelve positions) and the Mastercard CIS point-of-service data element (DE 61, 26 positions).`,href:`/tools/app/pos-data-decoder`}];export{t as html,e as tail,d as toc,n as tools};