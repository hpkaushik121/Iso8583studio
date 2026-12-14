import { FaqItem, PageSeo, SITE_ORIGIN, canonicalUrl, faqJsonLd } from '../../core/seo';

/** A category of the in-browser app and the documentation page that covers it. */
export interface ToolsAppCategory {
  id: string;
  slug: string;
  label: string;
  docs: string;
}

/** One web-ready tool of the in-browser app, with the words people search for it by. */
export interface ToolsAppTool {
  id: string;
  label: string;
  desc: string;
  category: string;
  /** Searched-for names and phrases for this tool, most common first. The tail of
   *  the list carries the names the other tool sites use for the same thing
   *  (emvlab.org, paymentcardtools.com, neaPay), so those searches land here too. */
  keywords: string[];
  /** One or two plain sentences on what the tool does, for the page copy and the description. */
  blurb: string;
  /** Three short steps: how to use the tool. Rendered as the page's how-to and as a HowTo block. */
  steps: string[];
  /** Two or three questions the tool's visitors ask. Rendered as an accordion and as a FAQPage block. */
  faq: FaqItem[];
}

export const TOOLS_APP_CATEGORIES: ToolsAppCategory[] = [
  { id: 'EMV', slug: 'emv-tools', label: 'EMV & Card Tools', docs: '/tools/emv-tools' },
  { id: 'CIPHER', slug: 'cipher-tools', label: 'Cryptographic Tools', docs: '/tools/cipher-tools' },
  { id: 'KEYS', slug: 'key-tools', label: 'Key Management', docs: '/tools/key-tools' },
  { id: 'PIN', slug: 'pin-tools', label: 'PIN Block & Payment Utilities', docs: '/tools/pin-tools' },
  { id: 'CARD_VALIDATION', slug: 'card-validation', label: 'Card Validation', docs: '/tools/card-validation' },
  { id: 'DUKPT', slug: 'dukpt-tools', label: 'DUKPT Tools', docs: '/tools/dukpt-tools' },
  { id: 'MAC', slug: 'mac-tools', label: 'MAC Tools', docs: '/tools/mac-tools' },
  { id: 'CONVERTERS', slug: 'utility-tools', label: 'Data Converters', docs: '/tools/utility-tools' },
];

/** The sentence every tool shares about where its inputs go; the FAQ repeats it in its own words. */
const LOCAL = 'Nothing you enter leaves the page: the calculator is the desktop app’s own Kotlin code compiled to WebAssembly and runs in your browser.';

const T = (
  id: string, label: string, desc: string, category: string, keywords: string[], blurb: string,
  steps: string[], faq: FaqItem[],
): ToolsAppTool => ({ id, label, desc, category, keywords, blurb, steps, faq });

const q = (q: string, a: string): FaqItem => ({ q, a });

