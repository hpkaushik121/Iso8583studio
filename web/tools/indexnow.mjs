/**
 * IndexNow: tell Bing, Yandex, Seznam, Naver and DuckDuckGo which URLs changed.
 *
 * Bing is this site's largest search engine, and Bing reads IndexNow the moment
 * it is pinged rather than on its crawl schedule. Google does not use it.
 *
 * Runs after a deploy. It diffs the sitemap just built against the one that was
 * live before the deploy (new URLs, and URLs whose <lastmod> moved; <lastmod>
 * is a real content date, see build-page-dates.mjs) and submits only those. No
 * change, no request. The build job saves the pre-deploy live sitemap next to
 * the new one as sitemap.live.xml, because by the time this runs Pages may
 * already serve the new file; without that copy it fetches the live one.
 *
 * The key is public by design: IndexNow verifies it by fetching /<key>.txt
 * from the site, which is why the file sits in public/.
 *
 *   node tools/indexnow.mjs            submit
 *   node tools/indexnow.mjs --dry-run  print the diff and stop
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist/iso8583-studio/browser');
const SITE = 'https://iso8583.studio';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const dryRun = process.argv.includes('--dry-run');

/** The key is whatever /public/<32 hex>.txt holds; one file, named after itself. */
function key() {
  const file = readdirSync(join(ROOT, 'public')).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
  if (!file) throw new Error('indexnow: no public/<key>.txt key file');
  const k = readFileSync(join(ROOT, 'public', file), 'utf8').trim();
  if (k !== file.replace(/\.txt$/, '')) throw new Error('indexnow: key file content must equal its name');
  return k;
}

/** { loc: lastmod | '' } from a sitemap. */
function parse(xml) {
  const out = new Map();
  for (const m of xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g)) out.set(m[1].trim(), (m[2] ?? '').trim());
  return out;
}

const built = parse(readFileSync(join(DIST, 'sitemap.xml'), 'utf8'));
let live = new Map();
const saved = join(DIST, 'sitemap.live.xml');
if (existsSync(saved)) {
  live = parse(readFileSync(saved, 'utf8'));
} else {
  try {
    const res = await fetch(`${SITE}/sitemap.xml`, { headers: { 'user-agent': 'iso8583studio-indexnow/1' } });
    if (res.ok) live = parse(await res.text());
    else console.warn(`indexnow: live sitemap returned ${res.status}; treating every URL as new`);
  } catch (e) {
    console.warn(`indexnow: could not fetch the live sitemap (${e.message}); treating every URL as new`);
  }
}

const changed = [...built].filter(([loc, mod]) => !live.has(loc) || live.get(loc) !== mod).map(([loc]) => loc);
console.log(`indexnow: ${built.size} URLs built, ${live.size} live, ${changed.length} changed`);
for (const u of changed) console.log(`  ${u}`);
if (!changed.length || dryRun) process.exit(0);

const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: 'iso8583.studio', key: key(), keyLocation: `${SITE}/${key()}.txt`, urlList: changed.slice(0, 10000) }),
});
// 200 ok, 202 accepted (key not yet verified); anything else is worth seeing in the log.
console.log(`indexnow: ${res.status} ${res.statusText}`);
if (!res.ok && res.status !== 202) process.exit(1);
