var e=`<p>ISO8583Studio is a free, open-source (AGPL v3) desktop app for payment testing: host, HSM, HSM console, POS and APDU simulators plus calculators for EMV, cryptography and keys. This guide installs version <strong>1.0.18</strong> on Windows, macOS or Linux, verifies the download, and gets you to a first useful result. Everything below comes from the <a href="/download">download page</a>, which always offers the current installers.</p>
<h2 id="which-file-to-download">Which file to download</h2>
<div class="table-wrapper"><table><thead>
<tr>
<th>System</th>
<th>File</th>
<th>Size</th>
<th>Requirements</th>
</tr>
</thead>
<tbody>
<tr>
<td>Windows</td>
<td><code>ISO8583Studio-1.0.18.exe</code></td>
<td>about 250 MB</td>
<td>Windows 10 or later, 64-bit</td>
</tr>
<tr>
<td>macOS, Apple silicon (M1 and later)</td>
<td><code>ISO8583Studio-1.0.18-arm64.dmg</code></td>
<td>about 270 MB</td>
<td>macOS 10.14 or later</td>
</tr>
<tr>
<td>macOS, Intel (also runs on Apple silicon)</td>
<td><code>ISO8583Studio-1.0.18.dmg</code></td>
<td>about 270 MB</td>
<td>macOS 10.14 or later</td>
</tr>
<tr>
<td>Debian, Ubuntu and derivatives (amd64)</td>
<td><code>ISO8583Studio-1.0.18.deb</code></td>
<td>about 230 MB</td>
<td>64-bit x86</td>
</tr>
</tbody>
</table></div><p>The Java runtime is bundled, so nothing else needs installing. Plan for 512 MB of free memory (2 GB if you run load tests) and about 100 MB of disk once installed.</p>
<p>On a Mac with Apple silicon, take the arm64 build: it runs natively and starts faster. The Intel build also works there, through Rosetta.</p>
`;var t=`<h2 id="worked-example-verify-the-download">Worked example: verify the download</h2>
<p>The download page lists a SHA-256 checksum for each installer. Checking it confirms the file arrived complete and is the published one. The values below are for 1.0.18 and serve as the example; every release has its own, so compare against the table on the <a href="/download">download page</a> for the version you downloaded.</p>
<div class="table-wrapper"><table><thead>
<tr>
<th>File</th>
<th>SHA-256</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>ISO8583Studio-1.0.18.exe</code></td>
<td><code>8a0c9e4e8909bc62791da47cead8da8654d7db7decaf4da82e51d64a0146fcd1</code></td>
</tr>
<tr>
<td><code>ISO8583Studio-1.0.18.dmg</code></td>
<td><code>39ba0a33dc3aa9c7e788bfe4394d94bc47bf8bbf407b391df7de5603aa5af919</code></td>
</tr>
<tr>
<td><code>ISO8583Studio-1.0.18-arm64.dmg</code></td>
<td><code>6ad8ccdab4b5f4d60d8c6416f565e750aa6f52cd3baedf6a257bf1e9341247ba</code></td>
</tr>
<tr>
<td><code>ISO8583Studio-1.0.18.deb</code></td>
<td><code>227ae6b2b91eb2407ffd0d81238eb79208833ea575d1a6a696fee45262bc7de7</code></td>
</tr>
</tbody>
</table></div><p><strong>Windows (PowerShell):</strong></p>
<figure class="code-block"><figcaption>powershell</figcaption><pre><code>Get-FileHash .\\ISO8583Studio-1.0.18.exe -Algorithm SHA256
</code></pre></figure>
<figure class="code-block"><figcaption>text</figcaption><pre><code>Algorithm  Hash                                                              Path
---------  ----                                                              ----
SHA256     8A0C9E4E8909BC62791DA47CEAD8DA8654D7DB7DECAF4DA82E51D64A0146FCD1  C:\\Users\\...\\ISO8583Studio-1.0.18.exe
</code></pre></figure>
<p>PowerShell prints the hash in capitals; compare it ignoring case.</p>
<p><strong>macOS (Terminal):</strong></p>
<figure class="code-block"><figcaption>bash</figcaption><pre><code>shasum -a 256 ~/Downloads/ISO8583Studio-1.0.18-arm64.dmg
</code></pre></figure>
<figure class="code-block"><figcaption>text</figcaption><pre><code>6ad8ccdab4b5f4d60d8c6416f565e750aa6f52cd3baedf6a257bf1e9341247ba  /Users/you/Downloads/ISO8583Studio-1.0.18-arm64.dmg
</code></pre></figure>
<p><strong>Linux:</strong></p>
<figure class="code-block"><figcaption>bash</figcaption><pre><code>echo &quot;227ae6b2b91eb2407ffd0d81238eb79208833ea575d1a6a696fee45262bc7de7  ISO8583Studio-1.0.18.deb&quot; | sha256sum -c
</code></pre></figure>
<figure class="code-block"><figcaption>text</figcaption><pre><code>ISO8583Studio-1.0.18.deb: OK
</code></pre></figure>
<p>If the hash does not match, delete the file and download it again. Do not install a file whose checksum fails.</p>
<h2 id="windows">Windows</h2>
<ol>
<li>Run <code>ISO8583Studio-1.0.18.exe</code> and follow the installer.</li>
<li>The installer is not code-signed, so SmartScreen may show &quot;Windows protected your PC&quot;. Click <strong>More info</strong>, check the file name, then <strong>Run anyway</strong>.</li>
<li>Start ISO8583Studio from the Start menu.</li>
<li>The first time you start a simulator that listens on a port, Windows Firewall asks whether to allow it. Allow it on private networks if terminals or other machines on your network will connect; for tests on the same machine it does not matter.</li>
</ol>
<h2 id="macos">macOS</h2>
<ol>
<li>Open the <code>.dmg</code> and drag <strong>ISO8583Studio</strong> into <strong>Applications</strong>.</li>
<li>The app is not notarized, so the first launch is blocked by Gatekeeper. Either right-click the app in Applications and choose <strong>Open</strong>, then <strong>Open</strong> again in the dialog, or try to open it once and then go to <strong>System Settings \u2192 Privacy &amp; Security</strong> and click <strong>Open Anyway</strong>.</li>
<li>After the first launch it opens normally.</li>
<li>If you save or load files in Desktop or Documents, macOS asks for folder access the first time. Allow it for the folders you use.</li>
</ol>
<h2 id="linux">Linux</h2>
<p>On Debian, Ubuntu and derivatives:</p>
<figure class="code-block"><figcaption>bash</figcaption><pre><code>sudo dpkg -i ISO8583Studio-1.0.18.deb
</code></pre></figure>
<p>If <code>dpkg</code> reports missing dependencies, run <code>sudo apt-get install -f</code> to fetch them. The app then appears in your application menu.</p>
<p>For other distributions (Fedora, Arch and others) there is no package yet. Build from source with JDK 17 or later:</p>
<figure class="code-block"><figcaption>bash</figcaption><pre><code>git clone https://github.com/hpkaushik121/Iso8583studio.git
cd Iso8583studio
./gradlew run                          # run directly
./gradlew :composeApp:packageDeb       # or build a package
</code></pre></figure>
<h2 id="first-launch">First launch</h2>
<p>The first time the app starts, it asks <strong>Share anonymous usage analytics?</strong> It lists what would be reported (which tools you open, success or failure of calculations, app and OS version, approximate location, a random device ID) and what is never collected: card numbers, PINs, keys, cryptograms, message contents, hostnames or file paths. Choose <strong>Enable analytics</strong> or <strong>No thanks</strong>. You can change it later under <strong>Settings</strong>.</p>
<p>The home screen groups the tools into <strong>Payment Simulators</strong>, <strong>EMV &amp; Card Tools</strong>, <strong>Cryptographic Tools</strong>, <strong>Key Management</strong>, <strong>Payment Utilities</strong> and <strong>Data Converters</strong>, with a search box. Tools open in tabs, so you can keep a simulator running while you use a calculator next to it.</p>
<h2 id="a-first-useful-result-in-five-minutes">A first useful result in five minutes</h2>
<p>Pick the one that matches your work:</p>
<ul>
<li><strong>Integrating a terminal or switch:</strong> open <strong>Host Simulator</strong>, create a configuration in Server mode on a free port, add a 0200 rule and point your client at it. The <a href="/blogs/host-simulator-setup-guide">setup guide</a> gives the exact settings and a test message.</li>
<li><strong>Calling an HSM:</strong> open <strong>HSM Simulator</strong>, start it on port 8080, generate an LMK on <strong>Key Management</strong>, and send <code>0000NO00</code>. The <a href="/blogs/hsm-simulator-introduction">HSM introduction</a> decodes the reply.</li>
<li><strong>Chip cards:</strong> open <strong>APDU Simulator</strong> with the built-in Visa test profile in loopback mode and send a SELECT. See <a href="/blogs/apdu-simulator-smart-card-commands">APDU commands</a>.</li>
<li><strong>Just a calculation:</strong> many of the calculators also run in the browser at <a href="/tools/app">/tools/app</a>, for example the <a href="/tools/app/bitmap-calculator">bitmap calculator</a> or the <a href="/tools/app/pin-block-calculator">PIN block calculator</a>, with no install.</li>
</ul>
<h2 id="updating">Updating</h2>
<p>Download the new installer from the <a href="/download">download page</a> and install it over the old version. On Linux, <code>sudo dpkg -i</code> with the new <code>.deb</code> upgrades in place. Before upgrading, export any simulator configurations you care about from their configuration lists, so you have a copy.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Intel <code>.dmg</code> on an Apple silicon Mac by accident.</strong> It works, but slower; use the arm64 build.</li>
<li><strong>Skipping the checksum.</strong> A truncated download can install and then fail in odd ways.</li>
<li><strong>Dismissing the firewall prompt on Windows.</strong> Remote clients then cannot connect to simulators. Allow the app in Windows Defender Firewall settings.</li>
<li><strong>Expecting an AppImage or RPM.</strong> Only a <code>.deb</code> is published for Linux; other distributions build from source.</li>
<li><strong>Using real card data or production keys.</strong> The simulators log clear values for debugging. Use test data.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="is-iso8583studio-free">Is ISO8583Studio free?</h3>
<p>Yes. It is free and open source under the AGPL v3, with no account or licence key.</p>
<h3 id="does-it-need-internet-access">Does it need internet access?</h3>
<p>No. Simulators and calculators work offline. If you enable analytics, usage events are sent when a connection is available.</p>
<h3 id="which-java-version-do-i-need">Which Java version do I need?</h3>
<p>None for the installers: the runtime is bundled. Building from source needs JDK 17 or later.</p>
<h3 id="where-is-the-version-number">Where is the version number?</h3>
<p>The current release is shown on the <a href="/download">download page</a> and in the app's About dialog. This guide covers 1.0.18.</p>
<h3 id="can-i-run-it-on-windows-on-arm-or-linux-on-arm">Can I run it on Windows on ARM or Linux on ARM?</h3>
<p>There are no ARM installers for Windows or Linux. Building from source with a JDK for your platform may work but is not a published configuration.</p>
`;var o=[{id:`which-file-to-download`,text:`Which file to download`},{id:`worked-example-verify-the-download`,text:`Worked example: verify the download`},{id:`windows`,text:`Windows`},{id:`macos`,text:`macOS`},{id:`linux`,text:`Linux`},{id:`first-launch`,text:`First launch`},{id:`a-first-useful-result-in-five-minutes`,text:`A first useful result in five minutes`},{id:`updating`,text:`Updating`},{id:`common-mistakes`,text:`Common mistakes`},{id:`faq`,text:`FAQ`}];var n=[{id:`/tools/app`,label:`Browser tools`,blurb:`The calculators and decoders of the desktop app, running in the browser with nothing to install.`,href:`/tools/app`}];export{e as html,t as tail,o as toc,n as tools};