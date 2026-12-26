var t=`<p><strong>Field 39</strong>, the <strong>response code</strong>, is the two characters in an ISO 8583 response that say what happened to the request: approved, declined, or not processed at all. It is the first thing anyone looks at when a transaction fails, and it is often read for more than it says. A <code>05</code> is an issuer decision. A <code>30</code> is a defect in the message. A <code>91</code> means nobody decided anything.</p>
<p>This article shows where DE 39 sits in a real <code>0210</code>, decodes an approval and a decline side by side, lists every code in the ISO 8583:1987 base set, and sorts the codes by what the sender should do next. For how Field 39 fits into the rest of the message, see <a href="/blogs/understanding-iso8583-message-format">the ISO 8583 message format guide</a>.</p>
<h2 id="where-field-39-sits">Where Field 39 sits</h2>
<p>DE 39 is <code>an 2</code>: two alphanumeric characters, fixed length, present in every response and absent from requests (some advices carry it too, to report an outcome that has already happened). Bit 39 is in the fifth bitmap byte (bits 33 to 40), next to DE 37, the retrieval reference number, and DE 38, the authorization identification response.</p>
<p>An approved purchase response, shown as text with MTI and fields in ASCII and the bitmap as hex characters:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>0210723800000EC080001641111111111111110000000000000125501217093015000123093015121763510900012383104200TERM0001MERCHANT0000001840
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
<td><code>723800000EC08000</code></td>
<td>Fields 2, 3, 4, 7, 11, 12, 13, 37, 38, 39, 41, 42, 49</td>
</tr>
<tr>
<td>DE 2</td>
<td><code>16</code> <code>4111111111111111</code></td>
<td>PAN, echoed</td>
</tr>
<tr>
<td>DE 3</td>
<td><code>000000</code></td>
<td>Processing code, echoed</td>
</tr>
<tr>
<td>DE 4</td>
<td><code>000000012550</code></td>
<td>Amount 125.50, echoed</td>
</tr>
<tr>
<td>DE 7</td>
<td><code>1217093015</code></td>
<td>Transmission date and time, echoed</td>
</tr>
<tr>
<td>DE 11</td>
<td><code>000123</code></td>
<td>STAN, echoed</td>
</tr>
<tr>
<td>DE 12, DE 13</td>
<td><code>093015</code>, <code>1217</code></td>
<td>Local time and date, echoed</td>
</tr>
<tr>
<td>DE 37</td>
<td><code>635109000123</code></td>
<td>Retrieval reference number, echoed</td>
</tr>
<tr>
<td>DE 38</td>
<td><code>831042</code></td>
<td>Authorization code, assigned by the issuer</td>
</tr>
<tr>
<td><strong>DE 39</strong></td>
<td><code>00</code></td>
<td><strong>Approved</strong></td>
</tr>
<tr>
<td>DE 41, DE 42</td>
<td><code>TERM0001</code>, <code>MERCHANT0000001</code></td>
<td>Terminal and card acceptor, echoed</td>
</tr>
<tr>
<td>DE 49</td>
<td><code>840</code></td>
<td>Currency, echoed</td>
</tr>
</tbody>
</table></div><p>The same request declined for insufficient funds:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>0210723800000AC080001641111111111111110000000000000125501217093015000123093015121763510900012351TERM0001MERCHANT0000001840
</code></pre></figure>
<p>Two things differ, and both matter to a parser:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th></th>
<th>Approved</th>
<th>Declined</th>
</tr>
</thead>
<tbody>
<tr>
<td>Bitmap byte 5</td>
<td><code>0E</code> = <code>0000 1110</code>: bits 37, 38, 39</td>
<td><code>0A</code> = <code>0000 1010</code>: bits 37, 39</td>
</tr>
<tr>
<td>DE 38</td>
<td><code>831042</code></td>
<td>absent</td>
</tr>
<tr>
<td>DE 39</td>
<td><code>00</code>, at characters 101 to 102</td>
<td><code>51</code>, at characters 95 to 96</td>
</tr>
<tr>
<td>Message length</td>
<td>128 characters</td>
<td>122 characters</td>
</tr>
</tbody>
</table></div><p>A decline carries no authorization code, so bit 38 is clear and DE 39 starts six characters earlier. Code that reads the response code from a fixed offset gets <code>83</code> out of the approved message if it was written against a decline, and reports a response code that does not exist. Read the bitmap, then walk the fields. The <a href="/tools/app/bitmap-calculator">bitmap calculator</a> decodes <code>723800000EC08000</code> and <code>723800000AC08000</code> into the two field lists.</p>
<h3 id="encoding">Encoding</h3>
<p>The two characters are sent in the link's character set. <code>00</code> is the bytes <code>30 30</code> in ASCII and <code>F0 F0</code> in EBCDIC; <code>51</code> is <code>35 31</code> and <code>F5 F1</code>. A host that expects EBCDIC and receives ASCII <code>30 30</code> sees two unprintable characters, which is a format problem and has nothing to do with the issuer.</p>
<p>The field is alphanumeric because not every code is a number. The base set is numeric, and networks add letter codes of their own: Visa's <code>N7</code>, a decline for a CVV2 mismatch, is one. Compare DE 39 as a string, never as an integer.</p>
`;var e=`<h2 id="what-the-code-answers">What the code answers</h2>
<p>DE 39 answers the message it arrives in, so the same <code>00</code> means different things by MTI:</p>
<ul>
<li>In a <code>0110</code> or <code>0210</code>, the transaction is approved.</li>
<li>In a <code>0410</code> or <code>0430</code>, the reversal was accepted. It says nothing about the original transaction.</li>
<li>In an <code>0810</code>, the sign-on, echo test or key exchange succeeded.</li>
</ul>
<p>When no response arrives at all there is no DE 39. A gateway that reports <code>91</code> or <code>68</code> after a timeout has made that code up locally; the issuer may still have approved, which is why a timed-out <code>0200</code> is followed by a reversal.</p>
<h2 id="the-iso-8583-1987-base-response-codes-complete-list">The ISO 8583:1987 base response codes, complete list</h2>
<p>Every code the 1987 standard assigns, with the action a terminal or host usually takes. Codes <code>45</code> to <code>50</code>, <code>69</code> to <code>74</code> and <code>76</code> to <code>89</code> are unassigned in the base set; <code>97</code> to <code>99</code> are reserved, and networks fill all of them with their own meanings.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Code</th>
<th>Meaning (ISO 8583:1987)</th>
<th>What to do</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>00</code></td>
<td>Approved</td>
<td>Approved</td>
</tr>
<tr>
<td><code>01</code></td>
<td>Refer to card issuer</td>
<td>Decline</td>
</tr>
<tr>
<td><code>02</code></td>
<td>Refer to card issuer, special condition</td>
<td>Decline</td>
</tr>
<tr>
<td><code>03</code></td>
<td>Invalid merchant</td>
<td>Decline</td>
</tr>
<tr>
<td><code>04</code></td>
<td>Pick up card</td>
<td>Decline, capture card</td>
</tr>
<tr>
<td><code>05</code></td>
<td>Do not honour</td>
<td>Decline</td>
</tr>
<tr>
<td><code>06</code></td>
<td>Error</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>07</code></td>
<td>Pick up card, special condition</td>
<td>Decline, capture card</td>
</tr>
<tr>
<td><code>08</code></td>
<td>Honour with identification</td>
<td>Approved</td>
</tr>
<tr>
<td><code>09</code></td>
<td>Request in progress</td>
<td>Wait</td>
</tr>
<tr>
<td><code>10</code></td>
<td>Approved for partial amount</td>
<td>Approved</td>
</tr>
<tr>
<td><code>11</code></td>
<td>Approved (VIP)</td>
<td>Approved</td>
</tr>
<tr>
<td><code>12</code></td>
<td>Invalid transaction</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>13</code></td>
<td>Invalid amount</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>14</code></td>
<td>Invalid card number</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>15</code></td>
<td>No such issuer</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>16</code></td>
<td>Approved, update track 3</td>
<td>Approved</td>
</tr>
<tr>
<td><code>17</code></td>
<td>Customer cancellation</td>
<td>Decline</td>
</tr>
<tr>
<td><code>18</code></td>
<td>Customer dispute</td>
<td>Decline</td>
</tr>
<tr>
<td><code>19</code></td>
<td>Re-enter transaction</td>
<td>Re-enter</td>
</tr>
<tr>
<td><code>20</code></td>
<td>Invalid response</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>21</code></td>
<td>No action taken</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>22</code></td>
<td>Suspected malfunction</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>23</code></td>
<td>Unacceptable transaction fee</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>24</code></td>
<td>File update not supported by receiver</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>25</code></td>
<td>Unable to locate record on file</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>26</code></td>
<td>Duplicate file update record, old record replaced</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>27</code></td>
<td>File update field edit error</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>28</code></td>
<td>File update file locked out</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>29</code></td>
<td>File update not successful, contact acquirer</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>30</code></td>
<td>Format error</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>31</code></td>
<td>Bank not supported by switch</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>32</code></td>
<td>Completed partially</td>
<td>Approved</td>
</tr>
<tr>
<td><code>33</code></td>
<td>Expired card, pick up</td>
<td>Decline, capture card</td>
</tr>
<tr>
<td><code>34</code></td>
<td>Suspected fraud, pick up</td>
<td>Decline, capture card</td>
</tr>
<tr>
<td><code>35</code></td>
<td>Card acceptor contact acquirer, pick up</td>
<td>Decline, capture card</td>
</tr>
<tr>
<td><code>36</code></td>
<td>Restricted card, pick up</td>
<td>Decline, capture card</td>
</tr>
<tr>
<td><code>37</code></td>
<td>Card acceptor call acquirer security, pick up</td>
<td>Decline, capture card</td>
</tr>
<tr>
<td><code>38</code></td>
<td>Allowable PIN tries exceeded, pick up</td>
<td>Decline, capture card</td>
</tr>
<tr>
<td><code>39</code></td>
<td>No credit account</td>
<td>Decline</td>
</tr>
<tr>
<td><code>40</code></td>
<td>Requested function not supported</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>41</code></td>
<td>Lost card, pick up</td>
<td>Decline, capture card</td>
</tr>
<tr>
<td><code>42</code></td>
<td>No universal account</td>
<td>Decline</td>
</tr>
<tr>
<td><code>43</code></td>
<td>Stolen card, pick up</td>
<td>Decline, capture card</td>
</tr>
<tr>
<td><code>44</code></td>
<td>No investment account</td>
<td>Decline</td>
</tr>
<tr>
<td><code>51</code></td>
<td>Insufficient funds</td>
<td>Later</td>
</tr>
<tr>
<td><code>52</code></td>
<td>No chequing account</td>
<td>Decline</td>
</tr>
<tr>
<td><code>53</code></td>
<td>No savings account</td>
<td>Decline</td>
</tr>
<tr>
<td><code>54</code></td>
<td>Expired card</td>
<td>Decline</td>
</tr>
<tr>
<td><code>55</code></td>
<td>Incorrect PIN</td>
<td>Re-prompt PIN</td>
</tr>
<tr>
<td><code>56</code></td>
<td>No card record</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>57</code></td>
<td>Transaction not permitted to cardholder</td>
<td>Decline</td>
</tr>
<tr>
<td><code>58</code></td>
<td>Transaction not permitted to terminal</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>59</code></td>
<td>Suspected fraud</td>
<td>Decline</td>
</tr>
<tr>
<td><code>60</code></td>
<td>Card acceptor contact acquirer</td>
<td>Decline</td>
</tr>
<tr>
<td><code>61</code></td>
<td>Exceeds withdrawal amount limit</td>
<td>Later</td>
</tr>
<tr>
<td><code>62</code></td>
<td>Restricted card</td>
<td>Decline</td>
</tr>
<tr>
<td><code>63</code></td>
<td>Security violation</td>
<td>Decline</td>
</tr>
<tr>
<td><code>64</code></td>
<td>Original amount incorrect</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>65</code></td>
<td>Exceeds withdrawal frequency limit</td>
<td>Later</td>
</tr>
<tr>
<td><code>66</code></td>
<td>Card acceptor call acquirer's security department</td>
<td>Decline</td>
</tr>
<tr>
<td><code>67</code></td>
<td>Hard capture, pick up</td>
<td>Decline, capture card</td>
</tr>
<tr>
<td><code>68</code></td>
<td>Response received too late</td>
<td>Retry</td>
</tr>
<tr>
<td><code>75</code></td>
<td>Allowable number of PIN tries exceeded</td>
<td>Decline</td>
</tr>
<tr>
<td><code>90</code></td>
<td>Cutoff is in process</td>
<td>Retry after cutoff</td>
</tr>
<tr>
<td><code>91</code></td>
<td>Issuer or switch inoperative</td>
<td>Retry</td>
</tr>
<tr>
<td><code>92</code></td>
<td>Financial institution or intermediate network facility cannot be found for routing</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>93</code></td>
<td>Transaction cannot be completed, violation of law</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>94</code></td>
<td>Duplicate transmission</td>
<td>Do not retry</td>
</tr>
<tr>
<td><code>95</code></td>
<td>Reconcile error</td>
<td>Check the message or routing</td>
</tr>
<tr>
<td><code>96</code></td>
<td>System malfunction</td>
<td>Retry</td>
</tr>
</tbody>
</table></div><p>The approvals are <code>00</code>, <code>08</code>, <code>10</code>, <code>11</code>, <code>16</code> and <code>32</code>, and only <code>00</code> is unconditional: <code>10</code> and <code>32</code> carry a different amount in DE 4 or DE 95, <code>08</code> wants identification, <code>16</code> tells an ATM to rewrite track 3. The pick-up family (<code>04</code>, <code>07</code>, <code>33</code> to <code>38</code>, <code>41</code>, <code>43</code>, <code>67</code>) asks the terminal to retain the card. <code>30</code>, <code>12</code>, <code>13</code>, <code>14</code>, <code>40</code>, <code>58</code> and <code>92</code> to <code>96</code> point at the message, the terminal or the network rather than the cardholder: they are defects to fix, not declines to report.</p>
<p><strong>Note:</strong> your network's implementation guide is authoritative for the codes it adds or redefines (Visa, Mastercard and the domestic switches each extend this list), and for which codes a given endpoint may send. See the <a href="/blogs/iso8583-data-elements-complete-list">complete list of ISO 8583 data elements</a> for where DE 39 sits and the <a href="/blogs/merchant-category-codes-mcc-list">MCC list</a> for the category blocks that produce <code>57</code> and <code>62</code>.</p>
<h2 id="sorting-the-codes-by-what-to-do-next">Sorting the codes by what to do next</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Next step</th>
<th>Codes</th>
<th>Why</th>
</tr>
</thead>
<tbody>
<tr>
<td>Complete the sale</td>
<td><code>00</code>, <code>08</code>, <code>10</code>, <code>11</code>, <code>16</code>, <code>32</code></td>
<td>Approved. For <code>10</code> and <code>32</code> use the amount the response carries, which is lower than the amount requested</td>
</tr>
<tr>
<td>Decline, tell the cardholder</td>
<td><code>01</code>, <code>02</code>, <code>05</code>, <code>51</code>, <code>54</code>, <code>57</code>, <code>61</code>, <code>62</code>, <code>65</code></td>
<td>An issuer decision about this card or account</td>
</tr>
<tr>
<td>Ask for the PIN again</td>
<td><code>55</code></td>
<td>Incorrect PIN; <code>75</code> and <code>38</code> mean the tries are used up</td>
</tr>
<tr>
<td>Retain the card</td>
<td><code>04</code>, <code>07</code>, <code>33</code> to <code>38</code>, <code>41</code>, <code>43</code>, <code>67</code></td>
<td>Pick-up codes, acted on by ATMs and attended terminals</td>
</tr>
<tr>
<td>Retry later</td>
<td><code>19</code>, <code>68</code>, <code>90</code>, <code>91</code>, <code>96</code></td>
<td>Nothing was decided; the same message may succeed</td>
</tr>
<tr>
<td>Fix the message or the set-up</td>
<td><code>03</code>, <code>12</code>, <code>13</code>, <code>14</code>, <code>15</code>, <code>30</code>, <code>31</code>, <code>40</code>, <code>58</code>, <code>92</code>, <code>94</code>, <code>95</code></td>
<td>The request was wrong for this terminal, merchant or route; retrying the same bytes gives the same answer</td>
</tr>
</tbody>
</table></div><p><code>94</code>, duplicate transmission, deserves care: it means the receiver has already seen this STAN and date and time. Sending the message again with the same trace data will be rejected again; the original may well have been approved.</p>
<h2 id="when-the-code-is-not-the-issuer-s">When the code is not the issuer's</h2>
<p>Three situations put a code in DE 39 that the issuer never chose:</p>
<ul>
<li><strong>Stand-in processing.</strong> When the issuer is unreachable the network answers on its behalf from stored limits. The code is a normal <code>00</code> or <code>05</code>, and other fields say who decided.</li>
<li><strong>Mapping.</strong> A gateway or processor often translates network codes into its own set before passing them on. A support desk looking at <code>05</code> may be looking at a dozen different upstream codes folded into one.</li>
<li><strong>Local rejection.</strong> A switch that cannot parse the request, or cannot verify its MAC, answers <code>30</code> or <code>96</code> itself and the message never reaches the issuer.</li>
</ul>
<p>So when a decline is disputed, establish first whether the code came from the issuer, the network or an intermediate host, and get the raw response with its bitmap before reading the two characters.</p>
<h2 id="conclusion">Conclusion</h2>
<p>DE 39 is two characters whose position depends on the bitmap and whose meaning depends on the MTI and on who set it. Parse the response properly, compare the code as text, and sort it into approve, decline, retry or fix before deciding what to show the cardholder. To see each case on a live link, script the response code in the <a href="/simulator/host">host simulator</a> and send it a <code>0200</code>.</p>
`;var d=[{id:`where-field-39-sits`,text:`Where Field 39 sits`},{id:`what-the-code-answers`,text:`What the code answers`},{id:`the-iso-8583-1987-base-response-codes-complete-list`,text:`The ISO 8583:1987 base response codes, complete list`},{id:`sorting-the-codes-by-what-to-do-next`,text:`Sorting the codes by what to do next`},{id:`when-the-code-is-not-the-issuer-s`,text:`When the code is not the issuer's`},{id:`conclusion`,text:`Conclusion`}];var n=[{id:`bitmap-calculator`,label:`Bitmap Calculator`,blurb:`Decode an ISO 8583 primary and secondary bitmap into the fields present, or build the bitmap from a field list.`,href:`/tools/app/bitmap-calculator`},{id:`/simulator/host`,label:`Host Simulator`,blurb:`An ISO 8583 host in server, client or proxy mode, with transaction rules, templates and a decoded message log.`,href:`/simulator/host`}];export{t as html,e as tail,d as toc,n as tools};