var e=`<p>Many payment stacks now have a JSON or XML API at the edge and ISO 8583 behind it. ISO8583Studio's <a href="/simulator/host">Host Simulator</a> can sit on either side. In REST mode it accepts HTTP requests, maps the JSON or XML body onto ISO 8583 fields with a YAML file, runs the same transaction rules it uses for TCP, and returns the response in the same format. This post sets that up end to end with a <code>curl</code> request and the exact mapping file.</p>
<h2 id="how-rest-mode-works">How REST mode works</h2>
<ol>
<li>On <strong>Transmission Settings</strong>, set the incoming connection type to <strong>REST API</strong> and give it an IP address and port, as for TCP.</li>
<li>The simulator accepts HTTP/1.1 requests on that port, on any path. It reads the request line, the headers and the body.</li>
<li>The body is decoded with the incoming <strong>message format</strong> chosen in the <strong>ISO8583 Template</strong> tab: <strong>Json</strong>, <strong>Xml</strong>, <strong>Hex</strong> (hex string of the ISO message), <strong>Misc.</strong> (delimited key-value pairs) or <strong>Default</strong> (raw ISO bytes). Json, Xml and Misc. need a YAML mapping; Hex and Default use the binary field template directly.</li>
<li>A transaction rule is selected, either by MTI and processing code (as for TCP) or by <strong>REST API matching</strong> on path, method, query string, headers and body values.</li>
<li>The response fields are packed back into the same format and sent with status <code>200 OK</code>, a <code>Content-Length</code> header and <code>Connection: close</code>.</li>
</ol>
<p>The HTTP status is always 200. The business outcome travels in the body, in whatever key you map field 39 to. If your client treats non-2xx statuses as declines, that path needs a different test setup.</p>
`;var t=`<h2 id="the-yaml-mapping">The YAML mapping</h2>
<p>The mapping says which JSON key holds the MTI and each ISO field. Keys can be flat (<code>key</code>), nested with dots (<code>nestedKey</code>), or HTTP headers (<code>header</code>). Upload it with <strong>Upload YAML</strong> in the template tab, or start from <strong>Download Template</strong>, which generates a mapping for every field in your template.</p>
<figure class="code-block"><figcaption>yaml</figcaption><pre><code>formatType: JSON
mti:
  nestedKey: header.messageType
fieldMappings:
  &quot;2&quot;:
    nestedKey: card.pan
  &quot;3&quot;:
    key: processingCode
  &quot;4&quot;:
    nestedKey: transaction.amount
  &quot;11&quot;:
    nestedKey: header.traceNumber
  &quot;37&quot;:
    key: rrn
  &quot;38&quot;:
    key: authCode
  &quot;39&quot;:
    key: responseCode
  &quot;41&quot;:
    key: terminalId
settings:
  prettyPrint: true
  encoding: UTF-8
</code></pre></figure>
<p>Field values are converted with the field template underneath, so a fixed numeric field that arrives short is zero-filled: <code>&quot;amount&quot;: &quot;2500&quot;</code> becomes field 4 <code>000000002500</code>.</p>
<h2 id="worked-example-a-json-purchase">Worked example: a JSON purchase</h2>
<h3 id="the-rule">The rule</h3>
<p>In the <strong>Settings</strong> tab, add a transaction with <strong>MTI</strong> <code>0200</code>, <strong>Processing Code</strong> <code>000000</code>, and fields 3, 4, 11 and 41 = <code>[SV]</code>, 37 = <code>[AUTO]</code>, 38 = <code>[RAND]</code>, 39 = <code>00</code>. This is the same rule you would use for a TCP terminal.</p>
<h3 id="the-request">The request</h3>
<p>With the simulator listening on port 8085:</p>
<figure class="code-block"><figcaption>bash</figcaption><pre><code>curl -s -i -X POST http://127.0.0.1:8085/api/payment \\
  -H 'Content-Type: application/json' \\
  -d '{
        &quot;header&quot;: {&quot;messageType&quot;: &quot;0200&quot;, &quot;traceNumber&quot;: &quot;000123&quot;},
        &quot;card&quot;: {&quot;pan&quot;: &quot;4761739001010119&quot;},
        &quot;processingCode&quot;: &quot;000000&quot;,
        &quot;transaction&quot;: {&quot;amount&quot;: &quot;000000002500&quot;},
        &quot;terminalId&quot;: &quot;TERM0001&quot;
      }'
</code></pre></figure>
<p>The simulator parses this into an ISO message: MTI <code>0200</code>, field 2 = <code>4761739001010119</code>, 3 = <code>000000</code>, 4 = <code>000000002500</code>, 11 = <code>000123</code>, 41 = <code>TERM0001</code>. The rule matches on MTI and field 3.</p>
<h3 id="the-response">The response</h3>
<figure class="code-block"><figcaption>text</figcaption><pre><code>HTTP/1.1 200 OK
Content-Type: application/json
Content-Length: ...
Connection: close

{
  &quot;header&quot; : {
    &quot;messageType&quot; : &quot;0210&quot;,
    &quot;traceNumber&quot; : &quot;000123&quot;
  },
  &quot;processingCode&quot; : &quot;000000&quot;,
  &quot;transaction&quot; : {
    &quot;amount&quot; : &quot;000000002500&quot;
  },
  &quot;rrn&quot; : &quot;000000000001&quot;,
  &quot;authCode&quot; : &quot;482913&quot;,
  &quot;responseCode&quot; : &quot;00&quot;,
  &quot;terminalId&quot; : &quot;TERM0001&quot;
}
</code></pre></figure>
<p>Only fields on the rule appear: the PAN is not echoed because field 2 is not on the rule. The response MTI is the request MTI plus 10. Check how your build writes it in JSON and XML output (some clients receive <code>210</code> without the leading zero), and match on <code>responseCode</code> rather than the MTI string in your client tests.</p>
<p>The same rule answers a binary ISO 8583 terminal on another configuration, so a mobile front end and a POS terminal can be tested against identical host decisions.</p>
<h2 id="matching-on-path-method-and-body">Matching on path, method and body</h2>
<p>For APIs where the endpoint, not an MTI, says what the request is, turn on <strong>REST API Matching</strong> in the transaction's <strong>API</strong> tab (shown when the incoming format is Json, Xml or Misc.). Two kinds of matching are available:</p>
<p><strong>Path Matching</strong> compares the HTTP method and path, and the query parameters if you give any in the <strong>API Path</strong> field (for example <code>/api/payment?currency=USD</code>). With <strong>Exact path match</strong> ticked the path must be identical. Unticked, <code>*</code> matches any one path segment, so <code>/api/payments/*/capture</code> matches <code>/api/payments/123/capture</code>.</p>
<p><strong>Key-Value Matching</strong> checks request values with an operator: <strong>Equals</strong>, <strong>Not Equals</strong>, <strong>Contains</strong>, <strong>Starts With</strong>, <strong>Ends With</strong>, <strong>Regex</strong>, <strong>Greater Than</strong> or <strong>Less Than</strong>. A <strong>Key Path</strong> starting with <code>header.</code> reads an HTTP header (<code>header.X-Merchant-Id</code>). Any other key path reads a body value, and that value must be listed under <code>other:</code> in the YAML so the simulator extracts it:</p>
<figure class="code-block"><figcaption>yaml</figcaption><pre><code>other:
  - item:
      nestedKey: transaction.type
</code></pre></figure>
<p>With that in place, a matcher <code>transaction.type</code> <strong>Equals</strong> <code>REFUND</code> selects a refund rule, and a matcher <code>transaction.amount</code> <strong>Greater Than</strong> <code>100000</code> can select a decline rule.</p>
<p>Two rules of thumb:</p>
<ul>
<li>When <strong>Path Matching</strong> is enabled on a transaction, the path decides the match and its key-value matchers are not evaluated. Use one or the other per transaction.</li>
<li>Transactions are tried in list order and the first match wins, so put narrow rules above broad ones.</li>
</ul>
<p><strong>Response Mapping</strong> on the same tab sets extra response keys (literal values or placeholders such as <code>[SV]</code>, <code>[AUTO]</code>, <code>[TIME]</code>) for keys listed under <code>other:</code>, for API fields that have no ISO 8583 equivalent.</p>
<h2 id="the-other-direction-calling-a-rest-host">The other direction: calling a REST host</h2>
<p>In <strong>Client</strong> or <strong>Proxy</strong> mode the outgoing connection type can also be <strong>REST API</strong>. Set the <strong>Endpoint URL</strong> (must start with <code>http://</code> or <code>https://</code>), the <strong>HTTP Method</strong> and the <strong>Message Format</strong>: JSON, XML, HEX, BASE64, BINARY or FORM_DATA. In Proxy mode this turns the simulator into a bridge: a terminal speaks binary ISO 8583 over TCP on one side and the simulator posts JSON to your API on the other, logging both.</p>
<h2 id="common-mistakes">Common mistakes</h2>
<ul>
<li><strong>Expecting HTTP error statuses.</strong> REST mode always answers <code>200 OK</code>. Declines are in the body.</li>
<li><strong>Missing <code>other:</code> entries.</strong> A key-value matcher on a body key that is not listed under <code>other:</code> never sees a value and never matches.</li>
<li><strong>Combining Path Matching and key-value matchers on one transaction.</strong> Only the path is checked.</li>
<li><strong>Asserting the MTI string.</strong> Use the response code key; the JSON MTI is written as <code>210</code>.</li>
<li><strong>Forgetting that the field template still applies.</strong> JSON values are packed into the ISO fields first, so lengths and types from the template matter even though the client never sees binary.</li>
<li><strong>Keep-alive clients.</strong> Each response closes the connection. Clients that reuse connections must reconnect per request.</li>
</ul>
<h2 id="faq">FAQ</h2>
<h3 id="does-rest-mode-need-a-specific-endpoint-path">Does REST mode need a specific endpoint path?</h3>
<p>No. Any path is accepted. Paths only matter when you enable Path Matching on a transaction.</p>
<h3 id="can-i-use-xml-instead-of-json">Can I use XML instead of JSON?</h3>
<p>Yes. Choose <strong>Xml</strong> as the format and map fields the same way; <code>settings.rootElement</code> sets the root element name (for example <code>iso8583</code>). Nested keys become nested elements.</p>
<h3 id="can-a-field-come-from-an-http-header">Can a field come from an HTTP header?</h3>
<p>Yes. Use <code>header: X-Trace-Id</code> instead of <code>key</code> in the field mapping. The MTI can also come from a header.</p>
<h3 id="is-https-supported-on-the-listening-side">Is HTTPS supported on the listening side?</h3>
<p>The listener speaks plain HTTP. Put a TLS-terminating proxy in front of it if your client requires HTTPS.</p>
<h3 id="can-rest-and-tcp-share-the-same-rules">Can REST and TCP share the same rules?</h3>
<p>The rules belong to a configuration. Export them from one configuration's <strong>Settings</strong> tab and import them into another, so a TCP configuration and a REST configuration answer the same way.</p>
`;var o=[{id:`how-rest-mode-works`,text:`How REST mode works`},{id:`the-yaml-mapping`,text:`The YAML mapping`},{id:`worked-example-a-json-purchase`,text:`Worked example: a JSON purchase`},{id:`matching-on-path-method-and-body`,text:`Matching on path, method and body`},{id:`the-other-direction-calling-a-rest-host`,text:`The other direction: calling a REST host`},{id:`common-mistakes`,text:`Common mistakes`},{id:`faq`,text:`FAQ`}];var n=[{id:`/simulator/host`,label:`Host Simulator`,blurb:`An ISO 8583 host in server, client or proxy mode, with transaction rules, templates and a decoded message log.`,href:`/simulator/host`}];export{e as html,t as tail,o as toc,n as tools};