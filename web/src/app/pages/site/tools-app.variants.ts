/**
 * Landing pages that open a tool on one of its modes: a path one segment below
 * the tool's own (`/tools/app/pin-block-calculator/iso-0`). Each has its own
 * title, H1, intro and canonical URL and opens the same tool in the same frame.
 *
 * Today that is the four ISO 9564 PIN block formats.
 */
import { PageSeo, SITE_ORIGIN, canonicalUrl } from '../../core/seo';
import { toolsAppPath, toolsAppSeo, toolsAppTool } from './tools-app.data';

/**
 * PIN_BLOCK_FORMAT_PRESETS: the share-link fields each PIN block format page
 * opens the calculator with, by the page's last path segment. The page turns
 * the object into the `?s=<base64url JSON>` payload of the frame's hash
 * (`/app/#/pin-block-calculator?s=…`); the contract is documented in
 * tools-ui/…/samples/ToolSamples.kt, where `PinBlockPresets` lists the same
 * four entries with decode-tab values as well.
 *
 * These are the payloads the Kotlin side published for the four pages: the
 * format, a decode-tab block of that format for the example PAN and PIN 1234,
 * and `_example` so the tool keeps its "example data" label. Key order matters
 * only for matching the published base64url strings byte for byte.
 *
 * TODO(presets): keep in step with `PinBlockPresets` in ToolSamples.kt if that
 * changes. `{ format }` alone selects the format; an empty object opens the
 * tool unpreset, and the page works either way.
 */
export const PIN_BLOCK_FORMAT_PRESETS: Record<string, Record<string, string>> = {
  'iso-0': { _example: 'true', 'decode.pinBlock': '041225EEEEEEEEEE', format: 'ISO-0' },
  'iso-1': { _example: 'true', 'decode.pinBlock': '141234A1B2C3D4E5', format: 'ISO-1' },
  'iso-3': { _example: 'true', 'decode.pinBlock': '341225BADCFEBADC', format: 'ISO-3' },
  'iso-4': { _example: 'true', 'decode.panBlock': '44111111111111111000000000000000', 'decode.pinBlock': '441234AAAAAAAAAA0123456789ABCDEF', format: 'ISO-4' },
};

export interface ToolsAppVariant {
  /** The tool the page opens. */
  tool: string;
  /** Last path segment. */
  slug: string;
  title: string;
  description: string;
  h1: string;
  /** One or two sentences under the H1. */
  intro: string;
  /** Heading and paragraphs of the page's own copy, above the tool's general copy. */
  aboutTitle: string;
  about: string[];
  keywords: string[];
}

const PIN = 'pin-block-calculator';

