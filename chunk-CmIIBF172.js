var e=`<p>Cryptographic hash functions map input of any length to a fixed-length <strong>digest</strong>. In payment engineering they appear everywhere: inside HMAC, in certificate fingerprints, in EMV offline data authentication (SHA-1 over static data and dynamic data), in file integrity checks, in hash-then-sign signatures and in legacy MDC schemes. Computing a digest is easy. The hard part is choosing a function that matches your <strong>threat model</strong> and your ecosystem's contracts, and making sure both sides hash <strong>the same bytes</strong>.</p>
<p>This guide reproduces the official test vectors, shows the input mistakes that cause most digest mismatches, and compares the algorithms you will meet. <strong>ISO8583Studio</strong> (<a href="https://iso8583.studio">iso8583.studio</a>) is a free desktop app for Windows, macOS and Linux; its <a href="/tools/app/hash-calculator">Hash Calculator</a> (MD4, MD5, SHA-1, SHA-2, CRC32, MDC-2) also runs in the browser.</p>
<h2 id="what-a-hash-gives-you-and-what-it-does-not">What a hash gives you, and what it does not</h2>
<p>A cryptographic hash provides:</p>
<ul>
<li>A compact fingerprint for comparing large data</li>
<li>A building block for <strong>HMAC</strong> (hash plus secret key)</li>
<li>A step inside signature schemes: the signer signs the digest, not the message</li>
</ul>
<p>A hash does <strong>not</strong> provide confidentiality, and on its own it does not provide authenticity. Anyone who can change the message can recompute its SHA-256. If you need to detect deliberate tampering, you need a key (HMAC, CMAC) or a signature.</p>
`;var t=`<h2 id="worked-example-known-answers-for-abc">Worked example: known answers for &quot;abc&quot;</h2>
<p>The three bytes <code>616263</code> (ASCII &quot;abc&quot;) are the standard first test for every hash. MD5's value comes from the RFC 1321 test suite; the SHA values are the FIPS 180 examples published by NIST.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Algorithm</th>
<th>Digest of &quot;abc&quot;</th>
<th>Size</th>
</tr>
</thead>
<tbody>
<tr>
<td>MD4</td>
<td><code>a448017aaf21d8525fc10ae87aa6729d</code></td>
<td>128 bits</td>
</tr>
<tr>
<td>MD5</td>
<td><code>900150983cd24fb0d6963f7d28e17f72</code></td>
<td>128 bits</td>
</tr>
<tr>
<td>SHA-1</td>
<td><code>a9993e364706816aba3e25717850c26c9cd0d89d</code></td>
<td>160 bits</td>
</tr>
<tr>
<td>SHA-224</td>
<td><code>23097d223405d8228642a477bda255b32aadbce4bda0b3f7e36c9da7</code></td>
<td>224 bits</td>
</tr>
<tr>
<td>SHA-256</td>
<td><code>ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad</code></td>
<td>256 bits</td>
</tr>
<tr>
<td>SHA-512</td>
<td><code>ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f</code></td>
<td>512 bits</td>
</tr>
</tbody>
</table></div><p>Two more reference points: the empty input gives MD5 <code>d41d8cd98f00b204e9800998ecf8427e</code> and SHA-256 <code>e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855</code>; the 56-byte FIPS message <code>abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq</code> gives SHA-256 <code>248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1</code>. For CRC32 (not a cryptographic hash), the standard check value is <code>CBF43926</code> for the ASCII string <code>123456789</code>.</p>
<p>All of these were reproduced with Python's hashlib and pycryptodome and match the published values.</p>
<h2 id="the-same-abc-four-different-digests">The same &quot;abc&quot;, four different digests</h2>
<p>Now the part that causes real incidents. Each line below is SHA-256 of something a person might describe as &quot;abc&quot;:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>What was hashed</th>
<th>SHA-256 starts with</th>
</tr>
</thead>
<tbody>
<tr>
<td>Bytes <code>61 62 63</code></td>
<td><code>ba7816bf8f01cfea...</code></td>
</tr>
<tr>
<td>The text <code>616263</code> (six ASCII characters)</td>
<td><code>86900f25bd2ee285...</code></td>
</tr>
<tr>
<td><code>abc</code> followed by a newline (<code>echo abc</code> in a shell)</td>
<td><code>edeaaff3f1774ad2...</code></td>
</tr>
<tr>
<td><code>ABC</code> (upper case)</td>
<td><code>b5d4045c3f466fa9...</code></td>
</tr>
</tbody>
</table></div><p>In the Hash Calculator, the input mode switch (ASCII or hex) decides whether <code>616263</code> means three bytes or six characters. EMV and HSM work almost always hashes raw bytes: the SHA-1 input for SDA, for example, is the record bytes, not their hex spelling.</p>
<h2 id="md5-legacy-presence-no-security-use">MD5: legacy presence, no security use</h2>
<p>MD5 produces a 128-bit digest. Practical collisions have been known since 2004, so it is broken for any purpose where an attacker could choose inputs.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Use in testing</th>
<th>Use in new designs</th>
</tr>
</thead>
<tbody>
<tr>
<td>Reproducing legacy traces and file manifests</td>
<td>Avoid</td>
</tr>
<tr>
<td>Non-adversarial checksums</td>
<td>Prefer SHA-256, or CRC if only accidental corruption matters</td>
</tr>
</tbody>
</table></div><h2 id="sha-1-still-in-emv-retired-elsewhere">SHA-1: still in EMV, retired elsewhere</h2>
<p>SHA-1 produces 160 bits. A practical collision was published in 2017, and certificate authorities stopped issuing SHA-1 TLS certificates years earlier. In payments it survives because EMV offline data authentication and CA public key checksums were specified with SHA-1, and cards in the field still use it. Test it where the specification requires it; do not choose it for anything new.</p>
<h2 id="sha-256-and-sha-512-the-modern-defaults">SHA-256 and SHA-512: the modern defaults</h2>
<p>SHA-256 is the default for TLS certificate signatures, HMAC-based API authentication and general integrity fingerprints. SHA-512 uses 64-bit words, so it is often as fast or faster than SHA-256 on 64-bit CPUs, and slower on small 32-bit devices. Choose it when your standard says so, not because bigger looks safer. SHA-224 and SHA-384 are truncated variants of SHA-256 and SHA-512 with different initial values, not simply shortened outputs: the first 56 hex digits of SHA-256(&quot;abc&quot;) are not SHA-224(&quot;abc&quot;).</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Algorithm</th>
<th>Output</th>
<th>Recommendation</th>
</tr>
</thead>
<tbody>
<tr>
<td>MD5</td>
<td>128 bits</td>
<td>Legacy and interop testing only</td>
</tr>
<tr>
<td>SHA-1</td>
<td>160 bits</td>
<td>Only where a spec mandates it (EMV ODA)</td>
</tr>
<tr>
<td>SHA-256</td>
<td>256 bits</td>
<td>Default for most new work</td>
</tr>
<tr>
<td>SHA-512</td>
<td>512 bits</td>
<td>Where specified, or for 64-bit throughput</td>
</tr>
</tbody>
</table></div><h2 id="integrity-verification-workflow">Integrity verification workflow</h2>
<ol>
<li><strong>Canonicalize input</strong>: encoding, line endings, field order, trailing whitespace.</li>
<li><strong>Name the algorithm exactly</strong>: &quot;SHA-2&quot; is a family, not an algorithm.</li>
<li><strong>Compute the digest</strong> on bytes, with input mode recorded.</li>
<li><strong>Compare</strong>: constant-time for secrets such as HMAC tags; a plain compare is fine for public file hashes.</li>
<li><strong>Plan transitions</strong>: when a dependency moves from SHA-1 to SHA-256, run both for a period and keep vectors for each.</li>
</ol>
<h2 id="hmac-when-a-bare-hash-is-not-enough">HMAC: when a bare hash is not enough</h2>
<p>If an attacker can change the message and recompute the digest, a bare hash only detects accidental corruption. HMAC mixes in a secret key: HMAC-SHA256 with key <code>Jefe</code> over <code>what do ya want for nothing?</code> gives <code>5bdcc146...ec3843</code> (RFC 4231 test case 2). See the <a href="/tools/app/hmac">HMAC</a> calculator and our HMAC vs CMAC guide for the full walk-through.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Hashing the hex string instead of the bytes</strong>, or the reverse. Check the input mode before comparing.</li>
<li><strong>Hidden newline.</strong> <code>echo</code> adds one; use <code>printf</code> or <code>echo -n</code> when producing test digests in a shell.</li>
<li><strong>Upper-case vs lower-case hex in the output treated as different digests.</strong> They are the same value; normalise before comparing strings.</li>
<li><strong>Truncating a longer hash and calling it another algorithm.</strong> Truncated SHA-256 is not SHA-224.</li>
<li><strong>Text encoding drift.</strong> UTF-8 vs Latin-1 vs EBCDIC changes the bytes for any non-ASCII or mainframe data.</li>
<li><strong>Using a hash where a MAC is needed</strong> for API or message authentication.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="why-does-my-sha-256-not-match-the-online-tool">Why does my SHA-256 not match the online tool?</h3>
<p>Almost always the input differs: hex vs text, a trailing newline, or a different character encoding. Hash <code>abc</code> in both and confirm <code>ba7816bf...</code> first. If that matches, the problem is your data, not the algorithm.</p>
<h3 id="is-md5-acceptable-for-file-checksums">Is MD5 acceptable for file checksums?</h3>
<p>For detecting accidental corruption, it works, but there is no reason to choose it for new systems: SHA-256 is fast and avoids questions from auditors. Where an attacker could supply files, MD5 is not acceptable.</p>
<h3 id="why-does-emv-still-use-sha-1">Why does EMV still use SHA-1?</h3>
<p>The offline data authentication and CA key checksum formats in EMV Book 2 were defined around SHA-1, and changing them requires new cards and terminals. EMV's newer elliptic-curve specifications move to SHA-256 and stronger hashes.</p>
<h3 id="what-is-mdc-2">What is MDC-2?</h3>
<p>A hash built from a block cipher (DES) that produces a 128-bit digest. It appears in some legacy banking and HSM contexts. The Hash Calculator and the <a href="/tools/app/mdc-hash">MDC Hash</a> tool include it for interoperability, not for new designs.</p>
<h2 id="conclusion">Conclusion</h2>
<p>Use the hash your standard mandates, avoid MD5 and SHA-1 for new cryptographic purposes, and treat a hash as one layer of a larger design. Before blaming the algorithm, confirm the bytes. <strong>Download ISO8583Studio</strong> from <a href="https://iso8583.studio">iso8583.studio</a>, or open the <a href="/tools/app/hash-calculator">Hash Calculator</a> in your browser, to check digests against the vectors above.</p>
`;var n=[{id:`what-a-hash-gives-you-and-what-it-does-not`,text:`What a hash gives you, and what it does not`},{id:`worked-example-known-answers-for-abc`,text:`Worked example: known answers for "abc"`},{id:`the-same-abc-four-different-digests`,text:`The same "abc", four different digests`},{id:`md5-legacy-presence-no-security-use`,text:`MD5: legacy presence, no security use`},{id:`sha-1-still-in-emv-retired-elsewhere`,text:`SHA-1: still in EMV, retired elsewhere`},{id:`sha-256-and-sha-512-the-modern-defaults`,text:`SHA-256 and SHA-512: the modern defaults`},{id:`integrity-verification-workflow`,text:`Integrity verification workflow`},{id:`hmac-when-a-bare-hash-is-not-enough`,text:`HMAC: when a bare hash is not enough`},{id:`common-mistakes`,text:`Common mistakes`},{id:`faq`,text:`FAQ`},{id:`conclusion`,text:`Conclusion`}];var a=[{id:`hash-calculator`,label:`Hash Calculator`,blurb:`MD4, MD5, SHA-1, SHA-2, CRC32 and MDC-2 digests of ASCII or hex input.`,href:`/tools/app/hash-calculator`},{id:`hmac`,label:`HMAC MAC Calculator`,blurb:`HMAC with MD5, SHA-1 and SHA-2 over ASCII or hex data, keys in hex.`,href:`/tools/app/hmac`}];export{e as html,t as tail,n as toc,a as tools};