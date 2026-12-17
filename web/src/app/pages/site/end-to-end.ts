import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SitePage } from './site-page';
import { UiIcon } from '../../ui';
import { LONGFORM, LfBadge, LfTocEntry } from '../shared/longform';

/** One coloured piece of a message. `c` picks the colour (ref-c0…7); `ph` marks a placeholder. */
interface Seg { t: string; c: number; ph?: boolean; }
const seg = (t: string, c: number, ph = false): Seg => ({ t, c, ph });

/**
 * The test transaction, written once. Every length and both bitmaps below were
 * computed from these values, not typed: the 0200 bitmap 723C068020C09200 is
 * the fields of REQUEST, the 0210 bitmap 7238000006C08200 the fields of
 * RESPONSE, DE 55 is 113 bytes in the request and 16 in the response, and the
 * CDOL1 data is 29 bytes (1D). Change a field and they must be recomputed.
 *
 * The cryptograms are computed, not typed, from the published test issuer
 * master key below: EMV Option A gives the ICC master key (PAN, PSN 01), the
 * EMV common session key at ATC 0001 the session key, ISO 9797-1 MAC
 * algorithm 3 with padding method 2 over CDOL1 ‖ AIP ‖ ATC ‖ CVR the ARQC,
 * and ARPC method 1 with ARC "00" the ARPC. Cross-checked with pycryptodome
 * and with cryptocalc's EmvKeys/EmvAc (PaymentKatTest.endToEndWalkthrough).
 * The same values are in public/scenarios/end-to-end-scenario.json.
 */
const PAN = '4111111111111111';
const PIN_BLOCK_TPK = '2A3D408A1977DDE9';
const PIN_BLOCK_ZPK = '09955680A3423446';
const IMK = '0123456789ABCDEFFEDCBA9876543210';
const ICC_MK = 'A768CE9E1551FDE3A45B4C7C3DE9DC52';
const SESSION_KEY = '882FA5A6F8C9AAC6464EBF5DD63FCAD5';
/** CDOL1 data (29 bytes) ‖ AIP ‖ ATC ‖ CVR: the 37 bytes the ARQC is calculated over. */
const ARQC_INPUT = '000000001000000000000000084000000480000840261217001A2B3C4D3900000103A00000';
const ARQC = '10EE8AF59DAE87C3';
const ARPC = '431FCE1A036342BB';
const SCENARIO_FILE = '/scenarios/end-to-end-scenario.json';

/** How each cryptographic value was produced: step, method, result. */
const DERIVATION: readonly (readonly [string, string, string])[] = [
  ['Issuer master key (AC)', 'Published test key', IMK],
  ['ICC master key', 'EMV option A: Y is the rightmost 16 digits of PAN ‖ PSN, 1111111111111101; Y and its complement encrypted under the issuer master key; odd parity', ICC_MK],
  ['Session key', 'EMV common session key: ATC 0001 ‖ F0 and ATC 0001 ‖ 0F, each padded with zeros, encrypted under the ICC master key. With odd parity applied it reads 892FA4A7F8C8ABC7464FBF5DD63ECBD5, the same DES key', SESSION_KEY],
  ['ARQC input', 'CDOL1 data ‖ AIP 3900 ‖ ATC 0001 ‖ CVR 03A00000 (from tag 9F10), 37 bytes', ARQC_INPUT],
  ['ARQC', 'ISO 9797-1 MAC algorithm 3, padding method 2, under the session key', ARQC],
  ['ARPC', 'ARPC method 1: ARQC XOR ARC 3030 padded with zeros, encrypted under the session key', ARPC],
];

