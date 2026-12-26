var e=`<p>The <strong>PIN Verification Value (PVV)</strong> is a four-digit number an issuer stores for each card so that a PIN can be checked without the PIN itself being kept anywhere. It is computed from the PAN, the PIN and a secret key pair, written to the card or the issuer's database when the PIN is set, and recomputed inside an HSM every time the cardholder enters a PIN. This article follows the <strong>Visa PVV</strong> algorithm step by step with test values, so each intermediate number can be recomputed.</p>
<h2 id="the-inputs">The inputs</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Input</th>
<th>Size</th>
<th>Example</th>
<th>Notes</th>
</tr>
</thead>
<tbody>
<tr>
<td>PAN</td>
<td>13 to 19 digits</td>
<td><code>4111111111111111</code></td>
<td>Only eleven of its digits are used</td>
</tr>
<tr>
<td>PVKI, PIN verification key index</td>
<td>1 digit</td>
<td><code>1</code></td>
<td>Selects which PVK pair the issuer used; <code>0</code> means the PIN is not verified by PVV</td>
</tr>
<tr>
<td>PIN</td>
<td>4 to 12 digits</td>
<td><code>1234</code></td>
<td>Only the leftmost four digits are used</td>
</tr>
<tr>
<td>PVK pair</td>
<td>Two DES keys</td>
<td><code>0123456789ABCDEF</code> <code>FEDCBA9876543210</code></td>
<td>Test value; the issuer's real pair never leaves its HSM</td>
</tr>
</tbody>
</table></div>`;var t=`<h2 id="step-1-build-the-tsp">Step 1: build the TSP</h2>
<p>The <strong>Transformed Security Parameter (TSP)</strong> is 16 decimal digits:</p>
<ul>
<li>the <strong>eleven rightmost digits of the PAN, excluding the check digit</strong>,</li>
<li>then the <strong>PVKI</strong>,</li>
<li>then the <strong>leftmost four digits of the PIN</strong>.</li>
</ul>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PAN                   4111111111111111
drop the check digit  411111111111111
rightmost 11 digits       11111111111
PVKI                                 1
PIN                                   1234
TSP                       1111111111111234
</code></pre></figure>
<p>The sixteen digits are read as sixteen hex characters, that is, eight bytes: <code>11 11 11 11 11 11 12 34</code>.</p>
<h2 id="step-2-encrypt-the-tsp">Step 2: encrypt the TSP</h2>
<p>The TSP is encrypted with the PVK pair as a double-length TDES key: encrypt with the first key, decrypt with the second, encrypt with the first again.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>TSP        1111111111111234
PVK A      0123456789ABCDEF
PVK B      FEDCBA9876543210
Result     946B41C3A8F83E68
</code></pre></figure>
<h2 id="step-3-pick-four-decimal-digits">Step 3: pick four decimal digits</h2>
<p>Scan the result from left to right and take the first four characters that are decimal digits, skipping <code>A</code> to <code>F</code>:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>9 4 6 B 4 1 C 3 A 8 F 8 3 E 6 8
^ ^ ^ x ^
9 4 6   4      \u2192  PVV = 9464
</code></pre></figure>
<p>If the whole result contains fewer than four decimal digits, a second pass takes the letters from the left and converts each by subtracting ten (<code>A</code> becomes <code>0</code>, <code>B</code> becomes <code>1</code>, up to <code>F</code> becomes <code>5</code>) until there are four. With sixteen characters to choose from this is rare, but an implementation that leaves it out will fail on a small share of cards and pass every ordinary test.</p>
<h2 id="what-changes-the-pvv">What changes the PVV</h2>
<p>Changing any input changes the result completely. The same PVK pair throughout:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>PAN</th>
<th>PVKI</th>
<th>PIN</th>
<th>TSP</th>
<th>Encrypted TSP</th>
<th>PVV</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>4111111111111111</code></td>
<td><code>1</code></td>
<td><code>1234</code></td>
<td><code>1111111111111234</code></td>
<td><code>946B41C3A8F83E68</code></td>
<td><code>9464</code></td>
</tr>
<tr>
<td><code>4111111111111111</code></td>
<td><code>1</code></td>
<td><code>1235</code></td>
<td><code>1111111111111235</code></td>
<td><code>02A001F2C40AD0C1</code></td>
<td><code>0200</code></td>
</tr>
<tr>
<td><code>4111111111111111</code></td>
<td><code>2</code></td>
<td><code>1234</code></td>
<td><code>1111111111121234</code></td>
<td><code>D420FBFC0B4D049E</code></td>
<td><code>4200</code></td>
</tr>
<tr>
<td><code>4012888888881881</code></td>
<td><code>1</code></td>
<td><code>1234</code></td>
<td><code>8888888818811234</code></td>
<td><code>5C12DF4D7875424E</code></td>
<td><code>5124</code></td>
</tr>
</tbody>
</table></div><p>Row 2 is a wrong PIN: one digit off, and the PVV shares nothing with row 1. Row 3 is the same card and PIN under a different key index. In a real system a different PVKI also selects a different PVK pair, so this row understates the change. Row 4 is a different PAN.</p>
<p>The second row shows the digit scan skipping a letter in the middle: <code>0 2 A 0 0</code> gives <code>0200</code>. A PVV can start with zero and has to be stored and compared as four characters.</p>
<p>You can reproduce each row in the <a href="/tools/app/pin-pvv">PVV calculator</a> by entering the PAN, PVKI, PIN and the two halves of the PVK.</p>
<h2 id="where-the-pvv-is-stored">Where the PVV is stored</h2>
<p>On a magnetic stripe the PVKI and PVV are in the discretionary data of track 2, in the common Visa layout straight after the service code:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>4111111111111111=2812 201 1 9464 \u2026
                 \u2502    \u2502   \u2502 \u2514\u2500 PVV
                 \u2502    \u2502   \u2514\u2500\u2500\u2500 PVKI
                 \u2502    \u2514\u2500\u2500\u2500\u2500\u2500\u2500\u2500 service code
                 \u2514\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 expiry, YYMM
</code></pre></figure>
<p>(Spaces added for reading.) Many issuers do not rely on the card's copy and keep the PVKI and PVV in the card database instead, which is what lets a PIN be changed without re-issuing the card.</p>
<h2 id="generation-and-verification-in-the-hsm">Generation and verification in the HSM</h2>
<p>Both operations run inside the HSM, because both need the clear PIN and the PVK:</p>
<ul>
<li><strong>Generation</strong> happens when a PIN is issued or changed. The HSM is given the PIN (encrypted under the LMK or in a PIN block), the account digits, the PVKI and the PVK pair, and returns the four-digit PVV. On a payShield this is host command <code>DG</code>.</li>
<li><strong>Verification</strong> happens during authorization. The HSM is given the encrypted PIN block from the transaction, the key it is encrypted under, the PAN digits, the PVKI, the PVK pair and the stored PVV. It decrypts the PIN block, recomputes the PVV and answers match or no match. On a payShield this is <code>DC</code> for a PIN block under a terminal key and <code>EC</code> for one under a zone key; a mismatch is error code <code>01</code>.</li>
</ul>
<p>The host never sees the PIN or the recomputed PVV, only the yes or no.</p>
<h2 id="why-a-correct-pin-fails-verification">Why a correct PIN fails verification</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Symptom</th>
<th>Likely cause</th>
<th>Check</th>
</tr>
</thead>
<tbody>
<tr>
<td>Every card of one BIN fails</td>
<td>Wrong PVK pair for that BIN, or the two halves swapped</td>
<td>KCV of each PVK half against the key ceremony record</td>
</tr>
<tr>
<td>Cards issued after a certain date fail</td>
<td>The PVKI changed and the host still sends the old one</td>
<td>PVKI on the card record against the key the HSM is given</td>
</tr>
<tr>
<td>19-digit PANs fail, 16-digit PANs pass</td>
<td>The eleven digits are being taken from the wrong end, or the check digit is included</td>
<td>The TSP, digit by digit</td>
</tr>
<tr>
<td>A few cards fail at random</td>
<td>The second scan pass is missing</td>
<td>Recompute a failing card by hand</td>
</tr>
<tr>
<td>Verification fails, generation matches</td>
<td>The PIN block was decrypted wrongly, so the HSM verified a different PIN</td>
<td>PIN block format and the PAN used to build it</td>
</tr>
</tbody>
</table></div><p>The last row is the most common in a new integration: the PVV logic is correct and the PIN block in front of it is not. The PVV is computed from the PIN digits, so a PIN block built with the wrong PAN or the wrong format gives the HSM a different PIN.</p>
<h2 id="pvv-pin-offset-and-pin-block">PVV, PIN offset and PIN block</h2>
<p>Three things with similar names sit at different layers:</p>
<ul>
<li>A <strong>PIN block</strong> (ISO 9564) carries the PIN from the terminal to the issuer in encrypted form. It is transport.</li>
<li>A <strong>PVV</strong> is the Visa method of verifying the PIN once it arrives.</li>
<li>An <strong>IBM 3624 PIN offset</strong> is a different verification method: the issuer derives a natural PIN from the PAN and stores the digit-by-digit difference from the PIN the cardholder chose.</li>
</ul>
<p>An issuer uses a PIN block on every online PIN transaction and then one of the two verification methods, depending on how the card was issued.</p>
<h2 id="conclusion">Conclusion</h2>
<p>The Visa PVV is three mechanical steps: build a 16-digit TSP from eleven PAN digits, the PVKI and four PIN digits; encrypt it with the PVK pair; take the first four decimal digits of the result. Keep one worked vector such as <code>4111111111111111</code>, PVKI <code>1</code>, PIN <code>1234</code>, test PVK <code>0123456789ABCDEF FEDCBA9876543210</code>, PVV <code>9464</code> in your test suite and run it after every change to the HSM configuration or the crypto library.</p>
`;var n=[{id:`the-inputs`,text:`The inputs`},{id:`step-1-build-the-tsp`,text:`Step 1: build the TSP`},{id:`step-2-encrypt-the-tsp`,text:`Step 2: encrypt the TSP`},{id:`step-3-pick-four-decimal-digits`,text:`Step 3: pick four decimal digits`},{id:`what-changes-the-pvv`,text:`What changes the PVV`},{id:`where-the-pvv-is-stored`,text:`Where the PVV is stored`},{id:`generation-and-verification-in-the-hsm`,text:`Generation and verification in the HSM`},{id:`why-a-correct-pin-fails-verification`,text:`Why a correct PIN fails verification`},{id:`pvv-pin-offset-and-pin-block`,text:`PVV, PIN offset and PIN block`},{id:`conclusion`,text:`Conclusion`}];var d=[{id:`pin-pvv`,label:`PIN PVV Calculator`,blurb:`Compute and verify Visa PIN verification values from PIN, PAN, PVKI and the PVK pair.`,href:`/tools/app/pin-pvv`}];export{e as html,t as tail,n as toc,d as tools};