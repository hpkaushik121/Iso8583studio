/**
 * Post-build: sitemap, llms.txt, the host-specific URL shape, 404.html and
 * versioned style-bundle URLs.
 *
 * The output shape is a build mode, chosen with the HOSTING environment
 * variable, because the two hosts resolve URLs differently and the wrong shape
 * on either one publishes every page at three addresses:
 *
 *   HOSTING=github (default)  GitHub Pages. <route>/index.html plus a
 *       <route>.html mirror, and a meta-refresh stub per moved route. GitHub
 *       Pages cannot issue a redirect, so this is as good as it gets there.
 *   HOSTING=cloudflare        Cloudflare Pages. <route>.html only, no mirror
 *       and no stubs; moved routes become 301 lines in _redirects. Pages then
 *       serves /route with a 200 and answers /route/ and /route.html with a
 *       308 to /route by itself.
 *
 * The output directory is dist/iso8583-studio/browser unless one is given as
 * the first argument or in DIST_DIR. Cloudflare mode accepts the raw `ng build`
 * output, a tree GitHub mode has already processed, or its own output, so CI
 * builds once and derives the second shape from the first.
 *
 * The sitemap is derived from what was actually emitted rather than from a
 * separate list. build_blogs.py kept a hardcoded STATIC_SITEMAP_ENTRIES of 11
 * pages and overwrote sitemap.xml on every run, which is why 21 live pages
 * were never submitted. Reading the build output makes that class of drift
 * impossible.
 */
import {
  readdirSync, readFileSync, writeFileSync, statSync, copyFileSync, existsSync, mkdirSync, renameSync, rmSync, rmdirSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MOVED_ROUTES } from './moved-routes.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST_ARG = process.argv[2] || process.env.DIST_DIR;
const DIST = DIST_ARG ? resolve(process.cwd(), DIST_ARG) : join(ROOT, 'dist/iso8583-studio/browser');
const SITE = 'https://iso8583.studio';

const HOSTING = (process.env.HOSTING || 'github').toLowerCase();
if (HOSTING !== 'github' && HOSTING !== 'cloudflare') {
  throw new Error(`HOSTING must be "github" or "cloudflare", got "${process.env.HOSTING}"`);
}
const CLOUDFLARE = HOSTING === 'cloudflare';

if (!existsSync(DIST)) throw new Error(`build output not found at ${DIST} — run ng build first`);

/**
 * Top-level folders that hold an index.html but are not site routes. app/ is
 * the Kotlin/Wasm bundle: it is framed at /app/ and loads its files relative
 * to that folder, so it has to stay a folder on every host.
 */
const NOT_ROUTES = ['app'];
const isRouteFile = (rel) => !NOT_ROUTES.some((d) => rel === d || rel.startsWith(`${d}/`));
const isStub = (file) => /http-equiv="refresh"/i.test(readFileSync(file, 'utf8'));

// ---- Cloudflare Pages: one file per route -------------------------------------

/**
 * Cloudflare Pages serves <route>.html at /<route> and redirects /<route>.html
 * and /<route>/ to it with a 308. A <route>/index.html is served at /<route>/
 * instead, with /<route> redirecting to the slash form, which is the opposite
 * of what the canonical tags say. So every <route>/index.html becomes
 * <route>.html, replacing the GitHub-mode mirror if one is there.
 *
 * A route that is both a page and a parent (/docs, /blogs, /tools/app) ends up
 * as docs.html beside a docs/ folder. Pages looks for docs/index.html first on
 * /docs/, finds none, and redirects to /docs, so the two coexist.
 *
 * Moved-route stubs are deleted rather than flattened: _redirects replaces
 * them, and a stub left behind would be a second, weaker answer at that URL.
 */
