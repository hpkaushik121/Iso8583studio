/**
 * The practice labs (/labs and /labs/<slug>): six guided exercises, each with
 * published test inputs, steps, a link that opens the browser tool with those
 * inputs filled in, and one or more self-checks.
 *
 * ## The self-checks hold hashes, never answers
 * `hash` is SHA-256 over the normalised answer (labs.check.ts says how it is
 * normalised). The answers were computed offline with pycryptodome (and pyemv
 * for the EMV lab), then run through the same Kotlin engine calls the browser
 * tools make (DesCryptoService, PinBlockService, DUKPTAESService,
 * Tr31CryptoService, Emv41CryptoCalculator, AcCalculator, EmvAc,
 * RetailMACService); both agreed on every value. Change an input here and the
 * hashes must be recomputed the same way.
 *
 * No value in this file may also appear, worked out, on another page: the
 * keys of the PIN translation lab are the end-to-end walkthrough's, but the
 * card and PIN are not, so the translated block differs.
 *
 * ## Pre-filled tool links
 * `fields` follows the share-link contract in
 * tools-ui/…/samples/ToolSamples.kt: base64url of a flat JSON object in the
 * page hash, `/tools/app/<tool>#/<tool>?s=<payload>`. Only the tools listed
 * there read it (TR-31, DUKPT AES, EMV 4.1, PIN block, bitmap, …); a tool
 * without share keys simply opens, and the lab says what to type.
 */
import { PageSeo, SITE_ORIGIN, canonicalUrl } from '../../core/seo';

export interface LabInput { label: string; value: string; note?: string; }

export interface LabToolLink {
  /** A browser tool id (tools-app.data.ts), or '' for a site page (`href`). */
  tool: string;
  label: string;
  /** Share-link fields laid over the tool's own example. */
  fields?: Record<string, string>;
  /** A site page instead of a tool, e.g. '/download'. */
  href?: string;
  primary?: boolean;
}

export interface LabCheck {
  id: string;
  label: string;
  placeholder: string;
  /** hex and text: upper-cased, spaces removed. fields: sorted distinct numbers. tr31: unwrapped first. */
  kind: 'hex' | 'text' | 'fields' | 'tr31';
  /** SHA-256 (lowercase hex) of the normalised answer; for tr31, of header + recovered key. */
  hash: string;
  /** Shown when the answer does not match. Never contains the answer. */
  hint: string;
  /** Expected length after normalising, for a friendlier error. */
  length?: number;
  /** tr31 only: the lab's published test KBPK. */
  kbpk?: string;
  /** Known wrong answers (normalised) with a message of their own. */
  traps?: Record<string, string>;
  /** Multi-line input. */
  long?: boolean;
}

export interface Lab {
  n: number;
  slug: string;
  /** Short id reported with lab_start / lab_check. */
  id: string;
  title: string;
  /** One line for the hub card. */
  short: string;
  minutes: number;
  level: 'Beginner' | 'Intermediate';
  /** Where it runs. */
  where: string;
  teaches: string[];
  goal: string;
  background: string[];
  inputs: LabInput[];
  /** Optional raw bytes shown under the inputs (lab 5's 0210). */
  wire?: { label: string; hex: string };
  /** Optional extra table (lab 5's field formats): head, then rows. */
  table?: { caption: string; head: string[]; rows: string[][] };
  /** Steps; `backticks` mark inline code. */
  steps: string[];
  tools: LabToolLink[];
  checks: LabCheck[];
  related: { label: string; link: string }[];
  seoTitle: string;
  seoDescription: string;
  keywords: string;
}

const TR31_KBPK = '88E1AB2A2E3DD38C1FA039A536500CC8A87AB9D62DC92C01058FA79F44657DE6';
const TR31_ZPK = 'F039121BEC83D26B169BDCD5B22AAF8F';
const TPK = '0123456789ABCDEFFEDCBA9876543210';
const ZPK = 'FEDCBA98765432100123456789ABCDEF';
const AES_BDK = 'FEDCBA9876543210F1F1F1F1F1F1F1F1';
const AES_KSN = '1234567890ABCDEF00000015';
const IMK = '0123456789ABCDEFFEDCBA9876543210';
const EMV_PAN = '4761730000000011';
const TERMINAL_DATA = '000000002500000000000000082600000080000826261217003C5F2A91';
const CARD_DATA = '1980000703A00000';
const MAC_KEY = '0123456789ABCDEFFEDCBA9876543210';
const MSG1 = '303230303132333435363738303030303030303130303030303034323530';
const MSG2 = '3032313030303437313130304C41425445524D31';
const BROKEN_MAC = '5CB7A13A58B038B5';
/** The lab host's 0210 on the wire: 2-byte length, ASCII MTI, binary bitmap, ASCII fields. */
const WIRE_0210 = '006930323130723800000E80800031363535353535353535353535353434343430303030303030303030303030303432353031323137303933303135303034373131303933303135313231373633353130393030343731314B3751325A4430304C41425445524D31393738';

