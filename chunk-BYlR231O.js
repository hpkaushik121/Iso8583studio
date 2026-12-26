var e=`<p>RSA remains central to payment security: TLS certificate chains, EMV offline data authentication and issuer certificates, remote key loading for terminals, and some HSM key exchange schemes all depend on it. A <strong>private key</strong> signs or decrypts; a <strong>public key</strong> verifies or encrypts. For testers, the challenge is rarely what RSA is. It is <strong>whether two systems agree on the same bytes</strong>: integer encoding, container format (PKCS#1, PKCS#8, SubjectPublicKeyInfo), PEM vs DER, padding (raw, PKCS#1 v1.5, PSS, OAEP) and the hash.</p>
<p>This guide works through a complete RSA key with numbers small enough to check by hand, shows how those numbers become DER, and lists the mistakes behind most &quot;invalid signature&quot; reports. <strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux; its <a href="/tools/app/rsa-calculator">RSA Calculator</a> and <a href="/tools/app/rsa-der-keys">RSA DER Keys</a> tools also run in the browser.</p>
<h2 id="rsa-key-sizes-you-will-actually-see">RSA key sizes you will actually see</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Size (bits)</th>
<th>Where</th>
</tr>
</thead>
<tbody>
<tr>
<td>1024 to 1984</td>
<td>EMV issuer and ICC certificates (bounded by the CA key size), legacy terminal keys</td>
</tr>
<tr>
<td>2048</td>
<td>Baseline for TLS, remote key loading and most new keys</td>
</tr>
<tr>
<td>3072</td>
<td>Longer-term choice in some policies</td>
</tr>
<tr>
<td>4096</td>
<td>Where policy mandates; slower private operations</td>
</tr>
</tbody>
</table></div><p>Test against your compliance target, not a generic default.</p>
`;var t=`<h2 id="what-a-key-pair-contains">What a key pair contains</h2>
<p>A private key holds:</p>
<ul>
<li>Modulus <strong>n</strong> = p \xD7 q</li>
<li>Public exponent <strong>e</strong> (65537 in almost all modern keys; 3 still appears in EMV)</li>
<li>Private exponent <strong>d</strong>, with e \xD7 d \u2261 1 mod \u03C6(n) (or mod \u03BB(n))</li>
<li>The primes <strong>p</strong>, <strong>q</strong> and the CRT values <strong>dP</strong>, <strong>dQ</strong>, <strong>qInv</strong> for fast private operations</li>
</ul>
<p>A public key is just <strong>(n, e)</strong>.</p>
<h2 id="worked-example-a-complete-rsa-key-by-hand">Worked example: a complete RSA key by hand</h2>
<p>This is the classic textbook key. It is far too small to be secure; its value is that every step can be checked with a calculator. All numbers were verified in Python.</p>
<p><strong>Key generation</strong></p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>p, q</td>
<td>61, 53</td>
</tr>
<tr>
<td>n = p \xD7 q</td>
<td>3233 (hex <code>0CA1</code>)</td>
</tr>
<tr>
<td>\u03C6(n) = (p\u22121)(q\u22121)</td>
<td>3120</td>
</tr>
<tr>
<td>e</td>
<td>17</td>
</tr>
<tr>
<td>d = e\u207B\xB9 mod \u03C6(n)</td>
<td>2753 (check: 17 \xD7 2753 = 46801 = 15 \xD7 3120 + 1)</td>
</tr>
<tr>
<td>\u03BB(n) = lcm(60, 52)</td>
<td>780</td>
</tr>
<tr>
<td>d' = e\u207B\xB9 mod \u03BB(n)</td>
<td>413 (also a valid private exponent)</td>
</tr>
</tbody>
</table></div><p>Libraries differ on which private exponent they produce. Both 2753 and 413 decrypt correctly; they are not &quot;different keys&quot;. Compare n and e, not d, when checking whether two tools generated the same key.</p>
<p><strong>Encrypt and decrypt (raw RSA)</strong></p>
<ul>
<li>Message m = 65</li>
<li>c = 65\xB9\u2077 mod 3233 = <strong>2790</strong></li>
<li>m = 2790\xB2\u2077\u2075\xB3 mod 3233 = <strong>65</strong></li>
</ul>
<p><strong>Decrypt with CRT</strong>, the way HSMs and libraries actually do it:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Item</th>
<th>Value</th>
</tr>
</thead>
<tbody>
<tr>
<td>dP = d mod (p\u22121)</td>
<td>53</td>
</tr>
<tr>
<td>dQ = d mod (q\u22121)</td>
<td>49</td>
</tr>
<tr>
<td>qInv = q\u207B\xB9 mod p</td>
<td>38</td>
</tr>
<tr>
<td>m1 = c^dP mod p</td>
<td>4</td>
</tr>
<tr>
<td>m2 = c^dQ mod q</td>
<td>12</td>
</tr>
<tr>
<td>h = qInv \xD7 (m1 \u2212 m2) mod p</td>
<td>1</td>
</tr>
<tr>
<td>m = m2 + h \xD7 q</td>
<td>12 + 53 = <strong>65</strong></td>
</tr>
</tbody>
</table></div><p><strong>Sign and verify (raw)</strong>: s = 65\xB2\u2077\u2075\xB3 mod 3233 = <strong>588</strong>; verification computes 588\xB9\u2077 mod 3233 = <strong>65</strong>, which matches the message.</p>
<p>The RSA Calculator accepts raw modulus and exponent values in hex, so you can enter n = <code>0CA1</code> with exponent <code>11</code> (e) or <code>0AC1</code> (d = 2753) and repeat each step. Raw RSA is exactly what EMV certificate recovery uses: the terminal raises the certificate to the issuer's public exponent and checks the recovered header, hash and trailer.</p>
<h2 id="from-integers-to-der">From integers to DER</h2>
<p>The public key (n, e) = (3233, 17) as a PKCS#1 <code>RSAPublicKey</code> is nine bytes of DER:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>30 07          SEQUENCE, 7 bytes
   02 02 0C A1 INTEGER n = 3233
   02 01 11    INTEGER e = 17
</code></pre></figure>
<p>DER integers are signed, so a modulus whose top bit is set gets a leading <code>00</code>. With p = 211, q = 233, n = 49163 = <code>C00B</code>, and the encoding becomes <code>30 08 02 03 00 C0 0B 02 01 11</code>. That leading zero is the source of countless &quot;modulus is one byte too long&quot; bugs when a key moves from a DER file into an HSM command or an EMV data element that wants the bare modulus.</p>
<p>For a real 2048-bit key with e = 65537, the PKCS#1 <code>RSAPublicKey</code> is 270 bytes and the <code>SubjectPublicKeyInfo</code> (the <code>BEGIN PUBLIC KEY</code> form) is 294 bytes: the extra 24 bytes are the algorithm identifier and the BIT STRING wrapper. If a partner says your key is &quot;24 bytes too long&quot;, they expected PKCS#1 and got SPKI.</p>
<h2 id="der-vs-pem">DER vs PEM</h2>
<p><strong>DER</strong> is binary. <strong>PEM</strong> is DER in Base64 with header lines, and the header tells you the container:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>PEM header</th>
<th>Container</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>BEGIN RSA PUBLIC KEY</code></td>
<td>PKCS#1 RSAPublicKey</td>
</tr>
<tr>
<td><code>BEGIN PUBLIC KEY</code></td>
<td>SubjectPublicKeyInfo (any algorithm)</td>
</tr>
<tr>
<td><code>BEGIN RSA PRIVATE KEY</code></td>
<td>PKCS#1 RSAPrivateKey</td>
</tr>
<tr>
<td><code>BEGIN PRIVATE KEY</code></td>
<td>PKCS#8 (any algorithm)</td>
</tr>
</tbody>
</table></div><p>The RSA DER Keys tool decodes all four and shows n, e and, for private keys, the primes and CRT values, so you can compare the integers rather than the encodings.</p>
<h2 id="signing-and-verification-pin-the-padding-and-hash">Signing and verification: pin the padding and hash</h2>
<p>A real signature is not RSA over the message. It is RSA over a padded <strong>digest</strong>:</p>
<ul>
<li><strong>PKCS#1 v1.5</strong>: deterministic; same key and message always give the same signature</li>
<li><strong>PSS</strong>: randomized; two signatures of the same message differ, and both verify</li>
</ul>
<p>The verifier must use the same hash and padding as the signer.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Case</th>
<th>Expected</th>
</tr>
</thead>
<tbody>
<tr>
<td>Correct message and key</td>
<td>Verify succeeds</td>
</tr>
<tr>
<td>One bit flipped in the message</td>
<td>Verify fails</td>
</tr>
<tr>
<td>Wrong public key</td>
<td>Verify fails</td>
</tr>
<tr>
<td>Wrong hash (SHA-1 vs SHA-256)</td>
<td>Verify fails</td>
</tr>
<tr>
<td>PSS signature checked as v1.5</td>
<td>Verify fails</td>
</tr>
</tbody>
</table></div><h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Leading <code>00</code> on the modulus</strong> left in or stripped inconsistently between DER and a raw field.</li>
<li><strong>PKCS#1 vs SPKI confusion.</strong> Same key, different containers, different lengths and different PEM headers.</li>
<li><strong>Comparing d values across tools.</strong> Use n and e (or a fingerprint of the public key) to identify a key.</li>
<li><strong>Expecting PSS signatures to repeat.</strong> They should not; v1.5 signatures should.</li>
<li><strong>Byte order.</strong> Some HSM interfaces and EMV fields carry the modulus big-endian with fixed length; a little-endian dump from a debugger is not the same number.</li>
<li><strong>Raw RSA where padding was required,</strong> or the reverse. EMV recovery is raw; TLS and most APIs are padded.</li>
</ul>
<h2 id="a-practical-workflow">A practical workflow</h2>
<ol>
<li><strong>Generate</strong> a key pair at the target size, or load the partner's public key.</li>
<li><strong>Decode</strong> it and record n, e and a SHA-256 fingerprint of the public key DER.</li>
<li><strong>Sign</strong> a canonical test message, recording hash and padding.</li>
<li><strong>Verify</strong> in a second implementation to avoid shared bugs.</li>
<li><strong>Store vectors</strong>: message hex, hash, padding, signature hex, key fingerprint.</li>
</ol>
<h2 id="faq">FAQ</h2>
<h3 id="why-does-my-modulus-have-257-bytes-instead-of-256">Why does my modulus have 257 bytes instead of 256?</h3>
<p>DER added a leading <code>00</code> because the top bit of the first byte is set. The number is the same. Strip the zero when a field expects exactly 256 bytes.</p>
<h3 id="is-e-3-still-used">Is e = 3 still used?</h3>
<p>Yes, in some EMV CA and issuer keys, because it makes card-side and terminal-side public operations fast. It is safe with proper padding. New general-purpose keys use 65537.</p>
<h3 id="can-i-import-a-payshield-or-other-hsm-private-key-into-a-software-tool">Can I import a payShield or other HSM private key into a software tool?</h3>
<p>No. HSM private keys are returned encrypted under the HSM's master key, which never leaves the device. Software tools work with keys they generated or with public keys you paste.</p>
<h3 id="what-is-the-difference-between-pkcs-1-and-pkcs-8">What is the difference between PKCS#1 and PKCS#8?</h3>
<p>PKCS#1 defines RSA-specific structures. PKCS#8 (private) and SubjectPublicKeyInfo (public) wrap a key of any algorithm with an algorithm identifier. Libraries disagree on which they emit by default, which is why conversion tools exist.</p>
<h2 id="conclusion">Conclusion</h2>
<p>RSA testing rewards pedantry: key size, container, encoding, padding and hash must be fixed like protocol fields. Check the integers first, then the encodings. <strong>Download ISO8583Studio</strong> from <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/rsa-calculator">RSA Calculator</a> in your browser, to repeat the worked example and then move on to real key sizes.</p>
`;var n=[{id:`rsa-key-sizes-you-will-actually-see`,text:`RSA key sizes you will actually see`},{id:`what-a-key-pair-contains`,text:`What a key pair contains`},{id:`worked-example-a-complete-rsa-key-by-hand`,text:`Worked example: a complete RSA key by hand`},{id:`from-integers-to-der`,text:`From integers to DER`},{id:`der-vs-pem`,text:`DER vs PEM`},{id:`signing-and-verification-pin-the-padding-and-hash`,text:`Signing and verification: pin the padding and hash`},{id:`common-mistakes`,text:`Common mistakes`},{id:`a-practical-workflow`,text:`A practical workflow`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var r=[{id:`rsa-calculator`,label:`RSA Calculator`,blurb:`Generate RSA key pairs, encrypt, decrypt, sign and verify with raw modulus and exponent values or PKCS#1 and OAEP padding.`,href:`/tools/app/rsa-calculator`},{id:`rsa-der-keys`,label:`RSA DER Keys`,blurb:`Decode and convert RSA keys between PKCS#1, PKCS#8 and SubjectPublicKeyInfo DER, exposing modulus, exponent and primes.`,href:`/tools/app/rsa-der-keys`}];export{e as html,t as tail,n as toc,r as tools};