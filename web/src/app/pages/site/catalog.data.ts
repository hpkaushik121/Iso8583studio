import { SIMULATORS } from '../../core/site-nav';
import { SITE_ORIGIN, canonicalUrl } from '../../core/seo';
import { TOOLS_APP_CATEGORIES, TOOLS_APP_TOOLS, ToolsAppCategory, headlineKeyword, toolsAppPath } from './tools-app.data';

/**
 * The full desktop inventory, for the download page: every simulator and every
 * tool the installer carries, by name, so a search for "download <any of them>"
 * has a page to land on. The web-ready tools come from tools-app.data.ts;
 * the rest run only in the desktop app and are listed here against the guide
 * page that documents them (composeApp/…/ui/navigation/Destination.kt is the
 * registry they mirror).
 */
export interface DesktopOnlyTool {
  label: string;
  desc: string;
  /** TOOLS_APP_CATEGORIES id. */
  category: string;
  /** What people search for it as. */
  keywords: string[];
  /** The guide page (and anchor) that documents it. */
  docs: string;
}

export const DESKTOP_ONLY_TOOLS: DesktopOnlyTool[] = [
  { label: 'Secure Messaging (Mastercard)', desc: 'SMC/SMI protection on M/Chip issuer scripts', category: 'EMV', keywords: ['EMV issuer script secure messaging', 'M/Chip secure messaging MAC'], docs: '/tools/emv-tools' },
  { label: 'Secure Messaging (Visa)', desc: 'Secure messaging for VSDC issuer scripts', category: 'EMV', keywords: ['Visa issuer script MAC', 'VSDC secure messaging'], docs: '/tools/emv-tools' },
  { label: 'HCE (Host Card Emulation)', desc: 'Visa limited-use and single-use keys for cloud tokens', category: 'EMV', keywords: ['HCE LUK calculator', 'Visa cloud-based payments keys'], docs: '/tools/emv-tools' },
  { label: 'Mastercard Data Storage Partial Key', desc: 'Partial key derivation for M/Chip data storage', category: 'EMV', keywords: ['M/Chip data storage key'], docs: '/tools/emv-tools' },
  { label: 'ICC Dynamic Number (Mastercard)', desc: 'ICC dynamic number computation for DDA/CDA', category: 'EMV', keywords: ['ICC dynamic number', 'IDN calculator'], docs: '/tools/emv-tools' },
  { label: 'ISO 8583 Message Parser', desc: 'Parse and build ISO 8583 messages field by field', category: 'PIN', keywords: ['ISO 8583 message parser', 'ISO8583 parser', 'ISO 8583 decoder'], docs: '/simulator/host' },
  { label: 'Futurex Key Calculator', desc: 'Futurex Excrypt key encryption and KCVs', category: 'KEYS', keywords: ['Futurex key calculator', 'Excrypt key block'], docs: '/tools/key-tools' },
  { label: 'Atalla Key Calculator', desc: 'Atalla / Utimaco AKB key blocks and KCVs', category: 'KEYS', keywords: ['Atalla key calculator', 'AKB key block'], docs: '/tools/key-tools' },
  { label: 'SafeNet Key Calculator', desc: 'SafeNet / Luna key calculations', category: 'KEYS', keywords: ['SafeNet key calculator', 'Luna HSM key'], docs: '/tools/key-tools' },
  { label: 'PIN Block Translation (AS2805)', desc: 'Translate a PIN block from a terminal key to a zone key', category: 'PIN', keywords: ['PIN block translation', 'TPK to ZPK translation', 'PIN translation tool'], docs: '/tools/pin-tools' },
  { label: 'DUKPT PIN', desc: 'Encrypt or decrypt a PIN block under a DUKPT PIN key', category: 'PIN', keywords: ['DUKPT PIN block', 'DUKPT PIN encryption'], docs: '/tools/pin-tools' },
  { label: 'AS2805 Calculator', desc: 'Terminal key sets, AS2805.4 MACs and one-way functions', category: 'PIN', keywords: ['AS2805 calculator', 'AS2805 terminal key set', 'eftpos key calculator'], docs: '/tools/pin-tools' },
  { label: 'ZKA Calculator', desc: 'German ZKA (girocard) key derivation and MACs', category: 'PIN', keywords: ['ZKA calculator', 'girocard key derivation'], docs: '/tools/pin-tools' },
  { label: 'AMEX CSC Calculator', desc: 'Generate and validate American Express card security codes', category: 'CARD_VALIDATION', keywords: ['Amex CSC calculator', 'American Express CSC-5 CSC-4 CSC-3'], docs: '/tools/card-validation' },
];