export const TOOLS_APP_VARIANTS: ToolsAppVariant[] = [
  {
    tool: PIN, slug: 'iso-0',
    title: 'ISO 9564 Format 0 PIN Block Calculator | ISO8583Studio',
    description: 'Build or decode an ISO 9564 format 0 (ISO-0, ANSI X9.8) PIN block from PIN and PAN, with every nibble explained. Online, client-side, free.',
    h1: 'ISO 9564 Format 0 PIN Block Calculator (Online, Client-Side)',
    intro: 'Build an ISO-0 PIN block from a PIN and a PAN, or decode one back to the PIN. Format 0 is the PAN-bound format of ANSI X9.8, the one most card networks expect in DE 52.',
    aboutTitle: 'How an ISO 9564 format 0 PIN block is built',
    about: [
      'A format 0 PIN block is 8 bytes (16 hex digits). The PIN field starts with the control digit 0, then the PIN length, then the PIN digits, padded on the right with F. For PIN 1234 that is 041234FFFFFFFFFF.',
      'The PAN field is four zeros followed by the 12 rightmost digits of the PAN, leaving out the check digit. For the test PAN 4111111111111111 that is 0000111111111111.',
      'The clear PIN block is the XOR of the two fields: 041225EEEEEEEEEE. That block is what a terminal encrypts under its PIN key. Because the PAN is mixed in, the same PIN gives a different block on every card, and decoding needs the same PAN.',
      'A payShield HSM calls this format 01. ANSI X9.8, ECI-1 and VISA-1 name the same layout.',
    ],
    keywords: ['ISO 9564 format 0 PIN block', 'ISO-0 PIN block calculator', 'PIN block format 0', 'ANSI X9.8 PIN block', 'format 0 PIN block example'],
  },
  {
    tool: PIN, slug: 'iso-1',
    title: 'ISO 9564 Format 1 PIN Block Calculator | ISO8583Studio',
    description: 'Build or decode an ISO 9564 format 1 (ISO-1) PIN block: control digit, PIN length, PIN and fill, with no PAN involved. Online, client-side, free.',
    h1: 'ISO 9564 Format 1 PIN Block Calculator (Online, Client-Side)',
    intro: 'Build an ISO-1 PIN block from a PIN alone, or decode one. Format 1 is the format for when the PAN is not available: nothing is XORed in, and the unused digits carry fill.',
    aboutTitle: 'How an ISO 9564 format 1 PIN block is built',
    about: [
      'A format 1 PIN block is 8 bytes (16 hex digits): the control digit 1, the PIN length, the PIN digits, then fill digits up to 16. For PIN 1234 the block starts 141234 and the remaining ten digits are fill.',
      'ISO 9564 intends the fill to be random or a transaction-unique value, so that two blocks for the same PIN differ. There is no PAN field, so a format 1 block decodes without the PAN.',
      'Because the block is not bound to an account, the standard reserves format 1 for cases where the PAN is unknown, and HSM security settings often restrict translating a format 0 or format 3 block into format 1.',
      'A payShield HSM calls this format 05. ECI-4 names the same layout.',
    ],
    keywords: ['ISO 9564 format 1 PIN block', 'ISO-1 PIN block calculator', 'PIN block format 1', 'PIN block without PAN', 'format 1 PIN block example'],
  },
  {
    tool: PIN, slug: 'iso-3',
    title: 'ISO 9564 Format 3 PIN Block Calculator | ISO8583Studio',
    description: 'Build or decode an ISO 9564 format 3 (ISO-3) PIN block: like format 0 but with random fill from A to F, XORed with the PAN. Online, client-side, free.',
    h1: 'ISO 9564 Format 3 PIN Block Calculator (Online, Client-Side)',
    intro: 'Build an ISO-3 PIN block from a PIN and a PAN, or decode one. Format 3 is format 0 with random fill in place of the F padding, so the same PIN and PAN give a different block each time.',
    aboutTitle: 'How an ISO 9564 format 3 PIN block is built',
    about: [
      'A format 3 PIN block is 8 bytes (16 hex digits). The PIN field is the control digit 3, the PIN length, the PIN digits, then fill digits chosen at random from A to F. For PIN 1234 it starts 341234.',
      'The PAN field is the same as in format 0: four zeros and the 12 rightmost PAN digits without the check digit. The clear PIN block is the XOR of the two fields.',
      'The random fill is the point of the format: an encrypted format 0 block is the same every time for a given PIN, PAN and key, while a format 3 block is not. Decoding still needs the PAN, and the fill is discarded.',
      'A payShield HSM calls this format 47.',
    ],
    keywords: ['ISO 9564 format 3 PIN block', 'ISO-3 PIN block calculator', 'PIN block format 3', 'format 3 random padding', 'format 3 PIN block example'],
  },
  {
    tool: PIN, slug: 'iso-4',
    title: 'ISO 9564 Format 4 PIN Block Calculator | ISO8583Studio',
    description: 'Build or decode the clear ISO 9564 format 4 (ISO-4) PIN block and PAN block, the 16-byte fields AES PIN encryption uses. Online, client-side, free.',
    h1: 'ISO 9564 Format 4 PIN Block Calculator (Online, Client-Side)',
    intro: 'Build the clear ISO-4 PIN block and its PAN block, or decode a clear PIN block. Format 4 is the 16-byte format for AES; this tool produces the clear fields, and the AES encryption is a separate step.',
    aboutTitle: 'How an ISO 9564 format 4 PIN block is built',
    about: [
      'Format 4 uses two 16-byte fields (32 hex digits each). The plain-text PIN field is the control digit 4, the PIN length, the PIN digits, fill digits of A up to 16 digits, then 16 random hex digits. For PIN 1234 it starts 441234AAAAAAAAAA.',
      'The plain-text PAN field is one digit giving the PAN length minus 12, the PAN digits, then zeros up to 32 digits. For the test PAN 4111111111111111 it is 44111111111111111000000000000000.',
      'The two fields are not simply XORed. The PIN field is encrypted with the AES key, the result is XORed with the PAN field, and that is encrypted again with the same key. The calculator here builds and decodes the clear fields only; it does not perform the two AES steps.',
      'Why a new format: formats 0 to 3 are 8-byte blocks sized for DES and Triple DES. AES works on 16-byte blocks, and ISO 9564-1:2017 added format 4 for it instead of padding an old format. The 16 random digits make every block different, and binding the PAN between two encryptions means the PAN cannot be removed from an encrypted block by XOR.',
      'To decode, the steps run backwards: decrypt, XOR with the PAN field, decrypt again, then read the length and the PIN from the plain-text PIN field. Enter the clear PIN block here to read the PIN, and the PAN block to read the PAN back.',
      'AES DUKPT (ANSI X9.24-3) terminals use format 4 for the PIN. A payShield HSM calls this format 48. To do the AES steps as well, use the PIN Block (AES) calculator in the tool list below.',
    ],
    keywords: ['ISO 9564 format 4 PIN block', 'ISO-4 PIN block calculator', 'PIN block format 4', 'AES PIN block', 'format 4 PIN block example'],
  },
];

