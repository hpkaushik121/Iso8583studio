var e=`<p>A Thales payShield never gives a host a clear key. Every key the host stores is encrypted under the HSM's <strong>Local Master Key (LMK)</strong>, every key exchanged with another organisation is encrypted under a <strong>Zone Master Key (ZMK)</strong>, and the only thing two parties ever compare in the open is a <strong>Key Check Value (KCV)</strong>. This article works through that chain with numbers: three components become a ZMK, a ZPK is exported under it, and both keys are encrypted under the published payShield test LMK.</p>
<p>All keys below are test values. The LMK is the test LMK that ships with every payShield and is printed in its manuals.</p>
<h2 id="the-four-key-names">The four key names</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Key</th>
<th>Shared between</th>
<th>Protects</th>
<th>payShield key type</th>
<th>LMK pair</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>ZMK</strong>, zone master key</td>
<td>Two organisations (acquirer and network, network and issuer)</td>
<td>Other keys in transit between them</td>
<td><code>000</code></td>
<td>04-05</td>
</tr>
<tr>
<td><strong>ZPK</strong>, zone PIN key</td>
<td>The same two organisations</td>
<td>PIN blocks on the link between them</td>
<td><code>001</code></td>
<td>06-07</td>
</tr>
<tr>
<td><strong>TMK</strong>, terminal master key</td>
<td>Acquirer host and one terminal</td>
<td>Keys sent down to that terminal</td>
<td><code>002</code></td>
<td>14-15</td>
</tr>
<tr>
<td><strong>TPK</strong>, terminal PIN key</td>
<td>Acquirer host and one terminal</td>
<td>PIN blocks from that terminal</td>
<td><code>002</code></td>
<td>14-15</td>
</tr>
</tbody>
</table></div><p>The LMK pair matters because it is how the HSM enforces key separation: a ZPK is stored under pair 06-07 and a TPK under pair 14-15, so a ZPK presented where a TPK is expected decrypts to garbage and almost always fails its parity check. (With PCI HSM compliance enabled, a TPK moves to pair 36-37; the principle is the same.)</p>
`;var t=`<h2 id="key-check-values">Key check values</h2>
<p>A KCV lets two people confirm they hold the same key without revealing it. For a DES or TDES key it is the first three bytes of the key encrypting eight zero bytes:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>Key        0123456789ABCDEFFEDCBA9876543210
Data       0000000000000000
TDES-ECB   08D7B4FB629D0885
KCV        08D7B4
</code></pre></figure>
<p>Six hex characters is the payShield default. A partner quoting four or sixteen characters is quoting the same value cut at a different length; a partner whose first six characters differ has a different key. Compare like with like: a KCV computed with AES, or over a non-zero block, is a different number for the same key bytes.</p>
<h2 id="from-three-components-to-a-zmk">From three components to a ZMK</h2>
<p>A ZMK is created in a key ceremony. Each custodian holds one <strong>component</strong>, a full-length random value that reveals nothing about the key alone, and the HSM combines them by XOR. Each component has its own KCV so a custodian can confirm the value was typed correctly before it is combined.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th></th>
<th>Value</th>
<th>KCV</th>
</tr>
</thead>
<tbody>
<tr>
<td>Component 1</td>
<td><code>2A1F7C5D8F3B4961 B5D0C7A2F18F6294</code></td>
<td><code>B36F81</code></td>
</tr>
<tr>
<td>Component 2</td>
<td><code>6D94E0B3521CA78F 0E4A9B2C7C5137F8</code></td>
<td><code>E8A65E</code></td>
</tr>
<tr>
<td>Component 3</td>
<td><code>5B8C13F7A47C2F91 C1A7F4E93B0D9426</code></td>
<td><code>6DC3F4</code></td>
</tr>
<tr>
<td><strong>ZMK</strong> = 1 \u2295 2 \u2295 3</td>
<td><code>1C078F19795BC17F 7A3DA867B6D3C14A</code></td>
<td><code>843597</code></td>
</tr>
</tbody>
</table></div><p>Take the first byte: <code>2A \u2295 6D = 47</code>, and <code>47 \u2295 5B = 1C</code>. The other fifteen bytes are formed the same way.</p>
<p>Two properties of this table are worth knowing:</p>
<ul>
<li><strong>Parity survives.</strong> Every byte of a DES key carries an odd number of one bits. The XOR of three odd-parity bytes is again odd parity, so three valid components always give a valid key. With two components every byte comes out with even parity, so the parity bits have to be corrected when the key is formed (DES ignores the parity bits, so the KCV is the same either way).</li>
<li><strong>The component KCVs say nothing about the final KCV.</strong> <code>B36F81</code>, <code>E8A65E</code> and <code>6DC3F4</code> cannot be combined into <code>843597</code>. The ZMK's own KCV is the one both organisations compare after the ceremony.</li>
</ul>
<p>If a single digit of one component is mistyped, that component's KCV changes and so does the ZMK's. If the components are right and the final KCV still differs between the two sides, one side loaded only two of the three, or a custodian entered a component that belongs to a different key.</p>
<p>The <a href="/tools/app/keyshare-generator">keyshare generator</a> splits a key into components and combines them back with each KCV, which is enough to rehearse a ceremony script.</p>
<h2 id="exporting-a-zpk-under-the-zmk">Exporting a ZPK under the ZMK</h2>
<p>With the ZMK in place on both sides, a working key can travel. One side generates a ZPK and sends it encrypted under the ZMK together with its KCV:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th></th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>ZPK (clear, never sent)</td>
<td><code>0123456789ABCDEF FEDCBA9876543210</code></td>
</tr>
<tr>
<td>ZPK KCV</td>
<td><code>08D7B4</code></td>
</tr>
<tr>
<td>ZMK</td>
<td><code>1C078F19795BC17F 7A3DA867B6D3C14A</code></td>
</tr>
<tr>
<td>ZPK under ZMK, scheme <code>X</code></td>
<td><code>XE6939735130A0547 77E9F5E15B30A565</code></td>
</tr>
</tbody>
</table></div><p>Scheme <code>X</code> is the ANSI X9.17 method: each 8-byte half of the ZPK is encrypted with the ZMK in TDES-ECB, with nothing else mixed in, so <code>0123456789ABCDEF</code> becomes <code>E6939735130A0547</code> and <code>FEDCBA9876543210</code> becomes <code>77E9F5E15B30A565</code>. The receiving side imports the cryptogram, the HSM returns the KCV of what it recovered, and <code>08D7B4</code> on both sides means the exchange worked.</p>
<p>The letter in front of the cryptogram is part of the value. payShield also offers scheme <code>U</code>, which mixes a different variant into the ZMK for each half so the halves cannot be swapped or replayed separately. A cryptogram exported as <code>U</code> and imported as <code>X</code> decrypts to a different key, and the KCV comparison is what catches it. Agree the scheme with the partner in writing before the first exchange.</p>
<h2 id="the-same-keys-under-the-lmk">The same keys under the LMK</h2>
<p>Inside each organisation the keys are stored encrypted under that HSM's own LMK. This is the value the host application keeps in its database and passes back in every command. With the test LMK:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Key</th>
<th>LMK pair</th>
<th>Stored value</th>
</tr>
</thead>
<tbody>
<tr>
<td>ZMK</td>
<td>04-05</td>
<td><code>U34D5A8BC2171328E 896C6A31BDFD8971</code></td>
</tr>
<tr>
<td>ZPK</td>
<td>06-07</td>
<td><code>U063A0E7C0F2124E5 6192A4510F395ED7</code></td>
</tr>
</tbody>
</table></div><p>Here is how the second row is produced. Test LMK pair 06-07 is <code>6161616161616161 7070707070707070</code>. For a double-length key in scheme <code>U</code>, the HSM encrypts each half under a slightly different version of that pair: the first byte of the pair's second half is XORed with <code>A6</code> for the first half of the key and with <code>5A</code> for the second.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Half of the ZPK</th>
<th>LMK pair used</th>
<th>Result</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>0123456789ABCDEF</code></td>
<td><code>6161616161616161 D670707070707070</code> (<code>70 \u2295 A6 = D6</code>)</td>
<td><code>063A0E7C0F2124E5</code></td>
</tr>
<tr>
<td><code>FEDCBA9876543210</code></td>
<td><code>6161616161616161 2A70707070707070</code> (<code>70 \u2295 5A = 2A</code>)</td>
<td><code>6192A4510F395ED7</code></td>
</tr>
</tbody>
</table></div><p>The two organisations hold the same ZPK and therefore see the same KCV, <code>08D7B4</code>, but their stored values are completely different because their LMKs are different. That is why a <code>U\u2026</code> string copied from a partner's system, or from a test HSM into a production one, is useless: it only decrypts under the LMK that produced it. After an LMK change, every stored key has to be translated from the old LMK to the new one, and the KCVs are how you confirm nothing changed underneath.</p>
<p>The <a href="/tools/app/thales-keys">Thales key calculator</a> performs these LMK encryptions and decryptions for each key type, so each row above can be reproduced from the clear values.</p>
<h2 id="a-test-plan-for-a-key-exchange">A test plan for a key exchange</h2>
<ol>
<li>Combine the three ZMK components on both sides and compare the ZMK KCV (<code>843597</code> in this example).</li>
<li>Generate a ZPK on one side, export it under the ZMK in the agreed scheme, and send the cryptogram and KCV.</li>
<li>Import it on the other side and compare the ZPK KCV (<code>08D7B4</code>).</li>
<li>Encrypt a known PIN block under the ZPK on one side and translate or verify it on the other.</li>
<li>Repeat step 3 with the wrong scheme letter and with one digit of the cryptogram changed, and confirm both produce a KCV mismatch or a parity error and not a silently different key.</li>
</ol>
<h2 id="conclusion">Conclusion</h2>
<p>ZMK, ZPK, TMK and TPK are the same kind of object, a TDES key, kept apart by the LMK pair they are stored under. Components XOR into a ZMK, the ZMK carries working keys between organisations, the LMK holds them at rest, and at every step the six characters of a KCV are the evidence that both sides have the same key. Every value in this article comes from clear test keys and the published test LMK, so each one can be recomputed and compared.</p>
`;var n=[{id:`the-four-key-names`,text:`The four key names`},{id:`key-check-values`,text:`Key check values`},{id:`from-three-components-to-a-zmk`,text:`From three components to a ZMK`},{id:`exporting-a-zpk-under-the-zmk`,text:`Exporting a ZPK under the ZMK`},{id:`the-same-keys-under-the-lmk`,text:`The same keys under the LMK`},{id:`a-test-plan-for-a-key-exchange`,text:`A test plan for a key exchange`},{id:`conclusion`,text:`Conclusion`}];var o=[{id:`thales-keys`,label:`Thales Keys`,blurb:`Thales payShield key handling: encrypt and decrypt keys under LMK variants, derive types such as ZMK, ZPK and TMK, and check KCVs.`,href:`/tools/app/thales-keys`},{id:`keyshare-generator`,label:`Keyshare Generator`,blurb:`Split a key into XOR components for a key ceremony, or combine components back into the key, each with its KCV.`,href:`/tools/app/keyshare-generator`}];export{e as html,t as tail,n as toc,o as tools};