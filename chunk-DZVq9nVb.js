var e=`<p><strong>Key sharing</strong>, also called split knowledge or component-based key entry, is how payment organizations make sure no single person ever holds a production key in full. Custodians each hold one <strong>component</strong>, on paper, smart card or token. The HSM <strong>combines</strong> them inside its secure boundary to form a key such as a ZMK or KEK, then reports a <strong>Key Check Value (KCV)</strong> so both parties can confirm they loaded the same secret without revealing it.</p>
<p>For testers, keyshare is both a process and arithmetic: confirm the XOR rule, confirm parity, and prove KCVs line up end to end. This guide works through a three-component ceremony with every value computed, shows what goes wrong with two components and with a single mistyped digit, and covers the ceremony steps around the math. <strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux; its <a href="/tools/app/keyshare-generator">Keyshare Generator</a> and <a href="/tools/app/dea-keys">DEA Keys</a> tools also run in the browser.</p>
<h2 id="why-split-knowledge-exists">Why split knowledge exists</h2>
<p>PCI PIN and network rules require <strong>dual control</strong> and <strong>split knowledge</strong> for keys that protect other keys. The aims are practical:</p>
<ul>
<li>No insider can reconstruct the key alone</li>
<li>Every key-loading event has witnesses and a record</li>
<li>Loss of one custodian's material does not expose the key</li>
</ul>
<p>A calculator does not replace custodians. It lets engineers rehearse and check the mechanics with synthetic keys before a real ceremony.</p>
`;var t=`<h2 id="xor-combination">XOR combination</h2>
<p>In the usual scheme, components C1 ... Cn have the same length as the key, and:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>K = C1 \u2295 C2 \u2295 ... \u2295 Cn
</code></pre></figure>
<p>XOR is commutative, so entry order does not change the result. Any n\u22121 components together reveal nothing about K, because the missing component could be anything.</p>
<p>Each component is usually generated with odd parity on every byte, like a DES key. The KCV of each component is recorded on its form so the custodian can confirm a correct entry, and the KCV of the combined key is what the two organizations compare.</p>
<h2 id="worked-example-a-three-component-double-length-key">Worked example: a three-component double-length key</h2>
<p>The components below are test values chosen for this article; each has odd parity on every byte. KCVs are the standard DES/TDES definition: encrypt eight zero bytes under the key and keep the first three bytes. All values were computed with pycryptodome.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
<th>KCV</th>
</tr>
</thead>
<tbody>
<tr>
<td>Component 1</td>
<td><code>0123456789ABCDEF FEDCBA9876543210</code></td>
<td><code>08D7B4</code></td>
</tr>
<tr>
<td>Component 2</td>
<td><code>1C587F1C13924FEF 0101010101010101</code></td>
<td><code>A2C564</code></td>
</tr>
<tr>
<td>Component 3</td>
<td><code>7CA110454A1A6E57 94B5B6DF7AD6C73D</code></td>
<td><code>1BA331</code></td>
</tr>
<tr>
<td>C1 \u2295 C2</td>
<td><code>1D7B3A7B9A398200 FFDDBB9977553311</code></td>
<td>(intermediate)</td>
</tr>
<tr>
<td><strong>Key = C1 \u2295 C2 \u2295 C3</strong></td>
<td><code>61DA2A3ED023EC57 6B680D460D83F42C</code></td>
<td><strong><code>46A2A4</code></strong></td>
</tr>
</tbody>
</table></div><p>Check the first byte by hand: <code>01 \u2295 1C = 1D</code>, then <code>1D \u2295 7C = 61</code>. Entering the components in the order 3, 1, 2 gives the same key and the same KCV <code>46A2A4</code>.</p>
<p>The combined key has odd parity on every byte. That is not luck: XOR of three odd-parity bytes always has odd parity (the parity bits add up to an odd number).</p>
<h3 id="the-two-component-case-parity-breaks">The two-component case: parity breaks</h3>
<p>Combine only components 1 and 2 and you get <code>1D7B3A7B9A398200 FFDDBB9977553311</code>. Every byte now has <strong>even</strong> parity, because XOR of two odd-parity bytes is always even. An HSM that checks parity on the combined key will reject it, or adjust it to <code>1C7A3B7A9B388301 FEDCBA9876543210</code>.</p>
<p>The KCV is <code>69571C</code> either way, because DES ignores the parity bits. So with two components:</p>
<ul>
<li>Expect the HSM to adjust parity after combining (most do this automatically)</li>
<li>Do not be alarmed that the printed key differs in the last bit of each byte</li>
<li>Compare KCVs, not hex, to decide whether two systems hold the same key</li>
</ul>
<h3 id="one-mistyped-digit">One mistyped digit</h3>
<p>Suppose the second custodian enters <code>1E587F...</code> instead of <code>1C587F...</code> (one bit different in the first byte, which also leaves that byte with even parity, so many HSMs flag it at entry). The component KCV becomes <code>6DDFC8</code> instead of <code>A2C564</code>, and the combined KCV becomes <code>874157</code> instead of <code>46A2A4</code>.</p>
<p>This is why each component's KCV is checked at entry. A component KCV mismatch tells you <strong>which</strong> custodian to redo; a combined KCV mismatch alone only tells you something is wrong.</p>
<h2 id="verification-kcv-as-the-handshake">Verification: KCV as the handshake</h2>
<ol>
<li>Each custodian enters a component; the HSM displays that component's KCV and the custodian compares it with the form.</li>
<li>The HSM combines the components and displays the key's KCV.</li>
<li>The KCV is compared with the value the originating party sent separately.</li>
<li>If anything mismatches, stop. Do not proceed to PIN or MAC tests until key loading is fixed.</li>
</ol>
<p>Confirm the KCV definition with the other side. Some systems show four or six hex digits, and AES keys may use an encrypt-zeros or CMAC-based KCV. The leading digits of a TDES KCV are the same whatever the length shown.</p>
<h2 id="key-ceremony-outline">Key ceremony outline</h2>
<ol>
<li><strong>Preparation</strong>: confirm identities and roles, inspect tamper-evident envelopes, check the HSM is in the right state.</li>
<li><strong>Entry</strong>: custodians enter components one at a time, each out of sight of the others.</li>
<li><strong>Combine</strong>: the HSM forms the key and stores it encrypted under its master key.</li>
<li><strong>Verify</strong>: KCV comparison against the expected value; sign the log.</li>
<li><strong>Cleanup</strong>: reseal or destroy component material according to policy; lock the audit record.</li>
</ol>
<p>For engineering tests, mirror steps 2 to 4 with synthetic components. The ISO8583Studio HSM Simulator supports generating components (GC) and forming a key from components (FK) in the same way.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Two-component keys without parity adjustment.</strong> The combined key is even-parity by construction.</li>
<li><strong>Comparing hex instead of KCVs.</strong> Parity adjustment changes the hex but not the key.</li>
<li><strong>Wrong component length.</strong> A 16-hex-digit component combined with a 32-digit one is an error, not a shorter key.</li>
<li><strong>Skipping component KCV checks</strong> and only checking the final KCV, which makes a bad entry hard to locate.</li>
<li><strong>Treating KCVs as secret or as proof of security.</strong> A KCV identifies a key; it is safe to share, and three bytes cannot reveal the key.</li>
<li><strong>Photographing or messaging components.</strong> Chat apps are not key vaults.</li>
</ul>
<h2 id="rehearsal-scripts">Rehearsal scripts</h2>
<p>Before a live ceremony, run a tabletop with synthetic components: time each step, assign loader, verifier and witness roles, and write the expected KCVs in the script. Afterwards, update the runbook with the real timings and the mistakes people made. This cuts &quot;was component B entered twice?&quot; incidents that burn whole maintenance windows.</p>
<h2 id="faq">FAQ</h2>
<h3 id="does-the-order-of-components-matter">Does the order of components matter?</h3>
<p>Not for plain XOR. C1 \u2295 C2 \u2295 C3 equals C3 \u2295 C1 \u2295 C2. Some ceremonies still fix the order in the runbook so the log reads consistently.</p>
<h3 id="why-does-my-two-component-key-fail-the-hsm-s-parity-check">Why does my two-component key fail the HSM's parity check?</h3>
<p>XOR of two odd-parity values is even-parity on every byte. Let the HSM adjust parity, or adjust it yourself with the DEA Keys tool; the KCV stays the same.</p>
<h3 id="can-someone-recover-the-key-from-the-kcv">Can someone recover the key from the KCV?</h3>
<p>No. The KCV is the first three bytes of an encryption of zeros. It identifies the key but does not reveal it, which is why it is printed on forms and sent by email.</p>
<h3 id="how-many-components-should-i-use">How many components should I use?</h3>
<p>Two is the minimum for split knowledge; three is common for ZMKs and BDKs, and an odd number of odd-parity components keeps the combined key odd-parity. Follow your network and PCI PIN requirements.</p>
<h2 id="conclusion">Conclusion</h2>
<p>Keyshare keeps powerful secrets out of any one pair of hands while still allowing exact verification through KCVs. Check each component, check the combined key, and adjust parity when the component count is even. <strong>Get ISO8583Studio</strong> at <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/keyshare-generator">Keyshare Generator</a> in your browser, and rehearse the worked example before your next ceremony.</p>
`;var o=[{id:`why-split-knowledge-exists`,text:`Why split knowledge exists`},{id:`xor-combination`,text:`XOR combination`},{id:`worked-example-a-three-component-double-length-key`,text:`Worked example: a three-component double-length key`},{id:`verification-kcv-as-the-handshake`,text:`Verification: KCV as the handshake`},{id:`key-ceremony-outline`,text:`Key ceremony outline`},{id:`common-mistakes`,text:`Common mistakes`},{id:`rehearsal-scripts`,text:`Rehearsal scripts`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var n=[{id:`keyshare-generator`,label:`Keyshare Generator`,blurb:`Split a key into XOR components for a key ceremony, or combine components back into the key, each with its KCV.`,href:`/tools/app/keyshare-generator`},{id:`dea-keys`,label:`DEA Keys`,blurb:`Generate DEA keys, fix odd parity, flag weak keys and compute key check values.`,href:`/tools/app/dea-keys`}];export{e as html,t as tail,o as toc,n as tools};