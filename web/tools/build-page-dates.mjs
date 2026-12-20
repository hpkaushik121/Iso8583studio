/**
 * Content dates for the static pages, from git.
 *
 * Every blog post carries datePublished/dateModified from its front matter, and
 * postbuild turns those into the sitemap's <lastmod>. The static pages had no
 * date at all, because the only date to hand was the deploy date, and stamping
 * that on every URL on every push teaches search engines to ignore the field.
 *
 * This script gives each route the dates of the files it is rendered from: the
 * component named in its `loadComponent` import, plus any `../data/*.data.ts`
 * module that component imports. `git log` on those paths yields the first
 * commit (published) and the last (modified). Editing a route's copy moves its
 * date; a deploy that touches nothing leaves every date alone.
 *
 * Written to src/app/content/page-dates.ts (generated, do not edit). Runs in
 * `build:content`. It refuses a shallow clone: with fetch-depth 1 every file's
 * only commit is HEAD and all dates collapse to the deploy date, which is the
 * exact failure this replaces. static.yml checks out with fetch-depth: 0.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = join(ROOT, 'src/app/pages/site');
const OUT_DIR = join(ROOT, 'src/app/content');
const OUT = join(OUT_DIR, 'page-dates.ts');

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();

if (git('rev-parse', '--is-shallow-repository') === 'true') {
  throw new Error('build-page-dates: shallow clone. Check out with fetch-depth: 0 so file dates are real.');
}

/** Routes with their component files, parsed from site-routes.ts. */
function routes() {
  const src = readFileSync(join(SITE_DIR, 'site-routes.ts'), 'utf8');
  const out = [];
  const re = /path: ["'`]([^"'`]*)["'`],\s*\n\s*loadComponent: \(\) => import\('\.\/([^']+)'\)[\s\S]*?"path": "([^"]+)"/g;
  for (const m of src.matchAll(re)) out.push({ path: m[3], file: join(SITE_DIR, `${m[2]}.ts`) });
  return out;
}

/** The data modules a component imports, resolved to files. */
function dataImports(file) {
  if (!existsSync(file)) return [];
  const src = readFileSync(file, 'utf8');
  const out = [];
  for (const m of src.matchAll(/from '(\.\.\/data\/[^']+)'/g)) {
    const p = resolve(dirname(file), `${m[1]}.ts`);
    if (existsSync(p)) out.push(p);
  }
  return out;
}

/** First and last commit dates over a set of paths, as ISO dates (YYYY-MM-DD). */
function dates(files) {
  const tracked = files.filter((f) => existsSync(f));
  if (!tracked.length) return undefined;
  const rel = tracked.map((f) => relative(ROOT, f));
  const log = git('log', '--format=%cs', '--', ...rel).split('\n').filter(Boolean);
  if (!log.length) return undefined;
  return { published: log[log.length - 1], modified: log[0] };
}

const entries = {};
for (const r of routes()) {
  const d = dates([r.file, ...dataImports(r.file)]);
  if (d) entries[r.path] = d;
}
// The per-tool pages share one component and one data module.
const toolsApp = dates([join(SITE_DIR, 'tools-app.ts'), join(SITE_DIR, 'tools-app.data.ts')]);
if (toolsApp) entries['/tools/app/*'] = toolsApp;
// The reference and labs sections are routed from their own routes files
// (reference.routes.ts, labs.routes.ts), which routes() does not read. Each
// index page and each family of detail pages is dated from its component plus
// the data modules it renders from. A detail family shares one entry, like the
// per-tool pages: its rows all live in the same data files.
const site = (f) => join(SITE_DIR, f);
// The generated row modules in src/app/content are not in git; date them by
// what tools/build-reference.mjs builds them from.
const EMV_TAG_SOURCE = join(ROOT, '../iso-core-lib/src/commonMain/kotlin/ai/cortex/core/EmvTags.kt');
const HSM_SOURCE = join(ROOT, 'src/app/pages/data/hsm-simulator.data.ts');
const sections = {
  '/reference/emv-tags': [site('reference-emv-tags.ts'), site('reference.data.ts'), EMV_TAG_SOURCE],
  '/reference/emv-tags/*': [site('reference-emv-tag.ts'), site('reference.data.ts'), EMV_TAG_SOURCE],
  '/reference/payshield-commands': [site('reference-payshield-commands.ts'), site('reference.data.ts'), HSM_SOURCE],
  '/reference/payshield-commands/*': [site('reference-payshield-command.ts'), site('reference.data.ts'), HSM_SOURCE],
  '/labs': [site('labs.ts'), site('labs.data.ts')],
  '/labs/*': [site('lab.ts'), site('labs.data.ts'), site('labs.check.ts')],
};
// Published is when the page's own component landed; the data it renders can
// be older (the tag dictionary predates the reference pages). Modified is the
// latest change to any of the files.
for (const [path, files] of Object.entries(sections)) {
  const page = dates(files.slice(0, 1));
  const all = dates(files);
  if (page && all) entries[path] = { published: page.published, modified: all.modified };
}
// The blog index is routed from app.routes.ts and rendered by pages/blog.
const blogDir = join(ROOT, 'src/app/pages/blog');
const blogIndex = dates([join(ROOT, 'src/app/app.routes.ts'), ...readdirSync(blogDir).filter((f) => f.startsWith('blog-index') || f.startsWith('blog-list')).map((f) => join(blogDir, f))]);
if (blogIndex) entries['/blogs'] = blogIndex;

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT,
  `// GENERATED by tools/build-page-dates.mjs from git history — do not edit.\n` +
  `/** First and last commit dates of the files each static page is rendered from. */\n` +
  `export interface PageDates { published: string; modified: string; }\n\n` +
  `export const PAGE_DATES: Record<string, PageDates> = ${JSON.stringify(entries, null, 2)};\n\n` +
  `/** Detail-page families that share one dated entry, keyed by their path prefix. */\n` +
  `const FAMILIES = ['/tools/app/', '/reference/emv-tags/', '/reference/payshield-commands/', '/labs/'];\n\n` +
  `/** Dates for a path; a detail page falls back to its family's shared entry. */\n` +
  `export function pageDates(path: string): PageDates | undefined {\n` +
  `  if (PAGE_DATES[path]) return PAGE_DATES[path];\n` +
  `  const family = FAMILIES.find((p) => path.startsWith(p));\n` +
  `  return family ? PAGE_DATES[family + '*'] : undefined;\n` +
  `}\n`);
console.log(`page-dates: ${Object.keys(entries).length} routes dated`);
