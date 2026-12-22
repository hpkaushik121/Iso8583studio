var e=`<p>A <strong>PIN block</strong> is the fixed-size structure a PIN is packed into before it is encrypted. <strong>ISO 9564-1</strong> defines five layouts, formats 0 to 4, and they differ in three ways: whether the PAN is mixed in, whether the unused space is filled with a constant or with random data, and whether the block is 8 bytes for TDES or 16 bytes for AES. Encrypt the right PIN in the wrong layout and verification fails with both the PIN and the key correct.</p>
<p>This article builds all five formats for the same test PIN and PAN, nibble by nibble, and then encrypts two of them so every value can be recomputed.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Test value</th>
<th></th>
</tr>
</thead>
<tbody>
<tr>
<td>PIN</td>
<td><code>1234</code></td>
</tr>
<tr>
<td>PAN</td>
<td><code>4111111111111111</code></td>
</tr>
<tr>
<td>TDES PIN key (ZPK)</td>
<td><code>0123456789ABCDEFFEDCBA9876543210</code>, KCV <code>08D7B4</code></td>
</tr>
<tr>
<td>AES PIN key</td>
<td><code>00112233445566778899AABBCCDDEEFF</code></td>
</tr>
</tbody>
</table></div><h2 id="the-two-fields">The two fields</h2>
<p>Formats 0 and 3 are made by XORing two 8-byte fields.</p>
<p>The <strong>PAN field</strong> is four zero nibbles followed by the twelve rightmost PAN digits, <strong>excluding the check digit</strong>:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PAN                 4111111111111111
drop check digit    411111111111111
rightmost 12           111111111111
PAN field           0000111111111111
</code></pre></figure>
<p>The <strong>PIN field</strong> is a control nibble (the format number), the PIN length, the PIN digits as one nibble each, and fill up to sixteen nibbles. The digits are packed values <code>1</code>, <code>2</code>, <code>3</code>, <code>4</code>, not the ASCII characters <code>31 32 33 34</code>.</p>
`;var t=`<h2 id="format-0">Format 0</h2>
<p>Fill is the constant <code>F</code>, and the PIN field is XORed with the PAN field.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PIN field   0 4 1 2 3 4 F F F F F F F F F F
            \u2502 \u2502 \u2514\u2500\u2500\u252C\u2500\u2500\u2518 \u2514\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u252C\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2518
            \u2502 \u2502   PIN            fill
            \u2502 \u2514 PIN length
            \u2514 format 0

PIN field   041234FFFFFFFFFF
PAN field   0000111111111111
XOR         041225EEEEEEEEEE   \u2190 clear PIN block
</code></pre></figure>
<p>The first two bytes pass through unchanged because the PAN field starts with zeros, so <code>04 12</code> is still readable. From the third byte on, each byte is XORed with <code>11</code>: <code>34 \u2295 11 = 25</code>, <code>FF \u2295 11 = EE</code>.</p>
<p>Encrypted with TDES under the test ZPK:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>Clear PIN block   041225EEEEEEEEEE
ZPK               0123456789ABCDEFFEDCBA9876543210
Encrypted         2A3D408A1977DDE9
</code></pre></figure>
<p><code>2A3D408A1977DDE9</code> is what travels in ISO 8583 Field 52. Format 0 is deterministic: the same PIN, PAN and key always give the same ciphertext. That makes test vectors easy and is also its weakness, since anyone who can see two encrypted blocks for the same PAN under the same key can tell whether the PINs are equal.</p>
<h2 id="format-1">Format 1</h2>
<p>No PAN. The fill is random (or a transaction-unique value), so the block changes on every use.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>1 4 1234 7A3C91E05B      \u2192  1412347A3C91E05B
\u2502 \u2502  \u2502   \u2514 ten random nibbles
\u2502 \u2502  \u2514 PIN
\u2502 \u2514 PIN length
\u2514 format 1
</code></pre></figure>
<p>Format 1 is used where the PAN is not known when the PIN is captured. Because nothing ties the block to a card, standards restrict where it may be used and it is normally translated to format 0, 3 or 4 before leaving the acquirer.</p>
<h2 id="format-2">Format 2</h2>
<p>The layout used to present a PIN to a chip card for offline verification, in the EMV <code>VERIFY</code> command. <code>F</code> fill, no PAN XOR:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>241234FFFFFFFFFF
</code></pre></figure>
<p>It never appears in an authorization message. A format 2 block in Field 52 means something has copied the offline PIN path into the online one.</p>
<h2 id="format-3">Format 3</h2>
<p>Format 0 with the constant fill replaced by random nibbles, each in the range <code>A</code> to <code>F</code>. The PAN XOR is the same.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PIN field   341234CAFDBEACFD     (fill CAFDBEACFD chosen at random from A to F)
PAN field   0000111111111111
XOR         341225DBECAFBDEC   \u2190 clear PIN block

Encrypted under the test ZPK:   A206A626D2AC9B94
</code></pre></figure>
<p>The fill is limited to <code>A</code> to <code>F</code> so that a decoder can still tell where the PIN ends: PIN digits are <code>0</code> to <code>9</code>, fill is never a digit. Another run with different fill gives a different clear block and a different ciphertext for the same PIN, which is the point. A test harness therefore cannot compare a format 3 ciphertext with an expected value; it has to decrypt, XOR with the PAN field and compare the PIN.</p>
<h2 id="format-4">Format 4</h2>
<p>Format 4 is the AES PIN block. It is 16 bytes, both fields are 16 bytes, and the PAN is mixed in between two encryptions and not by a single XOR before one.</p>
<p><strong>PIN field</strong>: control nibble <code>4</code>, PIN length, PIN digits, <code>A</code> fill up to sixteen nibbles, then eight random bytes.</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>4 4 1234 AAAAAAAAAA 6F1D2C3B4A596877
\u2502 \u2502  \u2502   \u2502          \u2514 8 random bytes
\u2502 \u2502  \u2502   \u2514 fill, always A
\u2502 \u2502  \u2514 PIN
\u2502 \u2514 PIN length
\u2514 format 4
</code></pre></figure>
<p><strong>PAN field</strong>: one nibble giving the PAN length minus 12, the PAN digits including the check digit, then zeros up to 32 nibbles. For a 16-digit PAN the first nibble is <code>4</code>:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>4 4111111111111111 000000000000000
</code></pre></figure>
<p>The encipherment has three steps:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>PIN field                          441234AAAAAAAAAA6F1D2C3B4A596877
A = AES(key, PIN field)            27AF471FFC043B561DBA5FA56DD4909A
PAN field                          44111111111111111000000000000000
B = A \u2295 PAN field                  63BE560EED152A470DBA5FA56DD4909A
Enciphered block = AES(key, B)     3553FA707534C812709C080ACF3290E6
</code></pre></figure>
<p>Deciphering reverses it: AES-decrypt, XOR with the PAN field, AES-decrypt again. With a wrong PAN the second decryption gives sixteen bytes of noise, not a recognisable PIN field, so an HSM can reject the block outright; in format 0 a wrong PAN leaves the length and the first two PIN digits intact and alters only the nibbles after them.</p>
<p>Format 4 does not fit the 8-byte Field 52 of ISO 8583:1987, so each network defines where the 16 bytes go.</p>
<h2 id="telling-the-formats-apart">Telling the formats apart</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Format</th>
<th>Size</th>
<th>PAN bound</th>
<th>Fill</th>
<th>Clear block for the test values</th>
</tr>
</thead>
<tbody>
<tr>
<td>0</td>
<td>8 bytes</td>
<td>Yes, XOR</td>
<td><code>F</code></td>
<td><code>041225EEEEEEEEEE</code></td>
</tr>
<tr>
<td>1</td>
<td>8 bytes</td>
<td>No</td>
<td>Random</td>
<td><code>1412347A3C91E05B</code> (fill varies)</td>
</tr>
<tr>
<td>2</td>
<td>8 bytes</td>
<td>No</td>
<td><code>F</code></td>
<td><code>241234FFFFFFFFFF</code></td>
</tr>
<tr>
<td>3</td>
<td>8 bytes</td>
<td>Yes, XOR</td>
<td>Random <code>A</code> to <code>F</code></td>
<td><code>341225DBECAFBDEC</code> (fill varies)</td>
</tr>
<tr>
<td>4</td>
<td>16 bytes</td>
<td>Yes, between two AES passes</td>
<td><code>A</code>, then 8 random bytes</td>
<td>Not exposed; see above</td>
</tr>
</tbody>
</table></div><p>For the 8-byte formats, the first nibble of the <strong>clear</strong> block is the format number and the second is the PIN length, in every format, because the PAN field starts with zeros. That gives a quick test after decryption: a first byte of <code>04</code> to <code>0C</code>, <code>14</code> to <code>1C</code> or <code>34</code> to <code>3C</code> is plausible, and anything else means the wrong key or the wrong algorithm was used.</p>
<h2 id="where-translations-go-wrong">Where translations go wrong</h2>
<ul>
<li><strong>The PAN field uses the wrong twelve digits.</strong> Including the check digit, or taking the leftmost twelve, changes bytes three to eight of a format 0 block. The length nibble still reads correctly, so the block looks fine and the PIN comes out wrong. The test PAN above hides the check-digit mistake, because its last thirteen digits are all <code>1</code>; use a PAN with varied digits, such as <code>4012345678909</code>, when testing this.</li>
<li><strong>ASCII instead of packed digits.</strong> A PIN field beginning <code>04 31 32 33 34</code> has the characters <code>1234</code> in it and not the digits.</li>
<li><strong>Format codes are not universal.</strong> HSM vendors number the formats their own way. On a Thales payShield, ISO format 0 is code <code>01</code>, format 1 is <code>05</code>, format 3 is <code>47</code> and format 4 is <code>48</code>.</li>
<li><strong>An 8-byte assumption.</strong> Middleware that stores the PIN block in a 16-character column truncates a format 4 block without an error.</li>
</ul>
<p>The <a href="/tools/app/pin-block-calculator">PIN block calculator</a> builds and decodes formats 0 to 3 and encrypts them under a TDES key, and the <a href="/tools/app/pin-block-aes">AES PIN block calculator</a> does the same for format 4. The <a href="/blogs/pin-block-formats-complete-list">complete list of PIN block formats</a> covers the vendor formats outside ISO 9564.</p>
<h2 id="conclusion">Conclusion</h2>
<p>Formats 0 and 3 bind the PIN to the PAN by XOR and differ only in the fill. Formats 1 and 2 carry no PAN and are confined to the edges: PIN capture before the PAN is known, and the chip. Format 4 is the AES construction with the PAN folded in between two encryptions. Build the clear block first, check its first byte, and only then encrypt; when a translation fails, the clear block is where the mistake is visible.</p>
`;var o=[{id:`the-two-fields`,text:`The two fields`},{id:`format-0`,text:`Format 0`},{id:`format-1`,text:`Format 1`},{id:`format-2`,text:`Format 2`},{id:`format-3`,text:`Format 3`},{id:`format-4`,text:`Format 4`},{id:`telling-the-formats-apart`,text:`Telling the formats apart`},{id:`where-translations-go-wrong`,text:`Where translations go wrong`},{id:`conclusion`,text:`Conclusion`}];var n=[{id:`pin-block-calculator`,label:`PIN Block Calculator`,blurb:`Build and decode clear ISO 9564 PIN blocks in formats 0 to 4 from PIN and PAN, plus the ANSI X9.8, ECI, IBM and Visa layouts.`,href:`/tools/app/pin-block-calculator`},{id:`pin-block-aes`,label:`PIN Block(AES) Calculator`,blurb:`ISO 9564 format 4 PIN blocks: the AES construction with its PAN binding, encoded and decoded under an AES PIN key.`,href:`/tools/app/pin-block-aes`}];export{e as html,t as tail,o as toc,n as tools};