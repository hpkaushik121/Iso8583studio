var t=`<p><strong>DUKPT</strong>, Derived Unique Key Per Transaction, gives every transaction from a terminal its own key. The terminal is loaded once with an initial key; after that it and the host each work out the key for transaction <em>n</em> from a counter the terminal sends in the clear, the <strong>Key Serial Number (KSN)</strong>. No key is ever transmitted, and a key recovered from one transaction opens no other.</p>
<p>This article derives the keys with the published test vectors of ANSI X9.24, first for the original TDES scheme and then for AES DUKPT, so each value can be recomputed and compared.</p>
<h2 id="the-three-objects">The three objects</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Object</th>
<th>Held by</th>
<th>What it is</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>BDK</strong>, base derivation key</td>
<td>The acquirer's HSM only</td>
<td>One key for a whole population of terminals</td>
</tr>
<tr>
<td><strong>Initial key</strong> (IPEK in the TDES scheme)</td>
<td>Injected into one terminal</td>
<td>Derived from the BDK and that terminal's identity; the terminal discards it after deriving its first set of future keys</td>
</tr>
<tr>
<td><strong>KSN</strong>, key serial number</td>
<td>Sent with every transaction, in the clear</td>
<td>The terminal's identity plus a transaction counter</td>
</tr>
</tbody>
</table></div><p>The host never stores per-terminal keys. Given a KSN and the BDK it recomputes the initial key and then the transaction key on the spot.</p>
`;var e=`<h2 id="tdes-dukpt-ansi-x9-24-1">TDES DUKPT (ANSI X9.24-1)</h2>
<h3 id="the-ksn">The KSN</h3>
<p>The KSN is 10 bytes. The rightmost 21 bits are the transaction counter and the 59 bits before them identify the key set and the device.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>FFFF9876543210E00001
\u2514\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u252C\u2500\u2500\u2500\u2500\u2500\u2500\u2518\u2514\u2500\u252C\u2500\u2518
 key set and     21-bit counter (here: 1)
 device ID
</code></pre></figure>
<p>The boundary falls inside a byte: in <code>E0 00 01</code>, the top three bits of <code>E0</code> belong to the device ID and the remaining 21 bits are the counter. The KSN with the counter cleared, <code>FFFF9876543210E00000</code>, is the <strong>initial KSN</strong>.</p>
<h3 id="step-1-bdk-to-ipek">Step 1: BDK to IPEK</h3>
<p>Take the leftmost eight bytes of the initial KSN and encrypt them twice with TDES: once under the BDK, once under the BDK XORed with a fixed mask.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>BDK                 0123456789ABCDEF FEDCBA9876543210
Mask                C0C0C0C000000000 C0C0C0C000000000
BDK \u2295 mask          C1E385A789ABCDEF 3E1C7A5876543210
KSN (8 bytes)       FFFF9876543210E0

Left  = TDES(BDK,        KSN)  = 6AC292FAA1315B4D
Right = TDES(BDK \u2295 mask, KSN)  = 858AB3A3D7D5933A

IPEK                6AC292FAA1315B4D 858AB3A3D7D5933A
</code></pre></figure>
<p>This is the key injected into the terminal. The BDK stays in the HSM.</p>
<h3 id="step-2-ipek-to-the-transaction-key">Step 2: IPEK to the transaction key</h3>
<p>The transaction key is reached from the IPEK by one derivation step for every one bit in the counter, taken from the most significant bit down. Each step mixes the current key with the KSN as it stands with the bits processed so far, using single DES and the same <code>C0C0C0C0\u2026</code> mask (the standard calls this the non-reversible key generation process). Counter <code>1</code> has one bit set, so it is one step from the IPEK; counter <code>3</code> has two.</p>
<p>The results for the first three transactions of the X9.24-1 test terminal:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>KSN</th>
<th>Counter</th>
<th>Transaction key</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>FFFF9876543210E00001</code></td>
<td>1</td>
<td><code>042666B49184CFA3 68DE9628D0397BC9</code></td>
</tr>
<tr>
<td><code>FFFF9876543210E00002</code></td>
<td>2</td>
<td><code>C46551CEF9FD24B0 AA9AD834130D3BC7</code></td>
</tr>
<tr>
<td><code>FFFF9876543210E00003</code></td>
<td>3</td>
<td><code>0DF3D9422ACA56E5 47676D07AD6BADFA</code></td>
</tr>
</tbody>
</table></div><p>The terminal does not repeat this from the IPEK each time. At injection it computes 21 <strong>future keys</strong>, one per counter bit, and erases the IPEK. Each transaction takes a key from that set, derives any new future keys it will need, and erases the one it used. The steps are one-way, so a terminal opened after transaction 3 holds nothing that recomputes the key for transaction 1 or 2. The host holds the BDK and simply recomputes from the top.</p>
<p>A counter may have at most ten one bits, which keeps the derivation to ten steps and leaves 1,048,575 usable counter values, the &quot;one million transactions&quot; a TDES DUKPT terminal is good for before it needs a new initial key.</p>
<h3 id="step-3-the-transaction-key-to-a-working-key">Step 3: the transaction key to a working key</h3>
<p>The transaction key is not used directly. Each purpose gets a variant, made by XORing a mask into the key:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Purpose</th>
<th>Mask, applied to both halves</th>
<th>Key for KSN \u2026E00001</th>
</tr>
</thead>
<tbody>
<tr>
<td>PIN encryption</td>
<td><code>00000000000000FF</code></td>
<td><code>042666B49184CF5C 68DE9628D0397B36</code></td>
</tr>
<tr>
<td>MAC, request</td>
<td><code>000000000000FF00</code></td>
<td><code>042666B4918430A3 68DE9628D03984C9</code></td>
</tr>
</tbody>
</table></div><p>Only one byte of each half changes: <code>A3 \u2295 FF = 5C</code> and <code>C9 \u2295 FF = 36</code> for the PIN key. The data encryption key uses a third mask and is then encrypted under itself, an extra step the PIN and MAC keys do not have.</p>
<h3 id="step-4-encrypt-the-pin-block">Step 4: encrypt the PIN block</h3>
<p>The test vectors use PIN <code>1234</code> and PAN <code>4012345678909</code>, which give the ISO format 0 block <code>041274EDCBA9876F</code>:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>KSN</th>
<th>PIN key</th>
<th>Encrypted PIN block</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>FFFF9876543210E00001</code></td>
<td><code>042666B49184CF5C 68DE9628D0397B36</code></td>
<td><code>1B9C1845EB993A7A</code></td>
</tr>
<tr>
<td><code>FFFF9876543210E00002</code></td>
<td><code>C46551CEF9FD244F AA9AD834130D3B38</code></td>
<td><code>10A01C8D02C69107</code></td>
</tr>
<tr>
<td><code>FFFF9876543210E00003</code></td>
<td><code>0DF3D9422ACA561A 47676D07AD6BAD05</code></td>
<td><code>18DC07B94797B466</code></td>
</tr>
</tbody>
</table></div><p>The same PIN and PAN produce three unrelated ciphertexts. In an ISO 8583 message the encrypted block goes in Field 52 and the KSN in Field 53 or a private field, depending on the network. Enter the BDK and a KSN in the <a href="/tools/app/dukpt-iso-9797">TDES DUKPT calculator</a> to get the IPEK, the transaction key and the variants shown here.</p>
<h2 id="aes-dukpt-ansi-x9-24-3">AES DUKPT (ANSI X9.24-3)</h2>
<p>AES DUKPT keeps the idea and changes almost every detail.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th></th>
<th>TDES DUKPT</th>
<th>AES DUKPT</th>
</tr>
</thead>
<tbody>
<tr>
<td>KSN</td>
<td>10 bytes, 21-bit counter</td>
<td>12 bytes, 32-bit counter</td>
</tr>
<tr>
<td>Initial key</td>
<td>Two TDES encryptions of the KSN</td>
<td>One AES encryption of a structured derivation block</td>
</tr>
<tr>
<td>Working keys</td>
<td>XOR masks on the transaction key</td>
<td>A separate derivation for each usage</td>
</tr>
<tr>
<td>Key sizes</td>
<td>Double-length TDES</td>
<td>AES-128, 192 or 256 (and TDES working keys for migration)</td>
</tr>
<tr>
<td>PIN block</td>
<td>ISO format 0 or 3</td>
<td>ISO format 4</td>
</tr>
</tbody>
</table></div><h3 id="the-ksn-2">The KSN</h3>
<figure class="code-block"><figcaption>text</figcaption><pre><code>123456789012345600000001
\u2514\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u252C\u2500\u2500\u2500\u2500\u2500\u2500\u2518\u2514\u2500\u2500\u2500\u252C\u2500\u2500\u2518
 initial key ID   32-bit counter
 (8 bytes)
</code></pre></figure>
<p>The initial key ID is a 4-byte BDK ID followed by a 4-byte derivation ID for the device. The counter has a byte boundary of its own, which removes the bit-level masking of the TDES KSN.</p>
<h3 id="the-derivation-block">The derivation block</h3>
<p>Every AES DUKPT key is the AES encryption of a 16-byte block that states what is being derived:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Bytes</th>
<th>Initial key</th>
<th>PIN key, counter 1</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>0</td>
<td><code>01</code></td>
<td><code>01</code></td>
<td>Version</td>
</tr>
<tr>
<td>1</td>
<td><code>01</code></td>
<td><code>01</code></td>
<td>Block counter (keys longer than 128 bits need a second block)</td>
</tr>
<tr>
<td>2 to 3</td>
<td><code>8001</code></td>
<td><code>1000</code></td>
<td>Key usage: <code>8001</code> initial key, <code>8000</code> intermediate derivation key, <code>1000</code> PIN encryption</td>
</tr>
<tr>
<td>4 to 5</td>
<td><code>0002</code></td>
<td><code>0002</code></td>
<td>Algorithm of the derived key: AES-128</td>
</tr>
<tr>
<td>6 to 7</td>
<td><code>0080</code></td>
<td><code>0080</code></td>
<td>Length of the derived key in bits</td>
</tr>
<tr>
<td>8 to 15</td>
<td><code>1234567890123456</code></td>
<td><code>9012345600000001</code></td>
<td>The initial key ID; or its last four bytes followed by the counter</td>
</tr>
</tbody>
</table></div><h3 id="the-keys">The keys</h3>
<p>With the X9.24-3 test BDK for AES-128:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>BDK                    FEDCBA9876543210F1F1F1F1F1F1F1F1
Derivation block       01018001000200801234567890123456
Initial key            1273671EA26AC29AFA4D1084127652A1     = AES(BDK, block)

KSN                    123456789012345600000001
Derivation block       01018000000200809012345600000001
Derivation key         4F21B565BAD9835E112B6465635EAE44     = AES(initial key, block)

Derivation block       01011000000200809012345600000001
PIN encryption key     AF8CB133A78F8DC2D1359F18527593FB     = AES(derivation key, block)
</code></pre></figure>
<p>As in the TDES scheme, the key for a given counter is reached by one step per one bit in the counter; counter <code>1</code> is a single step from the initial key. The difference is the last line: the PIN key is not a variant of the derivation key but a fresh derivation with usage <code>1000</code>. MAC and data encryption keys come from the same derivation key with their own usage codes, so knowing one working key says nothing about the others.</p>
<p>The <a href="/tools/app/dukpt-aes">AES DUKPT calculator</a> takes the BDK and the 12-byte KSN and shows the initial key and each working key.</p>
<h2 id="what-goes-wrong">What goes wrong</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Symptom</th>
<th>Cause</th>
<th>How to confirm</th>
</tr>
</thead>
<tbody>
<tr>
<td>Every transaction from one terminal fails</td>
<td>Wrong BDK for that key set, or the terminal was injected with an initial key from a different KSN</td>
<td>Derive the IPEK from the BDK and the initial KSN and compare its KCV with the injection record</td>
</tr>
<tr>
<td>The first transaction works, later ones fail</td>
<td>The host derives from a KSN it has modified: counter stripped, or the KSN truncated to 8 bytes</td>
<td>Log the KSN exactly as received and derive from that</td>
</tr>
<tr>
<td>Works for some terminals, fails for others</td>
<td>KSN padded differently: a short KSN must be left-padded with <code>F</code> to 10 bytes in the TDES scheme</td>
<td>Compare the KSN length on the wire with the length used in derivation</td>
</tr>
<tr>
<td>PIN decrypts, MAC fails (or the reverse)</td>
<td>The wrong variant was applied, or the request variant was used on a response</td>
<td>Recompute both variants from the same transaction key</td>
</tr>
<tr>
<td>Nothing works after a migration</td>
<td>A 10-byte KSN was fed to AES derivation or a 12-byte one to TDES</td>
<td>The KSN length says which scheme the terminal uses</td>
</tr>
</tbody>
</table></div><p>When a transaction fails, the KSN and the encrypted block from the message are enough to reproduce it: derive the key for that KSN from the test BDK, decrypt, and look at the clear PIN block. A first byte of <code>04</code> to <code>0C</code> means the key was right and the problem is further on.</p>
<h2 id="conclusion">Conclusion</h2>
<p>DUKPT replaces key distribution with key derivation. The BDK and the KSN determine everything: the initial key, the key for each counter value, and the working key for each purpose. The TDES scheme does it with DES steps and XOR variants over a 10-byte KSN; the AES scheme does it with one structured AES derivation per key over a 12-byte KSN. Keep the X9.24 vectors above as fixtures, and when a derivation disagrees with the terminal, compare the KSN byte for byte before suspecting the keys.</p>
`;var n=[{id:`the-three-objects`,text:`The three objects`},{id:`tdes-dukpt-ansi-x9-24-1`,text:`TDES DUKPT (ANSI X9.24-1)`},{id:`aes-dukpt-ansi-x9-24-3`,text:`AES DUKPT (ANSI X9.24-3)`},{id:`what-goes-wrong`,text:`What goes wrong`},{id:`conclusion`,text:`Conclusion`}];var o=[{id:`dukpt-aes`,label:`DUKPT ISO AES`,blurb:`ANSI X9.24-3 AES DUKPT: initial and working keys for PIN, MAC and data encryption from an AES BDK and a KSN.`,href:`/tools/app/dukpt-aes`},{id:`dukpt-iso-9797`,label:`DUKPT ISO 9797`,blurb:`ANSI X9.24-1 DUKPT with TDES: IPEK from the BDK, the transaction key from the KSN, and the PIN, MAC and data variants.`,href:`/tools/app/dukpt-iso-9797`}];export{t as html,e as tail,n as toc,o as tools};