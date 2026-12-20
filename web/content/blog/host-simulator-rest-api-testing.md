---
title: "REST API Mode: Testing Payment Endpoints with JSON and XML"
description: "Use ISO8583Studio Host Simulator REST mode to exercise JSON/XML payment APIs, payloads, and realistic HTTP semantics alongside ISO workflows."
date: "2025-04-05"
updated: "2026-12-17"
tags: [REST, JSON, payment-API, host-simulator]
tools: [/simulator/host]
category: "Host Simulator"
author: "Sourabh Kaushik"
read_time: "6 min read"
---

Many payment stacks now have a JSON or XML API at the edge and ISO 8583 behind it. ISO8583Studio's [Host Simulator](/simulator/host) can sit on either side. In REST mode it accepts HTTP requests, maps the JSON or XML body onto ISO 8583 fields with a YAML file, runs the same transaction rules it uses for TCP, and returns the response in the same format. This post sets that up end to end with a `curl` request and the exact mapping file.

## How REST mode works

1. On **Transmission Settings**, set the incoming connection type to **REST API** and give it an IP address and port, as for TCP.
2. The simulator accepts HTTP/1.1 requests on that port, on any path. It reads the request line, the headers and the body.
3. The body is decoded with the incoming **message format** chosen in the **ISO8583 Template** tab: **Json**, **Xml**, **Hex** (hex string of the ISO message), **Misc.** (delimited key-value pairs) or **Default** (raw ISO bytes). Json, Xml and Misc. need a YAML mapping; Hex and Default use the binary field template directly.
4. A transaction rule is selected, either by MTI and processing code (as for TCP) or by **REST API matching** on path, method, query string, headers and body values.
5. The response fields are packed back into the same format and sent with status `200 OK`, a `Content-Length` header and `Connection: close`.

The HTTP status is always 200. The business outcome travels in the body, in whatever key you map field 39 to. If your client treats non-2xx statuses as declines, that path needs a different test setup.

## The YAML mapping

The mapping says which JSON key holds the MTI and each ISO field. Keys can be flat (`key`), nested with dots (`nestedKey`), or HTTP headers (`header`). Upload it with **Upload YAML** in the template tab, or start from **Download Template**, which generates a mapping for every field in your template.

```yaml
formatType: JSON
mti:
  nestedKey: header.messageType
fieldMappings:
  "2":
    nestedKey: card.pan
  "3":
    key: processingCode
  "4":
    nestedKey: transaction.amount
  "11":
    nestedKey: header.traceNumber
  "37":
    key: rrn
  "38":
    key: authCode
  "39":
    key: responseCode
  "41":
    key: terminalId
settings:
  prettyPrint: true
  encoding: UTF-8
```

Field values are converted with the field template underneath, so a fixed numeric field that arrives short is zero-filled: `"amount": "2500"` becomes field 4 `000000002500`.

## Worked example: a JSON purchase

### The rule

In the **Settings** tab, add a transaction with **MTI** `0200`, **Processing Code** `000000`, and fields 3, 4, 11 and 41 = `[SV]`, 37 = `[AUTO]`, 38 = `[RAND]`, 39 = `00`. This is the same rule you would use for a TCP terminal.

### The request

With the simulator listening on port 8085:

```bash
curl -s -i -X POST http://127.0.0.1:8085/api/payment \
  -H 'Content-Type: application/json' \
  -d '{
        "header": {"messageType": "0200", "traceNumber": "000123"},
        "card": {"pan": "4761739001010119"},
        "processingCode": "000000",
        "transaction": {"amount": "000000002500"},
        "terminalId": "TERM0001"
      }'
```

The simulator parses this into an ISO message: MTI `0200`, field 2 = `4761739001010119`, 3 = `000000`, 4 = `000000002500`, 11 = `000123`, 41 = `TERM0001`. The rule matches on MTI and field 3.

### The response

```text
HTTP/1.1 200 OK
Content-Type: application/json
Content-Length: ...
Connection: close

{
  "header" : {
    "messageType" : "0210",
    "traceNumber" : "000123"
  },
  "processingCode" : "000000",
  "transaction" : {
    "amount" : "000000002500"
  },
  "rrn" : "000000000001",
  "authCode" : "482913",
  "responseCode" : "00",
  "terminalId" : "TERM0001"
}
```