function flatten(dir = DIST) {
  let moved = 0;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (!statSync(full).isDirectory()) continue;
    const rel = relative(DIST, full);
    if (!isRouteFile(rel)) continue;
    moved += flatten(full);

    const index = join(full, 'index.html');
    if (existsSync(index)) {
      const flat = `${full}.html`;
      if (MOVED_ROUTES[`/${rel}`]) {
        if (!isStub(index)) throw new Error(`a real page was emitted at the moved route /${rel}; remove it from moved-routes.mjs or from the routes`);
        rmSync(index);
      } else {
        renameSync(index, flat);
        moved++;
      }
    }
    if (!readdirSync(full).length) rmdirSync(full);
  }
  return moved;
}

let flattened = 0;
if (CLOUDFLARE) {
  flattened = flatten();
  // The stub's .html sibling, when this tree came from a GitHub-mode build.
  for (const oldRoute of Object.keys(MOVED_ROUTES)) {
    const sibling = join(DIST, `${oldRoute.slice(1)}.html`);
    if (!existsSync(sibling)) continue;
    if (!isStub(sibling)) throw new Error(`a real page was emitted at the moved route ${oldRoute}`);
    rmSync(sibling);
  }
}

/**
 * Every emitted page, as { route, file, html }. GitHub mode reads the
 * <route>/index.html files; Cloudflare mode, after flatten(), the <route>.html
 * files, which are then the only copy of each page.
 */
function emittedPages(dir = DIST) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) { out.push(...emittedPages(full)); continue; }
    if (CLOUDFLARE) {
      const rel = relative(DIST, full);
      if (!entry.endsWith('.html') || rel === 'index.csr.html' || !isRouteFile(rel)) continue;
      const route = rel === 'index.html' ? '/' : `/${rel.replace(/\.html$/, '')}`;
      out.push({ route, file: full, html: readFileSync(full, 'utf8') });
      continue;
    }
    if (entry !== 'index.html') continue;
    const rel = relative(DIST, full).replace(/index\.html$/, '').replace(/\/$/, '');
    out.push({ route: `/${rel}`.replace(/^\/$/, '/'), file: full, html: readFileSync(full, 'utf8') });
  }
  return out;
}

const pages = emittedPages().sort((a, b) => a.route.localeCompare(b.route));

// ---- sitemap ---------------------------------------------------------------

const noindex = (html) => /<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(html);
const canonicalOf = (html) =>
  html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i)?.[1];
const publishedOf = (html) =>
  html.match(/"datePublished"\s*:\s*"([^"]+)"/)?.[1];
const modifiedOf = (html) =>
  html.match(/"dateModified"\s*:\s*"([^"]+)"/)?.[1];

const indexable = pages.filter((p) => !noindex(p.html));
const missingCanonical = indexable.filter((p) => !canonicalOf(p.html));
if (missingCanonical.length) {
  throw new Error(`pages without a canonical: ${missingCanonical.map((p) => p.route).join(', ')}`);
}

/**
 * Every sitemap URL must be served by its own file, and that file must name the
 * URL as canonical. /tools/app once went out as tools/app/index.html on
 * Cloudflare, so the sitemap's /tools/app answered with a 308 to /tools/app/,
 * a page with no canonical of its own. The URL a page is listed under is its
 * canonical, so the check is: canonical == SITE + route, and the file for that
 * route is the one the host serves at the extensionless URL.
 */
const servedFile = (route) => route === '/'
  ? join(DIST, 'index.html')
  : CLOUDFLARE ? join(DIST, `${route.slice(1)}.html`) : join(DIST, route.slice(1), 'index.html');
const canonicalMismatch = indexable.filter((p) => {
  const want = p.route === '/' ? `${SITE}/` : `${SITE}${p.route}`;
  const got = canonicalOf(p.html);
  return got !== want && !(p.route === '/' && got === SITE);
});
if (canonicalMismatch.length) {
  throw new Error(`canonical does not match the page's URL: ${canonicalMismatch
    .map((p) => `${p.route} -> ${canonicalOf(p.html)}`).join(', ')}`);
}
const unserved = indexable.filter((p) => !existsSync(servedFile(p.route)));
if (unserved.length) {
  throw new Error(`sitemap URLs with no file at the extensionless path: ${unserved.map((p) => p.route).join(', ')}`);
}