/** The 48 web-ready tools, in the order of the Kotlin catalog (tools-ui/…/tools/ToolCatalog.kt). */
export const TOOLS_APP_TOOLS: ToolsAppTool[] = [
  T('emv-4-1-crypto', 'EMV 4.1 Crypto', 'EMV 4.1 cryptogram validation', 'EMV',
    ['EMV 4.1 cryptogram calculator', 'ARQC calculator', 'ARPC generator', 'EMV session key derivation', 'UDK derivation EMV', 'application cryptogram verification', 'EMV CVN 10', 'EMV 4.1 Book 2 cryptography', 'cryptogram calculator', 'UDK calculator', 'ARQC calculator CVN 10'],
    'Derive UDK and session keys, generate and verify ARQC, TC and AAC cryptograms and build ARPC responses the way EMV 4.1 Book 2 specifies.',
    ['Enter the issuer master key (IMK), PAN and PAN sequence number; the tool derives the UDK.', 'Paste the ATC and the transaction data (tag 9F02 onward, as the CDOL1 lists it) and the card’s cryptogram.', 'Run Generate or Verify: the session key, the expected ARQC and the ARPC for your response code are shown.'],
    [q('Which EMV cryptogram version does this calculator use?', 'EMV 4.1 Book 2 with CVN 10: session keys from the UDK and ATC, then a MAC over the CDOL data to produce the ARQC, TC or AAC. For the common session key method use the EMV 4.2 tool, and for Visa or Mastercard specifics the VSDC and M/Chip tools.'),
     q('Can I verify an ARQC from a real transaction?', 'Yes. Enter the same IMK, PAN, PSN, ATC and the exact data the terminal sent, and the tool recomputes the ARQC so you can compare it with the one in field 55. ' + LOCAL)]),
  T('emv-4-2-crypto', 'EMV 4.2 Crypto', 'EMV 4.2 cryptogram validation', 'EMV',
    ['EMV 4.2 cryptogram calculator', 'ARQC verification tool', 'EMV common session key', 'ARPC method 1 method 2', 'EMV CVN 17 CVN 18', 'issuer master key derivation', 'EMV cryptogram online', 'EMV 4.2 Book 2 Annex A1', 'cryptogram calculator', 'UDK calculator', 'ARQC calculator CVN 18'],
    'The EMV 4.2 common session key method end to end: UDK derivation, session keys from the ATC, ARQC generation and verification, and ARPC methods 1 and 2.',
    ['Enter the IMK, PAN and PSN to derive the UDK, or paste a UDK you already have.', 'Enter the ATC; the tool derives the common session key per EMV 4.2 Annex A1.', 'Paste the CDOL data and cryptogram to verify, then pick ARPC method 1 or 2 to build the issuer response.'],
    [q('What is the difference between EMV 4.1 and EMV 4.2 session keys?', 'EMV 4.2 defines the common session key derivation (Annex A1), used by CVN 17 and 18, where the session key comes from the UDK and ATC with fixed padding. EMV 4.1 CVN 10 uses the older per-scheme derivation. Use the tool that matches the CVN in tag 9F10.'),
     q('Does it support ARPC method 2?', 'Yes. Method 1 is the classic 8-byte ARPC from the ARQC and the ARC; method 2 is the 4-byte ARPC with CSU and proprietary data. Both are generated from the same session key.')]),
  T('mastercard-crypto', 'MasterCard Crypto', 'MasterCard cryptography', 'EMV',
    ['M/Chip cryptogram calculator', 'Mastercard ARQC calculator', 'M/Chip 4 session key', 'Mastercard EMV cryptogram', 'M/Chip Advance cryptography', 'Mastercard ARPC', 'M/Chip CVR decoder', 'Mastercard IMK derivation', 'M/Chip ARQC calculator', 'cryptogram calculator Mastercard'],
    'M/Chip cryptography: issuer master key and UDK derivation, M/Chip session keys, application cryptograms and ARPC for Mastercard chip transactions.',
    ['Enter the Mastercard IMK (or the IMK AC), PAN and PSN to derive the card’s UDK.', 'Enter the ATC and, for M/Chip 4, the unpredictable number used in the session key.', 'Paste the transaction data and cryptogram to verify the ARQC, and generate the ARPC for your response.'],
    [q('Which Mastercard kernels does the calculator cover?', 'M/Chip 4 and M/Chip Advance (M/Chip Select) cryptogram derivation, including the EMV 2000 session key tab the desktop app offers. Pick the version that matches the issuer application data in tag 9F10.'),
     q('Can it decode the CVR in Mastercard issuer application data?', 'The desktop EMV Data Parser decodes Mastercard and Visa CVRs; this calculator focuses on key derivation and cryptograms. The two are a click apart in the browser app.')]),
  T('vsdc-crypto', 'VSDC Crypto', 'Visa Smart Debit/Credit', 'EMV',
    ['VSDC cryptogram calculator', 'Visa ARQC calculator', 'Visa CVN 10 CVN 18', 'VSDC session key', 'Visa EMV cryptogram', 'Visa ARPC', 'Visa IAD decoder', 'Visa Smart Debit Credit cryptography', 'ARQC calculator CVN 10', 'ARQC calculator CVN 18', 'cryptogram calculator Visa'],
    'Visa Smart Debit/Credit cryptograms for CVN 10 and CVN 18: key derivation, ARQC generation and verification, and ARPC.',
    ['Pick the cryptogram version, CVN 10 or CVN 18, from the card’s issuer application data.', 'Enter the IMK, PAN, PSN and ATC; the UDK and session key are derived for you.', 'Paste the CDOL data and the ARQC to verify, then generate the ARPC for the authorisation response code.'],
    [q('How do I know whether a Visa card uses CVN 10 or CVN 18?', 'Byte 3 of the issuer application data (tag 9F10) carries the cryptogram version number. 0A is CVN 10, 12 is CVN 18. CVN 18 uses the EMV common session key method; CVN 10 uses the Visa-specific derivation.'),
     q('Is this the same as the EMV 4.2 calculator?', 'For CVN 18 the session key derivation is the EMV common method, so the results match. The VSDC tool adds the Visa CVN 10 path and the Visa ARPC format in one place.')]),
  T('sda-verification', 'SDA Verification', 'Static Data Authentication', 'EMV',
    ['SDA verification tool', 'EMV static data authentication', 'issuer public key recovery', 'signed static application data', 'CA public key EMV', 'EMV offline data authentication', 'SSAD verification', 'EMV Book 2 SDA'],
    'Recover the issuer public key from its certificate and verify the signed static application data, the full EMV static data authentication chain.',
    ['Select the CA public key by RID and index, or paste its modulus and exponent.', 'Paste the issuer public key certificate (tag 90), remainder (92) and exponent (9F32) from the card.', 'Paste the signed static application data (tag 93) and the static data to authenticate; the tool recovers the issuer key and checks the hash.'],
    [q('What does SDA verification actually check?', 'Two signatures: the CA key recovers the issuer public key from the issuer certificate, then the issuer key recovers the hash of the signed static application data, which must match the SHA-1 of the records the AFL marks as static.'),
     q('Where do I get the CA public keys?', 'From the scheme test key sets or the EMVCo published keys, selected by RID and key index (tag 8F). The desktop app ships the published test keys.')]),
  T('dda-verification', 'DDA Verification', 'Dynamic Data Authentication', 'EMV',
    ['DDA verification tool', 'EMV dynamic data authentication', 'ICC public key recovery', 'signed dynamic application data', 'CDA verification', 'internal authenticate EMV', 'EMV offline authentication DDA', 'EMV Book 2 DDA'],
    'Recover issuer and ICC public keys and verify the signed dynamic application data an INTERNAL AUTHENTICATE returns, for DDA and CDA.',
    ['Select the CA public key and paste the issuer certificate, remainder and exponent to recover the issuer key.', 'Paste the ICC public key certificate (9F46), remainder (9F48) and exponent (9F47) to recover the ICC key.', 'Paste the INTERNAL AUTHENTICATE response and the DDOL data; the tool checks the signed dynamic application data and shows the ICC dynamic number.'],
    [q('What is the difference between DDA and CDA?', 'Both use the ICC private key. DDA signs the terminal’s unpredictable number in a separate INTERNAL AUTHENTICATE; CDA signs the application cryptogram inside the GENERATE AC response, so one signature proves both the card and the cryptogram.'),
     q('Why does my DDA verification fail?', 'Usually a DDOL mismatch: the signed data must be the DDOL fields exactly as the terminal built them, most often just the unpredictable number (9F37). Check the key chain too: a wrong CA key index fails at the first step.')]),
  T('cap-token', 'CAP Token', 'Chip Authentication Program', 'EMV',
    ['CAP token calculator', 'Mastercard CAP', 'Chip Authentication Program', 'CAP OTP generator', 'EMV CAP mode', 'card reader OTP', 'CAP identify respond sign', 'EMV one time password', 'CAP calculator', 'EMV CAP token generator'],
    'Compute Chip Authentication Program tokens, the one-time codes a card reader shows for identify, respond and sign modes.',
    ['Enter the card keys (IMK or UDK, PAN and PSN) and the ATC the reader will use.', 'Pick the mode: identify, respond with a challenge, or sign with an amount and currency.', 'Run it: the application cryptogram, the IPB-masked bits and the decimal token the reader would display are shown.'],
    [q('What is a CAP token?', 'A one-time password computed by an EMV card for online banking two-factor authentication. The reader runs a transaction, takes the ARQC, masks it with the issuer proprietary bitmap (IPB) and shows the result as a decimal code.'),
     q('Why does my token differ from the reader’s?', 'The ATC must match the reader’s transaction counter exactly, and the IPB decides which bits of the cryptogram and ATC appear in the code. Both are issuer settings; check them before the keys.')]),
  T('atr-parser', 'ATR Parser', 'Answer To Reset parser', 'EMV',
    ['ATR parser', 'answer to reset decoder', 'smart card ATR', 'ISO 7816 ATR', 'ATR interface bytes', 'ATR historical bytes', 'parse ATR online', 'chip card ATR analysis'],
    'Decode a smart card answer to reset: protocol, interface bytes, historical bytes and the check byte, as ISO 7816-3 defines them.',
    ['Paste the ATR in hex, as the reader or PC/SC reported it.', 'Read the decoded TS and T0 bytes, the TA/TB/TC/TD interface bytes and the protocols they announce.', 'Check the historical bytes and the TCK check byte, and whether the ATR is valid for T=0 or T=1.'],
    [q('What does the ATR tell me about a card?', 'The convention (direct or inverse), the supported protocols (T=0, T=1), timing parameters such as Fi, Di and the guard time, and the historical bytes the issuer chose. It does not identify the payment application; use SELECT and the FCI for that.'),
     q('Why is the check byte missing?', 'TCK is only present when a protocol other than T=0 is offered. A pure T=0 ATR legitimately has none, and the parser says so.')]),
  T('emv-data-parser', 'EMV Data Parser', 'EMV data structure parser', 'EMV',
    ['EMV TLV parser', 'EMV data parser online', 'TLV decoder', 'BER-TLV parser', 'EMV tag decoder', 'parse EMV response', 'APDU response TLV', 'EMV field 55 parser', 'TLV decoder online', 'BER-TLV parser online', 'EMV field 55 TLV', 'TVR decoder', 'TSI decoder', 'AIP decoder', 'CVR decoder', 'IAD decoder'],
    'Parse BER-TLV EMV data into tags, lengths and values with every tag named, from a GPO or READ RECORD response to an ISO 8583 field 55.',
    ['Paste the hex, from an APDU response, a terminal log or ISO 8583 field 55 (DE 55).', 'Read the tag tree: constructed tags expand, each primitive tag shows its name, length and value.', 'Open the decoded bit fields: TVR (95), TSI (9B), AIP (82), the CVR inside issuer application data (9F10) and the IAD itself.'],
    [q('What is BER-TLV in EMV?', 'The tag-length-value encoding EMV uses for card data: a one- or two-byte tag, a length, then the value. Constructed tags such as 70, 77 and E1 contain further TLVs. The parser follows ISO 8825 length rules, so multi-byte lengths and nested templates decode correctly.'),
     q('Can it decode the TVR and other bit fields?', 'Yes. Terminal verification results, transaction status information, the application interchange profile and the card verification results inside Visa and Mastercard issuer application data are decoded bit by bit with their meanings.'),
     q('Does it handle ISO 8583 field 55?', 'Paste the field value and it parses as TLV. If your dump includes the length prefix the host adds, drop those bytes first.')]),
  T('emv-tag-dictionary', 'EMV Tag Dictionary', 'EMV tag reference', 'EMV',
    ['EMV tag list', 'EMV tag dictionary', 'EMV tag 9F02', 'EMV tags explained', 'EMV tag 5A', 'EMV tag reference', 'EMV data elements', 'EMV tag lookup', 'EMV tag search', 'EMV tags dictionary', 'EMV tag 95 TVR', 'EMV tag 9F26'],
    'Look up any EMV tag by number or name, with its format, length, source and meaning.',
    ['Type a tag number (9F02, 5A, 95) or a name (amount authorised, PAN, TVR) into the search.', 'Read the format, length, source (card, terminal or issuer) and template the tag lives in.', 'Filter by kernel to see the proprietary tags a scheme adds on top of EMV Book 3.'],
    [q('What is EMV tag 9F02?', 'Amount, Authorised: the transaction amount in numeric (n12) format the terminal sends to the card in the GENERATE AC data. It is one of the CDOL1 fields that goes into the ARQC.'),
     q('Where do EMV tags come from?', 'EMV Book 3 Annex A defines the common data elements; Visa, Mastercard and the other kernels add proprietary tags in the 9F5x to 9F7x and DFxx ranges. The dictionary labels each with its source.')]),
  T('apdu-response-query', 'APDU Response Query', 'APDU response code lookup', 'EMV',
    ['APDU status word lookup', 'SW1 SW2 meaning', 'APDU response codes', '9000 status word', '6A82 meaning', 'ISO 7816 status words', 'smart card error codes', 'APDU 6A86'],
    'Explain any APDU status word, from 9000 to the 6A and 6D families, with what the card is telling you.',
    ['Enter the two status bytes (SW1 SW2) from the card’s response, for example 6A82.', 'Read the ISO 7816-4 meaning and the EMV-specific interpretation where one exists.', 'For 63Cx responses the remaining retry counter is decoded from the low nibble.'],
    [q('What does APDU status 6A82 mean?', 'File or application not found. In EMV it is the usual answer to a SELECT for an AID the card does not carry, so a terminal moves to the next candidate in its list.'),
     q('What does 9000 mean?', 'Success with no further qualification. A 61xx tells a T=0 terminal that xx more bytes wait for a GET RESPONSE; 6Cxx asks it to repeat the command with Le = xx.')]),
  T('aes-calculator', 'AES Calculator', 'AES encryption/decryption', 'CIPHER',
    ['AES calculator', 'AES encryption online', 'AES decrypt hex', 'AES-128 AES-256 calculator', 'AES CBC ECB', 'AES key check value', 'AES test vectors', 'AES encrypt decrypt tool', 'AES calculator online'],
    'Encrypt and decrypt with AES-128, AES-192 and AES-256 in ECB, CBC and other modes, with hex in and hex out and the key check value alongside.',
    ['Paste a 16-, 24- or 32-byte key in hex; its key check value appears at once.', 'Pick the mode (ECB, CBC and others) and, for chained modes, the IV.', 'Paste the data in hex and run Encrypt or Decrypt; the result is shown in hex with the padding you chose.'],
    [q('How is an AES key check value computed?', 'By encrypting a block of zeros with the key and keeping the first bytes of the result (three bytes in most payment contexts, six for TR-31 KBPKs). The tool shows it next to the key so you can match it against a key letter or HSM printout.'),
     q('Which AES modes does the calculator support?', 'ECB and CBC, the two modes payment work mostly needs, plus the other block modes the desktop app offers. Keys and data are hex in, hex out; nothing is sent to a server.')]),
  T('des-calculator', 'DES Calculator', 'DES/3DES operations', 'CIPHER',
    ['3DES calculator', 'DES encryption online', 'triple DES calculator', 'DES ECB CBC', 'TDES encrypt decrypt', 'DES key check value', 'double length key 3DES', 'DES hex calculator', 'DES calc', 'DES calculator online payment'],
    'DES and triple DES with single, double and triple length keys in ECB and CBC, plus the KCV, the way payment HSMs and test labs use them.',
    ['Paste the key in hex: 8 bytes for single DES, 16 for double-length 3DES, 24 for triple-length.', 'Pick ECB or CBC (and an IV for CBC) and the padding rule your host uses.', 'Paste the data and run Encrypt or Decrypt; the KCV of the key is shown alongside.'],
    [q('What is a double-length 3DES key?', 'A 16-byte key K1‖K2 used as encrypt-decrypt-encrypt with K1, K2, K1. It is the standard key length for payment ZMKs, ZPKs, TPKs and BDKs. A triple-length key adds an independent K3.'),
     q('How do I compute a DES key check value?', 'Encrypt eight zero bytes under the key and keep the leading three bytes (six hex digits). The calculator does it as you type, so you can compare with the KCV on a key component form.')]),
  T('rsa-calculator', 'RSA Calculator', 'RSA public key operations', 'CIPHER',
    ['RSA calculator', 'RSA encrypt decrypt online', 'RSA key generator', 'RSA sign verify', 'RSA modulus exponent', 'RSA 2048 key pair', 'RSA OAEP PKCS1', 'RSA hex calculator'],
    'Generate RSA key pairs, encrypt, decrypt, sign and verify with raw modulus and exponent values or PKCS#1 and OAEP padding.',
    ['Generate a key pair of the size you need, or paste a modulus and exponent in hex.', 'Pick the operation: encrypt, decrypt, sign or verify, raw or with PKCS#1 v1.5 or OAEP padding.', 'Paste the data in hex and run it; the result and its length are shown.'],
    [q('Can I do raw RSA without padding?', 'Yes. EMV certificate recovery is raw RSA on the certificate, so the tool exposes modular exponentiation with the modulus and exponent you give it, as well as padded modes for everyday use.'),
     q('What key sizes are supported?', 'Any size the key pair generator offers, from the 1024-bit keys still seen in EMV issuer certificates to 2048 and 4096 bits.')]),
  T('ecdsa-calculator', 'ECDSA Calculator', 'Elliptic curve cryptography', 'CIPHER',
    ['ECDSA calculator', 'elliptic curve signature tool', 'ECDSA sign verify online', 'secp256k1 secp256r1', 'EC key generator', 'ECDSA P-256', 'elliptic curve cryptography tool', 'ECDSA test vectors'],
    'Elliptic curve key generation, signing and verification on the common NIST and SEC curves.',
    ['Pick a curve, for example P-256 (secp256r1) or secp256k1, and generate a key pair or paste yours.', 'Paste the message or its hash in hex and sign it with the private key.', 'Verify a signature by pasting the public key, the data and the r‖s signature.'],
    [q('Which curves does the ECDSA calculator support?', 'The NIST prime curves P-256, P-384 and P-521 and the SEC curve secp256k1, the ones that appear in EMV next-generation specifications and in TLS certificates.'),
     q('Why does the same message give a different signature each time?', 'ECDSA uses a random nonce per signature, so two valid signatures of one message differ. Both verify. Deterministic variants (RFC 6979) remove the randomness.')]),
  T('hash-calculator', 'Hash Calculator', 'MD4/MD5, SHA-1/2, CRC32, MDC-2', 'CIPHER',
    ['hash calculator', 'SHA-256 online', 'MD5 hash generator', 'SHA-1 calculator', 'CRC32 calculator', 'hash of hex string', 'SHA-512 online', 'MDC-2 hash', 'SHA256 calculator', 'SHA1 calculator'],
    'MD4, MD5, SHA-1, SHA-2, CRC32 and MDC-2 digests of ASCII or hex input.',
    ['Choose whether the input is ASCII text or hex bytes.', 'Pick the algorithm: MD4, MD5, SHA-1, SHA-224/256/384/512, CRC32 or MDC-2.', 'Paste the data; the digest is shown in hex as you type.'],
    [q('Why hash hex bytes rather than text?', 'EMV and HSM work hashes raw bytes: the SHA-1 over static application data, for example, is over the record bytes, not their hex spelling. Switching the input mode to hex hashes the bytes the hex represents.'),
     q('Is MD5 still used in payments?', 'Rarely, and never for security. It survives in some legacy integrity checks and file manifests, which is why the calculator still offers it next to SHA-2.')]),
  T('thales-rsa', 'Thales RSA', 'Thales HSM operations', 'CIPHER',
    ['Thales RSA key generation', 'payShield RSA', 'Thales HSM RSA key', 'EI command RSA', 'Thales RSA signature', 'payShield 9000 RSA', 'HSM RSA key block', 'Thales private key import'],
    'Thales payShield RSA operations: key generation, signature and verification as the HSM commands express them. A reference implementation from public material.',
    ['Pick the operation: generate a key pair as the EI command returns it, sign as EW does, or verify as EY does.', 'Enter the key length and the public exponent, or paste the public key in the payShield DER form.', 'Run it and compare the output fields with your HSM trace.'],
    [q('What does this tool emulate?', 'The RSA host commands of a Thales payShield as documented publicly: key pair generation (EI), signature generation (EW) and verification (EY), with the public key in the DER layout the HSM returns. It is a reference, not a Thales product.'),
     q('Can it import a payShield private key?', 'The private key the HSM returns is encrypted under the LMK, which only that HSM holds, so no software can decrypt it. The tool works with keys it generated or with public keys you paste.')]),
  T('fpe-calculator', 'FPE Calculator', 'Format Preserving Encryption', 'CIPHER',
    ['format preserving encryption calculator', 'FF1 FF3 encryption', 'FPE PAN tokenization', 'NIST SP 800-38G', 'FF3-1 calculator', 'format preserving encryption online', 'encrypt card number keep format', 'FPE tweak'],
    'FF1 and FF3-1 format-preserving encryption from NIST SP 800-38G, for PANs and other digit strings that must keep their shape.',
    ['Pick FF1 or FF3-1 and paste the AES key in hex.', 'Enter the tweak (hex) and the radix; 10 for decimal digits such as a PAN.', 'Paste the plaintext digits and run Encrypt; the ciphertext has the same length and alphabet.'],
    [q('What is format-preserving encryption used for in payments?', 'Encrypting a PAN into another 16-digit number so legacy databases and message formats keep working while the real PAN is protected. FF1 and FF3-1 are the NIST-approved modes; FF3 was withdrawn after an attack and FF3-1 fixes it.'),
     q('Why does the tweak matter?', 'The tweak binds the ciphertext to a context, so the same PAN encrypts differently per tweak. FF3-1 requires a 56-bit tweak; FF1 allows a variable-length one.')]),
  T('dea-keys', 'DEA Keys', 'Data Encryption Algorithm', 'KEYS',
    ['DES key parity', 'DEA key calculator', 'key check value KCV', 'adjust key parity odd', 'DES key generator', 'TDES key KCV', 'random DES key', 'weak DES key check'],
    'Generate DEA keys, fix odd parity, flag weak keys and compute key check values.',
    ['Generate a random single-, double- or triple-length key, or paste one in hex.', 'Click Adjust parity to set odd parity on every byte, as DES keys require.', 'Read the KCV and the weak-key warning, if the key is one of the known weak or semi-weak keys.'],
    [q('Why do DES keys need odd parity?', 'Each DES key byte uses seven bits for the key and one parity bit, set so every byte has an odd number of one bits. HSMs reject keys with wrong parity, so component forms always show parity-adjusted values.'),
     q('What is a weak DES key?', 'One of the four keys whose encryption equals its own decryption, or the twelve semi-weak pairs. They are never used in practice; the tool flags them so a generated key is never one.')]),
  T('keyshare-generator', 'Keyshare Generator', 'Key component generation', 'KEYS',
    ['key component generator', 'key share XOR', 'split key into components', 'combine key components', 'ZMK components', 'key ceremony tool', 'key component KCV', 'three component key', 'keyshare tools', 'key share generator', 'key component calculator'],
    'Split a key into XOR components for a key ceremony, or combine components back into the key, each with its KCV.',
    ['Paste the key to split, or generate a fresh one, and choose two or three components.', 'Read each component with its own KCV, ready for separate custodians and envelopes.', 'To combine, paste the components; the tool XORs them and shows the resulting key and KCV.'],
    [q('How do key components work?', 'A key is split into components whose XOR is the key. Each custodian holds one component and only sees the full key’s KCV, never the key, so no single person knows a ZMK or a BDK.'),
     q('Can I verify components from a key letter?', 'Yes. Paste each component and compare its KCV with the one printed on the form; the combined KCV must match the KCV the receiving HSM reports after import.')]),
  T('thales-keys', 'Thales Keys', 'Thales HSM operations', 'KEYS',
    ['Thales key calculator', 'payShield key encryption', 'LMK variant', 'Thales key under LMK', 'ZPK ZMK TMK', 'Thales HSM key generation', 'payShield key check value', 'Thales variant LMK'],
    'Thales payShield key handling: encrypt and decrypt keys under LMK variants, derive types such as ZMK, ZPK and TMK, and check KCVs.',
    ['Pick the key type (ZMK, ZPK, TMK, PVK and the rest); the LMK pair and variant follow from it.', 'Paste a clear key to encrypt under the LMK, or an LMK-encrypted key to decrypt with the test LMK.', 'Read the key scheme tag (U, T, X) and the KCV, as the HSM would return them.'],
    [q('What is a Thales LMK variant?', 'The payShield stores keys encrypted under a local master key pair chosen by key type, with a variant byte XORed in so a ZPK cannot be presented as a ZMK. The tool uses the published test LMK set, which every payShield ships with.'),
     q('Can this decrypt keys from my production HSM?', 'No. Production LMKs never leave the HSM. The calculator works with the standard test LMKs, which is enough to reproduce test environments and understand host command traces.')]),
  T('thales-key-blocks', 'Thales Key Blocks', 'Thales key block format', 'KEYS',
    ['Thales key block', 'payShield key block decoder', 'Thales key block LMK', 'key block header Thales', 'key block vs variant', 'Thales S key block', 'payShield 10K key block', 'decode Thales key block'],
    'Build and decode Thales key blocks: header fields, key usage, algorithm, mode of use and the wrapped key.',
    ['Paste a Thales key block (the S-scheme string the HSM returned) to decode its header fields.', 'Or fill in key usage, algorithm, mode of use, exportability and the clear key to build one under the test key block LMK.', 'Read the wrapped key and the authenticator, and check the KCV.'],
    [q('How does a Thales key block differ from TR-31?', 'Same idea, different header: a Thales key block binds usage, algorithm and mode of use to the key with a MAC, under a key block LMK rather than a variant LMK. The field codes differ from ANSI TR-31, so a TR-31 decoder will not read it.'),
     q('Why is my HSM returning key blocks instead of variant keys?', 'payShield 10K units are configured for key block LMKs by default, as PCI PIN requirements now expect. The tool decodes both so a mixed estate stays readable.')]),
  T('tr31-key-blocks', 'TR-31 Key Blocks', 'ANSI TR-31 key blocks', 'KEYS',
    ['TR-31 key block calculator', 'TR-31 decoder', 'ANSI X9.143 key block', 'TR-31 key block version B D', 'key block protection key KBPK', 'TR-31 key usage codes', 'TR-31 wrap unwrap', 'TR-31 header', 'key block calculator', 'TR-31 key block decoder online', 'X9.143 key block'],
    'Wrap and unwrap ANSI TR-31 key blocks under a KBPK: versions A to D, usage, algorithm, mode of use and exportability fields.',
    ['Paste the key block protection key (KBPK) in hex; its KCV is shown.', 'To unwrap, paste the TR-31 string; the header fields and the clear key appear.', 'To wrap, choose the version (A, B, C or D), the usage, algorithm, mode of use and exportability, paste the clear key and run it.'],
    [q('What is a TR-31 key block?', 'The ANSI X9.143 (formerly TR-31) format for moving a key between systems with its attributes bound to it: a 16-byte header stating usage, algorithm and mode, the encrypted key, and a MAC over header and key under the KBPK.'),
     q('Which TR-31 version should I use?', 'Version B (TDES, CMAC) or D (AES, CMAC) for new work; A and C use the older CBC-MAC and are kept for legacy hosts. Version D is required when the KBPK is AES.')]),
  T('ssl-certificate', 'SSL Certificate', 'SSL/TLS utilities', 'KEYS',
    ['SSL certificate decoder', 'X.509 certificate parser', 'PEM certificate viewer', 'CSR decoder', 'certificate chain check', 'TLS certificate tool', 'decode PEM online', 'certificate fingerprint'],
    'Decode X.509 certificates and CSRs from PEM or DER: subject, issuer, validity, key, extensions and fingerprints.',
    ['Paste a certificate or CSR in PEM, or its DER in hex.', 'Read subject, issuer, validity dates, serial, signature algorithm and the public key.', 'Check the extensions (SAN, key usage, basic constraints) and the SHA-1 and SHA-256 fingerprints.'],
    [q('Can I check a terminal-to-host TLS certificate here?', 'Yes. Paste the server certificate the host presents and read its subject alternative names, validity window and key size, the fields that most often break a terminal’s TLS handshake.'),
     q('Does it decode the ASN.1 structure?', 'It decodes the certificate’s X.509 fields and extensions from the ASN.1 DER. For other DER objects use the RSA DER Keys tool, which decodes PKCS#1 and PKCS#8 structures.')]),
  T('rsa-der-keys', 'RSA DER Keys', 'RSA DER format', 'KEYS',
    ['RSA DER key decoder', 'PKCS#1 PKCS#8 converter', 'RSA public key ASN.1', 'DER to modulus exponent', 'PEM to DER RSA', 'RSA key format converter', 'SubjectPublicKeyInfo decode', 'RSA private key DER'],
    'Decode and convert RSA keys between PKCS#1, PKCS#8 and SubjectPublicKeyInfo DER, exposing modulus, exponent and primes.',
    ['Paste an RSA key in PEM, or its DER in hex: PKCS#1, PKCS#8 or SubjectPublicKeyInfo.', 'Read the modulus, public exponent and, for private keys, the primes and CRT values.', 'Export the same key in another container, for example a bare modulus and exponent as an HSM wants them.'],
    [q('What is the difference between PKCS#1 and PKCS#8?', 'PKCS#1 is the RSA-specific structure (RSAPublicKey, RSAPrivateKey). PKCS#8 and SubjectPublicKeyInfo wrap a key of any algorithm with an algorithm identifier. Tools disagree on which they emit, so this converter moves between them.'),
     q('Why does my modulus start with 00?', 'DER encodes integers as signed, so a modulus whose top bit is set gets a leading zero byte. Strip it when an HSM or EMV field wants the raw modulus; the tool shows both forms.')]),
  T('pin-block-calculator', 'PIN Block Calculator', 'Encoding and Decoding PIN Blocks', 'PIN',
    ['PIN block calculator', 'ISO 9564 PIN block', 'PIN block format 0', 'encode PIN block online', 'decode PIN block', 'PIN block format 1 2 3', 'encrypted PIN block 3DES', 'clear PIN block', 'PIN translation', 'PIN from PIN block', 'ISO 9564 format 0 calculator', 'ISO 9564 format 1 calculator', 'ANSI X9.8 PIN block', 'VISA-1 PIN block'],
    'Build and decode ISO 9564 PIN blocks in formats 0 to 3 from PIN and PAN, and encrypt or decrypt them under a PIN key.',
    ['Pick the format: ISO-0 (ANSI X9.8), ISO-1, ISO-2 or ISO-3.', 'Enter the PIN and, for the PAN-bound formats, the PAN; the clear PIN block is built.', 'Paste a TPK or ZPK to encrypt it, or paste an encrypted block and the key to recover the PIN.'],
    [q('What is an ISO 9564 format 0 PIN block?', 'The most common PIN block, also called ANSI X9.8 or VISA-1: a PIN field (length, PIN, F padding) XORed with the rightmost twelve PAN digits excluding the check digit, then encrypted under the PIN key. Format 1 uses random padding and no PAN; format 3 is format 0 with random padding.'),
     q('Can I recover a PIN from an encrypted PIN block?', 'Only with the PIN key it was encrypted under. Paste the encrypted block, the key and the PAN and the tool decrypts and strips the formatting. Use test keys here; a live ZPK never belongs in a browser.'),
     q('Where is the PIN block translation tool?', 'In the desktop app under PIN Block Translation (AS2805), which re-encrypts a block from a terminal key to a zone key and can change its format on the way. This page covers building and decoding blocks.')]),
  T('pin-block-aes', 'PIN Block(AES) Calculator', 'Encoding and Decoding PIN Blocks using AES', 'PIN',
    ['ISO 9564 format 4 PIN block', 'AES PIN block calculator', 'PIN block format 4', 'AES PIN encryption', 'format 4 PIN block decode', 'AES PEK PIN block', 'PCI PIN format 4', 'AES-128 PIN block'],
    'ISO 9564 format 4 PIN blocks: the AES construction with its PAN binding, encoded and decoded under an AES PIN key.',
    ['Enter the PIN and the PAN; the tool builds the 16-byte PIN field and the PAN field.', 'Paste the AES PIN encryption key (PEK) in hex.', 'Run Encode to produce the format 4 block, or paste a block and the key to decode it.'],
    [q('How does ISO 9564 format 4 differ from format 0?', 'Format 4 is AES-based and 16 bytes long: the PIN field is encrypted, XORed with a PAN field and encrypted again, so the PAN is bound inside the cipher rather than by a plain XOR. PCI PIN requires it for new AES deployments.'),
     q('Why does the PAN field start with the PAN length?', 'Format 4 encodes the PAN length minus 12 in the first nibble so PANs from 12 to 19 digits fit the same 16-byte field. The tool builds it for you from the PAN.')]),
  T('pin-offset-ibm-3624', 'PIN Offset (IBM 3624)', 'Generating and recovering PINs using the IBM 3624 PIN Offset method', 'PIN',
    ['IBM 3624 PIN offset calculator', 'PIN offset generation', 'natural PIN IBM 3624', 'PIN verification key PVK', 'decimalization table', 'IBM 3624 PIN verification', 'PIN offset validation', 'natural PIN calculator', 'IBM 3624 PIN offset calculator online', 'IBM 3624 natural PIN'],
    'Generate PIN offsets and recover natural PINs with the IBM 3624 method, PVK and decimalisation table included.',
    ['Enter the PVK, the validation data (usually PAN digits) and the decimalisation table.', 'Run Natural PIN to see the PIN the card would have with a zero offset.', 'Enter the customer-chosen PIN to compute the offset, or an offset to recover the PIN.'],
    [q('What is an IBM 3624 PIN offset?', 'The difference, digit by digit modulo 10, between the customer’s chosen PIN and the natural PIN derived by encrypting account data under the PVK and decimalising the result. Issuers store the offset, not the PIN.'),
     q('What is the decimalisation table for?', 'It maps each hex digit of the encrypted validation data to a decimal digit. The default 0123456789012345 is common; a different table changes every natural PIN, so it must match the issuer’s.')]),
  T('pin-pvv', 'PIN PVV Calculator', 'PIN PVV (PIN Verification Value) Calculator', 'PIN',
    ['PVV calculator', 'PIN verification value', 'Visa PVV calculator', 'PVK PVKI PVV', 'generate PVV online', 'PIN PVV verification', 'Visa PVV method', 'PVV from PIN and PAN', 'Visa PVV calculator online', 'PIN for PVV'],
    'Compute and verify Visa PIN verification values from PIN, PAN, PVKI and the PVK pair.',
    ['Paste the PVK pair (PVK A and PVK B) in hex and pick the PVKI (0–6).', 'Enter the PAN and the PIN; the tool builds the transformed security parameter and encrypts it.', 'Read the four-digit PVV, or enter a PVV to verify a PIN against it.'],
    [q('How is a Visa PVV calculated?', 'The eleven rightmost PAN digits (excluding the check digit), the PVKI and the first four PIN digits form a 16-digit block, encrypted under the PVK pair with 3DES. The first four decimal digits of the result, decimalised if needed, are the PVV.'),
     q('Can I find the PIN for a given PVV?', 'The tool verifies a PIN against a PVV. Because the PVV is four digits, several PINs collide with it; a brute-force search is possible with the PVK but is an attack, not a test, and this page does not do it.')]),
  T('bitmap-calculator', 'Bitmap Calculator', 'ISO8583 bitmap utilities', 'PIN',
    ['ISO 8583 bitmap calculator', 'ISO 8583 bitmap decoder', 'primary secondary bitmap', 'ISO 8583 fields present', 'bitmap to field list', 'build ISO 8583 bitmap', 'ISO 8583 bitmap hex binary', 'ISO 8583 message bitmap', 'ISO 8583 bitmap', 'ISO 8583 bitmap calculator online', 'ISO8583 bitmap'],
    'Decode an ISO 8583 primary and secondary bitmap into the fields present, or build the bitmap from a field list.',
    ['Paste a 16-hex primary bitmap, or 32 hex digits when a secondary bitmap follows.', 'Read the list of data elements present; bit 1 set means the secondary bitmap is there.', 'Going the other way, tick the fields your message carries and copy the hex bitmap.'],
    [q('How does an ISO 8583 bitmap work?', 'Each of the 64 bits of the primary bitmap marks whether data element 1 to 64 is present; bit 1 announces a secondary bitmap for fields 65 to 128. The bitmap is sent as 8 binary bytes or 16 hex characters, depending on the dialect.'),
     q('Why does my bitmap start with 7 or F?', 'The first hex digit holds bits 1 to 4. An F or any value 8 or above means bit 1 is set, so a secondary bitmap follows and the message has fields above 64. A 7 means fields 2, 3 and 4 are present and there is no secondary bitmap.')]),
  T('mdc-hash', 'MDC Hash Calculator', 'MDC (Modification Detection Code) Hash Calculator', 'PIN',
    ['MDC-2 hash calculator', 'modification detection code', 'MDC-2 DES hash', 'MDC-4 hash', 'ISO 10118-2 hash', 'MDC hash EMV', 'DES based hash', 'MDC2 online'],
    'MDC-2 and MDC-4 modification detection codes, the DES-based hashes from ISO/IEC 10118-2.',
    ['Pick MDC-2 or MDC-4.', 'Paste the data in hex; it is padded to a multiple of eight bytes.', 'Read the 16-byte hash, built from DES operations with the fixed MDC initial values.'],
    [q('What is an MDC-2 hash?', 'A 128-bit hash built from DES block operations, defined in ISO/IEC 10118-2, used in IBM CCA systems and some legacy key-management schemes to fingerprint keys and data without a dedicated hash function.'),
     q('Is MDC-2 secure?', 'It is considered weak by modern standards and survives only in legacy integrity checks. The calculator exists so those systems can be tested and their values reproduced.')]),
  T('cvv-calculator', 'CVV Calculator', 'Card Verification Value', 'CARD_VALIDATION',
    ['CVV calculator', 'CVV2 generator', 'card verification value calculation', 'CVK A CVK B', 'iCVV calculator', 'CVC2 calculator', 'generate CVV from PAN expiry service code', 'CVV verification tool', 'CVV calculator online', 'CVK calculator', 'card security values'],
    'Generate and verify CVV, CVV2 and iCVV from PAN, expiry and service code under the CVK pair.',
    ['Paste the card verification key pair (CVK A and CVK B) in hex.', 'Enter the PAN, the expiry (YYMM) and the service code: the track value for CVV, 000 for CVV2, 999 for iCVV.', 'Run Generate to read the three-digit code, or enter a code to verify it.'],
    [q('How is a CVV calculated?', 'The PAN, expiry date and service code are concatenated and padded to two 8-byte blocks, encrypted with the CVK pair (DES with CVK A, XOR, DES with CVK A again, then decrypt with CVK B and encrypt with CVK A), and the decimal digits of the result give the three-digit value.'),
     q('What is the difference between CVV, CVV2 and iCVV?', 'Same algorithm, different service code: the magnetic stripe CVV uses the card’s real service code, CVV2 printed on the card uses 000, and the chip’s iCVV uses 999, so a copied stripe cannot be replayed as chip data.'),
     q('Does this tool compute CVC2 or dCVV too?', 'CVC2 is Mastercard’s name for the same CVV2 computation and works here. Mastercard dynamic CVC3 has its own tool on this site; Visa dCVV is not implemented.')]),
  T('mastercard-cvc3', 'MasterCard CVC', 'Master Card CVC3', 'CARD_VALIDATION',
    ['CVC3 calculator', 'Mastercard dynamic CVC3', 'CVC3 ATC UN', 'PayPass CVC3', 'contactless magstripe CVC3', 'Mastercard CVC3 verification', 'IVCVC3', 'CVC3 track 2', 'dynamic CVC3 calculator', 'PayPass CVC3 calculator'],
    'Mastercard dynamic CVC3 for contactless magstripe mode: IVCVC3 and CVC3 from the track data, ATC and unpredictable number.',
    ['Enter the IMK, PAN and PSN; the card key is derived.', 'Paste the track 1 or track 2 data the card presents; the IVCVC3 is computed over it.', 'Enter the ATC and the terminal’s unpredictable number to produce the dynamic CVC3, or paste one to verify.'],
    [q('What is a dynamic CVC3?', 'The per-transaction card verification code a Mastercard contactless card produces in magstripe mode: a MAC over the IVCVC3, the unpredictable number and the ATC under a key derived from the card’s IMK, written into the track discretionary data.'),
     q('What is IVCVC3?', 'The initial vector for CVC3: a MAC over the static track data under the card key, computed once at personalisation. The dynamic CVC3 is then computed from it, the UN and the ATC on every tap.')]),
  T('dukpt-iso-9797', 'DUKPT ISO 9797', 'Derived unique key per transaction (ISO 9797)', 'DUKPT',
    ['DUKPT calculator', 'DUKPT key derivation', 'BDK IPEK KSN', 'DUKPT PIN encryption key', 'ANSI X9.24 DUKPT', 'DUKPT MAC key', 'DUKPT data encryption key', 'derive IPEK from BDK'],
    'ANSI X9.24-1 DUKPT with TDES: IPEK from the BDK, the transaction key from the KSN, and the PIN, MAC and data variants.',
    ['Paste the base derivation key (BDK) and the key serial number (KSN) from the terminal.', 'Read the IPEK and the current transaction key the KSN counter leads to.', 'Pick the variant you need: PIN encryption, MAC request or response, data request or response.'],
    [q('How does DUKPT derive a key from the KSN?', 'The IPEK is derived from the BDK and the KSN with its counter cleared. Each set bit of the 21-bit transaction counter then applies one non-reversible derivation step, so the terminal reaches its current key without ever holding the BDK.'),
     q('What is the difference between the PIN, MAC and data keys?', 'They are variants of the same transaction key: fixed masks XORed into it so a key used for PIN blocks can never decrypt data. The data keys are additionally encrypted under themselves.')]),
  T('dukpt-aes', 'DUKPT ISO AES', 'Derived unique key per transaction (AES)', 'DUKPT',
    ['AES DUKPT calculator', 'ANSI X9.24-3 DUKPT', 'AES DUKPT key derivation', 'AES BDK IPEK', 'AES DUKPT working key', 'AES-128 DUKPT', 'DUKPT 2017 AES', 'AES DUKPT KSN'],
    'ANSI X9.24-3 AES DUKPT: initial and working keys for PIN, MAC and data encryption from an AES BDK and a KSN.',
    ['Paste the AES BDK (128, 192 or 256 bits) and the 12-byte KSN.', 'Read the initial key and the intermediate derivation keys the counter leads to.', 'Pick the working key type (PIN, MAC generation or verification, data encryption) and read it.'],
    [q('How is AES DUKPT different from TDES DUKPT?', 'X9.24-3 (2017) replaces the XOR variants with a key derivation function (AES-CMAC based) that produces separate working keys per usage, supports AES BDKs of all sizes and uses a 12-byte KSN with a 32-bit counter.'),
     q('Can I migrate TDES DUKPT terminals to AES?', 'The algorithms differ, so terminals need new firmware and a new initial key injection. The tool lets you reproduce the AES derivation to check a vendor’s implementation during that migration.')]),
  T('iso-9797-1-mac', 'ISO/IEC 9797-1', 'MACs according to the ISO/IEC 9797-1 standard', 'MAC',
    ['ISO 9797-1 MAC calculator', 'MAC algorithm 1 algorithm 3', 'ISO 9797 padding method 1 2', 'retail MAC ISO 9797', 'DES MAC calculator', 'CBC-MAC ISO 9797', 'MAC calculation payment', 'ISO 9797-1 MAC online', 'MAC calculator'],
    'Message authentication codes per ISO/IEC 9797-1: algorithms 1 and 3 with padding methods 1 and 2.',
    ['Pick the algorithm (1 for plain CBC-MAC, 3 for the retail MAC) and the padding method (1 or 2).', 'Paste the key in hex: single length for algorithm 1, double length for algorithm 3.', 'Paste the message and set the truncation; the MAC is shown in hex.'],
    [q('What is ISO 9797-1 algorithm 3?', 'The retail MAC: single-DES CBC over all blocks but the last, then a triple-DES operation on the final block with the second key half. It is the MAC EMV uses for secure messaging and many hosts use for ISO 8583 field 64 and 128.'),
     q('Padding method 1 or 2?', 'Method 1 pads with zeros; method 2 appends a single 0x80 byte then zeros, so messages that differ only in trailing zeros get different MACs. Your host specification names which one.')]),
  T('ansi-x9-9-x9-19-mac', 'ANSI X9.9 & X9.19', 'ANSI X9.9 and X9.19 MACs', 'MAC',
    ['ANSI X9.9 MAC calculator', 'X9.19 MAC calculator', 'ANSI X9.19 retail MAC', 'X9.9 DES MAC', 'financial message MAC', 'X9.19 3DES MAC', 'MAC ISO 8583 field 64', 'ANSI MAC calculation', 'MAC calculator'],
    'ANSI X9.9 single-DES and X9.19 retail MACs for financial messages, including ISO 8583 field 64 and 128 MACs.',
    ['Pick X9.9 (single DES) or X9.19 (retail, double-length key).', 'Paste the key and the message; for an ISO 8583 MAC, the message is the bytes from the MTI through the last field before the MAC.', 'Read the 8-byte MAC and the 4-byte truncated form hosts usually carry.'],
    [q('Which MAC does ISO 8583 field 64 carry?', 'Whichever the interface specification names, most often ANSI X9.19 (retail MAC) over the message bytes with a double-length MAC key, truncated to 4 or 8 bytes. X9.9 with single DES appears on older links.'),
     q('Is ANSI X9.19 the same as ISO 9797-1 algorithm 3?', 'Yes, with padding method 1. Both compute single-DES CBC over the message and finish the last block with triple DES under the second key half.')]),
  T('as2805-4-1-mac', 'AS2805.4.1 MAC Calculator', 'MACs according to the AS2805.4.1 standard', 'MAC',
    ['AS2805 MAC calculator', 'AS2805.4.1 MAC', 'Australian payments MAC', 'AS2805 MAC key', 'AS2805 session key MAC', 'eftpos MAC calculation', 'AS2805 part 4', 'AS2805 MAC verification'],
    'MAC generation and verification per AS2805.4.1, the Australian interchange standard used by eftpos networks.',
    ['Paste the MAC key (the session MAC key, KMACs or KMACr) in hex.', 'Paste the message bytes to protect, as the AS2805 interchange message lays them out.', 'Read the MAC, or paste a received MAC to verify it.'],
    [q('What is AS2805.4.1?', 'Part 4.1 of the Australian Standard for electronic funds transfer, defining message authentication for interchange between acquirers, issuers and the eftpos network, with session MAC keys derived from the KEK set.'),
     q('How does it relate to ISO 9797?', 'AS2805.4.1 specifies a CBC-based MAC in the ISO 9797-1 family with its own key hierarchy and padding conventions. The desktop AS2805 Calculator also generates the terminal key sets and one-way functions the standard needs.')]),
  T('tdes-cbc-mac', 'TDES-CBC MAC Calculator', 'MACs according to the TDES-CBC standard', 'MAC',
    ['TDES CBC MAC calculator', '3DES CBC-MAC', 'triple DES MAC', 'CBC MAC hex', 'TDES MAC online', 'DES CBC MAC last block', 'EMV TDES MAC', 'CBC-MAC calculation', 'MAC calculator'],
    'Full triple DES CBC-MAC over a message, with the padding and truncation options you need for EMV and host work.',
    ['Paste a double- or triple-length TDES key in hex.', 'Paste the message and pick the padding (none, zeros or 0x80 then zeros).', 'Set the truncation length and read the MAC.'],
    [q('How is TDES CBC-MAC different from the retail MAC?', 'A TDES CBC-MAC runs triple DES on every block; the retail MAC (ISO 9797-1 algorithm 3) runs single DES on all but the last block. The full TDES form is used in some host interfaces and in EMV issuer scripts under certain schemes.'),
     q('What is the IV?', 'Zero, unless a specification says otherwise. The tool starts from an all-zero initial vector, which is what payment standards assume for MACs.')]),
  T('hmac', 'HMAC MAC Calculator', 'MACs according to the HMAC standard', 'MAC',
    ['HMAC calculator', 'HMAC SHA256 online', 'HMAC SHA1 generator', 'HMAC hex key', 'HMAC-SHA512', 'HMAC MD5', 'RFC 2104 HMAC', 'HMAC verification tool', 'HMAC calculator online'],
    'HMAC with MD5, SHA-1 and SHA-2 over ASCII or hex data, keys in hex.',
    ['Pick the hash: MD5, SHA-1, SHA-256, SHA-384 or SHA-512.', 'Paste the key in hex and choose whether the message is ASCII or hex.', 'Paste the message and read the HMAC in hex.'],
    [q('Where is HMAC used in payments?', 'REST and ISO 20022 style APIs sign requests with HMAC-SHA256, tokenisation services use it for token binding, and some terminal management protocols use HMAC-SHA1 for firmware and parameter integrity.'),
     q('Does the key have to be hex?', 'The tool takes the key as hex so binary keys work. For a text key, convert it with the Character Encoder first (ASCII to hex) and paste the result.')]),
  T('cmac', 'CMAC MAC Calculator', 'MACs according to the CMAC standard', 'MAC',
    ['CMAC calculator', 'AES CMAC online', 'AES-CMAC NIST SP 800-38B', 'CMAC subkey K1 K2', 'OMAC1 calculator', 'TDES CMAC', 'AES CMAC verification', 'CMAC hex', 'MAC calculator'],
    'AES and TDES CMAC per NIST SP 800-38B, with the derived subkeys shown.',
    ['Pick AES or TDES and paste the key in hex.', 'Paste the message in hex; the subkeys K1 and K2 are derived and shown.', 'Read the CMAC and the truncated form if your protocol shortens it.'],
    [q('What is CMAC?', 'A CBC-MAC variant from NIST SP 800-38B (also called OMAC1) that fixes the length-extension weakness of plain CBC-MAC by finishing with one of two derived subkeys. It is the MAC inside TR-31 version B and D key blocks and AES DUKPT.'),
     q('Why does it show K1 and K2?', 'The subkeys are derived from the key by encrypting a zero block and shifting; seeing them lets you compare with an HSM trace or a test vector step by step.')]),
  T('retail-mac', 'Retail MAC Calculator', 'MACs according to the Retail standard', 'MAC',
    ['retail MAC calculator', 'ISO 9797-1 algorithm 3', 'retail MAC 3DES', 'EMV retail MAC', 'DES retail MAC last block 3DES', 'MAC retail method', 'retail MAC verification', 'ANSI X9.19 retail', 'MAC calculator'],
    'The retail MAC, ISO/IEC 9797-1 algorithm 3: single DES CBC over the message with a final triple DES block.',
    ['Paste a double-length key (K1‖K2) in hex.', 'Paste the message and pick padding method 1 or 2.', 'Read the 8-byte MAC and its 4-byte truncation.'],
    [q('Why is it called the retail MAC?', 'It was specified for retail banking messages, where single-DES speed mattered but a single-DES MAC was too weak. The final triple-DES step gives double-length-key strength at almost single-DES cost.'),
     q('Is this the EMV secure messaging MAC?', 'Yes: EMV issuer scripts use ISO 9797-1 algorithm 3 with padding method 2 under the session MAC key. The desktop app’s Secure Messaging tool wraps the whole script; this page computes the MAC itself.')]),
  T('base64', 'Base64 Encoder', 'Base64 encoding/decoding', 'CONVERTERS',
    ['Base64 encoder', 'Base64 decode', 'Base64 to hex', 'hex to Base64', 'Base64 online tool', 'Base64 encode string', 'Base64 decoder hex output', 'URL safe Base64', 'Base64 calculator'],
    'Encode and decode Base64 from ASCII or hex, with hex and text views of the result.',
    ['Choose whether your input is text or hex bytes.', 'Paste it and read the Base64; or paste Base64 to decode.', 'Read the decoded bytes as hex and, where printable, as text.'],
    [q('Why would I convert hex to Base64 in payment work?', 'JSON and REST payment APIs carry binary fields (keys, cryptograms, EMV data) as Base64, while host traces and HSM output are hex. The converter moves between the two without a round trip through text encodings.'),
     q('Does it support URL-safe Base64?', 'Yes, the variant that replaces + and / with - and _ is decoded as well, with or without padding.')]),
  T('base94', 'Base94 Encoder', 'Base94 encoding/decoding', 'CONVERTERS',
    ['Base94 encoder', 'Base94 decode', 'Base94 encoding', 'printable ASCII encoding', 'base 94 converter', 'Base94 hex', 'compact ASCII encoding', 'Base94 online'],
    'Encode bytes as printable ASCII with Base94 and decode them back, reversibly.',
    ['Paste the bytes in hex.', 'Read the Base94 string, which uses all 94 printable ASCII characters.', 'Paste a Base94 string to recover the bytes.'],
    [q('What is Base94 used for?', 'Packing binary data into the densest possible printable-ASCII string, for fields that must be printable but are tight on length, such as some terminal configuration and key-loading formats.'),
     q('Is Base94 a standard?', 'There is no RFC; it is a convention using all printable ASCII characters from space or ! through ~. The tool documents the alphabet it uses so the other side can match it.')]),
  T('bcd-converter', 'BCD Converter', 'Binary Coded Decimal', 'CONVERTERS',
    ['BCD converter', 'binary coded decimal calculator', 'packed BCD', 'unpacked BCD', 'decimal to BCD', 'BCD to hex', 'ISO 8583 BCD fields', 'BCD encoding online'],
    'Packed and unpacked BCD in both directions, with the padding conventions ISO 8583 fields use.',
    ['Paste a decimal string (a PAN, an amount) to pack it, or hex bytes to unpack them.', 'Pick left or right padding for odd-length values, as your ISO 8583 dialect specifies.', 'Read the result in hex or decimal.'],
    [q('What is packed BCD in ISO 8583?', 'Two decimal digits per byte, so a 12-digit amount takes six bytes. Binary ISO 8583 dialects pack numeric fields and often the bitmap length prefixes this way; an odd-length PAN is padded with a nibble on the left or right by the dialect’s rule.'),
     q('Why is my PAN one digit off after unpacking?', 'A padding nibble. A 19-digit PAN packs into ten bytes with one filler nibble; if you unpack with the wrong side, the filler lands at the other end. Switch the padding option.')]),
  T('character-encoder', 'Character Encoder', 'Character encoding utilities', 'CONVERTERS',
    ['EBCDIC to ASCII converter', 'ASCII to EBCDIC', 'hex to ASCII', 'ASCII to hex', 'binary to hex converter', 'UTF-16 hex', 'EBCDIC hex converter', 'character encoding converter', 'ASCII to hex converter', 'hex to ASCII converter', 'char converter', 'hex dump'],
    'Convert between ASCII, EBCDIC, hex, binary, UTF-16 and Latin-1, for the encodings host interfaces still use.',
    ['Pick the source encoding (ASCII, EBCDIC, hex, binary, UTF-16, Latin-1) and paste the data.', 'Pick the target encoding.', 'Read the converted value; hex output doubles as a byte dump of the input.'],
    [q('Why do payment hosts still use EBCDIC?', 'Mainframe-hosted switches and some scheme interfaces encode ISO 8583 text fields in EBCDIC (code page 037 or 500). A field that reads as garbage in an ASCII trace usually decodes cleanly once treated as EBCDIC.'),
     q('Can I get a hex dump of a string?', 'Yes. Convert ASCII (or EBCDIC) to hex and the output is the byte sequence, which is what you paste into ISO 8583 fields, MAC calculators and HSM commands.')]),
  T('check-digit', 'Check Digit', 'Luhn and other algorithms', 'CONVERTERS',
    ['Luhn check digit calculator', 'Luhn algorithm online', 'mod 10 check digit', 'credit card number validator', 'Verhoeff check digit', 'Damm algorithm', 'mod 97 IBAN check', 'ISBN check digit', 'Luhn algorithm calculator', 'Luhn check'],
    'Generate and validate check digits with Luhn, mod 11, mod 97, Verhoeff and Damm, including PAN and IBAN checks.',
    ['Pick the algorithm: Luhn (mod 10) for PANs, mod 97 for IBANs, mod 11, Verhoeff or Damm.', 'Paste a number without its check digit to generate one, or with it to validate.', 'Read the computed digit and whether the full number passes.'],
    [q('How does the Luhn check digit on a card number work?', 'From the right, every second digit is doubled (and reduced by nine if above nine), all digits are summed, and the check digit is what makes the total a multiple of ten. Every PAN ends in a Luhn check digit, so a mistyped card number is caught before authorisation.'),
     q('Does the tool validate IBANs?', 'Yes, with the mod 97 check: the IBAN is rearranged, letters become numbers, and the remainder modulo 97 must be 1.')]),
  T('track2-codec', 'Track 2 Codec', 'Encode / decode Track 2 (ASCII & EMV Tag 57)', 'CONVERTERS',
    ['Track 2 decoder', 'track 2 data parser', 'EMV tag 57 track 2 equivalent', 'track 2 PAN expiry service code', 'magnetic stripe track 2', 'track 2 discretionary data', 'parse track 2 online', 'track 2 format'],
    'Decode Track 2 and the EMV tag 57 equivalent into PAN, expiry, service code and discretionary data, or build it from the parts.',
    ['Paste track 2 as read from the stripe (;…?), as the hex of EMV tag 57, or as the ASCII form in ISO 8583 field 35.', 'Read the PAN, expiry (YYMM), service code and discretionary data (PVKI, PVV, CVV).', 'Or enter the parts to build the track in any of the three shapes.'],
    [q('What is EMV tag 57?', 'Track 2 Equivalent Data: the chip’s copy of the magnetic stripe track 2, in packed BCD with D as the separator and F as padding. Terminals send it in ISO 8583 field 35 so hosts can process chip and stripe transactions the same way.'),
     q('What is in the discretionary data?', 'Issuer-defined fields, commonly the PVKI, the PVV and the CVV, in positions the issuer specifies. The codec shows the raw discretionary data; interpreting the positions needs the issuer’s layout.')]),
];