export const LABS: readonly Lab[] = [
  {
    n: 1,
    slug: 'tr31-key-block-zpk',
    id: 'tr31-zpk',
    title: 'Build a TR-31 key block for a ZPK',
    short: 'Wrap a zone PIN key in an AES key block (version D) with the header a partner HSM expects.',
    minutes: 15,
    level: 'Intermediate',
    where: 'Browser',
    teaches: ['TR-31 / ANSI X9.143 key blocks', 'Key block headers', 'AES key derivation binding (version D)'],
    goal: 'Wrap a test zone PIN key (ZPK) in a TR-31 version D key block under an AES key block protection key (KBPK), with the header attributes a partner\'s HSM will check before it accepts the key.',
    background: [
      'A ZPK protects PINs between two parties, an acquirer and a network for example, and it has to travel between them first. A TR-31 key block (now ANSI X9.143) carries it with its attributes bound to it: the header in clear text says what the key may be used for, the key is encrypted, and a MAC covers both. Change one header character and the receiving HSM refuses the block.',
      'In version D the KBPK is an AES key. Two keys are derived from it with AES-CMAC, one to encrypt (KBEK) and one to authenticate (KBAK). The MAC is calculated over the header and the clear key data, then used as the IV for AES-CBC encryption of that key data.',
      'The key data is padded with random bytes, so building the same block twice gives two different results. That is why the check below unwraps your block instead of comparing it with a stored one.',
    ],
    inputs: [
      { label: 'KBPK (AES-256)', value: TR31_KBPK, note: 'The ASC X9.143 sample key, also the tool\'s example' },
      { label: 'ZPK to wrap (double-length TDES)', value: TR31_ZPK, note: 'Test key, check value CB9DEA' },
      { label: 'Key block version', value: 'D', note: 'AES key derivation binding' },
      { label: 'Key usage', value: 'PIN encryption key' },
      { label: 'Algorithm', value: 'Triple DES (the ZPK is a TDES key)' },
      { label: 'Mode of use', value: 'Both encrypt and decrypt' },
      { label: 'Key version and exportability', value: 'Version 00, exportable under a trusted key' },
      { label: 'Optional blocks', value: 'None' },
    ],
    steps: [
      'Open the TR-31 tool with the button below. It opens on the Encode tab with the KBPK, the ZPK and version D filled in.',
      'Build the header from the attributes above. Each drop-down takes a one- or two-letter code: find the code for a PIN encryption key, for Triple DES and for "both encrypt and decrypt". The tool\'s own example is an AES key used for encryption only, so the algorithm and the mode of use must change.',
      'Click Encode. The block starts with your 16-character header; the tool fills in the length field (characters 2 to 5).',
      'Check your own work first: on the Decode tab, paste the block with the same KBPK. The MAC must verify and the recovered key must be the ZPK above.',
      'Paste the whole key block into the check. Encode again if you like: the new block is different and passes too.',
    ],
    tools: [
      { tool: 'tr31-key-blocks', label: 'Open the TR-31 tool pre-filled', primary: true, fields: { tab: '0', kbpk: TR31_KBPK, plainKey: TR31_ZPK, versionId: 'D' } },
    ],
    checks: [
      {
        id: 'key-block', kind: 'tr31', label: 'Your TR-31 key block', placeholder: 'Paste the key block (it starts with D)', long: true,
        kbpk: TR31_KBPK, hash: 'c3ea800b954c766a6b483cab5d4507ed6f027f627a5bfc433940fe75be1f508d',
        hint: 'The block unwraps under the KBPK, so the encryption is right, but the header or the key differs from what the lab asks. Check key usage, algorithm, mode of use, key version and exportability.',
      },
    ],
    related: [
      { label: 'TR-31 key block guide', link: '/blogs/tr31-key-block-guide' },
      { label: 'Key management tools', link: '/tools/key-tools' },
    ],
    seoTitle: 'Lab: Build a TR-31 Key Block for a ZPK (Version D) | ISO8583Studio',
    seoDescription: 'A guided exercise: wrap a test zone PIN key in a TR-31 / X9.143 version D key block under an AES KBPK, set the header, and check the block in your browser.',
    keywords: 'TR-31 key block exercise, X9.143 key block example, TR-31 version D, ZPK key block, key block header P0, TR-31 practice',
  },
  {
    n: 2,
    slug: 'translate-pin-block-tpk-to-zpk',
    id: 'pin-translate',
    title: 'Translate a PIN block from TPK to ZPK (payShield CA)',
    short: 'Do by hand what host command CA does inside the HSM: decrypt under the TPK, re-encrypt under the ZPK.',
    minutes: 10,
    level: 'Beginner',
    where: 'Browser',
    teaches: ['PIN translation', 'ISO 9564 format 0', 'payShield host command CA', 'Triple DES ECB'],
    goal: 'Take a PIN block the terminal encrypted under its TPK and produce the same PIN block encrypted under the ZPK the acquirer shares with the next hop, keeping ISO format 0. That is exactly what payShield host command CA returns.',
    background: [
      'A terminal encrypts the customer\'s PIN block under its terminal PIN key (TPK). The acquirer cannot forward that block as it is: the network on the other side shares a different key with it, a zone PIN key (ZPK). So the acquirer host sends the block to its HSM with host command CA, giving it the TPK and the ZPK (both encrypted under the HSM\'s LMK), the maximum PIN length, the source and destination format codes and the 12 rightmost account digits without the check digit.',
      'The HSM decrypts the block under the TPK and encrypts it under the ZPK. The clear PIN never leaves it. The response CB carries an error code, the PIN length, the translated block and its format code.',
      'Here the keys are clear test keys, so you can do the two steps yourself and see what happens inside the box.',
    ],
    inputs: [
      { label: 'TPK (clear, test)', value: TPK },
      { label: 'ZPK (clear, test)', value: ZPK },
      { label: 'PAN', value: '5555555555554444', note: 'Mastercard test number' },
      { label: 'PIN block under the TPK', value: '80EB53BFC61D01A1' },
      { label: 'Format', value: 'ISO 9564 format 0 on both sides (payShield code 01)' },
    ],
    steps: [
      'Open the DES calculator. Choose 3DES, mode ECB, padding None and Hexadecimal input.',
      'Key: the TPK. Data: the PIN block under the TPK. Click Decrypt. A clear format 0 block starts with `0` and then the PIN length.',
      'Optional, to be sure you used the right key: open the PIN block calculator (pre-filled with the PAN on the Decode tab), paste the clear block and read the PIN.',
      'Back in the DES calculator, set the key to the ZPK, put the clear block in the data field and click Encrypt.',
      'Paste the 16 hex digits into the check. On a payShield they would come back in the CB response, after the error code and the PIN length.',
    ],
    tools: [
      { tool: 'des-calculator', label: 'Open the DES calculator', primary: true },
      { tool: 'pin-block-calculator', label: 'PIN block calculator, pre-filled', fields: { tab: '1', format: 'ISO-0', 'decode.pan': '5555555555554444', 'decode.pinBlock': '' } },
    ],
    checks: [
      {
        id: 'zpk-block', kind: 'hex', length: 16, label: 'PIN block under the ZPK', placeholder: '16 hex digits',
        hash: 'c5c41f2064965d28db640f9df56c330fa4f1e1d7501475d69bd8616068b70ac2',
        hint: 'Not the translated block. Check that you decrypted under the TPK and encrypted under the ZPK, both as 3DES ECB with no padding, and that the clear block in between starts with 0.',
        traps: { '80EB53BFC61D01A1': 'That is the block you started with, still under the TPK.' },
      },
    ],
    related: [
      { label: 'payShield CA command reference', link: '/reference/payshield-commands/ca' },
      { label: 'PIN block tools', link: '/tools/pin-tools' },
      { label: 'One transaction, end to end', link: '/end-to-end' },
    ],
    seoTitle: 'Lab: Translate a PIN Block from TPK to ZPK (payShield CA) | ISO8583Studio',
    seoDescription: 'A guided exercise: decrypt an ISO format 0 PIN block under a test TPK and re-encrypt it under a ZPK, the way payShield CA does, then check your result in the browser.',
    keywords: 'PIN translation exercise, TPK to ZPK, payShield CA example, PIN block translation, ISO 9564 format 0, HSM PIN translate practice',
  },
  {
    n: 3,
    slug: 'dukpt-aes-working-key',
    id: 'dukpt-aes',
    title: 'Derive a DUKPT AES working key from a KSN',
    short: 'From a BDK and a terminal\'s KSN, rebuild the AES PIN key that terminal used (ANSI X9.24-3).',
    minutes: 10,
    level: 'Beginner',
    where: 'Browser',
    teaches: ['AES DUKPT (ANSI X9.24-3)', 'Key serial numbers', 'Transaction and working keys'],
    goal: 'From a base derivation key (BDK) and the key serial number (KSN) a terminal sent, derive the transaction key and the AES-128 PIN encryption key that terminal used for this transaction, as ANSI X9.24-3 specifies.',
    background: [
      'DUKPT gives every terminal a different key for every transaction while the host keeps a single secret, the BDK. In AES DUKPT the KSN is 12 bytes: an 8-byte initial key ID (a 4-byte BDK ID and a 4-byte derivation ID) and a 4-byte transaction counter.',
      'The initial key is derived from the BDK and the initial key ID. The transaction key is then reached in one AES derivation step per set bit of the counter, from the most significant bit down. Working keys for PIN, MAC and data encryption are derived from the transaction key with a usage indicator. A host holding the BDK can therefore rebuild any of them from the KSN alone, and a terminal never holds the BDK.',
    ],
    inputs: [
      { label: 'BDK (AES-128)', value: AES_BDK, note: 'The X9.24-3 sample BDK' },
      { label: 'KSN', value: AES_KSN },
      { label: 'Initial key ID', value: '1234567890ABCDEF', note: 'The first 8 bytes of the KSN' },
      { label: 'Transaction counter', value: '00000015', note: 'Hexadecimal' },
      { label: 'Working key', value: 'PIN encryption key, AES-128' },
    ],
    steps: [
      'Open the DUKPT AES tool with the button below. It opens on the derivation tab with the BDK, the KSN, BDK as the key designation and AES-128 initial and working keys.',
      'Before you calculate, count the derivation steps: write the counter `15` in binary and count the bits that are set. Each one is one step from the initial key to the transaction key.',
      'Run the derivation. The tool shows the initial key, the transaction key and the working keys with their check values.',
      'Paste the transaction key and the PIN encryption key (PEK) into the checks.',
    ],
    tools: [
      { tool: 'dukpt-aes', label: 'Open DUKPT AES pre-filled', primary: true, fields: { tab: '0', designation: 'BDK', initialKeyType: 'AES-128', workingKeyType: 'AES-128', bdk: AES_BDK, ksn: AES_KSN } },
    ],
    checks: [
      {
        id: 'transaction-key', kind: 'hex', length: 32, label: 'Transaction key', placeholder: '32 hex digits',
        hash: 'fe3c1e1469a8fec651e84e43207914e4c0ca95e8c9c1b45d0aca53d641d42970',
        hint: 'Not the transaction key for this KSN. Check the KSN digit by digit, and that you copied the transaction key, not the initial key.',
      },
      {
        id: 'pek', kind: 'hex', length: 32, label: 'PIN encryption key (PEK)', placeholder: '32 hex digits',
        hash: '95a1925aa75d3fd2ba3d2167168d96e0e617e4c12a409ff092c10a0f0f85986e',
        hint: 'Not the PEK. It is derived from the transaction key with the PIN usage indicator; check that the working key type is AES-128, not a TDEA key.',
      },
    ],
    related: [
      { label: 'DUKPT key derivation guide', link: '/blogs/dukpt-key-derivation-guide' },
      { label: 'DUKPT tools', link: '/tools/dukpt-tools' },
    ],
    seoTitle: 'Lab: Derive a DUKPT AES Working Key from a KSN (X9.24-3) | ISO8583Studio',
    seoDescription: 'A guided exercise: from the X9.24-3 sample BDK and a KSN, derive the AES DUKPT transaction key and PIN encryption key, then check them in your browser.',
    keywords: 'DUKPT AES exercise, X9.24-3 example, AES DUKPT working key, KSN derivation, DUKPT PIN encryption key, DUKPT practice',
  },
  {
    n: 4,
    slug: 'generate-verify-arqc',
    id: 'arqc',
    title: 'Generate and verify an ARQC',
    short: 'Act as the issuer: derive the card key, recompute the cryptogram and build the ARPC.',
    minutes: 20,
    level: 'Intermediate',
    where: 'Browser',
    teaches: ['EMV application cryptograms', 'UDK derivation (option A)', 'ISO 9797-1 MAC algorithm 3', 'ARPC method 1'],
    goal: 'Play the issuer: derive the card\'s key from the issuer master key, recompute the ARQC from the transaction data, and build the ARPC that tells the card the transaction was approved.',
    background: [
      'During a chip transaction the card computes an authorisation request cryptogram (ARQC, tag 9F26): a MAC over the data the terminal sent in GENERATE AC and some of its own data, under a key that only the card and its issuer can derive.',
      'The issuer derives that card key (the UDK, with option A from the PAN and PAN sequence number) from its issuer master key, recomputes the MAC over the same data and compares. A match means the card is genuine and the data was not changed on the way. The issuer then answers with an ARPC (tag 91), which the card checks before it completes the transaction.',
      'This lab follows the Visa CVN 10 arrangement: the UDK itself is the cryptogram key, the MAC is ISO 9797-1 algorithm 3 with padding method 1, and the ARPC uses method 1.',
    ],
    inputs: [
      { label: 'Issuer master key (IMK, test)', value: IMK },
      { label: 'PAN and sequence number', value: `${EMV_PAN} / 01`, note: 'Visa chip test card range' },
      { label: 'Terminal data', value: TERMINAL_DATA, note: '9F02 amount 25.00, 9F03, 9F1A, 95 TVR, 5F2A, 9A date, 9C type, 9F37 unpredictable number' },
      { label: 'Card data', value: CARD_DATA, note: '82 AIP, 9F36 ATC 0007, card verification results' },
      { label: 'Authorisation response code', value: '00', note: 'Approved; ASCII 3030' },
    ],
    steps: [
      'Open EMV 4.1 Crypto with the button below. The UDK tab holds the IMK, the PAN, the sequence number, option A and odd parity. Derive the UDK and paste it into the first check.',
      'On the Cryptogram tab, put your UDK in the session key field (CVN 10 uses no separate session key). The terminal and card data are filled in; keep the type ARQC, padding method 1 and the raw data format. Generate.',
      'This is the verification: the issuer approves only if the value it computes equals tag 9F26 in the request. Paste yours into the second check; a pass means you computed what the card did.',
      'On the ARPC tab, use the UDK as the key, your ARQC as the transaction cryptogram, response code `00` and method 1. Paste the ARPC into the third check.',
    ],
    tools: [
      {
        tool: 'emv-4-1-crypto', label: 'Open EMV 4.1 Crypto pre-filled', primary: true,
        fields: {
          tab: '0', 'udk.mdk': IMK, 'udk.pan': EMV_PAN, 'udk.panSeq': '01', 'udk.option': 'OPTION_A', 'udk.parity': 'ODD',
          'ac.sessionKey': '', 'ac.terminalData': TERMINAL_DATA, 'ac.iccData': CARD_DATA, 'ac.type': 'ARQC', 'ac.padding': 'METHOD_1_ISO_9797',
          'arpc.sessionKey': '', 'arpc.cryptogram': '', 'arpc.responseCode': '00',
        },
      },
    ],
    checks: [
      {
        id: 'udk', kind: 'hex', length: 32, label: 'UDK (card master key)', placeholder: '32 hex digits',
        hash: '0161fc6f33dcaf4a39639d8c4a3139b3bf0dcc72d6faa770512944047eb29b43',
        hint: 'Not the UDK. Option A uses the rightmost 16 digits of PAN followed by the sequence number; check the sequence number is 01 and parity is odd.',
      },
      {
        id: 'arqc', kind: 'hex', length: 16, label: 'ARQC', placeholder: '16 hex digits',
        hash: '73e7625b754475dc8e24497256f5d3f60b22bb568c74329b960e83b42cb15e19',
        hint: 'Not the ARQC. Use the UDK as the key, terminal data followed by card data, padding method 1, and the raw (not TLV) data format.',
      },
      {
        id: 'arpc', kind: 'hex', length: 16, label: 'ARPC', placeholder: '16 hex digits',
        hash: 'b4c7dd2d73d5c7568045dc1f5db9ab765eb380ab641b113189b82ed8ac64741c',
        hint: 'Not the ARPC. Method 1 encrypts the ARQC XORed with the response code (ASCII 3030, then zeros) under the same key.',
      },
    ],
    related: [
      { label: 'EMV tag 9F26 (application cryptogram)', link: '/reference/emv-tags/9f26' },
      { label: 'EMV tools', link: '/tools/emv-tools' },
      { label: 'One transaction, end to end', link: '/end-to-end' },
    ],
    seoTitle: 'Lab: Generate and Verify an EMV ARQC, Then Build the ARPC | ISO8583Studio',
    seoDescription: 'A guided exercise: derive a UDK from a test IMK, recompute an ARQC with ISO 9797-1 algorithm 3, build the ARPC, and check each value in your browser.',
    keywords: 'ARQC exercise, verify ARQC example, ARPC method 1 example, UDK derivation option A, EMV cryptogram practice, CVN 10 ARQC',
  },
  {
    n: 5,
    slug: 'host-simulator-0200-0210',
    id: 'host-0200',
    title: 'Send a 0200 through the host simulator and decode the 0210',
    short: 'Run the desktop host simulator as an issuer, send a purchase and read the response byte by byte.',
    minutes: 25,
    level: 'Beginner',
    where: 'Desktop app and browser',
    teaches: ['ISO 8583 message structure', 'Bitmaps', 'Host simulator set-up', 'Reading a hex dump'],
    goal: 'Run the ISO8583Studio host simulator as an issuer host, send it a 0200 purchase request, and decode the 0210 response from its bytes: the length header, the MTI, the bitmap and every field.',
    background: [
      'An ISO 8583 message is a message type indicator (MTI), a bitmap saying which data elements follow, and the data elements in number order. A 0210 answers a 0200: it echoes fields such as the STAN (11) so the terminal can match it, and adds the retrieval reference number (37), the authorisation code (38) and the response code (39).',
      'How the bytes are laid out is the packager\'s choice. The lab host uses a 2-byte binary length header, an ASCII MTI, a binary primary bitmap and ASCII data elements; a variable-length field starts with a 2-digit ASCII length.',
      'Your own host will answer with the values you configure. The check uses the reference 0210 below, the one the lab host returned, so everybody decodes the same bytes.',
    ],
    inputs: [
      { label: '0200 to send', value: 'MTI 0200, fields 2, 3, 4, 7, 11, 12, 13, 22, 25, 41, 49', note: 'PAN 5555555555554444, processing code 000000, amount 000000004250, terminal LABTERM1, currency 978' },
      { label: '0200 bitmap', value: '7238048000808000' },
      { label: 'Host response to configure', value: 'MTI 0210: echo 2, 3, 4, 7, 11, 12, 13, 41, 49 with [SV]; set 37, 38 and 39' },
    ],
    wire: { label: 'Reference 0210 from the lab host, as hex', hex: WIRE_0210 },
    table: {
      caption: 'The lab packager',
      head: ['Field', 'Name', 'Format'],
      rows: [
        ['Header', 'Message length', '2 bytes, binary, length of what follows'],
        ['MTI', 'Message type', '4 ASCII digits'],
        ['Bitmap', 'Primary bitmap', '8 bytes, binary'],
        ['2', 'PAN', 'LLVAR: 2 ASCII length digits, then up to 19 digits'],
        ['3', 'Processing code', '6 digits'],
        ['4', 'Amount', '12 digits'],
        ['7', 'Transmission date and time', '10 digits, MMDDhhmmss'],
        ['11', 'STAN', '6 digits'],
        ['12, 13', 'Local time, local date', '6 and 4 digits'],
        ['22, 25', 'POS entry mode, condition code', '3 and 2 digits'],
        ['37', 'Retrieval reference number', '12 characters'],
        ['38', 'Authorisation code', '6 characters'],
        ['39', 'Response code', '2 characters'],
        ['41', 'Terminal ID', '8 characters'],
        ['49', 'Currency code', '3 digits'],
      ],
    },
    steps: [
      'Install the desktop app from the download page and start a Host Simulator with gateway type Server on a free port, for example 5000. Load an ISO 8583 template with the formats in the table, or set those fields by hand.',
      'In the Settings tab add a transaction for MTI 0200, processing code 000000. In its response fields echo 2, 3, 4, 7, 11, 12, 13, 41 and 49 with `[SV]`, and set 37, 38 and 39 to values of your choice. Save and click Start on the ISO8583 Transaction tab.',
      'Start a second Host Simulator as a Client pointing at the same port, and send the 0200 above from its Send Message tab. Both logs show the exchange in hex.',
      'Now decode the reference 0210. Skip the 2-byte length header and the 4 MTI bytes (`30323130` is "0210" in ASCII); the next 8 bytes are the bitmap. Paste them into the bitmap calculator to list the fields.',
      'Walk the data elements in number order using the formats in the table, converting the ASCII bytes to text as you go, until you reach field 38.',
    ],
    tools: [
      { tool: '', href: '/download', label: 'Download the desktop app', primary: true },
      { tool: 'bitmap-calculator', label: 'Bitmap calculator, pre-filled with the 0200 bitmap', fields: { bitmap: '7238048000808000' } },
    ],
    checks: [
      {
        id: 'fields', kind: 'fields', label: 'Fields present in the reference 0210', placeholder: 'Field numbers, e.g. 2, 3, 4…',
        hash: 'd6da0ca7366feab7b6f559f1517e1a0064a77efd4ea16905ba8455402fa5e479',
        hint: 'Not the field list. The bitmap is the 8 bytes right after the MTI; field 1 is the leftmost bit, and bit 1 set would mean a secondary bitmap follows.',
      },
      {
        id: 'de38', kind: 'text', length: 6, label: 'Authorisation code (field 38)', placeholder: '6 characters',
        hash: '23498df0093e2f4b9489efac0c42571147bf713275f6323f9de8e3977f2a5aa4',
        hint: 'Not field 38. Field 37 is 12 characters and field 38 the 6 after it; convert each byte from hex to its ASCII character.',
      },
    ],
    related: [
      { label: 'Host simulator documentation', link: '/simulator/host' },
      { label: 'ISO 8583 bitmap explained', link: '/blogs/iso8583-bitmap-explained' },
      { label: 'One transaction, end to end', link: '/end-to-end' },
    ],
    seoTitle: 'Lab: Send an ISO 8583 0200 and Decode the 0210 | ISO8583Studio',
    seoDescription: 'A guided exercise: run the ISO8583Studio host simulator, send a 0200 purchase, and decode a 0210 from its hex: length header, MTI, bitmap and fields.',
    keywords: 'ISO 8583 exercise, decode 0210 example, 0200 0210 hex dump, ISO 8583 bitmap practice, host simulator tutorial, ISO 8583 message parsing',
  },
  {
    n: 6,
    slug: 'retail-mac-iso-9797-alg-3',
    id: 'retail-mac',
    title: 'Calculate a retail MAC and fix a broken one',
    short: 'Compute an ISO 9797-1 algorithm 3 MAC, then find why a colleague\'s MAC is rejected.',
    minutes: 15,
    level: 'Intermediate',
    where: 'Browser',
    teaches: ['ISO 9797-1 MAC algorithm 3 (ANSI X9.19)', 'Padding method 1', 'Debugging MAC mismatches'],
    goal: 'Compute the ISO 9797-1 MAC algorithm 3 (the ANSI X9.19 retail MAC) over a message, then find out why a colleague\'s MAC for a second message is rejected by the host and produce the right one.',
    background: [
      'The retail MAC chains single DES under the left half of a double-length key (K1) over the message, padded with zeros to a multiple of 8 bytes (padding method 1). Only the last block gets more: it is decrypted under the right half (K2) and encrypted under K1 again. That costs little and makes the result as hard to brute-force as two-key Triple DES.',
      'When a host rejects a MAC the cause is nearly always one of a few: the final Triple DES step skipped, the key halves swapped, padding method 2 used instead of 1, or the MAC calculated over different bytes (the text instead of its hex, a length header included or left out).',
    ],
    inputs: [
      { label: 'MAC key (double-length, test)', value: MAC_KEY },
      { label: 'Message 1, hex', value: MSG1, note: 'ASCII "020012345678000000010000004250", 30 bytes' },
      { label: 'Message 2, hex', value: MSG2, note: 'ASCII "021000471100LABTERM1", 20 bytes' },
      { label: 'Colleague\'s MAC for message 2', value: BROKEN_MAC, note: 'Rejected by the host' },
    ],
    steps: [
      'Open the Retail MAC calculator. Enter the MAC key, message 1 as hex and finalisation 3DES, then calculate. Paste the 8-byte MAC into the first check.',
      'Reproduce your colleague\'s value for message 2. Try the usual mistakes in the calculator one at a time: no final Triple DES step (finalisation None, with DES and only half of the key), the key halves the other way round. When the calculator gives `5CB7A13A58B038B5`, you know what their code does.',
      'Now calculate the correct retail MAC for message 2 and paste it into the second check.',
    ],
    tools: [
      { tool: 'retail-mac', label: 'Open the Retail MAC calculator', primary: true },
    ],
    checks: [
      {
        id: 'mac-1', kind: 'hex', length: 16, label: 'Retail MAC of message 1', placeholder: '16 hex digits',
        hash: '0d5fd021d969461a04901571464822b25881d00faa7e6ff93afc91d9d20e9719',
        hint: 'Not the retail MAC. Enter the message as hexadecimal, use the full 32-digit key and finalisation 3DES.',
      },
      {
        id: 'mac-2', kind: 'hex', length: 16, label: 'Corrected MAC of message 2', placeholder: '16 hex digits',
        hash: '8b112afaac6ce0d02fa73d7688cc7e6f3ed91854f26f241cb1a9416f7d7ad3c4',
        hint: 'Not the corrected MAC. Message 2 with the same key and method as message 1 gives it.',
        traps: { [BROKEN_MAC]: 'That is your colleague\'s value: you reproduced the bug. Now calculate the MAC the right way.' },
      },
    ],
    related: [
      { label: 'MAC tools', link: '/tools/mac-tools' },
      { label: 'Tools in the browser', link: '/tools/app' },
    ],
    seoTitle: 'Lab: Calculate a Retail MAC (ISO 9797-1 Alg 3) and Fix a Broken One | ISO8583Studio',
    seoDescription: 'A guided exercise: compute an ANSI X9.19 retail MAC with a test key, then debug a rejected MAC the way you would in an integration, and check both in your browser.',
    keywords: 'retail MAC exercise, ISO 9797-1 algorithm 3 example, ANSI X9.19 MAC example, MAC mismatch debugging, retail MAC calculator practice',
  },
];