/** One row of the download page's tool index. */
export interface CatalogToolRow {
  label: string;
  /** What it is searched for as, shown after the name. */
  phrase: string;
  /** Its own page when web-ready, else the guide that documents it. */
  link: string;
  /** True for the tools that also run in the browser. */
  web: boolean;
}

export interface CatalogGroup {
  category: ToolsAppCategory;
  tools: CatalogToolRow[];
}

/** Every tool grouped by category, web-ready ones first. */
export function catalogGroups(): CatalogGroup[] {
  return TOOLS_APP_CATEGORIES.map((category) => ({
    category,
    tools: [
      ...TOOLS_APP_TOOLS.filter((t) => t.category === category.id)
        .map((t) => ({ label: t.label, phrase: headlineKeyword(t), link: toolsAppPath(t.id), web: true })),
      ...DESKTOP_ONLY_TOOLS.filter((t) => t.category === category.id)
        .map((t) => ({ label: t.label, phrase: t.keywords[0], link: t.docs, web: false })),
    ],
  })).filter((g) => g.tools.length);
}

export const catalogToolCount = (): number => TOOLS_APP_TOOLS.length + DESKTOP_ONLY_TOOLS.length;

/*
 * The counts the pages quote. Every "70+ tools", "63 tools in your browser"
 * and "5 shipping, 4 in development" on the site should come from here, so a
 * tool added to the catalog moves every number at once.
 */

/** The tools that run in the browser app (/tools/app). */
export const browserToolCount = (): number => TOOLS_APP_TOOLS.length;

/** The whole inventory rounded down to the ten, as copy quotes it: "70+". */
export const catalogToolsLabel = (): string => `${Math.floor(catalogToolCount() / 10) * 10}+`;

/** How many catalog tools (browser and desktop-only) sit in the given TOOLS_APP_CATEGORIES ids. */
export const catalogCountIn = (...categories: string[]): number =>
  [...TOOLS_APP_TOOLS, ...DESKTOP_ONLY_TOOLS].filter((t) => categories.includes(t.category)).length;

/** Simulators by release state: 'Dev' on the nav chip is in development, the rest ship. */
export function simulatorCounts(): { total: number; shipping: number; dev: number } {
  const dev = SIMULATORS.filter((s) => s.chip === 'Dev').length;
  return { total: SIMULATORS.length, shipping: SIMULATORS.length - dev, dev };
}

/** The desktop app as a SoftwareApplication whose featureList is the whole
 *  inventory, on the download page, so an AI engine can quote what the
 *  installer contains from one block. Same @id as the home graph's entry. */
export function downloadJsonLd(release: string): unknown {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${SITE_ORIGIN}/#software`,
    name: 'ISO8583Studio',
    alternateName: 'ISO 8583 Studio',
    url: canonicalUrl('/download'),
    downloadUrl: canonicalUrl('/download'),
    softwareVersion: release,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Windows 10+, macOS 10.14+, Linux (build from source)',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: canonicalUrl('/download') },
    license: 'https://github.com/hpkaushik121/Iso8583studio/blob/main/LICENSE',
    publisher: { '@id': `${SITE_ORIGIN}/#organization` },
    featureList: [
      ...SIMULATORS.map((s) => `${s.label}: ${s.desc ?? ''}`.replace(/: $/, '')),
      ...catalogGroups().flatMap((g) => g.tools.map((t) => `${t.label} (${t.phrase})`)),
    ],
  };
}
