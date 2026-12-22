var e=`<p>Futurex HSMs are common in organizations that want centralized cryptographic processing with strong policy controls: key ceremonies, dual control, audited operations and integration with payment platforms. Yet &quot;we have an HSM&quot; does not guarantee smooth interoperability. Two teams can both be right while using different <strong>key formats</strong>, <strong>wrapping keys</strong> or <strong>KCV conventions</strong>.</p>
<p>This guide covers what testers and integrators should pin down before they chase a cryptic key error: the format of keys on the wire, the hierarchy from master key to working keys, and the import and export checks that prove a key arrived intact. It includes a fully computed KEK-and-working-key example using vendor-neutral TDES and KCV arithmetic. <strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux with key calculators for Futurex, Thales, Atalla and SafeNet, plus browser versions of the <a href="/tools/app/keyshare-generator">Keyshare Generator</a>, <a href="/tools/app/dea-keys">DEA Keys</a> and <a href="/tools/app/tr31-key-blocks">TR-31 Key Blocks</a> tools.</p>
<p>A note on scope: Futurex's command formats and internal key storage are documented in Futurex's own manuals, which are generally available only to customers. The worked example below uses only standard TDES operations and the standard KCV definition, which every HSM shares. The desktop Futurex calculator is a <strong>reference implementation</strong> (TDES-ECB under the master file key combined with a key modifier); verify its output against your Futurex documentation before you rely on it for anything beyond learning.</p>
<h2 id="key-formats-what-the-same-key-looks-like">Key formats: what &quot;the same key&quot; looks like</h2>
<p>Keys rarely travel as raw bytes. They appear as:</p>
<ul>
<li><strong>Components</strong> in clear for ceremonies, under strict dual control</li>
<li><strong>Cryptograms</strong> encrypted under a KEK (ZMK, TMK or a transport key), with a KCV</li>
<li><strong>TR-31 / X9.143 key blocks</strong> that bind usage, algorithm and exportability to the key</li>
<li><strong>Vendor-specific</strong> forms, encrypted under the HSM's master key, that only that HSM family can use</li>
</ul>
<div class="table-wrapper"><table><thead>
<tr>
<th>Question</th>
<th>Why it matters</th>
</tr>
</thead>
<tbody>
<tr>
<td>Clear, wrapped or key block?</td>
<td>Decides whether you can check it offline</td>
</tr>
<tr>
<td>Which KEK?</td>
<td>The wrong KEK still &quot;decrypts&quot;, to the wrong key</td>
</tr>
<tr>
<td>Which algorithm and length?</td>
<td>AES vs TDES, double vs triple length</td>
</tr>
<tr>
<td>Which KCV method and length?</td>
<td>Three bytes, two bytes, encrypt-zeros or CMAC</td>
</tr>
</tbody>
</table></div>`;var t=`<h2 id="hierarchy-from-master-key-to-working-keys">Hierarchy: from master key to working keys</h2>
<p>Like other payment HSMs, a Futurex device holds a master key internally (Futurex calls it the MFK) and stores every other key encrypted under it. Above that sit:</p>
<ol>
<li><strong>Key-encrypting keys</strong> shared with partners or terminals (ZMK, TMK, KEK), loaded from components</li>
<li><strong>Working keys</strong> (PIN, MAC, data keys), exchanged under a KEK</li>
<li><strong>Derived keys</strong> where a protocol derives per-transaction or per-session keys, such as DUKPT from a BDK or EMV session keys from an issuer master key</li>
</ol>
<p>For testing, list each key, its parent and the rule that links them, and record a KCV for every hop.</p>
<h2 id="worked-example-kek-from-components-working-key-under-kek">Worked example: KEK from components, working key under KEK</h2>
<p>All values below were computed with pycryptodome. Components are test values with odd parity; KCV = TDES encryption of eight zero bytes, first three bytes.</p>
<p><strong>Step 1: form the KEK from two components.</strong></p>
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
<td><code>2C4F6E8A3B5D7F91 A1C2E5F70B2C4F61</code></td>
<td><code>AB0206</code></td>
</tr>
<tr>
<td>Component 2</td>
<td><code>7A5B3D1C9E8F2A4A 6D7C8F9EA1B0C2D3</code></td>
<td><code>5D2376</code></td>
</tr>
<tr>
<td>XOR</td>
<td><code>56145396A5D255DB CCBE6A69AA9C8DB2</code></td>
<td></td>
</tr>
<tr>
<td>KEK after parity adjustment</td>
<td><code>57155297A4D354DA CDBF6B68AB9D8CB3</code></td>
<td><code>A3562C</code></td>
</tr>
</tbody>
</table></div><p>The XOR of two odd-parity components has even parity in every byte, so the HSM adjusts it. The KCV is the same before and after adjustment. The full eight-byte check value is <code>A3562CE40537B7D8</code>; systems that print two bytes show <code>A356</code>, systems that print three show <code>A3562C</code>.</p>
<p><strong>Step 2: wrap a working key under the KEK.</strong></p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>Working key (clear, test value)</td>
<td><code>5E4C3D2A1A081926 3745546273809BAB</code></td>
</tr>
<tr>
<td>Working key KCV</td>
<td><code>1E810F</code></td>
</tr>
<tr>
<td>Encrypted under KEK (TDES-ECB per half)</td>
<td><code>1F40472447D44E61 C0B0F75480346873</code></td>
</tr>
</tbody>
</table></div><p>The sending system transmits the cryptogram and the KCV <code>1E810F</code>. The receiving HSM decrypts under its copy of the KEK, checks parity, computes the KCV and compares.</p>
<p><strong>Step 3: what a mistake looks like.</strong> If the receiver loaded the KEK with its halves swapped (<code>CDBF6B68AB9D8CB3 57155297A4D354DA</code>), the KEK KCV is <code>C3226E</code> instead of <code>A3562C</code>. Decrypting the cryptogram gives <code>B4E059446CC595FD 94A8BFA8D38F207C</code>, with KCV <code>3B2ADB</code> and bad parity. The KEK KCV check at load time catches this before any working key is imported.</p>
<h3 id="aes-keys-two-kcv-methods">AES keys: two KCV methods</h3>
<p>If your Futurex estate uses AES KEKs, agree the KCV method first. For the AES-128 key <code>2B7E151628AED2A6ABF7158809CF4F3C</code> (the NIST SP 800-38B example key), the encrypt-zeros KCV is <code>7DF76B</code> and the AES-CMAC-of-zeros KCV is <code>7AD386C376</code>. Both are correct; they are different conventions.</p>
<h2 id="import-paths-why-imports-fail">Import paths: why imports fail</h2>
<p>Imports fail for ordinary reasons far more often than for exotic cryptographic ones:</p>
<ul>
<li>Wrong KEK, or right KEK with halves swapped</li>
<li>Wrong key usage or mode of use in a TR-31 header (a MAC key presented as a PIN key)</li>
<li>Truncated or line-wrapped hex in email or ticket transports</li>
<li>KCV compared with a different method or length</li>
</ul>
<p>Store imported cryptograms as files with checksums and diff them before and after any tool touches them.</p>
<h2 id="export-paths">Export paths</h2>
<p>Every export should answer: who authorized it, which KEK wrapped it, and did the destination log the KCV on receipt? In testing, run export-import round trips with test KEKs that never touch production partitions.</p>
<h2 id="tr-31-at-the-boundary">TR-31 at the boundary</h2>
<p>Even when an HSM stores keys in its own format internally, partners increasingly ask for <strong>TR-31 (ANSI X9.143)</strong> key blocks at the boundary. The header states the version, key usage, algorithm, mode of use and exportability, and a MAC binds the header to the key. &quot;Native inside, TR-31 at the edge&quot; is a common pattern; the TR-31 tool decodes the header and unwraps the key under a KBPK so you can check both sides.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Comparing hex instead of KCVs</strong> after parity adjustment.</li>
<li><strong>Mixing KCV lengths and methods</strong>: <code>A356</code> and <code>A3562C</code> are the same key; <code>7DF76B</code> and <code>7AD386</code> are the same AES key under different methods.</li>
<li><strong>Swapped key halves</strong> when typing double-length keys from a form.</li>
<li><strong>Assuming one vendor's master-key format works on another.</strong> Cryptograms under a Futurex MFK are not portable to a Thales or Atalla device; move keys under a shared KEK or in TR-31.</li>
<li><strong>Trusting a reference calculator as vendor output.</strong> Confirm against the HSM itself or the vendor's documentation.</li>
</ul>
<h2 id="practical-test-matrix">Practical test matrix</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Step</th>
<th>Action</th>
<th>Pass criterion</th>
</tr>
</thead>
<tbody>
<tr>
<td>1</td>
<td>Load test KEK from components</td>
<td>KEK KCV matches the expected value</td>
</tr>
<tr>
<td>2</td>
<td>Import working key under KEK</td>
<td>Working key KCV matches the sender's</td>
</tr>
<tr>
<td>3</td>
<td>Encrypt a sample PIN block or compute a MAC</td>
<td>Peer verifies it</td>
</tr>
<tr>
<td>4</td>
<td>Import with a deliberately wrong KEK</td>
<td>HSM rejects (parity or KCV)</td>
</tr>
</tbody>
</table></div><h2 id="faq">FAQ</h2>
<h3 id="can-iso8583studio-decrypt-keys-from-my-futurex-hsm">Can ISO8583Studio decrypt keys from my Futurex HSM?</h3>
<p>No. Keys stored under a production master key can only be used inside that HSM. The calculators work with test keys, components and keys wrapped under KEKs you know.</p>
<h3 id="why-do-my-kcvs-have-different-lengths-on-different-systems">Why do my KCVs have different lengths on different systems?</h3>
<p>They are the same value truncated differently. TDES KCVs are the leading bytes of the encryption of zeros; some systems show two bytes, most show three.</p>
<h3 id="is-the-futurex-calculator-in-iso8583studio-an-exact-futurex-implementation">Is the Futurex calculator in ISO8583Studio an exact Futurex implementation?</h3>
<p>It is a reference implementation built from general principles and is labelled as such in the app. Use it to understand and rehearse; confirm exact formats against Futurex's documentation or your HSM.</p>
<h3 id="should-i-exchange-keys-with-partners-in-tr-31">Should I exchange keys with partners in TR-31?</h3>
<p>Where both sides support it, yes. TR-31 binds the key's usage to the key, which prevents a key being imported as the wrong type.</p>
<h2 id="conclusion">Conclusion</h2>
<p>Futurex integrations succeed when formats, hierarchy and import/export checks are explicit and test-backed, and when every hop has a KCV. <strong>Get ISO8583Studio</strong> at <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/keyshare-generator">Keyshare Generator</a> in your browser, to rehearse the component and KCV steps above.</p>
`;var o=[{id:`key-formats-what-the-same-key-looks-like`,text:`Key formats: what "the same key" looks like`},{id:`hierarchy-from-master-key-to-working-keys`,text:`Hierarchy: from master key to working keys`},{id:`worked-example-kek-from-components-working-key-under-kek`,text:`Worked example: KEK from components, working key under KEK`},{id:`import-paths-why-imports-fail`,text:`Import paths: why imports fail`},{id:`export-paths`,text:`Export paths`},{id:`tr-31-at-the-boundary`,text:`TR-31 at the boundary`},{id:`common-mistakes`,text:`Common mistakes`},{id:`practical-test-matrix`,text:`Practical test matrix`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var r=[{id:`keyshare-generator`,label:`Keyshare Generator`,blurb:`Split a key into XOR components for a key ceremony, or combine components back into the key, each with its KCV.`,href:`/tools/app/keyshare-generator`},{id:`dea-keys`,label:`DEA Keys`,blurb:`Generate DEA keys, fix odd parity, flag weak keys and compute key check values.`,href:`/tools/app/dea-keys`},{id:`tr31-key-blocks`,label:`TR-31 Key Blocks`,blurb:`Wrap and unwrap ANSI TR-31 key blocks under a KBPK: versions A to D, usage, algorithm, mode of use and exportability fields.`,href:`/tools/app/tr31-key-blocks`}];export{e as html,t as tail,o as toc,r as tools};