Only fields on the rule appear: the PAN is not echoed because field 2 is not on the rule. The response MTI is the request MTI plus 10. Check how your build writes it in JSON and XML output (some clients receive `210` without the leading zero), and match on `responseCode` rather than the MTI string in your client tests.

The same rule answers a binary ISO 8583 terminal on another configuration, so a mobile front end and a POS terminal can be tested against identical host decisions.

## Matching on path, method and body

For APIs where the endpoint, not an MTI, says what the request is, turn on **REST API Matching** in the transaction's **API** tab (shown when the incoming format is Json, Xml or Misc.). Two kinds of matching are available:

**Path Matching** compares the HTTP method and path, and the query parameters if you give any in the **API Path** field (for example `/api/payment?currency=USD`). With **Exact path match** ticked the path must be identical. Unticked, `*` matches any one path segment, so `/api/payments/*/capture` matches `/api/payments/123/capture`.

**Key-Value Matching** checks request values with an operator: **Equals**, **Not Equals**, **Contains**, **Starts With**, **Ends With**, **Regex**, **Greater Than** or **Less Than**. A **Key Path** starting with `header.` reads an HTTP header (`header.X-Merchant-Id`). Any other key path reads a body value, and that value must be listed under `other:` in the YAML so the simulator extracts it:

```yaml
other:
  - item:
      nestedKey: transaction.type
```

With that in place, a matcher `transaction.type` **Equals** `REFUND` selects a refund rule, and a matcher `transaction.amount` **Greater Than** `100000` can select a decline rule.

Two rules of thumb:

- When **Path Matching** is enabled on a transaction, the path decides the match and its key-value matchers are not evaluated. Use one or the other per transaction.
- Transactions are tried in list order and the first match wins, so put narrow rules above broad ones.

**Response Mapping** on the same tab sets extra response keys (literal values or placeholders such as `[SV]`, `[AUTO]`, `[TIME]`) for keys listed under `other:`, for API fields that have no ISO 8583 equivalent.

## The other direction: calling a REST host

In **Client** or **Proxy** mode the outgoing connection type can also be **REST API**. Set the **Endpoint URL** (must start with `http://` or `https://`), the **HTTP Method** and the **Message Format**: JSON, XML, HEX, BASE64, BINARY or FORM_DATA. In Proxy mode this turns the simulator into a bridge: a terminal speaks binary ISO 8583 over TCP on one side and the simulator posts JSON to your API on the other, logging both.

## Common mistakes

- **Expecting HTTP error statuses.** REST mode always answers `200 OK`. Declines are in the body.
- **Missing `other:` entries.** A key-value matcher on a body key that is not listed under `other:` never sees a value and never matches.
- **Combining Path Matching and key-value matchers on one transaction.** Only the path is checked.
- **Asserting the MTI string.** Use the response code key; the JSON MTI is written as `210`.
- **Forgetting that the field template still applies.** JSON values are packed into the ISO fields first, so lengths and types from the template matter even though the client never sees binary.
- **Keep-alive clients.** Each response closes the connection. Clients that reuse connections must reconnect per request.

## FAQ

### Does REST mode need a specific endpoint path?

No. Any path is accepted. Paths only matter when you enable Path Matching on a transaction.

### Can I use XML instead of JSON?

Yes. Choose **Xml** as the format and map fields the same way; `settings.rootElement` sets the root element name (for example `iso8583`). Nested keys become nested elements.

### Can a field come from an HTTP header?

Yes. Use `header: X-Trace-Id` instead of `key` in the field mapping. The MTI can also come from a header.

### Is HTTPS supported on the listening side?

The listener speaks plain HTTP. Put a TLS-terminating proxy in front of it if your client requires HTTPS.

### Can REST and TCP share the same rules?

The rules belong to a configuration. Export them from one configuration's **Settings** tab and import them into another, so a TCP configuration and a REST configuration answer the same way.