export const toolsAppVariantPath = (v: ToolsAppVariant): string => `${toolsAppPath(v.tool)}/${v.slug}`;

/** The variant a URL names (`/tools/app/<tool>/<slug>`), if any. */
export function toolsAppVariant(url: string): ToolsAppVariant | undefined {
  const m = /^\/tools\/app\/([a-z0-9-]+)\/([a-z0-9-]+)/.exec(url);
  return m ? TOOLS_APP_VARIANTS.find((v) => v.tool === m[1] && v.slug === m[2]) : undefined;
}

/** The `?s=` payload for a variant: base64url of its preset as JSON, '' when it has none. */
export function toolsAppVariantShare(v: ToolsAppVariant): string {
  const preset = v.tool === PIN ? PIN_BLOCK_FORMAT_PRESETS[v.slug] : undefined;
  if (!preset || !Object.keys(preset).length) return '';
  return btoa(JSON.stringify(preset)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Head metadata: the tool's own structured data, re-pointed at this page, under the variant's title. */
export function toolsAppVariantSeo(v: ToolsAppVariant): PageSeo {
  const tool = toolsAppTool(v.tool)!;
  const base = toolsAppSeo(tool);
  const path = toolsAppVariantPath(v);
  const url = canonicalUrl(path);
  const [app] = base.jsonLd as Record<string, unknown>[];
  return {
    ...base,
    title: v.title,
    description: v.description,
    keywords: [...v.keywords, ...tool.keywords.slice(0, 4), 'ISO8583Studio'].join(', '),
    path,
    jsonLd: [
      { ...app, name: v.h1, description: v.description, url, alternateName: v.keywords.slice(0, 3), keywords: v.keywords.join(', ') },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: canonicalUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Tools in the browser', item: canonicalUrl('/tools/app') },
          { '@type': 'ListItem', position: 3, name: tool.label, item: `${SITE_ORIGIN}${toolsAppPath(tool.id)}` },
          { '@type': 'ListItem', position: 4, name: v.h1.replace(/ \(.*\)$/, ''), item: url },
        ],
      },
    ],
  };
}
