var e=`<p><strong>TR-31</strong> is the ANSI X9 key block format for moving a symmetric key from one system to another. A TR-31 block carries the key encrypted under a <strong>Key Block Protection Key (KBPK)</strong> and, in the clear in front of it, a header that says what the key is for. A MAC binds the two together, so nobody can take a PIN key and relabel it as a data key on the way. The format is now standardised as ANSI X9.143.</p>
<p>This article decodes one complete key block character by character, then rebuilds it from its inputs: the derived keys, the MAC, the encryption. All keys are test values.</p>
<h2 id="a-complete-key-block">A complete key block</h2>
<figure class="code-block"><figcaption>text</figcaption><pre><code>B0080P0TE00N0000503E2D0224A579324C2EAC4B272E6151010D71B71297B51808ECB8FA8C1EBD61
</code></pre></figure>
<p>Eighty characters, in three parts:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Part</th>
<th>Characters</th>
<th>Content</th>
</tr>
</thead>
<tbody>
<tr>
<td>Header</td>
<td>1 to 16</td>
<td><code>B0080P0TE00N0000</code>, readable ASCII</td>
</tr>
<tr>
<td>Encrypted key data</td>
<td>17 to 64</td>
<td><code>503E2D0224A579324C2EAC4B272E6151010D71B71297B518</code>, 24 bytes as hex</td>
</tr>
<tr>
<td>MAC</td>
<td>65 to 80</td>
<td><code>08ECB8FA8C1EBD61</code>, 8 bytes as hex</td>
</tr>
</tbody>
</table></div>`;var t=`<h2 id="the-header-byte-by-byte">The header, byte by byte</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>Byte</th>
<th>Value</th>
<th>Field</th>
<th>Meaning here</th>
<th>Other common values</th>
</tr>
</thead>
<tbody>
<tr>
<td>0</td>
<td><code>B</code></td>
<td>Version ID</td>
<td>TDES key derivation binding method</td>
<td><code>A</code> and <code>C</code> TDES variant binding (older), <code>D</code> AES key derivation</td>
</tr>
<tr>
<td>1 to 4</td>
<td><code>0080</code></td>
<td>Key block length</td>
<td>80 characters in total, in decimal</td>
<td></td>
</tr>
<tr>
<td>5 to 6</td>
<td><code>P0</code></td>
<td>Key usage</td>
<td>PIN encryption key</td>
<td><code>B0</code> BDK, <code>D0</code> data encryption, <code>K0</code> key encryption, <code>M3</code> ISO 9797-1 MAC algorithm 3, <code>V2</code> Visa PVV, <code>C0</code> card verification</td>
</tr>
<tr>
<td>7</td>
<td><code>T</code></td>
<td>Algorithm</td>
<td>Triple DES</td>
<td><code>A</code> AES, <code>D</code> DES, <code>R</code> RSA</td>
</tr>
<tr>
<td>8</td>
<td><code>E</code></td>
<td>Mode of use</td>
<td>Encrypt only</td>
<td><code>D</code> decrypt only, <code>B</code> both, <code>G</code> generate (MAC), <code>V</code> verify, <code>C</code> generate and verify, <code>N</code> no restriction, <code>X</code> derive keys</td>
</tr>
<tr>
<td>9 to 10</td>
<td><code>00</code></td>
<td>Key version number</td>
<td>No versioning</td>
<td></td>
</tr>
<tr>
<td>11</td>
<td><code>N</code></td>
<td>Exportability</td>
<td>Not exportable</td>
<td><code>E</code> exportable under a trusted key, <code>S</code> sensitive</td>
</tr>
<tr>
<td>12 to 13</td>
<td><code>00</code></td>
<td>Number of optional blocks</td>
<td>None</td>
<td></td>
</tr>
<tr>
<td>14 to 15</td>
<td><code>00</code></td>
<td>Reserved</td>
<td></td>
<td></td>
</tr>
</tbody>
</table></div><p>The length check is the first thing an importer does: 16 header characters, plus 48 for the encrypted data, plus 16 for the MAC, is 80, and the header says <code>0080</code>.</p>
<p>Usage, algorithm and mode of use together are the policy. <code>P0</code>, <code>T</code>, <code>E</code> describes a TDES key that may encrypt PIN blocks and do nothing else. An HSM that imports this block will refuse to use the key to decrypt a PIN block, to compute a MAC or to wrap another key, whatever the application asks for. &quot;Mode of use&quot; is about permitted operations, not about ECB or CBC.</p>
<h2 id="what-is-inside-the-encrypted-part">What is inside the encrypted part</h2>
<p>The 24 bytes that get encrypted are not the key alone:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>0080 F1D3C2B5A4978679685B4A3D2C1F0E10 1C2A6F3D9B47
</code></pre></figure>
<div class="table-wrapper"><table><thead>
<tr>
<th>Bytes</th>
<th>Value</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>2</td>
<td><code>0080</code></td>
<td>Key length in bits, hexadecimal: 128</td>
</tr>
<tr>
<td>16</td>
<td><code>F1D3C2B5A4978679685B4A3D2C1F0E10</code></td>
<td>The key being transported (KCV <code>66B63B</code>)</td>
</tr>
<tr>
<td>6</td>
<td><code>1C2A6F3D9B47</code></td>
<td>Random padding up to a multiple of the cipher block size</td>
</tr>
</tbody>
</table></div><p>The padding is random, so wrapping the same key twice gives two different blocks. The explicit length is what lets the importer separate key from padding, and because padding can be added freely, a single-length key can be made to look as long as a double-length one.</p>
<h2 id="rebuilding-the-block">Rebuilding the block</h2>
<p>The KBPK for this example is <code>0123456789ABCDEFFEDCBA9876543210</code> (KCV <code>08D7B4</code>).</p>
<h3 id="1-derive-two-keys-from-the-kbpk">1. Derive two keys from the KBPK</h3>
<p>Version <code>B</code> never uses the KBPK directly. It derives an encryption key (KBEK) and a MAC key (KBMK) from it with TDES-CMAC over an 8-byte input:</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Input byte</th>
<th>Value</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td>0</td>
<td><code>01</code>, then <code>02</code></td>
<td>Counter: two CMAC outputs of 8 bytes make one 16-byte key</td>
</tr>
<tr>
<td>1 to 2</td>
<td><code>0000</code> or <code>0001</code></td>
<td><code>0000</code> for the encryption key, <code>0001</code> for the MAC key</td>
</tr>
<tr>
<td>3</td>
<td><code>00</code></td>
<td>Separator</td>
</tr>
<tr>
<td>4 to 5</td>
<td><code>0000</code></td>
<td>Algorithm: two-key TDES (<code>0001</code> for three-key)</td>
</tr>
<tr>
<td>6 to 7</td>
<td><code>0080</code></td>
<td>Length of the derived key in bits</td>
</tr>
</tbody>
</table></div><figure class="code-block"><figcaption>text</figcaption><pre><code>KBEK = CMAC(KBPK, 0100000000000080) \u2016 CMAC(KBPK, 0200000000000080) = 34ADB3718BA916F6A4EDF76EBA91175B
KBMK = CMAC(KBPK, 0100010000000080) \u2016 CMAC(KBPK, 0200010000000080) = 5E1DAFEC63A36C6A38EF3AA673758CE1
</code></pre></figure>
<h3 id="2-compute-the-mac">2. Compute the MAC</h3>
<p>The MAC is a TDES-CMAC under the KBMK over the header <strong>as ASCII</strong> followed by the 24 clear bytes of key data:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>CMAC(KBMK, &quot;B0080P0TE00N0000&quot; \u2016 0080F1D3C2B5A4978679685B4A3D2C1F0E101C2A6F3D9B47) = 08ECB8FA8C1EBD61
</code></pre></figure>
<p>The header is therefore authenticated but not encrypted, and the MAC covers the clear key, not the ciphertext.</p>
<h3 id="3-encrypt-the-key-data">3. Encrypt the key data</h3>
<p>The same 24 bytes are encrypted with TDES-CBC under the KBEK, using the MAC as the IV:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>TDES-CBC(KBEK, IV = 08ECB8FA8C1EBD61, 0080F1D3\u20269B47) = 503E2D0224A579324C2EAC4B272E6151010D71B71297B518
</code></pre></figure>
<p>Header, ciphertext as hex and MAC as hex, concatenated, give the 80-character block at the top of this article.</p>
<h2 id="what-the-binding-buys-you">What the binding buys you</h2>
<p>Change one header character in the block, the exportability flag from <code>N</code> to <code>E</code>:</p>
<figure class="code-block"><figcaption>text</figcaption><pre><code>B0080P0TE00E0000503E2D0224A579324C2EAC4B272E6151010D71B71297B51808ECB8FA8C1EBD61
</code></pre></figure>
<p>The importer decrypts the key data with the MAC as IV, recomputes the CMAC over the header it received, and gets a different value from the <code>08ECB8FA8C1EBD61</code> at the end of the block. The import is rejected. The same happens if <code>P0</code> is changed to <code>D0</code>, or if the ciphertext of one block is spliced onto the header of another. Older formats that carried the usage outside the cryptogram had no such check, and a key could be put to a use its owner never intended.</p>
<h2 id="why-an-import-fails">Why an import fails</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>What the HSM reports</th>
<th>Usual cause</th>
</tr>
</thead>
<tbody>
<tr>
<td>MAC or authentication failure</td>
<td>Wrong KBPK, a header altered in transit, or the block was truncated by a text channel</td>
</tr>
<tr>
<td>Invalid length</td>
<td>The four length digits do not match the characters received; often a trailing newline or a block cut at a field limit</td>
</tr>
<tr>
<td>Unsupported version</td>
<td>A <code>D</code> (AES) block sent to a system that only handles <code>B</code>, or a legacy <code>A</code> block sent to one that has it disabled</td>
</tr>
<tr>
<td>Usage or mode not permitted</td>
<td>The block is valid, and the receiving HSM's policy does not allow that key type under that KBPK</td>
</tr>
<tr>
<td>Import succeeds, KCV differs</td>
<td>The KCV was computed by a different method on each side; TDES keys use the first bytes of an encrypted zero block, and AES keys in key blocks commonly use a CMAC</td>
</tr>
</tbody>
</table></div><p>The first row covers most cases. If two sides disagree about the KBPK, compare its KCV before anything else.</p>
<h2 id="versions-in-one-paragraph">Versions in one paragraph</h2>
<p><code>A</code> and <code>C</code> bind the header with key variants and a CBC-MAC and are being retired. <code>B</code> is the TDES method shown here. <code>D</code> is the AES equivalent: the KBPK is an AES key, the derived keys come from AES-CMAC, the MAC is 16 bytes (32 hex characters) and the data is padded to 16-byte blocks. A <code>D</code> block can carry a TDES key; a <code>B</code> block must not carry an AES key, because a key is never wrapped by a weaker one.</p>
<h2 id="conclusion">Conclusion</h2>
<p>A TR-31 key block is a 16-character policy statement, an encrypted key with its length and padding, and a MAC that ties them together. Read the header first: version, length, usage, algorithm, mode, exportability. To check a block someone has sent you, paste it into the <a href="/tools/app/tr31-key-blocks">TR-31 key block tool</a> with the KBPK; with the test KBPK above, the block in this article unwraps to <code>F1D3C2B5A4978679685B4A3D2C1F0E10</code>.</p>
`;var d=[{id:`a-complete-key-block`,text:`A complete key block`},{id:`the-header-byte-by-byte`,text:`The header, byte by byte`},{id:`what-is-inside-the-encrypted-part`,text:`What is inside the encrypted part`},{id:`rebuilding-the-block`,text:`Rebuilding the block`},{id:`what-the-binding-buys-you`,text:`What the binding buys you`},{id:`why-an-import-fails`,text:`Why an import fails`},{id:`versions-in-one-paragraph`,text:`Versions in one paragraph`},{id:`conclusion`,text:`Conclusion`}];var n=[{id:`tr31-key-blocks`,label:`TR-31 Key Blocks`,blurb:`Wrap and unwrap ANSI TR-31 key blocks under a KBPK: versions A to D, usage, algorithm, mode of use and exportability fields.`,href:`/tools/app/tr31-key-blocks`}];export{e as html,t as tail,d as toc,n as tools};