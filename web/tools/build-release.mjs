/**
 * The installers the site offers, from GitHub Releases.
 *
 * The download page, the installation guide, the versions page and the
 * SoftwareApplication JSON-LD all used to pin a hardcoded "1.0.0". This asks
 * the GitHub API, at build time, for the newest published release that carries
 * both a .dmg and an .exe, and writes what it finds to
 * src/app/content/release.generated.ts (generated, gitignored, do not edit).
 * Publishing a release with .github/workflows/release.yml and rebuilding the
 * site is then all it takes for every download link to move forward.
 *
 * "Newest" is the highest version number among non-draft releases; a
 * pre-release counts (1.0.0 itself is flagged as one). A release without both
 * installers is skipped, so a half-uploaded release never becomes the download.
 *
 * Checksums come from the asset's `digest` field when GitHub reports one, else
 * from a SHA256SUMS.txt asset on the release, else from the last-known values
 * below when the version matches. Otherwise the checksum is left out: the page
 * hides the row rather than print a sum nobody computed.
 *
 * This script never fails the build. No network, a rate limit (60 requests an
 * hour unauthenticated; static.yml passes GITHUB_TOKEN), an API change or a
 * repository with no usable release all fall back to FALLBACK, the last
 * release known to be good when this file was last edited.
 *
 * Runs in `build:content`. RELEASE_OFFLINE=1 skips the network on purpose;
 * RELEASE_FIXTURE=<file.json> reads a saved API response instead.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'src/app/content');
const OUT = join(OUT_DIR, 'release.generated.ts');

const REPO = process.env.RELEASE_REPO || 'hpkaushik121/Iso8583studio';
const API = `https://api.github.com/repos/${REPO}/releases?per_page=100`;
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';
const TIMEOUT_MS = 15_000;

/** Last-known release. Update when a newer one is published, so an offline build is not stale. */
const FALLBACK = {
  version: '1.0.0',
  tag: '1.0.0',
  date: '2025-05-21',
  url: `https://github.com/${REPO}/releases/tag/1.0.0`,
  dmg: {
    file: 'ISO8583Studio-1.0.0.dmg',
    url: `https://github.com/${REPO}/releases/download/1.0.0/ISO8583Studio-1.0.0.dmg`,
    size: 200800443,
    sizeLabel: '200 MB',
    sha256: '6b1135882cabdd24ca9911d87dde6e4f48b84790b72bc4a0982b684262f3d817',
  },
  exe: {
    file: 'ISO8583Studio-1.0.0.exe',
    url: `https://github.com/${REPO}/releases/download/1.0.0/ISO8583Studio-1.0.0.exe`,
    size: 190131712,
    sizeLabel: '190 MB',
    sha256: '1b0d9fb525c86d316326c274661f8baf06b87b4ac46a5c7f9b12465c545787a1',
  },
  deb: null,
  dmgArm: null,
};