const urls = indexable.map((p) => {
  const loc = canonicalOf(p.html);
  // Only a real content date is emitted. Blog posts carry datePublished, and
  // dateModified once their front matter declares `updated:`; static pages
  // carry neither and so get no <lastmod> at all. The previous build stamped
  // the deploy date on every static page, which re-dated 33 URLs on each push
  // and taught search engines to discount the field site-wide. priority and
  // changefreq are not emitted: Google ignores both.
  const lastmod = modifiedOf(p.html) ?? publishedOf(p.html);
  return `  <url>\n    <loc>${loc}</loc>\n` +
    (lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : '') +
    `  </url>`;
});

// Angular's client-side fallback shell has no content; keep it out of the index.
const csr = join(DIST, 'index.csr.html');
if (existsSync(csr) && !noindex(readFileSync(csr, 'utf8'))) {
  writeFileSync(csr, readFileSync(csr, 'utf8').replace('</head>', '<meta name="robots" content="noindex"></head>'));
}

writeFileSync(join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);

// ---- llms.txt ------------------------------------------------------------------

/**
 * llms.txt and llms-full.txt, for the AI crawlers robots.txt invites. Both are
 * derived from the emitted pages, like the sitemap, so a new tool or guide
 * appears in them on the next build without anyone remembering to add it.
 * The hand-written introduction lives in tools/llms-intro.md.
 *
 * llms.txt: one line per indexable page, grouped by section, "[title](url): description".
 * llms-full.txt: the same, plus for each tool page the words a crawler would
 * otherwise have to render the page to get: the blurb, the how-to steps and
 * the FAQ, lifted from the page's JSON-LD.
 */
const titleOf = (html) => decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? '');
const descriptionOf = (html) => decode(html.match(/<meta[^>]+name="description"[^>]+content="([^"]*)"/i)?.[1] ?? '');
function decode(s) {
  return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
}
/** Every JSON-LD block on the page, parsed; unparseable ones are skipped. */
function jsonLdOf(html) {
  const out = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try { out.push(JSON.parse(m[1])); } catch { /* not ours */ }
  }
  return out;
}
const SECTIONS = [
  ['Simulators', (r) => r === '/simulator' || r.startsWith('/simulator/')],
  ['Tool guides', (r) => r.startsWith('/tools/') && !r.startsWith('/tools/app')],
  ['Tools in the browser', (r) => r.startsWith('/tools/app')],
  ['Reference', (r) => r.startsWith('/reference/')],
  ['Practice labs', (r) => r === '/labs' || r.startsWith('/labs/')],
  ['Documentation and download', (r) => r === '/docs' || r.startsWith('/docs/') || r === '/download'],
  ['Services and Pro', (r) => ['/emv-certification', '/middleware', '/kernel', '/cloud-simulators', '/pro'].includes(r)],
  ['Blog', (r) => r === '/blogs' || r.startsWith('/blogs/')],
  ['About', () => true],
];
const intro = readFileSync(join(ROOT, 'tools/llms-intro.md'), 'utf8').trimEnd();
const lines = [intro, ''];
const full = [intro, ''];
const remaining = indexable.filter((p) => p.route !== '/');
for (const [name, test] of SECTIONS) {
  const mine = remaining.filter((p) => test(p.route));
  if (!mine.length) continue;
  for (const p of mine) remaining.splice(remaining.indexOf(p), 1);
  lines.push(`## ${name}`, '');
  full.push(`## ${name}`, '');
  for (const p of mine) {
    const url = canonicalOf(p.html);
    const title = titleOf(p.html).replace(/\s*\|\s*ISO8583Studio\s*$/, '');
    const line = `- [${title}](${url}): ${descriptionOf(p.html)}`;
    lines.push(line);
    full.push(line);
    if (p.route.startsWith('/tools/app/')) {
      for (const block of jsonLdOf(p.html)) {
        if (block['@type'] === 'HowTo' && Array.isArray(block.step)) {
          full.push(...block.step.map((st, i) => `  ${i + 1}. ${st.text}`));
        }
        if (block['@type'] === 'FAQPage' && Array.isArray(block.mainEntity)) {
          for (const qa of block.mainEntity) full.push(`  - Q: ${qa.name}`, `    A: ${qa.acceptedAnswer?.text ?? ''}`);
        }
      }
    }
  }
  lines.push('');
  full.push('');
}
writeFileSync(join(DIST, 'llms.txt'), `${lines.join('\n').trimEnd()}\n`);
writeFileSync(join(DIST, 'llms-full.txt'), `${full.join('\n').trimEnd()}\n`);

