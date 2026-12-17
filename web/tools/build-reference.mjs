/**
 * Reference data for /reference/emv-tags and /reference/payshield-commands.
 *
 * One source of truth each, read here and nowhere else:
 *
 *   EMV tags          iso-core-lib/…/EmvTags.kt, the dictionary the desktop and
 *                     browser EMV Tag Dictionary tool ships. Parsed as text, so
 *                     the site needs no Gradle run to follow it.
 *   payShield         the command tables of pages/data/hsm-simulator.data.ts
 *   commands          (code, response code, name, one line), which the HSM
 *                     simulator guide already renders.
 *   hand-written      content/reference/hsm-commands.json: field layouts, an
 *   notes             example, production notes, errors and mistakes per
 *                     command. Every hand-written entry carries
 *                     "review": "draft" until the owner has replaced or
 *                     approved it.
 *
 * Writes
 *   content/reference/emv-tags.json          the parsed dictionary (checked in,
 *                                            so a diff shows what a Kotlin edit
 *                                            changed on the site)
 *   src/app/content/emv-tags.ts              the same, as a module (generated)
 *   src/app/content/hsm-commands.ts          structure merged with the notes
 *
 * Fails the build when
 *   - the Kotlin dictionary or the command tables stop parsing;
 *   - a note names a command or a related command that does not exist;
 *   - an example's segments point at a field the layout does not have;
 *   - one of the REQUIRED commands has empty production_notes, no request or
 *     response layout, or no example.
 *
 * Runs in `build:content`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const KOTLIN = join(ROOT, '../iso-core-lib/src/commonMain/kotlin/ai/cortex/core/EmvTags.kt');
const HSM_DATA = join(ROOT, 'src/app/pages/data/hsm-simulator.data.ts');
const NOTES = join(ROOT, 'content/reference/hsm-commands.json');
const TAGS_JSON = join(ROOT, 'content/reference/emv-tags.json');
const OUT_DIR = join(ROOT, 'src/app/content');

/**
 * The commands whose pages must carry hand-written notes. The rest get a page
 * from structure alone, marked noindex and left out of the sitemap until their
 * notes land (reference.data.ts, hsmCommandSeo). Append each batch here as its
 * notes are added, so a later edit cannot drop them silently. Next batch:
 * KQ, CW, BA, JG, JE, DA, EE, FK, M0, M2.
 */
const REQUIRED = ['NC', 'A0', 'A6', 'A8', 'CA', 'CI', 'G0', 'CY', 'M6', 'GK'];

const die = (msg) => { console.error(`✖ build-reference: ${msg}`); process.exit(1); };

// ---- EMV tags ---------------------------------------------------------------