const SHA256 = /^[0-9a-f]{64}$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-14" -> "Dec 14, 2026", without a locale or a time zone to get wrong. */
function dateLabel(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

/** 200800443 -> "200 MB": decimal megabytes to the nearest ten, as the guides state it. */
function sizeLabel(bytes) {
  return `${Math.max(10, Math.round(bytes / 1e7) * 10)} MB`;
}

/** "v1.0.17" / "1.0.17" -> [1, 0, 17]; undefined when the tag is not a version. */
function versionOf(tag) {
  const m = /^v?(\d+(?:\.\d+){1,3})$/.exec(tag ?? '');
  return m ? m[1].split('.').map(Number) : undefined;
}

function compareVersions(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

async function get(url, accept) {
  const headers = { accept, 'user-agent': 'iso8583-studio-site-build', 'x-github-api-version': '2022-11-28' };
  if (TOKEN) headers.authorization = `Bearer ${TOKEN}`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS), redirect: 'follow' });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} from ${url}`);
  return res;
}

/** The installer with this extension; the conventionally named one wins over any other. */
function pick(assets, version, ext) {
  const named = assets.find((a) => a.name === `ISO8583Studio-${version}.${ext}`);
  return named ?? assets.find((a) => a.name.toLowerCase().endsWith(`.${ext}`) && !/arm64|aarch64/i.test(a.name))
    ?? assets.find((a) => a.name.toLowerCase().endsWith(`.${ext}`));
}

/** The Apple-silicon .dmg, published alongside the universal Intel one. */
function pickArm(assets, ext) {
  return assets.find((a) => a.name.toLowerCase().endsWith(`.${ext}`) && /arm64|aarch64/i.test(a.name));
}

/** "<sha256>  <file>" lines (sha256sum / shasum output) -> { file: sha256 }. */
function parseSums(text) {
  const out = {};
  for (const line of text.split('\n')) {
    const m = /^([0-9a-fA-F]{64})\s+\*?(.+?)\s*$/.exec(line);
    if (m) out[m[2].split('/').pop()] = m[1].toLowerCase();
  }
  return out;
}

async function latest() {
  // RELEASE_FIXTURE: a saved API response to read in place of the network, for testing a release before it exists.
  const releases = process.env.RELEASE_FIXTURE
    ? JSON.parse(readFileSync(process.env.RELEASE_FIXTURE, 'utf8'))
    : await (await get(API, 'application/vnd.github+json')).json();
  if (!Array.isArray(releases)) throw new Error('unexpected API response');

  const usable = releases
    .filter((r) => !r.draft && versionOf(r.tag_name) && Array.isArray(r.assets))
    .map((r) => {
      const version = r.tag_name.replace(/^v/, '');
      const done = r.assets.filter((a) => a.state === undefined || a.state === 'uploaded');
      return { r, version, parts: versionOf(r.tag_name), dmg: pick(done, version, 'dmg'), exe: pick(done, version, 'exe'), deb: pick(done, version, 'deb'), dmgArm: pickArm(done, 'dmg'), assets: done };
    })
    .filter((c) => c.dmg && c.exe)
    .sort((a, b) => compareVersions(b.parts, a.parts));
  if (!usable.length) throw new Error('no published release has both a .dmg and an .exe');

  const { r, version, dmg, exe, deb, dmgArm, assets } = usable[0];

  // SHA256SUMS.txt is only fetched when an installer has no digest of its own.
  let sums;
  const needSums = [dmg, exe, deb, dmgArm].some((a) => a && !/^sha256:[0-9a-f]{64}$/i.test(a.digest ?? ''));
  const sumsAsset = assets.find((a) => /^sha256sums(\.txt)?$/i.test(a.name));
  if (needSums && sumsAsset) {
    try {
      sums = parseSums(await (await get(sumsAsset.browser_download_url, 'application/octet-stream')).text());
    } catch (e) {
      console.warn(`release: could not read ${sumsAsset.name} (${e.message})`);
    }
  }

  const known = version === FALLBACK.version ? FALLBACK : undefined;
  const asset = (a, slot) => {
    if (!a) return null;
    const digest = /^sha256:([0-9a-f]{64})$/i.exec(a.digest ?? '')?.[1]?.toLowerCase();
    const fallback = known?.[slot]?.file === a.name ? known[slot].sha256 : undefined;
    const sha256 = digest ?? sums?.[a.name] ?? fallback;
    return { file: a.name, url: a.browser_download_url, size: a.size, sizeLabel: sizeLabel(a.size), ...(sha256 && SHA256.test(sha256) ? { sha256 } : {}) };
  };

  return {
    version,
    tag: r.tag_name,
    date: (r.published_at ?? r.created_at ?? '').slice(0, 10) || FALLBACK.date,
    url: r.html_url,
    dmg: asset(dmg, 'dmg'),
    exe: asset(exe, 'exe'),
    deb: asset(deb, 'deb'),
    dmgArm: asset(dmgArm, 'dmgArm'),
  };
}

let release = FALLBACK;
let source = 'fallback';
if (process.env.RELEASE_OFFLINE === '1') {
  console.log('release: RELEASE_OFFLINE=1, using the last-known release');
} else {
  try {
    release = await latest();
    source = 'github-api';
  } catch (e) {
    console.warn(`release: GitHub API unavailable (${e.message}); using the last-known release`);
  }
}

// Only github.com release-asset URLs are ever written into the page.
const assetUrl = new RegExp(`^https://github\\.com/${REPO.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/releases/download/[^\\s"'<>]+$`, 'i');
for (const slot of ['dmg', 'exe', 'deb', 'dmgArm']) {
  if (release[slot] && !assetUrl.test(release[slot].url)) {
    console.warn(`release: unexpected ${slot} URL ${release[slot].url}; using the last-known release`);
    release = FALLBACK;
    source = 'fallback';
    break;
  }
}

const out = { ...release, dateLabel: dateLabel(release.date), source };

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT,
  `// GENERATED by tools/build-release.mjs from the GitHub Releases API — do not edit.\n` +
  `/** One downloadable installer of a release. */\n` +
  `export interface ReleaseAsset {\n` +
  `  /** File name as published, e.g. ISO8583Studio-1.0.17.dmg. */\n` +
  `  readonly file: string;\n` +
  `  /** Direct download URL on GitHub Releases. */\n` +
  `  readonly url: string;\n` +
  `  /** Size in bytes. */\n` +
  `  readonly size: number;\n` +
  `  /** The size as the guides state it, e.g. "200 MB". */\n` +
  `  readonly sizeLabel: string;\n` +
  `  /** Lower-case hex SHA-256; absent when nobody published one. */\n` +
  `  readonly sha256?: string;\n` +
  `}\n\n` +
  `/** The newest published release that carries both a .dmg and an .exe. */\n` +
  `export interface LatestRelease {\n` +
  `  readonly version: string;\n` +
  `  readonly tag: string;\n` +
  `  /** ISO date the release was published. */\n` +
  `  readonly date: string;\n` +
  `  readonly dateLabel: string;\n` +
  `  /** The release page on GitHub. */\n` +
  `  readonly url: string;\n` +
  `  readonly dmg: ReleaseAsset;\n` +
  `  readonly exe: ReleaseAsset;\n` +
  `  /** Present once a release ships a Linux package. */\n` +
  `  readonly deb: ReleaseAsset | null;\n` +
  `  /** The Apple-silicon .dmg, when the release ships one. */\n` +
  `  readonly dmgArm: ReleaseAsset | null;\n` +
  `  /** 'github-api' when read live at build time, 'fallback' when the API was unreachable. */\n` +
  `  readonly source: 'github-api' | 'fallback';\n` +
  `}\n\n` +
  `export const LATEST_RELEASE: LatestRelease = ${JSON.stringify(out, null, 2)};\n`);

const sumCount = ['dmg', 'exe', 'deb'].filter((s) => release[s]?.sha256).length;
console.log(`release: installers are v${out.version} (${out.date}, ${source}), ${sumCount} checksum(s)${out.deb ? ', with .deb' : ''}`);