export const labBySlug = (slug: string | null | undefined): Lab | undefined => LABS.find((l) => l.slug === slug);

export const labPath = (lab: Lab): string => `/labs/${lab.slug}`;

/** base64url of the share fields, as tools-app.variants.ts writes it (all values are ASCII). */
function sharePayload(fields: Record<string, string>): string {
  return btoa(JSON.stringify(fields)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** The address a lab's tool button opens. */
export function labToolHref(link: LabToolLink): string {
  if (!link.tool) return link.href ?? '/';
  const path = `/tools/app/${link.tool}`;
  return link.fields && Object.keys(link.fields).length ? `${path}#/${link.tool}?s=${sharePayload(link.fields)}` : path;
}

const AUTHOR_REF = { '@type': 'Person', '@id': `${SITE_ORIGIN}/#sourabh-kaushik`, name: 'Sourabh Kaushik', url: `${SITE_ORIGIN}/authors/sourabh-kaushik` };

const plain = (s: string): string => s.replace(/`/g, '');

export function labsIndexSeo(): PageSeo {
  const url = canonicalUrl('/labs');
  return {
    title: 'Payment Crypto Practice Labs: TR-31, PIN, DUKPT, ARQC, MAC | ISO8583Studio',
    description: 'Six guided exercises with test keys and a self-check: build a TR-31 key block, translate a PIN block, derive DUKPT AES keys, verify an ARQC, decode a 0210 and fix a retail MAC.',
    keywords: 'payment cryptography exercises, HSM practice labs, TR-31 exercise, PIN translation exercise, DUKPT exercise, ARQC exercise, ISO 8583 exercise, retail MAC exercise',
    path: '/labs',
    ogType: 'website',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Payment crypto practice labs',
        description: 'Guided exercises in payment cryptography and ISO 8583, with published test keys and an in-browser self-check.',
        url,
        inLanguage: 'en',
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        publisher: { '@id': `${SITE_ORIGIN}/#organization` },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: LABS.map((l) => ({ '@type': 'ListItem', position: l.n, name: l.title, url: canonicalUrl(labPath(l)) })),
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: canonicalUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Practice labs', item: url },
        ],
      },
    ],
  };
}

