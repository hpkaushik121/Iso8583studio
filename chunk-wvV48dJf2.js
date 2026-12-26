var e=`<p>Nothing in payment cryptography hurts more than a <strong>correct algorithm</strong> with the <strong>wrong key type</strong> under the <strong>wrong LMK variant</strong>. HSMs enforce these distinctions because the <strong>key hierarchy</strong> is what keeps a compromise contained. <strong>ISO8583Studio</strong>, a free desktop app for <strong>Windows, macOS and Linux</strong>, includes an <strong>HSM Simulator</strong> that speaks a <strong>payShield 10K-style</strong> host command set, so you can rehearse key management before you touch production hardware. Its <a href="/tools/app/thales-keys">Thales Keys</a> and <a href="/tools/app/keyshare-generator">Keyshare Generator</a> calculators also run in the browser.</p>
<p>This guide explains LMKs and variants, the commands that create, import and export keys, and key types, then follows one ZMK and one ZPK through a full lab exchange with every value shown.</p>
<h2 id="lmk-the-root-of-trust-inside-the-hsm">LMK: the root of trust inside the HSM</h2>
<p>The <strong>Local Master Key (LMK)</strong> never leaves the HSM. Every other key the host stores, in its database or config files, is a cryptogram encrypted under the LMK. The host passes that cryptogram back with each command and the HSM decrypts it internally.</p>
<p>A variant LMK is a set of numbered <strong>pairs</strong> (00-01, 02-03, ... 38-39), each a double-length TDES key. The key type decides which pair and which <strong>variant</strong> encrypt the key. On a payShield, a ZMK is stored under pair 04-05, a ZPK under pair 06-07, and TPKs, TMKs and PVKs under pair 14-15. A variant is a byte XORed into the LMK before use, so the same pair yields different encryption keys for different types. Double- and triple-length keys get an extra scheme variant per 8-byte component, which is what the scheme tag <strong>U</strong> (double) or <strong>T</strong> (triple) in front of a cryptogram signals.</p>
<p>The result is a type system: a ZPK cryptogram decrypts to garbage if presented as a ZMK, so the HSM refuses to use a PIN key to export other keys.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Idea</th>
<th>Developer takeaway</th>
</tr>
</thead>
<tbody>
<tr>
<td>LMK pair</td>
<td>Chosen by key type; the wrong type means the wrong pair</td>
</tr>
<tr>
<td>Variant</td>
<td>Separates key types that share a pair</td>
</tr>
<tr>
<td>Scheme tag (U, T, X, S)</td>
<td>Tells the HSM how the cryptogram was formed</td>
</tr>
<tr>
<td>KCV</td>
<td>Short fingerprint, identical on every HSM for the same clear key</td>
</tr>
</tbody>
</table></div><p>payShield units also support <strong>key block LMKs</strong>, where each key travels in a block whose header states its usage and a MAC binds it. New deployments increasingly use key blocks; variant LMKs remain common in existing estates.</p>
`;var t=`<h2 id="commands-that-create-and-move-keys">Commands that create and move keys</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Command</th>
<th>Role</th>
</tr>
</thead>
<tbody>
<tr>
<td><a href="/reference/payshield-commands/gc">GC</a> (console)</td>
<td>Generate a key component for a ceremony</td>
</tr>
<tr>
<td><a href="/reference/payshield-commands/fk">FK</a> (console)</td>
<td>Form a key from components, return it under the LMK with its KCV</td>
</tr>
<tr>
<td><a href="/reference/payshield-commands/a0">A0</a></td>
<td>Generate a working key (ZPK, TPK, ZAK, BDK...) under the LMK, optionally also under a ZMK for export</td>
</tr>
<tr>
<td><a href="/reference/payshield-commands/a6">A6</a></td>
<td>Import a key received under a ZMK, return it under the LMK</td>
</tr>
<tr>
<td><a href="/reference/payshield-commands/a8">A8</a></td>
<td>Export a key from LMK encryption to encryption under a ZMK</td>
</tr>
<tr>
<td><a href="/reference/payshield-commands/bu">BU</a></td>
<td>Generate a key check value for a stored key</td>
</tr>
</tbody>
</table></div><p><strong>GK</strong> deserves a warning. As a host command, <a href="/reference/payshield-commands/gk">GK</a> exports a key under an RSA public key (remote key transport). At the console, GK generates <strong>LMK components</strong>. The two are unrelated, and mixing them up in logs is common. In the simulator, GK takes the console meaning and generates LMK components.</p>
<h2 id="worked-example-a-zmk-ceremony-and-a-zpk-import">Worked example: a ZMK ceremony and a ZPK import</h2>
<p>Clear test keys, KCVs and the ZMK-level encryption below are standard TDES and can be checked with any library. The LMK cryptograms are what ISO8583Studio's Thales Keys tool and HSM Simulator produce under the <strong>published payShield test LMK</strong> (pair 04-05 = <code>40404040404040405151515151515151</code>, pair 06-07 = <code>61616161616161617070707070707070</code>) using the variant method as the app implements it. We have not compared these cryptograms with a hardware payShield, so treat them as a reference for the app; the KCVs are vendor-independent.</p>
<p><strong>Step 1: form the ZMK from three components (GC, then FK).</strong> Each component has its own KCV; the combined key is their XOR.</p>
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
<td>ZMK (clear, never displayed by a real HSM)</td>
<td><code>61DA2A3ED023EC57 6B680D460D83F42C</code></td>
<td><code>46A2A4</code></td>
</tr>
<tr>
<td>ZMK under LMK 04-05, scheme U (app reference)</td>
<td><code>U00F80DB1CB82750F60F91D2632908B1C</code></td>
<td></td>
</tr>
</tbody>
</table></div><p>The custodians' only shared output is the KCV <code>46A2A4</code>, which they compare with the partner's value.</p>
<p><strong>Step 2: the partner sends a ZPK under the ZMK.</strong> Here the ZPK is wrapped with scheme <strong>X</strong> (ANSI X9.17: plain TDES-ECB of each half under the ZMK, no variant), so anyone with the clear ZMK can check it.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>ZPK (clear, partner side)</td>
<td><code>3D1F5E7A9B2C4C6E 8F01A2B3C4D5E6F7</code></td>
</tr>
<tr>
<td>ZPK KCV</td>
<td><code>A18405</code></td>
</tr>
<tr>
<td>ZPK under ZMK, scheme X</td>
<td><code>X15C61F0B6DA0716E0063AD97F2B3A7F4</code></td>
</tr>
</tbody>
</table></div><p><strong>Step 3: import with A6.</strong> The host sends the key type (<code>001</code>, ZPK), the ZMK cryptogram from step 1 and the ZPK cryptogram from step 2. The HSM decrypts the ZPK under the ZMK, checks parity, re-encrypts it under LMK pair 06-07 and returns it with the KCV:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>ZPK under LMK 06-07, scheme U (app reference)</td>
<td><code>U87000E530F7601D809A1459F45DF0109</code></td>
</tr>
<tr>
<td>KCV returned</td>
<td><code>A18405</code></td>
</tr>
</tbody>
</table></div><p>The host compares <code>A18405</code> with the KCV the partner sent in the key exchange message, then stores the <code>U...</code> cryptogram in its key database. Exporting the same ZPK back out with A8 under the same ZMK and scheme X returns <code>15C61F0B...A7F4</code> again.</p>
<p>Try it yourself: in the Thales Keys tool, pick LMK pair 06-07, variant 0, scheme U and encrypt the clear ZPK; the Key Lookup tab confirms the KCV and odd parity.</p>
<h2 id="import-and-export-where-tr-31-fits">Import and export: where TR-31 fits</h2>
<p>Modern integrations increasingly move keys in <strong>TR-31 (X9.143) key blocks</strong> that carry usage, algorithm and exportability, protected by a MAC under the KBPK. The workflow is the same as above, translate the partner's artifact and import it, but the HSM can now refuse a block whose header says MAC key when you asked for a PIN key.</p>
<p>Import pitfalls:</p>
<ul>
<li><strong>Wrong wrapping key</strong>: ZMK vs ZPK confusion, or the right ZMK with halves swapped</li>
<li><strong>Wrong scheme tag</strong>: a U cryptogram (variant) presented as X (plain X9.17) or the reverse</li>
<li><strong>Wrong key type code</strong>: importing a ZAK as <code>001</code></li>
</ul>
<p>Always compare the KCV after import, every time.</p>
<h2 id="key-types-speak-the-same-language-as-your-network">Key types: speak the same language as your network</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Concept</th>
<th>Typical role</th>
<th>Variant LMK pair (payShield)</th>
</tr>
</thead>
<tbody>
<tr>
<td>ZMK</td>
<td>Wraps keys exchanged between zones</td>
<td>04-05</td>
</tr>
<tr>
<td>ZPK</td>
<td>PIN encryption between zones</td>
<td>06-07</td>
</tr>
<tr>
<td>TMK / TPK / PVK</td>
<td>Terminal master, terminal PIN, PIN verification</td>
<td>14-15</td>
</tr>
<tr>
<td>BDK</td>
<td>DUKPT base derivation key</td>
<td>Per HSM settings</td>
</tr>
</tbody>
</table></div><p>Map each key in your integration spec to the HSM's type code; do not infer it from the name.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Treating GK as key generation.</strong> Host GK is RSA key transport; console GK makes LMK components; working keys come from A0.</li>
<li><strong>Comparing cryptograms across HSMs.</strong> Two HSMs with different LMKs produce different cryptograms for the same key. Compare KCVs.</li>
<li><strong>Scheme tag dropped.</strong> Stripping the <code>U</code> or <code>X</code> prefix when copying a key changes how the HSM interprets it.</li>
<li><strong>Wrong LMK pair because the key type code is wrong.</strong> The HSM decrypts happily and you get a different key.</li>
<li><strong>Variant mismatch between partners.</strong> One side wraps with a ZMK variant (U), the other expects plain X9.17 (X).</li>
<li><strong>Production LMKs in labs.</strong> Use the test LMK or a dedicated test LMK in simulators; never copy production material.</li>
</ul>
<h2 id="operational-practices-even-in-dev">Operational practices, even in dev</h2>
<ul>
<li><strong>Dual control</strong> for production imports; single-user operation only in isolated labs with synthetic keys.</li>
<li><strong>Key register</strong>: label, type, KCV, source (generated or imported), owner and retirement date. Never the clear key.</li>
<li><strong>Namespacing</strong>: prefix labels with team and environment (<code>teamA_dev_zpk_01</code>) when labs are shared.</li>
<li><strong>Ask partners for</strong> algorithm, usage, KCV, wrapping key identity and rotation window with every key they send.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="what-is-the-payshield-test-lmk">What is the payShield test LMK?</h3>
<p>A fixed, published LMK set that payShield units can load for testing. Pair 00-01 is <code>01010101010101017902CD1FD36EF8BA</code>. Because it is public, keys under it are not secret; it exists so labs can reproduce cryptograms.</p>
<h3 id="why-does-the-same-key-have-different-cryptograms-on-two-hsms">Why does the same key have different cryptograms on two HSMs?</h3>
<p>Each HSM encrypts it under its own LMK. Only the KCV is comparable across devices.</p>
<h3 id="which-command-imports-a-key-a-partner-sent-me">Which command imports a key a partner sent me?</h3>
<p>A6, with the key type, the ZMK cryptogram and the received key. It returns the key under your LMK and its KCV. A8 does the opposite.</p>
<h3 id="does-the-simulator-replace-a-real-hsm-for-certification">Does the simulator replace a real HSM for certification?</h3>
<p>No. It is a development and debugging rig for rehearsing commands and flows. Certification and production use need real, certified hardware.</p>
<h2 id="conclusion">Conclusion</h2>
<p>The LMK hierarchy, key types and import/export commands are the spine of payment HSM work. Rehearse them in software with the published test LMK, check every KCV, and your first session on hardware becomes confirmation rather than discovery. <strong>Download ISO8583Studio</strong> free at <a href="https://iso8583.studio">iso8583.studio</a> and open the <a href="/simulator/hsm">HSM Simulator</a>.</p>
`;var n=[{id:`lmk-the-root-of-trust-inside-the-hsm`,text:`LMK: the root of trust inside the HSM`},{id:`commands-that-create-and-move-keys`,text:`Commands that create and move keys`},{id:`worked-example-a-zmk-ceremony-and-a-zpk-import`,text:`Worked example: a ZMK ceremony and a ZPK import`},{id:`import-and-export-where-tr-31-fits`,text:`Import and export: where TR-31 fits`},{id:`key-types-speak-the-same-language-as-your-network`,text:`Key types: speak the same language as your network`},{id:`common-mistakes`,text:`Common mistakes`},{id:`operational-practices-even-in-dev`,text:`Operational practices, even in dev`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var r=[{id:`/simulator/hsm`,label:`HSM Simulator`,blurb:`A Thales payShield 10K emulator: send host commands over TCP and read the decoded request and response.`,href:`/simulator/hsm`},{id:`thales-keys`,label:`Thales Keys`,blurb:`Thales payShield key handling: encrypt and decrypt keys under LMK variants, derive types such as ZMK, ZPK and TMK, and check KCVs.`,href:`/tools/app/thales-keys`},{id:`keyshare-generator`,label:`Keyshare Generator`,blurb:`Split a key into XOR components for a key ceremony, or combine components back into the key, each with its KCV.`,href:`/tools/app/keyshare-generator`}];export{e as html,t as tail,n as toc,r as tools};