/** DE 55 of the 0200: tag, length, value, meaning. */
const DE55_REQUEST: readonly (readonly [string, string, string, string])[] = [
  ['9F26', '08', ARQC, 'Application cryptogram from step 1'],
  ['9F27', '01', '80', 'Cryptogram information data: ARQC'],
  ['9F10', '07', '06010A03A00000', 'Issuer application data'],
  ['9F37', '04', '1A2B3C4D', 'Unpredictable number'],
  ['9F36', '02', '0001', 'Application transaction counter'],
  ['95', '05', '0000048000', 'TVR: online PIN entered, floor limit exceeded'],
  ['9A', '03', '261217', 'Transaction date'],
  ['9C', '01', '00', 'Transaction type: purchase'],
  ['9F02', '06', '000000001000', 'Amount, authorised: 10.00'],
  ['5F2A', '02', '0840', 'Transaction currency: USD'],
  ['82', '02', '3900', 'Application interchange profile'],
  ['9F1A', '02', '0840', 'Terminal country: US'],
  ['9F03', '06', '000000000000', 'Amount, other'],
  ['9F33', '03', 'E0F0C8', 'Terminal capabilities'],
  ['9F34', '03', '420300', 'CVM results: enciphered PIN online'],
  ['9F35', '01', '22', 'Terminal type'],
  ['84', '07', 'A0000000031010', 'Dedicated file name (AID)'],
  ['5F34', '01', '01', 'PAN sequence number'],
];

/** The 0200, field by field: number, name, value as sent, note. */
const REQUEST: readonly (readonly [string, string, string, string])[] = [
  ['MTI', 'Message type', '0200', 'Financial request'],
  ['Bitmap', 'Primary bitmap', '723C068020C09200', 'Fields 2, 3, 4, 7, 11, 12, 13, 14, 22, 23, 25, 35, 41, 42, 49, 52, 55'],
  ['2', 'PAN', `16 ${PAN}`, 'LLVAR: length 16'],
  ['3', 'Processing code', '000000', 'Purchase'],
  ['4', 'Amount', '000000001000', '10.00'],
  ['7', 'Transmission date and time', '1217143000', 'MMDDhhmmss'],
  ['11', 'STAN', '000001', ''],
  ['12', 'Local time', '143000', ''],
  ['13', 'Local date', '1217', ''],
  ['14', 'Expiry', '3012', 'YYMM'],
  ['22', 'POS entry mode', '051', 'Chip read, PIN entry capability'],
  ['23', 'Card sequence number', '001', 'From tag 5F34'],
  ['25', 'POS condition code', '00', ''],
  ['35', 'Track 2', `29 ${PAN}=301220100000`, 'LLVAR: length 29, from tag 57'],
  ['41', 'Terminal ID', 'TERM0001', '8 characters'],
  ['42', 'Merchant ID', 'MERCHANT0000001', '15 characters'],
  ['49', 'Currency', '840', ''],
  ['52', 'PIN block', PIN_BLOCK_TPK, '8 bytes, encrypted under the TPK'],
  ['55', 'ICC data', '113 <TLV below>', 'LLLVAR: 113 bytes'],
];

const RESPONSE: readonly (readonly [string, string, string, string])[] = [
  ['MTI', 'Message type', '0210', 'Financial response'],
  ['Bitmap', 'Primary bitmap', '7238000006C08200', 'Fields 2, 3, 4, 7, 11, 12, 13, 38, 39, 41, 42, 49, 55'],
  ['2', 'PAN', `16 ${PAN}`, 'Echoed'],
  ['3', 'Processing code', '000000', 'Echoed'],
  ['4', 'Amount', '000000001000', 'Echoed'],
  ['7', 'Transmission date and time', '1217143000', 'Echoed'],
  ['11', 'STAN', '000001', 'Echoed: the terminal matches the response on it'],
  ['12', 'Local time', '143000', 'Echoed'],
  ['13', 'Local date', '1217', 'Echoed'],
  ['38', 'Authorisation code', '123456', 'Set by the host'],
  ['39', 'Response code', '00', 'Approved'],
  ['41', 'Terminal ID', 'TERM0001', 'Echoed'],
  ['42', 'Merchant ID', 'MERCHANT0000001', 'Echoed'],
  ['49', 'Currency', '840', 'Echoed'],
  ['55', 'ICC data', `016 910A${ARPC}3030 8A023030`, 'LLLVAR: 16 bytes. Tag 91 is the ARPC and the response code; tag 8A is the response code "00"'],
];

/**
 * /end-to-end: one test transaction followed through every layer the studio
 * simulates, with the bytes at each hop and a link to the simulator or tool
 * that produces them. Long-form shell; the message blocks are `ref-wire`.
 */
