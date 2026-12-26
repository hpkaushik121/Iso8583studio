var t=`<p>A <strong>payShield host command</strong> is a request a payment application sends to a Thales payShield HSM over TCP/IP: a two-character command code (<code>A0</code> generate a key, <code>CA</code> translate a PIN block, <code>M0</code> encrypt data), its parameters, and a response whose code is the command code plus one (<code>A1</code>, <code>CB</code>, <code>M1</code>) followed by an error code, where <code>00</code> is success. This list is every command the ISO8583Studio HSM simulator implements, 41 in all, grouped as the payShield manuals group them.</p>
<p>Commands and responses are plain ASCII after a four-character message header the host chooses. Keys travel encrypted under the local master key (LMK) with a scheme tag (<code>U</code> double-length TDES variant, <code>T</code> triple-length, <code>S</code> key block, <code>X</code>/<code>Y</code> legacy), and the simulator ships with the standard Thales test LMK set so every example in the Thales documentation reproduces.</p>
<h2 id="complete-list-of-implemented-payshield-host-commands">Complete list of implemented payShield host commands</h2>
<h3 id="diagnostics-info-commands">Diagnostics &amp; Info Commands</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Command</th>
<th>Response</th>
<th>Name</th>
<th>What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>NC</code></td>
<td><code>ND</code></td>
<td>Diagnostic Test</td>
<td>Health check. Returns <code>00</code> if the HSM and LMK are functioning correctly.</td>
</tr>
<tr>
<td><code>NO</code></td>
<td><code>NP</code></td>
<td>Reserved</td>
<td>Reserved diagnostic command.</td>
</tr>
<tr>
<td><code>VR</code></td>
<td><code>VS</code></td>
<td>Version Info</td>
<td>Returns firmware version and serial number of the emulated HSM.</td>
</tr>
<tr>
<td><code>VT</code></td>
<td><code>VU</code></td>
<td>View LMK Table</td>
<td>Displays Key Check Values (KCVs) of all 40 loaded LMK pairs.</td>
</tr>
<tr>
<td><code>GK</code></td>
<td><code>GL</code></td>
<td>Generate LMK Component</td>
<td>Generates a random LMK component for key loading ceremonies.</td>
</tr>
</tbody>
</table></div><h3 id="key-management-commands">Key Management Commands</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Command</th>
<th>Response</th>
<th>Name</th>
<th>What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>A0</code></td>
<td><code>A1</code></td>
<td>Generate Key</td>
<td>Generates a new DES/3DES key encrypted under LMK. Optionally also encrypted under a ZMK for transport.</td>
</tr>
<tr>
<td><code>A6</code></td>
<td><code>A7</code></td>
<td>Import Key</td>
<td>Imports a key encrypted under ZMK and re-encrypts it under LMK.</td>
</tr>
<tr>
<td><code>A8</code></td>
<td><code>A9</code></td>
<td>Export Key</td>
<td>Exports a key from LMK encryption to ZMK encryption for transport to another zone.</td>
</tr>
<tr>
<td><code>BU</code></td>
<td><code>BV</code></td>
<td>Generate KCV</td>
<td>Generates a Key Check Value (KCV) for a given key. Used to verify key integrity.</td>
</tr>
<tr>
<td><code>BW</code></td>
<td><code>BX</code></td>
<td>Translate Key (LMK)</td>
<td>Translates a key from old LMK encryption to new LMK encryption during LMK migration.</td>
</tr>
<tr>
<td><code>GC</code></td>
<td><code>GD</code></td>
<td>Generate Components</td>
<td>Generates N random key components. Used in split-knowledge key ceremonies.</td>
</tr>
<tr>
<td><code>FK</code></td>
<td><code>FL</code></td>
<td>Form Key from Components</td>
<td>XORs 2 or 3 key components together to form a working key under LMK.</td>
</tr>
</tbody>
</table></div><h3 id="pin-block-operations">PIN Block Operations</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Command</th>
<th>Response</th>
<th>Name</th>
<th>What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>BA</code></td>
<td><code>BB</code></td>
<td>Encrypt PIN Block</td>
<td>Encrypts a clear-text PIN into a PIN block under TPK or ZPK.</td>
</tr>
<tr>
<td><code>CA</code></td>
<td><code>CB</code></td>
<td>Translate PIN (TPK \u2192 ZPK)</td>
<td>Re-encrypts a PIN block from Terminal PIN Key to Zone PIN Key.</td>
</tr>
<tr>
<td><code>CI</code></td>
<td><code>CJ</code></td>
<td>Translate PIN (ZPK \u2192 TPK)</td>
<td>Re-encrypts a PIN block from Zone PIN Key to Terminal PIN Key.</td>
</tr>
<tr>
<td><code>BC</code></td>
<td><code>BD</code></td>
<td>Translate PIN Block</td>
<td>Translates PIN block between encryption keys.</td>
</tr>
<tr>
<td><code>G0</code></td>
<td><code>G1</code></td>
<td>Translate PIN (DUKPT \u2192 ZPK)</td>
<td>Translates a DUKPT-encrypted PIN block to ZPK encryption.</td>
</tr>
<tr>
<td><code>JC</code></td>
<td><code>JD</code></td>
<td>Translate PIN (TPK \u2192 LMK)</td>
<td>Re-encrypts a TPK-encrypted PIN block under LMK.</td>
</tr>
<tr>
<td><code>JE</code></td>
<td><code>JF</code></td>
<td>Translate PIN (ZPK \u2192 LMK)</td>
<td>Re-encrypts a ZPK-encrypted PIN block under LMK.</td>
</tr>
<tr>
<td><code>JG</code></td>
<td><code>JH</code></td>
<td>Translate PIN (LMK \u2192 ZPK)</td>
<td>Re-encrypts an LMK-encrypted PIN to a ZPK PIN block.</td>
</tr>
<tr>
<td><code>NG</code></td>
<td><code>NH</code></td>
<td>Decrypt PIN (LMK \u2192 Clear)</td>
<td>Decrypts an LMK-encrypted PIN to clear text for PIN mailer printing, returning a reference number instead of the account number.</td>
</tr>
</tbody>
</table></div><h3 id="pin-verification-commands">PIN Verification Commands</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Command</th>
<th>Response</th>
<th>Name</th>
<th>What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>DA</code></td>
<td><code>DB</code></td>
<td>Verify PIN (IBM 3624)</td>
<td>Verifies a PIN using the IBM 3624 natural PIN method with offset data.</td>
</tr>
<tr>
<td><code>DC</code></td>
<td><code>DD</code></td>
<td>Verify PIN (VISA PVV)</td>
<td>Verifies a PIN against a VISA Pin Verification Value (PVV).</td>
</tr>
</tbody>
</table></div><h3 id="pin-generation-commands">PIN Generation Commands</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Command</th>
<th>Response</th>
<th>Name</th>
<th>What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>DE</code></td>
<td><code>DF</code></td>
<td>Generate IBM PIN Offset</td>
<td>Generates an IBM 3624 PIN offset. Used for PIN issuance.</td>
</tr>
<tr>
<td><code>DG</code></td>
<td><code>DH</code></td>
<td>Generate VISA PVV</td>
<td>Generates a VISA Pin Verification Value for a given PIN.</td>
</tr>
<tr>
<td><code>EE</code></td>
<td><code>EF</code></td>
<td>Derive PIN from Offset</td>
<td>Derives the natural PIN from an IBM 3624 offset and validation data.</td>
</tr>
</tbody>
</table></div><h3 id="data-encryption-decryption-commands">Data Encryption / Decryption Commands</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Command</th>
<th>Response</th>
<th>Name</th>
<th>What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>M0</code></td>
<td><code>M1</code></td>
<td>Encrypt Data Block</td>
<td>Encrypts a data block using ZEK, DEK, or BDK in ECB or CBC mode.</td>
</tr>
<tr>
<td><code>M2</code></td>
<td><code>M3</code></td>
<td>Decrypt Data Block</td>
<td>Decrypts a data block using ZEK, DEK, or BDK.</td>
</tr>
<tr>
<td><code>M4</code></td>
<td><code>M5</code></td>
<td>Translate Data Block</td>
<td>Re-encrypts data from one key to another (e.g. DUKPT to ZEK).</td>
</tr>
</tbody>
</table></div><h3 id="mac-operations">MAC Operations</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Command</th>
<th>Response</th>
<th>Name</th>
<th>What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>M6</code></td>
<td><code>M7</code></td>
<td>Generate MAC</td>
<td>Generates a MAC using ZAK or TAK with ISO 9797 Algorithm 1 or 3.</td>
</tr>
<tr>
<td><code>M8</code></td>
<td><code>M9</code></td>
<td>Verify MAC</td>
<td>Verifies a MAC value against the original data and key.</td>
</tr>
<tr>
<td><code>MY</code></td>
<td><code>MZ</code></td>
<td>MAC Variants</td>
<td>Additional MAC algorithm and format variants.</td>
</tr>
</tbody>
</table></div><h3 id="hashing-commands">Hashing Commands</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Command</th>
<th>Response</th>
<th>Name</th>
<th>What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>GM</code></td>
<td><code>GN</code></td>
<td>Hash Data</td>
<td>Computes a hash digest of the input data.</td>
</tr>
</tbody>
</table></div><h3 id="rsa-asymmetric-commands">RSA / Asymmetric Commands</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Command</th>
<th>Response</th>
<th>Name</th>
<th>What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>EI</code></td>
<td><code>EJ</code></td>
<td>Generate RSA Key Pair</td>
<td>Generates an RSA public/private key pair. Private key encrypted under LMK.</td>
</tr>
<tr>
<td><code>EO</code></td>
<td><code>EP</code></td>
<td>Import RSA Public Key</td>
<td>Imports a DER-encoded RSA public key into the HSM.</td>
</tr>
<tr>
<td><code>EW</code></td>
<td><code>EX</code></td>
<td>Generate Signature</td>
<td>Creates an RSA or ECDSA digital signature over input data.</td>
</tr>
<tr>
<td><code>EY</code></td>
<td><code>EZ</code></td>
<td>Validate Signature</td>
<td>Validates an RSA or ECDSA signature against the original data.</td>
</tr>
</tbody>
</table></div><h3 id="dynamic-cvv-cvc">Dynamic CVV/CVC</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Command</th>
<th>Response</th>
<th>Name</th>
<th>What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>PM</code></td>
<td><code>PN</code></td>
<td>Verify Dynamic CVV/CVC</td>
<td>Verifies Visa dCVV or MasterCard CVC3 values for contactless transactions.</td>
</tr>
</tbody>
</table></div><h3 id="user-storage-commands">User Storage Commands</h3>
<div class="table-wrapper"><table><thead>
<tr>
<th>Command</th>
<th>Response</th>
<th>Name</th>
<th>What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>LA</code></td>
<td><code>LB</code></td>
<td>Load to Storage</td>
<td>Stores a key or data at a specified storage index (000\u2013FFF).</td>
</tr>
<tr>
<td><code>LE</code></td>
<td><code>LF</code></td>
<td>Read from Storage</td>
<td>Retrieves data from a specified storage index.</td>
</tr>
<tr>
<td><code>LD</code></td>
<td><code>LM</code></td>
<td>Delete from Storage</td>
<td>Deletes the entry at a specified storage index.</td>
</tr>
</tbody>
</table></div>`;var e=`<h2 id="error-codes-complete-list">Error codes, complete list</h2>
<p>The two characters after the response code. <code>00</code> is success; <code>01</code> is the one to read carefully, since it is a verification failure (wrong PIN, MAC or CVV) and not a fault.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>Error</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>00</code></td>
<td>No Error</td>
</tr>
<tr>
<td><code>01</code></td>
<td>Verification failure or warning of imported key parity error</td>
</tr>
<tr>
<td><code>04</code></td>
<td>Invalid key type code</td>
</tr>
<tr>
<td><code>05</code></td>
<td>Invalid key length flag</td>
</tr>
<tr>
<td><code>10</code></td>
<td>Source key parity error</td>
</tr>
<tr>
<td><code>11</code></td>
<td>Destination key parity error or key all zeros</td>
</tr>
<tr>
<td><code>12</code></td>
<td>Contents of user storage not available. Reset, power-down or overwrite</td>
</tr>
<tr>
<td><code>13</code></td>
<td>Invalid LMK Identifier</td>
</tr>
<tr>
<td><code>14</code></td>
<td>PIN encrypted under LMK pair 02-03 is invalid</td>
</tr>
<tr>
<td><code>15</code></td>
<td>Invalid input data (invalid format, invalid characters, or not enough data provided)</td>
</tr>
<tr>
<td><code>16</code></td>
<td>Console or printer not ready or not connected</td>
</tr>
<tr>
<td><code>17</code></td>
<td>HSM not in the Authorised state, or not enabled for clear PIN output, or both</td>
</tr>
<tr>
<td><code>18</code></td>
<td>Document format definition not loaded</td>
</tr>
<tr>
<td><code>19</code></td>
<td>Specified Diebold Table is invalid</td>
</tr>
<tr>
<td><code>20</code></td>
<td>PIN block does not contain valid values</td>
</tr>
<tr>
<td><code>21</code></td>
<td>Invalid index value, or index/block count would cause an overflow condition</td>
</tr>
<tr>
<td><code>22</code></td>
<td>Invalid account number</td>
</tr>
<tr>
<td><code>23</code></td>
<td>Invalid PIN block format code</td>
</tr>
<tr>
<td><code>24</code></td>
<td>PIN is fewer than 4 or more than 12 digits in length</td>
</tr>
<tr>
<td><code>25</code></td>
<td>Decimalisation Table error</td>
</tr>
<tr>
<td><code>26</code></td>
<td>Invalid key scheme</td>
</tr>
<tr>
<td><code>27</code></td>
<td>Incompatible key length</td>
</tr>
<tr>
<td><code>28</code></td>
<td>Invalid key type</td>
</tr>
<tr>
<td><code>29</code></td>
<td>Key function not permitted</td>
</tr>
<tr>
<td><code>30</code></td>
<td>Invalid reference number</td>
</tr>
<tr>
<td><code>31</code></td>
<td>Insufficient solicitation entries for batch</td>
</tr>
<tr>
<td><code>33</code></td>
<td>LMK key change storage is corrupted</td>
</tr>
<tr>
<td><code>39</code></td>
<td>Fraud detection</td>
</tr>
<tr>
<td><code>40</code></td>
<td>Invalid checksum</td>
</tr>
<tr>
<td><code>41</code></td>
<td>Internal hardware/software error: bad RAM, invalid error codes, etc.</td>
</tr>
<tr>
<td><code>42</code></td>
<td>DES failure</td>
</tr>
<tr>
<td><code>47</code></td>
<td>Algorithm not licensed</td>
</tr>
<tr>
<td><code>49</code></td>
<td>Private key error, report to supervisor</td>
</tr>
<tr>
<td><code>51</code></td>
<td>Invalid message header</td>
</tr>
<tr>
<td><code>65</code></td>
<td>Transaction Key Scheme set to None</td>
</tr>
<tr>
<td><code>67</code></td>
<td>Command not licensed</td>
</tr>
<tr>
<td><code>68</code></td>
<td>Command has been disabled</td>
</tr>
<tr>
<td><code>69</code></td>
<td>PIN block format has been disabled</td>
</tr>
<tr>
<td><code>74</code></td>
<td>Invalid digest info syntax (no hash mode only)</td>
</tr>
<tr>
<td><code>75</code></td>
<td>Single length key masquerading as double or triple length key</td>
</tr>
<tr>
<td><code>76</code></td>
<td>Public key length error</td>
</tr>
<tr>
<td><code>77</code></td>
<td>Clear data block error</td>
</tr>
<tr>
<td><code>78</code></td>
<td>Private key length error</td>
</tr>
<tr>
<td><code>79</code></td>
<td>Hash algorithm object identifier error</td>
</tr>
<tr>
<td><code>80</code></td>
<td>Data length error. The amount of MAC data (or other data) is greater than or less than the expected amount.</td>
</tr>
<tr>
<td><code>81</code></td>
<td>Invalid certificate header</td>
</tr>
<tr>
<td><code>82</code></td>
<td>Invalid check value length</td>
</tr>
<tr>
<td><code>83</code></td>
<td>Key block format error</td>
</tr>
<tr>
<td><code>84</code></td>
<td>Key block check value error</td>
</tr>
<tr>
<td><code>85</code></td>
<td>Invalid OAEP Mask Generation Function</td>
</tr>
<tr>
<td><code>86</code></td>
<td>Invalid OAEP MGF Hash Function</td>
</tr>
<tr>
<td><code>87</code></td>
<td>OAEP Parameter Error</td>
</tr>
<tr>
<td><code>90</code></td>
<td>Data parity error in the request message received by the HSM</td>
</tr>
<tr>
<td><code>91</code></td>
<td>Longitudinal Redundancy Check (LRC) character does not match the value computed over the input data (when the HSM has received a transparent async packet)</td>
</tr>
<tr>
<td><code>92</code></td>
<td>The Count value (for the Command/Data field) is not between limits, or is not correct (when the HSM has received a transparent async packet)</td>
</tr>
<tr>
<td><code>A1</code></td>
<td>Incompatible LMK schemes</td>
</tr>
<tr>
<td><code>A2</code></td>
<td>Incompatible LMK identifiers</td>
</tr>
<tr>
<td><code>A3</code></td>
<td>Incompatible keyblock LMK identifiers</td>
</tr>
<tr>
<td><code>A4</code></td>
<td>Key block authentication failure</td>
</tr>
<tr>
<td><code>A5</code></td>
<td>Incompatible key length</td>
</tr>
<tr>
<td><code>A6</code></td>
<td>Invalid key usage</td>
</tr>
<tr>
<td><code>A7</code></td>
<td>Invalid algorithm</td>
</tr>
<tr>
<td><code>A8</code></td>
<td>Invalid mode of use</td>
</tr>
<tr>
<td><code>A9</code></td>
<td>Invalid key version number</td>
</tr>
<tr>
<td><code>AA</code></td>
<td>Invalid export field</td>
</tr>
<tr>
<td><code>AB</code></td>
<td>Invalid number of optional blocks</td>
</tr>
<tr>
<td><code>AC</code></td>
<td>Optional header block error</td>
</tr>
<tr>
<td><code>AD</code></td>
<td>Key status optional block error</td>
</tr>
<tr>
<td><code>AE</code></td>
<td>Invalid start date/time</td>
</tr>
<tr>
<td><code>AF</code></td>
<td>Invalid end date/time</td>
</tr>
<tr>
<td><code>B0</code></td>
<td>Invalid encryption mode</td>
</tr>
<tr>
<td><code>B1</code></td>
<td>Invalid authentication mode</td>
</tr>
<tr>
<td><code>B2</code></td>
<td>Miscellaneous keyblock error</td>
</tr>
<tr>
<td><code>B3</code></td>
<td>Invalid number of optional blocks</td>
</tr>
<tr>
<td><code>B4</code></td>
<td>Optional block data error</td>
</tr>
<tr>
<td><code>B5</code></td>
<td>Incompatible components</td>
</tr>
<tr>
<td><code>B6</code></td>
<td>Incompatible key status optional blocks</td>
</tr>
<tr>
<td><code>B7</code></td>
<td>Invalid change field</td>
</tr>
<tr>
<td><code>B8</code></td>
<td>Invalid old value</td>
</tr>
<tr>
<td><code>B9</code></td>
<td>Invalid new value</td>
</tr>
<tr>
<td><code>BA</code></td>
<td>No key status block in the keyblock</td>
</tr>
<tr>
<td><code>BB</code></td>
<td>Invalid wrapping key</td>
</tr>
<tr>
<td><code>BC</code></td>
<td>Repeated optional block</td>
</tr>
<tr>
<td><code>BD</code></td>
<td>Incompatible key types</td>
</tr>
</tbody>
</table></div><h2 id="how-to-use-this-with-the-tools">How to use this with the tools</h2>
<ul>
<li><strong>Run them without an HSM:</strong> the <a href="/simulator/hsm">HSM simulator</a> answers every command in this list over TCP/IP from a device profile, with LMK storage, so a host application under test needs no hardware.</li>
<li><strong>Send them by hand:</strong> the <a href="/simulator/hsm-command-console">HSM command console</a> builds, sends and decodes payShield commands interactively, chains them into scenarios and runs load tests; it also speaks Futurex, SafeNet Luna, Utimaco and nCipher dialects.</li>
<li><strong>Reproduce the cryptography in the browser:</strong> the <a href="/tools/app/thales-keys">Thales key calculator</a> (keys under LMK variants), <a href="/tools/app/thales-key-blocks">Thales key blocks</a>, <a href="/tools/app/thales-rsa">Thales RSA</a>, the <a href="/tools/app/pin-block-calculator">PIN block calculator</a>, <a href="/tools/app/pin-pvv">PVV</a>, <a href="/tools/app/cvv-calculator">CVV</a> and the <a href="/tools/app/iso-9797-1-mac">MAC calculators</a> compute what the commands compute, so a response can be checked value by value.</li>
</ul>
<h2 id="frequently-asked-questions">Frequently asked questions</h2>
<h3 id="what-does-the-payshield-nc-command-do">What does the payShield NC command do?</h3>
<p>A diagnostic: the HSM answers <code>ND</code> with error <code>00</code> and the LMK check value plus firmware version. Hosts send it at start-up and as a keep-alive to prove the link and the LMK are right before any key work.</p>
<h3 id="how-is-the-response-code-derived-from-the-command-code">How is the response code derived from the command code?</h3>
<p>The second character is incremented by one: <code>A0</code> to <code>A1</code>, <code>CA</code> to <code>CB</code>, <code>NC</code> to <code>ND</code>, <code>M0</code> to <code>M1</code>. The response then carries a two-character error code, <code>00</code> for success.</p>
<h3 id="what-is-the-difference-between-a0-and-a6">What is the difference between A0 and A6?</h3>
<p><code>A0</code> generates a new random key of a given type and returns it encrypted under the LMK (and optionally under a ZMK or TMK for export). <code>A6</code> imports a key that arrived encrypted under a ZMK or TMK and returns it under the LMK, with its check value.</p>
<h3 id="does-the-simulator-implement-key-blocks-or-only-variant-lmks">Does the simulator implement key blocks or only variant LMKs?</h3>
<p>Both: keys can be presented under the variant LMK (<code>U</code>/<code>T</code> schemes) or as <code>S</code> key blocks, matching a payShield 10K configured either way. The <a href="/tools/app/thales-key-blocks">Thales key block tool</a> decodes the key block header fields.</p>
<h3 id="which-commands-verify-a-pin">Which commands verify a PIN?</h3>
<p><code>DA</code> verifies a PIN with the IBM 3624 offset method and <code>DC</code> with the Visa PVV method; <code>DE</code> and <code>DG</code> generate the offset and the PVV at issuance, and <code>EE</code> derives the natural PIN from an offset. The matching browser tools (<a href="/tools/app/pin-pvv">PVV</a>, <a href="/tools/app/pin-offset-ibm-3624">IBM 3624 offset</a>) show the same computation step by step.</p>
<p>Related: <a href="/blogs/hsm-simulator-payshield-commands">payShield commands in ISO8583Studio</a>, <a href="/blogs/hsm-simulator-key-management">HSM simulator key management</a>, <a href="/blogs/hsm-simulator-pin-operations">HSM simulator PIN operations</a>, <a href="/blogs/thales-hsm-key-calculator">Thales HSM key calculator</a>.</p>
`;var d=[{id:`complete-list-of-implemented-payshield-host-commands`,text:`Complete list of implemented payShield host commands`},{id:`error-codes-complete-list`,text:`Error codes, complete list`},{id:`how-to-use-this-with-the-tools`,text:`How to use this with the tools`},{id:`frequently-asked-questions`,text:`Frequently asked questions`}];var n=[{id:`/simulator/hsm`,label:`HSM Simulator`,blurb:`A Thales payShield 10K emulator: send host commands over TCP and read the decoded request and response.`,href:`/simulator/hsm`},{id:`thales-keys`,label:`Thales Keys`,blurb:`Thales payShield key handling: encrypt and decrypt keys under LMK variants, derive types such as ZMK, ZPK and TMK, and check KCVs.`,href:`/tools/app/thales-keys`}];export{t as html,e as tail,d as toc,n as tools};