export const toolsAppCategory = (id: string): ToolsAppCategory => TOOLS_APP_CATEGORIES.find((c) => c.id === id)!;
export const toolsAppTool = (id: string): ToolsAppTool | undefined => TOOLS_APP_TOOLS.find((t) => t.id === id);
export const toolsAppPath = (id: string): string => `/tools/app/${id}`;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const words = (s: string) => new Set(norm(s).split(' ').filter(Boolean));

/** The phrase the tool is searched for by, for its title and headline: the first
 *  keyword, unless that merely repeats the label word for word ("PIN Block
 *  Calculator: PIN block calculator"), in which case the second. Compared as
 *  word sets, so "3DES calculator" is not a repeat of "DES Calculator". */
export function headlineKeyword(tool: ToolsAppTool): string {
  const label = words(tool.label);
  const [first, second] = tool.keywords;
  const k = words(first);
  const same = k.size === label.size && [...k].every((w) => label.has(w));
  return same && second ? second : first;
}

/** The headline keyword when it names a thing ("3DES calculator"), else the
 *  label: "Free ISO 9564 PIN block in your browser" is not a sentence. */
export function toolNoun(tool: ToolsAppTool): string {
  const kw = headlineKeyword(tool);
  return /calculator|parser|decoder|encoder|converter|generator|tool|lookup|codec|verification|dictionary|query/i.test(kw) ? kw : tool.label;
}