@Component({
  selector: 'page-end-to-end',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...LONGFORM, RouterLink, UiIcon],
  hostDirectives: [SitePage],
  host: { class: 'static-page page-end-to-end' },
  template: `
    <lf-header [crumbs]="crumbs" [badge]="badge" title="One transaction, end to end" [meta]="meta"
               lede="A chip-and-PIN purchase followed through every layer: the card answers the terminal, the terminal builds an ISO 8583 0200, the host receives it and calls the HSM, and the 0210 comes back with the issuer's cryptogram. Each step shows the test bytes and links to the simulator or tool that produces them." />

    <lf-body [toc]="toc">
      <section lfSection id="setup" heading="The test transaction">
        <p class="lf-p">Everything below is test data. Nothing here is a live key or a real card.</p>
        <div class="lf-table-wrap"><table class="lf-table">
          <tbody>
            <tr><td>Card</td><td class="ref-mono">PAN 4111111111111111 · sequence 01 · expiry 12/30 · AID A0000000031010</td></tr>
            <tr><td>Transaction</td><td>Purchase of 10.00 USD on 17 December 2026 at 14:30:00, online PIN 1234</td></tr>
            <tr><td>Test TPK (clear)</td><td class="ref-mono">0123456789ABCDEFFEDCBA9876543210</td></tr>
            <tr><td>Test ZPK (clear)</td><td class="ref-mono">FEDCBA98765432100123456789ABCDEF</td></tr>
            <tr><td>Test issuer master key (AC)</td><td class="ref-mono">{{ imk }}</td></tr>
            <tr><td>Cryptograms</td><td>Computed from that key for ATC 0001 and unpredictable number 1A2B3C4D: ARQC <span class="ref-mono">{{ arqc }}</span>, ARPC <span class="ref-mono">{{ arpc }}</span>. Step 04 shows how</td></tr>
          </tbody>
        </table></div>
        <p class="lf-p">The ISO 8583 messages are shown field by field in an ASCII layout with the bitmap and binary fields as hex. Your host's packager may encode the same fields differently (BCD lengths, a binary bitmap); the fields and the bitmap bits do not change.</p>
        <div class="ref-actions">
          <a class="btn btn--secondary" [href]="scenarioFile" download="end-to-end-scenario.json">Download the scenario (JSON)</a>
        </div>
      </section>

      <section lfSection id="card" n="01" heading="The card generates the ARQC">
        <p class="ref-hop-who"><ui-icon name="credit-card" [size]="14" />APDU simulator · card</p>
        <p class="lf-p">After application selection, GET PROCESSING OPTIONS and READ RECORD, the terminal asks the card for a cryptogram with GENERATE AC. The command carries the data the card's CDOL1 asks for, 29 bytes here.</p>
        <div class="ref-wire">
          <span class="ref-wire-label">Terminal to card · GENERATE AC (request an ARQC)</span>
          @for (s of gacCommand; track $index) {<span class="ref-seg" [class]="'ref-c' + s.c" [class.ref-seg--ph]="s.ph">{{ s.t }}</span>}
        </div>
        <ul class="lf-ul">
          <li><code>80 AE 80 00</code>: GENERATE AC, P1 <code>80</code> asks for an ARQC. <code>1D</code> is the data length, 29 bytes.</li>
          <li>The data, in CDOL1 order: amount <code>000000001000</code>, other amount, terminal country <code>0840</code>, TVR <code>0000048000</code>, currency <code>0840</code>, date <code>261217</code>, type <code>00</code>, unpredictable number <code>1A2B3C4D</code>.</li>
        </ul>
        <div class="ref-wire">
          <span class="ref-wire-label">Card to terminal · response, format 1</span>
          @for (s of gacResponse; track $index) {<span class="ref-seg" [class]="'ref-c' + s.c" [class.ref-seg--ph]="s.ph">{{ s.t }}</span>}
        </div>
        <ul class="lf-ul">
          <li><code>80 12</code>: template 80, 18 bytes. <code>80</code> is the cryptogram information data (ARQC), <code>0001</code> the transaction counter.</li>
          <li><code>{{ arqc }}</code>: the 8-byte application cryptogram (ARQC), tag <a routerLink="/reference/emv-tags/9f26">9F26</a>. <code>06010A03A00000</code> is the issuer application data, tag <a routerLink="/reference/emv-tags/9f10">9F10</a>. <code>9000</code> is the status word.</li>
        </ul>
        <div class="ref-actions">
          <a class="btn btn--primary" routerLink="/simulator/apdu">APDU simulator<ui-icon name="arrow-right" [size]="16" /></a>
          <a class="btn btn--secondary hub-app-link" routerLink="/tools/app/emv-4-1-crypto" data-tool="emv-4-1-crypto">Calculate the ARQC in your browser</a>
        </div>
      </section>

      <section lfSection id="pos" n="02" heading="The POS builds the 0200 with DE 55">
        <p class="ref-hop-who"><ui-icon name="device-mobile" [size]="14" />POS simulator · terminal</p>
        <p class="lf-p">The terminal formats the PIN as an ISO 9564 format 0 block, <code>041225EEEEEEEEEE</code> for PIN 1234 and this PAN, and encrypts it under its TPK: <code>{{ pinTpk }}</code>. It packs the card's answer and its own EMV data into DE 55 and sends a 0200.</p>
        <div class="lf-table-wrap"><table class="lf-table">
          <thead><tr><th>Field</th><th>Name</th><th>Value</th><th>Notes</th></tr></thead>
          <tbody>
            @for (f of request; track f[0]) { <tr><td class="ref-mono">{{ f[0] }}</td><td>{{ f[1] }}</td><td class="ref-mono">{{ f[2] }}</td><td>{{ f[3] }}</td></tr> }
          </tbody>
        </table></div>
        <h3 class="lf-h3">DE 55, tag by tag</h3>
        <div class="lf-table-wrap"><table class="lf-table">
          <thead><tr><th>Tag</th><th>Length</th><th>Value</th><th>Meaning</th></tr></thead>
          <tbody>
            @for (t of de55; track t[0]) { <tr><td class="ref-mono"><a [routerLink]="'/reference/emv-tags/' + t[0].toLowerCase()">{{ t[0] }}</a></td><td class="ref-mono">{{ t[1] }}</td><td class="ref-mono">{{ t[2] }}</td><td>{{ t[3] }}</td></tr> }
          </tbody>
        </table></div>
        <div class="ref-actions">
          <a class="btn btn--primary" routerLink="/simulator/pos">POS simulator<ui-icon name="arrow-right" [size]="16" /></a>
          <a class="btn btn--secondary hub-app-link" routerLink="/tools/app/bitmap-calculator" data-tool="bitmap-calculator">Decode the bitmap</a>
          <a class="btn btn--secondary hub-app-link" routerLink="/tools/app/pin-block-calculator/iso-0" data-tool="pin-block-calculator">Build the PIN block</a>
        </div>
      </section>

      <section lfSection id="host" n="03" heading="The host receives the 0200">
        <p class="ref-hop-who"><ui-icon name="hard-drives" [size]="14" />Host simulator · acquirer and issuer</p>
        <p class="lf-p">The host simulator listens on a TCP port, reads the length header, unpacks the message with the configured field formats and shows every field in its log. In this walkthrough one host plays both sides: it handles the PIN as an acquirer would and answers the cryptogram as the issuer.</p>
        <ul class="lf-ul">
          <li>It reads the bitmap <code>723C068020C09200</code> and expects exactly the 17 fields it names. A field present but not flagged, or flagged but absent, fails here.</li>
          <li>It finds the terminal's TPK from DE 41 and the destination ZPK, both stored encrypted under the HSM's LMK.</li>
          <li>It parses DE 55 as BER-TLV and takes out the ARQC and the data it was calculated over.</li>
        </ul>
        <div class="ref-actions">
          <a class="btn btn--primary" routerLink="/simulator/host">ISO 8583 host simulator<ui-icon name="arrow-right" [size]="16" /></a>
          <a class="btn btn--secondary hub-app-link" routerLink="/tools/app/emv-data-parser" data-tool="emv-data-parser">Parse DE 55 in your browser</a>
        </div>
      </section>

      <section lfSection id="hsm" n="04" heading="The HSM translates the PIN and checks the ARQC">
        <p class="ref-hop-who"><ui-icon name="shield-check" [size]="14" />HSM simulator · payShield host commands</p>
        <p class="lf-p">The host never sees the clear PIN. It sends the encrypted block to the HSM with host command <a routerLink="/reference/payshield-commands/ca">CA</a>, which decrypts it under the TPK and re-encrypts it under the ZPK inside the HSM.</p>
        <div class="ref-wire">
          <span class="ref-wire-label">Host to HSM · CA</span>
          @for (s of caRequest; track $index) {<span class="ref-seg" [class]="'ref-c' + s.c" [class.ref-seg--ph]="s.ph">{{ s.t }}</span>}
        </div>
        <div class="ref-wire">
          <span class="ref-wire-label">HSM to host · CB</span>
          @for (s of caResponse; track $index) {<span class="ref-seg" [class]="'ref-c' + s.c" [class.ref-seg--ph]="s.ph">{{ s.t }}</span>}
        </div>
        <ul class="lf-ul">
          <li>The two keys are placeholders because a key cryptogram depends on the LMK. Generate the TPK and ZPK in the simulator with <a routerLink="/reference/payshield-commands/a0">A0</a> and paste what it returns.</li>
          <li><code>12</code> is the maximum PIN length, <code>01</code> the payShield code for ISO format 0 on both sides, <code>111111111111</code> the 12 rightmost PAN digits without the check digit.</li>
          <li><code>CB 00</code>: no error. <code>04</code> is the PIN length. With the clear test keys above, the translated block is <code>{{ pinZpk }}</code>.</li>
        </ul>
        <h3 class="lf-h3">How the ARQC and ARPC are calculated</h3>
        <p class="lf-p">The issuer repeats the card's calculation from the issuer master key, then answers with an ARPC. This walkthrough uses the EMV Book 2 methods throughout: key derivation option A, the EMV common session key, and ARPC method 1.</p>
        <div class="lf-table-wrap"><table class="lf-table">
          <thead><tr><th>Step</th><th>Method</th><th>Result</th></tr></thead>
          <tbody>
            @for (d of derivation; track d[0]) { <tr><td>{{ d[0] }}</td><td>{{ d[1] }}</td><td class="ref-mono">{{ d[2] }}</td></tr> }
          </tbody>
        </table></div>
        <p class="lf-p">The ARQC the host calculates matches the one in tag 9F26, so the card is genuine and the data was not changed on the way. Byte 3 of tag 9F10, <code>0A</code>, is the cryptogram version number. A real Visa card with CVN 10 uses Visa's own variant and would return a different ARQC from the same key; the generic EMV method is used here so that every step can be checked in the browser. The <a class="hub-app-link" routerLink="/tools/app/emv-4-2-crypto" data-tool="emv-4-2-crypto">EMV 4.2 Crypto Calculator</a> derives the common session key; the session key tab of the EMV 4.1 tool uses the older EMV 2000 tree derivation and gives a different key.</p>
        <lf-note tone="warn" icon="warning" title="ARQC verification: what the simulator does today">
          On a payShield the issuer verifies the ARQC and produces the ARPC with host command KQ, giving it the issuer master key, the PAN and sequence number, the transaction counter, the unpredictable number, the transaction data and the ARQC. The ISO8583Studio HSM simulator answers CA and KQ. Its KQ covers KQ's two schemes, Visa (the card key, no session key) and Mastercard proprietary session keys, and returns a method 1 ARPC. The ARQC in this walkthrough uses the EMV common session key, which a payShield verifies with KW, and the simulator does not answer KW. For this step, verify the ARQC and calculate the ARPC with the EMV crypto calculators, which run the same code in the desktop app and in the browser.
        </lf-note>
        <div class="ref-actions">
          <a class="btn btn--primary" routerLink="/simulator/hsm">payShield HSM simulator<ui-icon name="arrow-right" [size]="16" /></a>
          <a class="btn btn--secondary hub-app-link" routerLink="/tools/app/emv-4-1-crypto" data-tool="emv-4-1-crypto">Verify the ARQC, build the ARPC</a>
          <a class="btn btn--secondary" routerLink="/reference/payshield-commands">payShield command reference</a>
        </div>
      </section>

      <section lfSection id="response" n="05" heading="The host returns the 0210 with the ARPC">
        <p class="ref-hop-who"><ui-icon name="hard-drives" [size]="14" />Host simulator to POS to card</p>
        <p class="lf-p">The host approves, echoes the fields that identify the transaction and adds DE 55 with the issuer authentication data. The terminal passes tag 91 to the card in the second GENERATE AC (or EXTERNAL AUTHENTICATE), and the card checks the ARPC before it returns a TC.</p>
        <div class="lf-table-wrap"><table class="lf-table">
          <thead><tr><th>Field</th><th>Name</th><th>Value</th><th>Notes</th></tr></thead>
          <tbody>
            @for (f of response; track f[0]) { <tr><td class="ref-mono">{{ f[0] }}</td><td>{{ f[1] }}</td><td class="ref-mono">{{ f[2] }}</td><td>{{ f[3] }}</td></tr> }
          </tbody>
        </table></div>
        <p class="lf-p">In the host simulator this response is a rule: match MTI 0200, answer 0210, echo fields with placeholders and set DE 39. See <a href="/simulator/host#quick-start">the host simulator quick start</a>.</p>
      </section>

      <section lfSection id="run" heading="Run it yourself">
        <p class="lf-p">All four simulators are in the free desktop app and talk to each other over local TCP: the POS simulator sends to the host simulator, the host simulator calls the HSM simulator, and the APDU simulator plays the card. The calculators for each step also run in the browser, where nothing you enter leaves the page.</p>
        <div class="ref-actions">
          <a class="btn btn--primary" routerLink="/download">Download ISO8583Studio<ui-icon name="arrow-right" [size]="16" /></a>
          <a class="btn btn--secondary" routerLink="/tools/app">Open the tools in your browser</a>
          <a class="btn btn--secondary" [href]="scenarioFile" download="end-to-end-scenario.json">Download the scenario (JSON)</a>
          <a class="btn btn--secondary" routerLink="/compare">How this differs from single-layer tools</a>
        </div>
      </section>
    </lf-body>
  `,
})
export class EndToEndPage {
  protected readonly crumbs = [{ label: 'Home', link: '/' }, { label: 'End to end' }];
  protected readonly badge: LfBadge = { tone: 'teal', label: 'Walkthrough · test data' };
  protected readonly meta = [['Layers', 'Card, POS, host, HSM'], ['Messages', '0200 and 0210'], ['HSM command', 'CA']] as const;
  protected readonly toc: LfTocEntry[] = [
    { id: 'setup', label: 'The test transaction' },
    { id: 'card', n: '01', label: 'Card: ARQC' },
    { id: 'pos', n: '02', label: 'POS: 0200 with DE 55' },
    { id: 'host', n: '03', label: 'Host receives it' },
    { id: 'hsm', n: '04', label: 'HSM: PIN and ARQC' },
    { id: 'response', n: '05', label: 'Host: 0210 with ARPC' },
    { id: 'run', label: 'Run it yourself' },
  ];