// ---- extensionless URLs served without a redirect ------------------------

/**
 * Prerender emits every route as <route>/index.html. GitHub Pages serves that
 * at /<route>/ and answers the extensionless /<route> with a 301 to the slash
 * form. The canonical tag, og:url, the sitemap and every internal link all use
 * the extensionless form, so without this step 30 of the site's URLs were
 * published as redirects whose target then declared the redirecting URL as
 * canonical — a circular signal for search engines.
 *
 * Mirroring each page to <route>.html makes /<route> resolve to a real 200,
 * which is how the blog posts and legal pages already behaved. A request for
 * /<route> can resolve to either <route>.html or <route>/index.html, and
 * GitHub Pages' precedence between them is not something to depend on; serving
 * identical content at both paths is deterministic whichever way it resolves,
 * and the canonical tag consolidates them. A redirect stub here would be
 * ambiguous for exactly that reason and could loop.
 */
let aliases = [];
if (!CLOUDFLARE) {
  aliases = indexable
    .filter((p) => p.route !== '/')
    .map((p) => [`${p.route.slice(1)}.html`, p.route]);

  for (const [file, route] of aliases) {
    const source = join(DIST, route.slice(1), 'index.html');
    if (!existsSync(source)) throw new Error(`alias has no page to mirror: ${route}`);
    copyFileSync(source, join(DIST, file));
  }
}

// ---- moved /docs/* routes --------------------------------------------------

/**
 * Simulator and tool pages moved out of /docs into /simulator/* and /tools/*.
 * The old URLs are indexed and linked from outside, and GitHub Pages cannot
 * issue a 301, so each old route gets a meta-refresh stub. Unlike the .html
 * aliases above there is no resolution ambiguity here — /docs/<slug>/ only
 * ever maps to <slug>/index.html — so a redirect cannot loop. The stub is
 * noindex (it must not enter the sitemap); the canonical and the refresh both
 * point at the new home, which is what transfers the indexing.
 *
 * The inline script carries the query string and hash across, and the meta
 * refresh is only the no-JS fallback. A meta refresh can only name a fixed
 * URL, so on its own it dropped `?gclid=...` and `?src=ads` — which meant an
 * ad click on an old URL arrived with no click id (unattributable, and filed
 * as Direct) and never set the paid-session flag that suppresses AdSense and
 * the Pro interstitial. The script runs during parse while a `content="0"`
 * refresh is merely queued, so the script always wins; `replace` rather than
 * `assign` keeps the stub out of history so Back does not bounce through it.
 * check-links.mjs matches the refresh URL exactly, so that tag stays a bare
 * path — do not append anything to it.
 */