/** "online" appended once: some keywords already carry it. */
const online = (kw: string) => /\bonline\b/i.test(kw) ? kw : `${kw} online`;

/** Words too common to mark two tools as related. */
const STOP = new Set(['calculator', 'online', 'tool', 'generator', 'decoder', 'encoder', 'converter', 'verification', 'payment', 'payments', 'card', 'key', 'keys', 'hex', 'emv', 'iso', 'and', 'the', 'for', 'to', 'of', 'a', 'in', 'from']);

const tokens = (tool: ToolsAppTool): Set<string> => {
  const out = new Set<string>();
  for (const k of [tool.label, tool.desc, ...tool.keywords]) {
    for (const w of norm(k).split(' ')) if (w.length > 2 && !STOP.has(w)) out.add(w);
  }
  return out;
};

/** Up to `limit` tools from other categories that share vocabulary with this one,
 *  most overlap first, then catalog order. Deterministic, so the prerendered
 *  page and the hydrated page agree. */
export function relatedTools(tool: ToolsAppTool, limit = 4): ToolsAppTool[] {
  const mine = tokens(tool);
  return TOOLS_APP_TOOLS
    .map((t, i) => ({ t, i, n: t.category === tool.category || t.id === tool.id ? 0 : [...tokens(t)].filter((w) => mine.has(w)).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.t);
}

/** Head metadata and structured data for one tool's page. */
export function toolsAppSeo(tool: ToolsAppTool): PageSeo {
  const cat = toolsAppCategory(tool.category);
  const path = toolsAppPath(tool.id);
  const url = canonicalUrl(path);
  const kw = headlineKeyword(tool);
  const name = `${tool.label} — ${kw}`;
  return {
    title: `${tool.label}: ${online(kw)}, free | ISO8583Studio`,
    description: `${tool.blurb} Free ${toolNoun(tool)} in your browser: nothing you enter leaves the page.`,
    keywords: [...tool.keywords, online(kw), `${tool.label.toLowerCase()} online`, 'EMV ISO8583 payment tools', 'payment cryptography tool', 'ISO8583Studio'].join(', '),
    path,
    ogType: 'website',
    robots: 'index, follow',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name,
        alternateName: tool.keywords.slice(1, 4),
        description: tool.blurb,
        url,
        applicationCategory: 'DeveloperApplication',
        applicationSubCategory: cat.label,
        operatingSystem: 'Web browser (WebAssembly)',
        browserRequirements: 'Chrome/Edge 119+, Firefox 120+, Safari 18.2+',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        keywords: tool.keywords.join(', '),
        isPartOf: { '@type': 'WebApplication', name: 'ISO8583Studio tools in the browser', url: canonicalUrl('/tools/app') },
        publisher: { '@id': `${SITE_ORIGIN}/#organization` },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: `How to use the ${tool.label}`,
        description: tool.blurb,
        tool: { '@type': 'HowToTool', name: `${tool.label} (ISO8583Studio, in the browser)`, url },
        step: tool.steps.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, name: `Step ${i + 1}`, text, url: `${url}#how-to` })),
      },
      faqJsonLd(tool.faq),
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: canonicalUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Tools in the browser', item: canonicalUrl('/tools/app') },
          { '@type': 'ListItem', position: 3, name: cat.label, item: canonicalUrl(cat.docs) },
          { '@type': 'ListItem', position: 4, name: tool.label, item: url },
        ],
      },
    ],
  };
}