  protected readonly request = REQUEST;
  protected readonly response = RESPONSE;
  protected readonly de55 = DE55_REQUEST;
  protected readonly pinTpk = PIN_BLOCK_TPK;
  protected readonly pinZpk = PIN_BLOCK_ZPK;
  protected readonly imk = IMK;
  protected readonly arqc = ARQC;
  protected readonly arpc = ARPC;
  protected readonly derivation = DERIVATION;
  protected readonly scenarioFile = SCENARIO_FILE;

  protected readonly gacCommand: Seg[] = [
    seg('80AE8000', 1), seg('1D', 3), seg('000000001000', 2), seg('000000000000', 6), seg('0840', 4), seg('0000048000', 5),
    seg('0840', 4), seg('261217', 7), seg('00', 3), seg('1A2B3C4D', 1), seg('00', 0),
  ];
  protected readonly gacResponse: Seg[] = [
    seg('80', 1), seg('12', 3), seg('80', 5), seg('0001', 4), seg(ARQC, 2), seg('06010A03A00000', 6), seg('9000', 0),
  ];
  protected readonly caRequest: Seg[] = [
    seg('0000', 0), seg('CA', 1), seg('U<32H TPK under LMK>', 2, true), seg('U<32H ZPK under LMK>', 3, true), seg('12', 4),
    seg(PIN_BLOCK_TPK, 5), seg('01', 6), seg('01', 7), seg('111111111111', 1),
  ];
  protected readonly caResponse: Seg[] = [
    seg('0000', 0), seg('CB', 1), seg('00', 2), seg('04', 4), seg('<16H PIN block under the ZPK>', 5, true), seg('01', 7),
  ];
}
