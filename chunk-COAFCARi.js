var e=`<p><strong>Data Encryption Algorithm (DEA)</strong> is the name many payment standards use for DES and Triple DES. When a document talks about <strong>DEA keys</strong>, it means symmetric keys with explicit jobs: encrypting PINs, generating MACs, wrapping other keys. Not one undifferentiated blob labelled &quot;secret&quot;.</p>
<p>Understanding DEA key management means understanding how acquirer hosts, networks and HSMs agree on <strong>hierarchies</strong> (which key wraps which), <strong>names</strong> (ZMK, ZPK, ZAK, ZEK) and <strong>exchange</strong> (how a key moves between parties without appearing in clear in the wrong place). This guide follows one ZPK from creation to its first encrypted PIN block, with every value computed, then covers parity, weak keys and the mistakes that break exchanges. <strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux; its <a href="/tools/app/dea-keys">DEA Keys</a>, <a href="/tools/app/keyshare-generator">Keyshare Generator</a> and <a href="/tools/app/pin-block-calculator">PIN Block Calculator</a> also run in the browser.</p>
<h2 id="hierarchies-masters-exchange-keys-and-working-keys">Hierarchies: masters, exchange keys and working keys</h2>
<p>Most payment architectures layer keys:</p>
<ol>
<li><strong>Master keys</strong> inside each HSM (the LMK or MFK) protect everything stored outside the HSM.</li>
<li><strong>Zone master keys</strong> (ZMKs) establish trust between two organizations. They are exchanged once, in components, at a ceremony.</li>
<li><strong>Working keys</strong> (ZPK, ZAK, ZEK) protect traffic. They are exchanged often, encrypted under the ZMK.</li>
</ol>
<p>The point of the hierarchy is that the expensive, manual ceremony happens rarely, and working keys can be changed daily by sending them encrypted.</p>
`;var t=`<h2 id="the-key-roles">The key roles</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Label</th>
<th>Name</th>
<th>Protects</th>
<th>Typical algorithm</th>
</tr>
</thead>
<tbody>
<tr>
<td>ZMK</td>
<td>Zone Master Key</td>
<td>Working keys in transit between zones</td>
<td>Double- or triple-length TDES</td>
</tr>
<tr>
<td>ZPK</td>
<td>Zone PIN Key</td>
<td>PIN blocks between acquirer, switch and issuer</td>
<td>Double-length TDES</td>
</tr>
<tr>
<td>ZAK</td>
<td>Zone Authentication Key</td>
<td>MACs on interchange messages</td>
<td>Double-length TDES, retail MAC</td>
</tr>
<tr>
<td>ZEK</td>
<td>Zone Encryption Key</td>
<td>Other sensitive data fields or files</td>
<td>TDES, mode per spec</td>
</tr>
</tbody>
</table></div><p>At the terminal edge the equivalents are the TMK (terminal master key) and the TPK and TAK working keys. Your network implementation guide is the final word on names and algorithms.</p>
<h2 id="worked-example-exchanging-a-zpk-and-using-it">Worked example: exchanging a ZPK and using it</h2>
<p>The keys below are test values. KCVs use the standard definition: TDES-encrypt eight zero bytes and keep the first three bytes. Every value was computed with pycryptodome; the ECB wrap is the plain X9.17-style encryption of each key half under the ZMK, which is what &quot;ZPK under ZMK&quot; means when no variant or key block is in use.</p>
<p><strong>Step 1: the shared ZMK.</strong> Formed from components at a ceremony (see the Keyshare guide). Both sides hold:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>ZMK</td>
<td><code>0123456789ABCDEF FEDCBA9876543210</code></td>
</tr>
<tr>
<td>ZMK KCV</td>
<td><code>08D7B4</code></td>
</tr>
</tbody>
</table></div><p><strong>Step 2: the sender generates a ZPK</strong> and fixes odd parity.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>Random ZPK (before parity)</td>
<td><code>E6F1A3C4B5D27980 1A2B3C4D5E6F7081</code></td>
</tr>
<tr>
<td>Parity-adjusted ZPK</td>
<td><code>E6F1A2C4B5D37980 1A2A3D4C5E6E7080</code></td>
</tr>
<tr>
<td>ZPK KCV</td>
<td><code>436A37</code> (same before and after adjustment: DES ignores parity bits)</td>
</tr>
</tbody>
</table></div><p><strong>Step 3: the sender encrypts the ZPK under the ZMK</strong> (TDES-ECB, each 8-byte half separately) and sends the cryptogram with the KCV.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>ZPK under ZMK</td>
<td><code>427FF1F7B214F228 4B3BA18A6291BA20</code></td>
</tr>
<tr>
<td>Sent alongside</td>
<td>KCV <code>436A37</code></td>
</tr>
</tbody>
</table></div><p><strong>Step 4: the receiver decrypts under its ZMK</strong> and gets <code>E6F1A2C4B5D37980 1A2A3D4C5E6E7080</code> back. Its HSM checks parity, computes the KCV, finds <code>436A37</code>, and stores the ZPK under its own master key. Exchange complete.</p>
<p>What a wrong ZMK looks like: if the receiver's ZMK differs in a single digit (last byte <code>10</code> entered as <code>00</code>), decryption yields <code>8C3A69D76B7A39A4 CE002EE768DEA570</code>, with KCV <code>DB0828</code> and bad parity in several bytes. A real HSM rejects it at the parity check, before you ever see the KCV mismatch.</p>
<p><strong>Step 5: use the ZPK.</strong> An ISO 9564 format 0 PIN block for PIN <code>1234</code> and the test PAN <code>4111111111111111</code>:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>PIN field</td>
<td><code>041234FFFFFFFFFF</code></td>
</tr>
<tr>
<td>PAN field (<code>0000</code> + 12 rightmost digits excluding the check digit)</td>
<td><code>0000111111111111</code></td>
</tr>
<tr>
<td>Clear PIN block (XOR)</td>
<td><code>041225EEEEEEEEEE</code></td>
</tr>
<tr>
<td>PIN block under ZPK (TDES-ECB)</td>
<td><code>F080131ADF9B2BE9</code></td>
</tr>
</tbody>
</table></div><p>The issuer side, holding the same ZPK, decrypts <code>F080131ADF9B2BE9</code>, XORs the PAN field back out and recovers PIN <code>1234</code>. You can check the PIN block step in the PIN Block Calculator and the encryption in the DES Calculator.</p>
<h2 id="parity-and-weak-keys">Parity and weak keys</h2>
<p>The DEA Keys tool does three housekeeping jobs that matter at every step above:</p>
<ul>
<li><strong>Parity adjustment.</strong> Each key byte must have an odd number of one bits. <code>0022446688AACCEE</code> adjusts to <code>0123456789ABCDEF</code>; both have KCV <code>D5D44F</code>.</li>
<li><strong>Weak key detection.</strong> DES has four weak keys for which encryption is its own inverse: <code>0101010101010101</code>, <code>FEFEFEFEFEFEFEFE</code>, <code>E0E0E0E0F1F1F1F1</code> and <code>1F1F1F1F0E0E0E0E</code>. Encrypting any block twice under one of them returns the original; we confirmed this for all four. There are also six semi-weak pairs (for example <code>01FE01FE01FE01FE</code> and <code>FE01FE01FE01FE01</code>), where encrypting under one key undoes the other.</li>
<li><strong>KCV.</strong> Shown for single, double and triple-length keys.</li>
</ul>
<p>A randomly generated key will essentially never be weak, but key generation code should still check, and HSMs do.</p>
<h2 id="exchange-protocols-in-practice">Exchange protocols in practice</h2>
<ul>
<li><strong>Key under ZMK</strong> (as above) with a KCV, often in a network key-exchange message or an HSM command such as import (A6) and export (A8) on a payShield.</li>
<li><strong>Variant or key-block protection</strong>: the ZMK is modified per key type (variants) or the key travels in a TR-31 block that binds its usage, so a ZPK cannot be imported as a ZAK.</li>
<li><strong>Dynamic key exchange messages</strong> (ISO 8583 network management, MTI 0800 with a key in a private field) for daily ZPK and ZAK changes.</li>
</ul>
<p>For each message, log which key encrypts which, the expected KCV, and the error the receiver returns for a wrong ZMK or wrong key type.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Sending the ZPK without its KCV.</strong> The receiver cannot tell a good import from a garbage one until PINs fail.</li>
<li><strong>Importing under the wrong ZMK.</strong> Usually caught by parity; if parity is not checked, the KCV is the only defence.</li>
<li><strong>Key-type confusion.</strong> Importing a ZAK as a ZPK works mathematically with plain ECB wrapping; variants and key blocks exist to stop it.</li>
<li><strong>Wrong PAN digits in the PIN block.</strong> Format 0 uses the 12 rightmost digits excluding the check digit; using the last 12 including it is a classic error.</li>
<li><strong>Variant vs plain ECB mismatch.</strong> If one side applies a key-type variant to the ZMK before wrapping and the other does not, the decrypted key is wrong while every individual step looks correct.</li>
<li><strong>Reusing keys across environments.</strong> Separate test, staging and production keys and KCV registers.</li>
</ul>
<h2 id="dea-vs-aes-the-transition">DEA vs AES: the transition</h2>
<p>Networks are moving PIN and MAC processing to AES (ISO 9564 format 4, AES DUKPT, TR-31 version D), but TDES remains in many interfaces. Keep TDES vectors like the one above alongside AES vectors, and add negative tests for an AES key sent to a TDES-only endpoint.</p>
<h2 id="faq">FAQ</h2>
<h3 id="what-is-the-difference-between-a-zmk-and-a-tmk">What is the difference between a ZMK and a TMK?</h3>
<p>Both are key-encrypting keys. A ZMK protects keys exchanged between organizations (zones); a TMK protects keys loaded into a terminal. The mechanics of wrapping and KCV checking are the same.</p>
<h3 id="why-is-the-kcv-the-same-before-and-after-parity-adjustment">Why is the KCV the same before and after parity adjustment?</h3>
<p>DES uses only seven bits of each key byte. The eighth (parity) bit does not affect encryption, so keys that differ only in parity bits encrypt identically and share a KCV.</p>
<h3 id="how-often-should-a-zpk-change">How often should a ZPK change?</h3>
<p>Network rules set it; daily or per session is common for dynamic key exchange. ZMKs change rarely because each change needs a ceremony.</p>
<h3 id="can-i-use-one-key-as-both-zpk-and-zak">Can I use one key as both ZPK and ZAK?</h3>
<p>No. Using one key for PIN encryption and MACing breaks key separation, and HSMs enforce it through key types, variants or key-block usage fields.</p>
<h2 id="conclusion">Conclusion</h2>
<p>DEA key management is the scaffolding that makes PIN and MAC security work at scale: named roles, wrapped exchange, KCV checks and HSM-enforced types. Follow one key end to end, as in the example above, and most exchange problems become obvious. <strong>Download ISO8583Studio</strong> from <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/dea-keys">DEA Keys</a> tool in your browser, to check parity, weak keys and KCVs as you go.</p>
`;var n=[{id:`hierarchies-masters-exchange-keys-and-working-keys`,text:`Hierarchies: masters, exchange keys and working keys`},{id:`the-key-roles`,text:`The key roles`},{id:`worked-example-exchanging-a-zpk-and-using-it`,text:`Worked example: exchanging a ZPK and using it`},{id:`parity-and-weak-keys`,text:`Parity and weak keys`},{id:`exchange-protocols-in-practice`,text:`Exchange protocols in practice`},{id:`common-mistakes`,text:`Common mistakes`},{id:`dea-vs-aes-the-transition`,text:`DEA vs AES: the transition`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var a=[{id:`dea-keys`,label:`DEA Keys`,blurb:`Generate DEA keys, fix odd parity, flag weak keys and compute key check values.`,href:`/tools/app/dea-keys`},{id:`keyshare-generator`,label:`Keyshare Generator`,blurb:`Split a key into XOR components for a key ceremony, or combine components back into the key, each with its KCV.`,href:`/tools/app/keyshare-generator`},{id:`pin-block-calculator`,label:`PIN Block Calculator`,blurb:`Build and decode clear ISO 9564 PIN blocks in formats 0 to 4 from PIN and PAN, plus the ANSI X9.8, ECI, IBM and Visa layouts.`,href:`/tools/app/pin-block-calculator`}];export{e as html,t as tail,n as toc,a as tools};