if (!CLOUDFLARE) {
  for (const [oldRoute, newRoute] of Object.entries(MOVED_ROUTES)) {
    if (!existsSync(join(DIST, newRoute.slice(1), 'index.html'))) {
      throw new Error(`moved route points at a page that was not emitted: ${oldRoute} -> ${newRoute}`);
    }
    const dir = join(DIST, oldRoute.slice(1));
    mkdirSync(dir, { recursive: true });
    const stub =
      `<!doctype html>\n<html lang="en">\n<head>\n` +
      `<meta charset="utf-8">\n` +
      `<title>Moved to ${SITE}${newRoute} - ISO8583Studio</title>\n` +
      `<meta name="robots" content="noindex">\n` +
      `<link rel="canonical" href="${SITE}${newRoute}">\n` +
      `<script>location.replace(${JSON.stringify(newRoute)}+location.search+location.hash)</script>\n` +
      `<meta http-equiv="refresh" content="0; url=${newRoute}">\n` +
      `</head>\n<body>\n` +
      `<p>This page has moved to <a href="${newRoute}">${SITE}${newRoute}</a>.</p>\n` +
      `</body>\n</html>\n`;
    writeFileSync(join(dir, 'index.html'), stub);
    // Without the .html sibling the old extensionless URL 301s to its slash form
    // before the stub can forward it — a three-hop chain for every inbound link.
    writeFileSync(join(DIST, `${oldRoute.slice(1)}.html`), stub);
  }
}

// ---- Cloudflare Pages: _redirects and _headers -----------------------------

/**
 * On Cloudflare Pages the moved routes are real 301s. Three lines per route,
 * because a static rule matches one exact path and all three forms of the old
 * URL are indexed and linked: the bare path, the slash form and the .html form
 * (the stubs answered all three).
 *
 * No rule sends trailing-slash URLs to the bare form. Pages already does that,
 * and for .html too, for every page that exists as <route>.html; a rule of our
 * own could only add a second hop or a loop.
 *
 * A same-origin redirect whose destination has no query string keeps the
 * request's, so ?gclid=... and ?src=ads survive without the inline script the
 * stubs needed. Rules run before assets are looked up, so nothing here may name
 * a path that is also a page.
 *
 * Anything written by hand in public/_redirects or public/_headers is kept;
 * only the block between the markers is replaced. Limits: 2,000 static and 100
 * dynamic redirects, 1,000 characters a line; check-links.mjs enforces them.
 */
const BEGIN = '# ---- BEGIN generated by tools/postbuild.mjs — do not edit ----';
const END = '# ---- END generated ----';
function writeGenerated(name, body) {
  const file = join(DIST, name);
  let kept = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const at = kept.indexOf(BEGIN);
  if (at !== -1) {
    const end = kept.indexOf(END, at);
    kept = kept.slice(0, at) + (end === -1 ? '' : kept.slice(end + END.length));
  }
  kept = kept.trim();
  writeFileSync(file, `${kept ? `${kept}\n\n` : ''}${BEGIN}\n${body.trimEnd()}\n${END}\n`);
}

let redirects = 0;
if (CLOUDFLARE) {
  const routes = new Set(pages.map((p) => p.route));
  const rules = [];
  for (const [oldRoute, newRoute] of Object.entries(MOVED_ROUTES)) {
    if (!routes.has(newRoute)) {
      throw new Error(`moved route points at a page that was not emitted: ${oldRoute} -> ${newRoute}`);
    }
    if (routes.has(oldRoute)) throw new Error(`moved route is also a page: ${oldRoute}`);
    rules.push(`${oldRoute} ${newRoute} 301`, `${oldRoute}/ ${newRoute} 301`, `${oldRoute}.html ${newRoute} 301`);
  }
  // EMV tags and payShield commands are written in capitals almost everywhere
  // outside this site (9F26, CA), but the pages live at lowercase URLs. One 301
  // per page whose code has letters; mixed case (9F1a) is left out until Search
  // Console shows it. Only the bare path: /9F26/ and /9F26.html are not forms
  // anyone links to.
  const caseRules = [];
  for (const route of routes) {
    const m = /^\/reference\/(emv-tags|payshield-commands)\/([^/]+)$/.exec(route);
    if (!m || !/[a-z]/.test(m[2])) continue;
    const upper = `/reference/${m[1]}/${m[2].toUpperCase()}`;
    if (routes.has(upper)) throw new Error(`uppercase reference URL is also a page: ${upper}`);
    caseRules.push(`${upper} ${route} 301`);
  }
  redirects = rules.length + caseRules.length;
  writeGenerated('_redirects',
    `# Moved routes, from tools/moved-routes.mjs.\n${rules.join('\n')}\n\n` +
    `# Uppercase EMV tag and payShield command URLs.\n${caseRules.join('\n')}`);

  // The project's own *.pages.dev address serves the same pages as the custom
  // domain. The canonical tags already point at iso8583.studio; this keeps the
  // copy, and every preview deployment, out of search indexes altogether.
  writeGenerated('_headers',
    `https://:project.pages.dev/*\n  X-Robots-Tag: noindex\n\n` +
    `https://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex`);
}