const FIELDS = ['tag', 'name', 'kernel', 'source', 'format', 'template', 'length', 'description'];
const kotlin = readFileSync(KOTLIN, 'utf8');
const rowLines = kotlin.split('\n').filter((l) => /^\s*EmvTagInfo\("/.test(l));
const tags = rowLines.map((line) => {
  const cells = [...line.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\(.)/g, '$1'));
  if (cells.length !== FIELDS.length) die(`EmvTags.kt: expected ${FIELDS.length} strings, found ${cells.length} in: ${line.trim().slice(0, 80)}`);
  if (!/^[0-9A-F]{2,6}$/.test(cells[0])) die(`EmvTags.kt: not a tag: ${cells[0]}`);
  return Object.fromEntries(FIELDS.map((f, i) => [f, cells[i]]));
});
if (tags.length < 200) die(`EmvTags.kt: only ${tags.length} rows parsed; the file's shape has changed`);

mkdirSync(dirname(TAGS_JSON), { recursive: true });
writeFileSync(TAGS_JSON, `${JSON.stringify(tags, null, 1)}\n`);

// ---- payShield commands -----------------------------------------------------

const hsm = readFileSync(HSM_DATA, 'utf8');
const commands = [];
// Each command section is `id: 'cmd-…', title: '…'` followed by rows of [`XX`, `YY`, name, description].
const sections = hsm.split(/\n  \{\n\s+id: '/).slice(1);
for (const block of sections) {
  const id = block.slice(0, block.indexOf("'"));
  if (!id.startsWith('cmd-')) continue;
  const title = /title: '([^']+)'/.exec(block)?.[1] ?? id;
  for (const m of block.matchAll(/\['`([A-Z0-9]{2})`', '`([A-Z0-9]{2})`', '((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)'\]/g)) {
    commands.push({ code: m[1], response: m[2], name: m[3], summary: m[4].replace(/`/g, ''), section: id, sectionTitle: title, inSimulator: true });
  }
}
if (commands.length !== 44) die(`hsm-simulator.data.ts: expected 44 commands in the cmd-* tables, parsed ${commands.length}`);

const notes = JSON.parse(readFileSync(NOTES, 'utf8')).commands;
const byCode = new Map(commands.map((c) => [c.code, c]));

for (const [code, n] of Object.entries(notes)) {
  if (!byCode.has(code)) {
    // A command documented here that the simulator does not answer: it needs its own name and response code.
    if (!n.name || !n.response) die(`hsm-commands.json: ${code} is not in the simulator's command tables and has no name/response of its own`);
    const extra = { code, response: n.response, name: n.name, summary: n.answer ?? '', section: 'cmd-cvv', sectionTitle: '', inSimulator: false };
    commands.push(extra);
    byCode.set(code, extra);
  }
}

const merged = commands.map((c) => {
  const n = notes[c.code];
  if (!n) return c;
  if (n.review !== 'draft' && n.review !== 'approved') die(`hsm-commands.json: ${c.code} needs "review": "draft" or "approved"`);
  for (const side of ['request', 'response_fields']) {
    for (const f of n[side] ?? []) {
      if (!f.name || !f.length || !f.format || typeof f.required !== 'string') die(`hsm-commands.json: ${c.code}.${side}: every field needs name, length, format, required`);
    }
  }
  for (const [key, layout] of [['example_request', n.request], ['example_response', n.response_fields]]) {
    for (const seg of n[key] ?? []) {
      if (typeof seg.text !== 'string' || !Number.isInteger(seg.field) || seg.field < 0 || seg.field >= (layout?.length ?? 0)) {
        die(`hsm-commands.json: ${c.code}.${key}: segment "${seg.text}" points at field ${seg.field}, which the layout does not have`);
      }
    }
  }
  for (const r of n.related ?? []) if (!byCode.has(r) && !notes[r]) die(`hsm-commands.json: ${c.code} lists related command ${r}, which has no page`);
  // `name` and `response` only give a row to a command the simulator tables lack; they are not notes.
  const { name: _name, response: _response, ...rest } = n;
  return { ...c, notes: rest };
});

for (const code of REQUIRED) {
  const n = notes[code];
  if (!n) die(`hsm-commands.json: no entry for ${code}; the first ${REQUIRED.length} commands must have hand-written notes`);
  if (!n.production_notes || !n.production_notes.trim()) die(`hsm-commands.json: ${code} has empty production_notes`);
  if (!n.request?.length || !n.response_fields?.length) die(`hsm-commands.json: ${code} has no request or response layout`);
  if (!n.example_request?.length || !n.example_response?.length) die(`hsm-commands.json: ${code} has no example`);
  if (!n.common_errors?.length || !n.mistakes?.length) die(`hsm-commands.json: ${code} has no common_errors or mistakes`);
}

// ---- generated modules ------------------------------------------------------

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(join(OUT_DIR, 'emv-tags.ts'),
  `// GENERATED by tools/build-reference.mjs from iso-core-lib/…/EmvTags.kt — do not edit.\n` +
  `export interface EmvTagRow { tag: string; name: string; kernel: string; source: string; format: string; template: string; length: string; description: string; }\n\n` +
  `export const EMV_TAG_ROWS: readonly EmvTagRow[] = ${JSON.stringify(tags, null, 1)};\n`);

writeFileSync(join(OUT_DIR, 'hsm-commands.ts'),
  `// GENERATED by tools/build-reference.mjs from pages/data/hsm-simulator.data.ts and\n` +
  `// content/reference/hsm-commands.json — do not edit.\n` +
  `export interface HsmField { name: string; length: string; format: string; required: string; note?: string; }\n` +
  `export interface HsmSegment { text: string; field: number; placeholder?: boolean; }\n` +
  `export interface HsmError { code: string; meaning: string; causes: string; }\n` +
  `export interface HsmNotes {\n` +
  `  review: 'draft' | 'approved'; title?: string; group?: string; answer: string; production_notes: string;\n` +
  `  request?: HsmField[]; response_fields?: HsmField[]; example_request?: HsmSegment[]; example_response?: HsmSegment[];\n` +
  `  example_note?: string; common_errors?: HsmError[]; mistakes?: string[]; related?: string[]; simulator_note?: string; try_link?: { label: string; link: string };\n` +
  `}\n` +
  `export interface HsmCommandRow { code: string; response: string; name: string; summary: string; section: string; sectionTitle: string; inSimulator: boolean; notes?: HsmNotes; }\n\n` +
  `export const HSM_COMMAND_ROWS: readonly HsmCommandRow[] = ${JSON.stringify(merged, null, 1)};\n`);

const unique = new Set(tags.map((t) => t.tag)).size;
console.log(`reference: ${tags.length} EMV tag rows (${unique} tags), ${merged.length} payShield commands (${merged.filter((c) => c.notes).length} with notes)`);