export function labSeo(lab: Lab): PageSeo {
  const url = canonicalUrl(labPath(lab));
  return {
    title: lab.seoTitle,
    description: lab.seoDescription,
    keywords: lab.keywords,
    path: labPath(lab),
    ogType: 'article',
    author: 'Sourabh Kaushik',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'LearningResource',
        name: lab.title,
        description: lab.goal,
        url,
        inLanguage: 'en',
        learningResourceType: 'Exercise',
        educationalLevel: lab.level,
        teaches: lab.teaches,
        timeRequired: `PT${lab.minutes}M`,
        isAccessibleForFree: true,
        author: AUTHOR_REF,
        publisher: { '@id': `${SITE_ORIGIN}/#organization` },
        isPartOf: { '@type': 'CollectionPage', name: 'Practice labs', url: canonicalUrl('/labs') },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: lab.title,
        description: lab.goal,
        totalTime: `PT${lab.minutes}M`,
        supply: lab.inputs.map((i) => ({ '@type': 'HowToSupply', name: i.label })),
        tool: lab.tools.map((t) => ({ '@type': 'HowToTool', name: t.label.replace(/^Open (the )?/, '').replace(/,? pre-filled.*$/, '') })),
        step: lab.steps.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, name: `Step ${i + 1}`, text: plain(text), url: `${url}#steps` })),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: canonicalUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Practice labs', item: canonicalUrl('/labs') },
          { '@type': 'ListItem', position: 3, name: lab.title, item: url },
        ],
      },
    ],
  };
}
