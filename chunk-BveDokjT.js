var t=`<p>A <strong>PIN block</strong> is the fixed-format encoding of a cardholder PIN that gets encrypted under a PIN key (TPK, ZPK, PEK) and carried in ISO 8583 field 52. ISO 9564-1 defines formats 0 to 4; a few vendor and regional formats survive from before the standard. This page lists every format with its exact byte layout, a worked example for each ISO format using the same PIN and PAN, and the rules for when each is allowed.</p>
<p>All examples use PIN <code>1234</code> and the test PAN <code>4111111111111111</code>. The PAN's rightmost twelve digits excluding the check digit are <code>111111111111</code>, so the PAN block for formats 0 and 3 is <code>0000111111111111</code>. Everything is hex; a block is 8 bytes (16 hex digits) except format 4, which is 16 bytes.</p>
<h2 id="complete-list-of-pin-block-formats">Complete list of PIN block formats</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Format</th>
<th>Also called</th>
<th>Standard</th>
<th>Block</th>
<th>PAN-bound</th>
<th>Padding</th>
<th>Status</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>ISO-0</strong></td>
<td>ANSI X9.8, VISA-1, ECI-0</td>
<td>ISO 9564-1</td>
<td>8 bytes</td>
<td>Yes</td>
<td><code>F</code></td>
<td>The common legacy format; allowed under PCI PIN with TDES</td>
</tr>
<tr>
<td><strong>ISO-1</strong></td>
<td>ECI-4</td>
<td>ISO 9564-1</td>
<td>8 bytes</td>
<td>No</td>
<td>Random</td>
<td>For PIN change and cases with no PAN (some ATM networks)</td>
</tr>
<tr>
<td><strong>ISO-2</strong></td>
<td></td>
<td>ISO 9564-1</td>
<td>8 bytes</td>
<td>No</td>
<td><code>F</code></td>
<td>Offline PIN to the chip only (EMV VERIFY); never on the wire</td>
</tr>
<tr>
<td><strong>ISO-3</strong></td>
<td></td>
<td>ISO 9564-1</td>
<td>8 bytes</td>
<td>Yes</td>
<td>Random (A to F)</td>
<td>ISO-0 with random fill; the TDES format PCI prefers</td>
</tr>
<tr>
<td><strong>ISO-4</strong></td>
<td>AES PIN block</td>
<td>ISO 9564-1:2017</td>
<td>16 bytes</td>
<td>Yes (inside the cipher)</td>
<td>Random</td>
<td>Required for AES; the only format for new PCI PIN evaluations</td>
</tr>
<tr>
<td><strong>OEM-1</strong></td>
<td>Diebold, Docutel, NCR</td>
<td>Vendor</td>
<td>8 bytes</td>
<td>Varies</td>
<td>Vendor</td>
<td>Legacy ATM networks; not for new work</td>
</tr>
<tr>
<td><strong>ECI-1</strong></td>
<td></td>
<td>Eurocheque</td>
<td>8 bytes</td>
<td>No</td>
<td><code>F</code>/<code>0</code></td>
<td>European legacy</td>
</tr>
<tr>
<td><strong>ECI-2</strong></td>
<td></td>
<td>Eurocheque</td>
<td>8 bytes</td>
<td>No</td>
<td>Random</td>
<td>European legacy</td>
</tr>
<tr>
<td><strong>ECI-3</strong></td>
<td></td>
<td>Eurocheque</td>
<td>8 bytes</td>
<td>Yes</td>
<td></td>
<td>European legacy, PAN-bound variant</td>
</tr>
<tr>
<td><strong>VISA-2 / VISA-3 / VISA-4</strong></td>
<td></td>
<td>Visa</td>
<td>8 bytes</td>
<td>Varies</td>
<td></td>
<td>Visa proprietary formats used in older issuer and ATM interfaces</td>
</tr>
</tbody>
</table></div>`;var e=`<h2 id="format-0-iso-0-ansi-x9-8-layout-and-worked-example">Format 0 (ISO-0, ANSI X9.8): layout and worked example</h2>
<p>Two 8-byte fields are XORed:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Nibbles</th>
<th>Content</th>
</tr>
</thead>
<tbody>
<tr>
<td>PIN field</td>
<td>0</td>
<td>Format code <code>0</code></td>
</tr>
<tr>
<td></td>
<td>1</td>
<td>PIN length <code>4</code> to <code>C</code> (4 to 12)</td>
</tr>
<tr>
<td></td>
<td>2 to 15</td>
<td>The PIN digits (4 to 12), then <code>F</code> fill</td>
</tr>
<tr>
<td>PAN field</td>
<td>0 to 3</td>
<td><code>0000</code></td>
</tr>
<tr>
<td></td>
<td>4 to 15</td>
<td>Rightmost 12 PAN digits, check digit excluded</td>
</tr>
</tbody>
</table></div><p>Example: PIN field <code>041234FFFFFFFFFF</code>, PAN field <code>0000111111111111</code>, clear PIN block <code>041225EEEEEEEEEE</code>. The block is then encrypted with TDES under the PIN key; under the double-length test key <code>0123456789ABCDEFFEDCBA9876543210</code> it becomes <code>2A3D408A1977DDE9</code>. Because the PAN is XORed in, the same PIN on two cards gives two different blocks, but a known PAN lets anyone with the key recover the PIN, which is why the clear block never travels.</p>
<h2 id="format-1-iso-1-no-pan">Format 1 (ISO-1): no PAN</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Nibbles</th>
<th>Content</th>
</tr>
</thead>
<tbody>
<tr>
<td>0</td>
<td>Format code <code>1</code></td>
</tr>
<tr>
<td>1</td>
<td>PIN length</td>
</tr>
<tr>
<td>2 to 15</td>
<td>PIN digits (4 to 12), then a fill of random or transaction-unique hex digits</td>
</tr>
</tbody>
</table></div><p>Example: <code>141234443F08DE36</code> (the ten fill digits <code>443F08DE36</code> are random, so every encoding differs). Used where the PAN is unavailable at encoding time, for instance a PIN change where the new PIN is entered before the account is known, and by some ATM networks.</p>
<h2 id="format-2-iso-2-the-chip-s-offline-pin">Format 2 (ISO-2): the chip's offline PIN</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Nibbles</th>
<th>Content</th>
</tr>
</thead>
<tbody>
<tr>
<td>0</td>
<td>Format code <code>2</code></td>
</tr>
<tr>
<td>1</td>
<td>PIN length</td>
</tr>
<tr>
<td>2 to 15</td>
<td>PIN digits (4 to 12), then <code>F</code> fill</td>
</tr>
</tbody>
</table></div><p>Example: <code>241234FFFFFFFFFF</code>. This is the plaintext block an EMV terminal sends in VERIFY (P2 = 80) or encrypts under the ICC public key for enciphered offline PIN (P2 = 88). It never appears in an authorization message.</p>
<h2 id="format-3-iso-3-iso-0-with-random-fill">Format 3 (ISO-3): ISO-0 with random fill</h2>
<p>Same two-field XOR as format 0, with format code <code>3</code> and random fill in place of the <code>F</code> fill. Each fill digit is a hex digit from <code>A</code> to <code>F</code>, never <code>0</code> to <code>9</code>, so the fill cannot be mistaken for PIN digits.</p>
<p>Example: PIN field <code>341234FAEECDFCEB</code> (fill <code>FAEECDFCEB</code>), PAN field <code>0000111111111111</code>, clear block <code>341225EBFFDCEDFA</code>. Under the test key <code>0123456789ABCDEFFEDCBA9876543210</code> the encrypted block is <code>B17BF0B52ECD90A8</code>. The random fill defeats the dictionary attack on format 0, which is why PCI PIN prefers it where TDES is still allowed.</p>
<h2 id="format-4-iso-4-the-aes-block">Format 4 (ISO-4): the AES block</h2>
<p>A 16-byte PIN field and a 16-byte PAN field, combined inside the cipher rather than by a plain XOR:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Field</th>
<th>Content</th>
</tr>
</thead>
<tbody>
<tr>
<td>PIN field (16 bytes)</td>
<td>Format <code>4</code>, PIN length, PIN digits, <code>A</code> fill to nibble 15, then 8 random bytes</td>
</tr>
<tr>
<td>PAN field (16 bytes)</td>
<td>Nibble 0 = PAN length minus 12 (<code>0</code> to <code>7</code>), then the full PAN (12 to 19 digits), zero-padded</td>
</tr>
<tr>
<td>Block</td>
<td>AES(K, AES(K, PIN field) XOR PAN field)</td>
</tr>
</tbody>
</table></div><p>Example for PAN <code>4111111111111111</code> (16 digits, so nibble 0 = <code>4</code>): PAN field <code>44111111111111111000000000000000</code>, which is <code>4</code>, the PAN, and zeros up to 32 hex digits. The clear PIN field is <code>441234AAAAAAAAAA</code> followed by 16 random hex digits, here <code>5D9FE7E43762245D</code>. With the AES-128 test key <code>0123456789ABCDEFFEDCBA9876543210</code>:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Step</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>PIN field</td>
<td><code>441234AAAAAAAAAA5D9FE7E43762245D</code></td>
</tr>
<tr>
<td>A = AES(K, PIN field)</td>
<td><code>74997AEE7DD9B7E50C7A05A5585E6029</code></td>
</tr>
<tr>
<td>B = A XOR PAN field</td>
<td><code>30886BFF6CC8A6F41C7A05A5585E6029</code></td>
</tr>
<tr>
<td>Block = AES(K, B)</td>
<td><code>848E150B5B16A05343E6845E7E05C4A1</code></td>
</tr>
</tbody>
</table></div><p>The random half of the PIN field changes on every encoding, so the same PIN and PAN never give the same block twice. Format 4 is the only format the PCI PIN standard accepts for new deployments and the only one defined for AES keys.</p>
<h2 id="translation-between-formats">Translation between formats</h2>
<p>A PIN block is translated, never decrypted in the open: an HSM takes the block under the terminal key (TPK) and the incoming format, and returns it under the zone key (ZPK) in the outgoing format. ISO-0 to ISO-0 is the common case; ISO-1 to ISO-0 needs the PAN supplied with the command; anything to ISO-4 needs an AES ZPK. In ISO8583Studio this is the AS2805 Calculator's Translate PIN Block tab on the desktop and the payShield <code>CA</code> command in the <a href="/simulator/hsm">HSM simulator</a>.</p>
<h2 id="how-to-use-this-with-the-tools">How to use this with the tools</h2>
<ul>
<li><strong>Build or decode a block:</strong> the <a href="/tools/app/pin-block-calculator">PIN block calculator</a> encodes formats 0 to 3 from PIN and PAN, encrypts under a TDES key, and recovers the PIN from an encrypted block.</li>
<li><strong>Format 4:</strong> the <a href="/tools/app/pin-block-aes">AES PIN block calculator</a> runs the two AES operations and shows the intermediate values.</li>
<li><strong>DUKPT-encrypted blocks:</strong> derive the PIN encryption key from BDK and KSN with the <a href="/tools/app/dukpt-iso-9797">DUKPT calculator</a>, then decrypt the block.</li>
<li><strong>Verify the PIN behind it:</strong> the <a href="/tools/app/pin-pvv">PVV calculator</a> and the <a href="/tools/app/pin-offset-ibm-3624">IBM 3624 offset tool</a> check the recovered PIN against the issuer's verification value.</li>
</ul>
<h2 id="frequently-asked-questions">Frequently asked questions</h2>
<h3 id="which-pin-block-format-should-a-new-terminal-use">Which PIN block format should a new terminal use?</h3>
<p>ISO-4 with AES where the acquirer supports it; otherwise ISO-3 under TDES. ISO-0 is still accepted on existing TDES links but PCI PIN requires format 4 for new AES deployments and prefers 3 over 0 for TDES.</p>
<h3 id="why-does-iso-0-use-the-rightmost-12-pan-digits-without-the-check-digit">Why does ISO-0 use the rightmost 12 PAN digits without the check digit?</h3>
<p>To bind the block to the card with a fixed-size field while keeping the leading issuer digits (which are shared across millions of cards) out of the XOR. The check digit is excluded because it is derived from the others and adds no entropy.</p>
<h3 id="can-a-pin-block-be-decrypted-to-see-the-pin">Can a PIN block be decrypted to see the PIN?</h3>
<p>Only with the PIN key it was encrypted under, which lives inside an HSM or PIN pad. Test keys in a calculator, yes; a live ZPK, never outside the HSM. Translation is the only operation production systems perform on a block.</p>
<h3 id="what-is-iso-9564-format-2-used-for">What is ISO 9564 format 2 used for?</h3>
<p>The offline PIN an EMV terminal presents to the chip in VERIFY. It carries no PAN because the card already knows its own PAN, and it is either sent in clear over the contact interface or enciphered with the ICC's RSA key.</p>
<h3 id="what-is-the-difference-between-a-pin-block-and-a-pvv">What is the difference between a PIN block and a PVV?</h3>
<p>The PIN block carries the PIN itself, encrypted, from the terminal to the issuer. The PVV (PIN verification value) is a four-digit value the issuer stores to verify a PIN without storing it. The issuer's HSM decrypts the block, recomputes the PVV and compares.</p>
<p>Related: <a href="/blogs/pin-block-formats-iso9564">ISO 9564 PIN block formats explained</a>, <a href="/blogs/pin-block-calculator-guide">PIN block calculator guide</a>, <a href="/blogs/pin-verification-value-pvv">PVV</a>, <a href="/blogs/pin-offset-ibm3624-method">IBM 3624 offset</a>.</p>
`;var d=[{id:`complete-list-of-pin-block-formats`,text:`Complete list of PIN block formats`},{id:`format-0-iso-0-ansi-x9-8-layout-and-worked-example`,text:`Format 0 (ISO-0, ANSI X9.8): layout and worked example`},{id:`format-1-iso-1-no-pan`,text:`Format 1 (ISO-1): no PAN`},{id:`format-2-iso-2-the-chip-s-offline-pin`,text:`Format 2 (ISO-2): the chip's offline PIN`},{id:`format-3-iso-3-iso-0-with-random-fill`,text:`Format 3 (ISO-3): ISO-0 with random fill`},{id:`format-4-iso-4-the-aes-block`,text:`Format 4 (ISO-4): the AES block`},{id:`translation-between-formats`,text:`Translation between formats`},{id:`how-to-use-this-with-the-tools`,text:`How to use this with the tools`},{id:`frequently-asked-questions`,text:`Frequently asked questions`}];var n=[{id:`pin-block-calculator`,label:`PIN Block Calculator`,blurb:`Build and decode clear ISO 9564 PIN blocks in formats 0 to 4 from PIN and PAN, plus the ANSI X9.8, ECI, IBM and Visa layouts.`,href:`/tools/app/pin-block-calculator`},{id:`pin-block-aes`,label:`PIN Block(AES) Calculator`,blurb:`ISO 9564 format 4 PIN blocks: the AES construction with its PAN binding, encoded and decoded under an AES PIN key.`,href:`/tools/app/pin-block-aes`}];export{t as html,e as tail,d as toc,n as tools};