// ---- 404 -------------------------------------------------------------------

// Both hosts serve the root 404.html, with a real 404 status, for any path
// they cannot resolve. In Cloudflare mode flatten() has already produced it
// from 404/index.html; its presence also turns off Pages' single-page-app
// fallback, which would otherwise answer unknown paths with the home page.
if (CLOUDFLARE) {
  if (!existsSync(join(DIST, '404.html'))) throw new Error('the /404 route was not prerendered');
} else {
  const notFound = join(DIST, '404/index.html');
  if (!existsSync(notFound)) throw new Error('the /404 route was not prerendered');
  copyFileSync(notFound, join(DIST, '404.html'));
}

// ---- style bundle versions ------------------------------------------------

/**
 * The per-family stylesheets (src/styles/bundles/ -> /blog.css, /docs.css, ...)
 * keep the same name on every build, and the host lets browsers cache them for
 * hours. A deploy that changed blog.css was then shown with the old copy: the
 * Kyber post's widgets rendered unstyled until the cache expired.
 *
 * So every page asks for /<name>.css?v=<content hash>, and carries the map in
 * <meta name="style-versions"> for route-styles.ts, which adds bundles on
 * client-side navigation. A changed file gets a new URL; an unchanged one
 * keeps its URL and its cache. Runs last, over every HTML file written above
 * (aliases and 404.html included), and is safe to run on its own output.
 */
const BUNDLES = readdirSync(DIST).filter((f) => /^[a-z]+\.css$/.test(f)).map((f) => f.slice(0, -4));
const versions = Object.fromEntries(BUNDLES.map((name) => [
  name, createHash('sha256').update(readFileSync(join(DIST, `${name}.css`))).digest('hex').slice(0, 10),
]));
const versionMeta = `<meta name="style-versions" content="${BUNDLES.map((n) => `${n}:${versions[n]}`).join(',')}">`;
const bundleHref = new RegExp(`href="/(${BUNDLES.join('|')})\\.css(?:\\?v=[0-9a-f]*)?"`, 'g');

function htmlFiles(dir = DIST) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (isRouteFile(relative(DIST, full))) out.push(...htmlFiles(full));
    } else if (entry.endsWith('.html')) out.push(full);
  }
  return out;
}

let versioned = 0;
for (const file of htmlFiles()) {
  const html = readFileSync(file, 'utf8');
  const next = html
    .replace(/<meta name="style-versions" content="[^"]*">/g, '')
    .replace(bundleHref, (_, name) => `href="/${name}.css?v=${versions[name]}"`)
    .replace('</head>', `${versionMeta}</head>`);
  if (next !== html) { writeFileSync(file, next); versioned++; }
}

if (CLOUDFLARE) {
  console.log(`cloudflare: sitemap:${urls.length} urls | pages flattened: ${flattened} | ` +
    `_redirects: ${redirects} rules for ${Object.keys(MOVED_ROUTES).length} moved routes | _headers and 404.html written | style bundles versioned in ${versioned} pages`);
} else {
  console.log(`sitemap: ${urls.length} urls | .html aliases: ${aliases.length} | ` +
    `moved-route stubs: ${Object.keys(MOVED_ROUTES).length} | 404.html written | style bundles versioned in ${versioned} pages`);
}
