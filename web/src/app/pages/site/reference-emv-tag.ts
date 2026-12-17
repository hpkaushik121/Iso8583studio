import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs/operators';
import { SitePage } from './site-page';
import { UiIcon } from '../../ui';
import { LONGFORM, LfBadge } from '../shared/longform';
import { EMV_TAGS_INDEX_PATH, EMV_TAG_EXAMPLES, EMV_TAG_NOTES, EmvTag, emvTag, emvTagPath, relatedEmvTags } from './reference.data';

/** Tags the EMV Tag Decoder tool decodes bit by bit; every other tag is sent to the TLV parser. */
const BIT_FIELD_TAGS = new Set(['95', '9B', '82', '9F33', '9F40', '9F07', '8E', '9F34', '9F66', '9F6C']);

/** What the first word of an EMV format means, in the terms of EMV Book 3. */
const FORMATS: [RegExp, string][] = [
  [/^b\b/, 'Binary: the value is raw bytes. Where the tag is a bit field, each bit of each byte has its own meaning.'],
  [/^cn\b/, 'Compressed numeric: two decimal digits per byte, left-justified and padded on the right with hexadecimal F.'],
  [/^n\b/, 'Numeric: two decimal digits per byte (BCD), right-justified and padded on the left with zeros.'],
  [/^ans\b/, 'Alphanumeric special: one character per byte from the common character set of ISO/IEC 8859.'],
  [/^an\b/, 'Alphanumeric: one ASCII letter or digit per byte.'],
  [/^a\b/, 'Alphabetic: one ASCII letter per byte.'],
  [/^var/, 'Variable: the content is defined by the data objects it carries.'],
];

const SOURCES: Record<string, string> = {
  ICC: 'The card supplies it. A terminal reads it from the response to SELECT, GET PROCESSING OPTIONS, READ RECORD or GENERATE AC, depending on the tag.',
  Terminal: 'The terminal supplies it. It reaches the card when a data object list (PDOL, CDOL1, CDOL2, DDOL) asks for it, and reaches the host in ISO 8583 field 55.',
  Issuer: 'The issuer supplies it in the authorisation response, in field 55 of the ISO 8583 0210, and the terminal passes it on to the card.',
  'Issuer/Terminal': 'The issuer supplies it in the authorisation response; when the transaction is completed offline the terminal sets it.',
};

/** BER-TLV length bytes for a value of `n` bytes. */
function berLength(n: number): string {
  const h = n.toString(16).toUpperCase().padStart(2, '0');
  return n < 0x80 ? h : n < 0x100 ? `81${h}` : `82${n.toString(16).toUpperCase().padStart(4, '0')}`;
}

/**
 * One EMV tag (/reference/emv-tags/:tag). Every fact on the page is a field of
 * the dictionary row; the sentences around them explain the format, source and
 * template codes. Renders nothing for an unknown tag: the route resolver has
 * already redirected those to the 404 page.
 */
@Component({
  selector: 'page-reference-emv-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...LONGFORM, RouterLink, UiIcon],
  hostDirectives: [SitePage],
  host: { class: 'static-page page-reference-emv-tag' },
  template: `
    @if (tag(); as t) {
      <lf-header [crumbs]="crumbs()" [badge]="badge" [title]="'EMV tag ' + t.tag + ': ' + t.main.name" [lede]="t.main.description" [meta]="meta()" />

      <lf-body>
        <section lfSection id="definition" n="01" heading="Definition">
          <div class="lf-table-wrap"><table class="lf-table">
            <tbody>
              <tr><td>Tag</td><td class="ref-mono">{{ t.tag }}</td></tr>
              <tr><td>Name</td><td>{{ t.main.name }}</td></tr>
              <tr><td>Format</td><td class="ref-mono">{{ t.main.format }}</td></tr>
              <tr><td>Length</td><td>{{ t.main.length }}{{ lengthUnit() }}</td></tr>
              <tr><td>Source</td><td>{{ t.main.source === 'ICC' ? 'ICC (the card)' : t.main.source }}</td></tr>
              <tr><td>Template</td><td>
                @if (templates().length) {
                  @for (x of templates(); track x.tag; let last = $last) {
                    @if (x.known) { <a [routerLink]="path(x.tag)">{{ x.tag }}</a> } @else { {{ x.tag }} }{{ last ? '' : ' or ' }}
                  }
                } @else { None: the tag is not carried inside a card template }
              </td></tr>
              <tr><td>Defined by</td><td>{{ definedBy() }}</td></tr>
            </tbody>
          </table></div>
          <div class="ref-actions">
            <a class="btn btn--primary hub-app-link" [routerLink]="'/tools/app/' + decoder()" [attr.data-tool]="decoder()">Decode this tag in your browser<ui-icon name="arrow-right" [size]="16" /></a>
            <a class="btn btn--secondary" [routerLink]="index">All EMV tags</a>
          </div>
        </section>

        <section lfSection id="encoding" n="02" heading="How it is encoded and where it comes from">
          <p class="lf-p"><strong>Format {{ t.main.format }}.</strong> {{ formatNote() }}</p>
          <p class="lf-p"><strong>Source: {{ t.main.source }}.</strong> {{ sourceNote() }}</p>
          @if (templates().length) {
            <p class="lf-p"><strong>Template {{ t.main.template }}.</strong> On the card the tag is found inside
              @for (x of templates(); track x.tag; let last = $last) { <span>{{ x.name ? x.name + ' (' + x.tag + ')' : 'tag ' + x.tag }}{{ last ? '.' : ' or ' }}</span> }
              A TLV parser shows it nested under that template.</p>
          }
          @if (note(); as nt) { <p class="lf-p"><strong>In a transaction.</strong> {{ nt }}</p> }
        </section>

        <section lfSection id="tlv" n="03" heading="Reading it in a TLV dump">
          <p class="lf-p">In BER-TLV the tag is written as {{ t.tag.length / 2 }} byte{{ t.tag.length > 2 ? 's' : '' }}, <code>{{ t.tag }}</code>, followed by the length and then the value. The first byte, <code>{{ t.tag.slice(0, 2) }}</code>, already says three things:</p>
          <ul class="lf-ul">
            <li><strong>Class:</strong> {{ ber().cls }}.</li>
            <li><strong>Type:</strong> {{ ber().constructed ? 'constructed. The value is itself a list of TLV objects, which a parser shows as children.' : 'primitive. The value is data, not further TLV objects.' }}</li>
            <li><strong>Tag number:</strong> {{ ber().more ? 'the low five bits are all ones, so the tag continues in the next byte' + (t.tag.length > 4 ? 's' : '') + ': ' + t.tag.slice(2) + '.' : 'it fits in this byte; the tag is one byte long.' }}</li>
          </ul>
          <p class="lf-p">The length follows in one byte for values up to 127 bytes; <code>81</code> and one more byte for up to 255; <code>82</code> and two more for longer values. {{ lengthNote() }}</p>
        </section>

        @if (example(); as ex) {
          <section lfSection id="example" n="04" heading="Example value">
            <div class="ref-wire">
              <span class="ref-wire-label">Tag · length · value (test data)</span>
              <span class="ref-seg ref-c1">{{ t.tag }}</span><span class="ref-seg ref-c3">{{ ex.len }}</span><span class="ref-seg ref-c2">{{ ex.value }}</span>
            </div>
            <div class="lf-table-wrap"><table class="lf-table">
              <thead><tr><th>Part</th><th>Meaning</th></tr></thead>
              <tbody>
                @for (d of ex.decode; track d[0]) { <tr><td class="ref-mono">{{ d[0] }}</td><td>{{ d[1] }}</td></tr> }
              </tbody>
            </table></div>
          </section>
        }

        @if (t.rows.length > 1) {
          <section lfSection id="kernels" [n]="example() ? '05' : '04'" heading="Definitions by kernel">
            <p class="lf-p">More than one specification uses tag {{ t.tag }}. Which meaning applies depends on the application selected (the AID).</p>
            <div class="lf-table-wrap"><table class="lf-table">
              <thead><tr><th>Kernel</th><th>Name</th><th>Format</th><th>Length</th><th>Source</th><th>Description</th></tr></thead>
              <tbody>
                @for (r of t.rows; track r.kernel) {
                  <tr><td>{{ r.kernel }}</td><td>{{ r.name }}</td><td class="ref-mono">{{ r.format }}</td><td>{{ r.length }}</td><td>{{ r.source }}</td><td>{{ r.description }}</td></tr>
                }
              </tbody>
            </table></div>
          </section>
        }

        @if (related().length) {
          <section lfSection id="related" heading="Related tags">
            <ul class="ref-grid">
              @for (r of related(); track r.tag) {
                <li><a [routerLink]="path(r.tag)"><b>{{ r.tag }}</b><span>{{ r.main.name }}</span></a></li>
              }
            </ul>
            <p class="lf-p">See the <a routerLink="/tools/emv-tools">EMV tools guide</a> for the cryptogram, authentication and parsing tools, or run the <a routerLink="/tools/app/emv-data-parser">EMV TLV parser</a> on a field 55 dump. 100% client-side: no data leaves your browser.</p>
          </section>
        }
      </lf-body>
    }
  `,
})
export class ReferenceEmvTagPage {
  protected readonly tag = toSignal(inject(ActivatedRoute).paramMap.pipe(map((p) => emvTag(p.get('tag')))));
  protected readonly index = EMV_TAGS_INDEX_PATH;
  protected readonly badge: LfBadge = { tone: 'blue', label: 'EMV tag reference' };

  protected readonly crumbs = computed(() => [{ label: 'Home', link: '/' }, { label: 'EMV tag reference', link: EMV_TAGS_INDEX_PATH }, { label: this.tag()?.tag ?? '' }]);
  protected readonly meta = computed(() => {
    const m = this.tag()!.main;
    return [['Format', m.format], ['Length', m.length], ['Source', m.source]] as const;
  });
  protected readonly lengthUnit = computed(() => { const l = this.tag()!.main.length; return l === '1' ? ' byte' : /^(up to )?\d/.test(l) ? ' bytes' : ''; });
  protected readonly definedBy = computed(() => this.tag()!.rows.map((r) => r.kernel).join(', '));
  protected readonly decoder = computed(() => (BIT_FIELD_TAGS.has(this.tag()!.tag) ? 'emv-tag-decoder' : 'emv-data-parser'));
  protected readonly formatNote = computed(() => FORMATS.find(([re]) => re.test(this.tag()!.main.format))?.[1] ?? 'See the kernel specification for the coding of this value.');
  protected readonly sourceNote = computed(() => SOURCES[this.tag()!.main.source] ?? '');
  /** The template tags of the row ("70 or 77"), each with its name when the dictionary has it. */
  protected readonly templates = computed(() => {
    const t = this.tag()!.main.template;
    if (!t || t === '-') return [];
    return t.split(/\s+or\s+/).map((x) => { const known = emvTag(x); return { tag: x, known: !!known, name: known?.main.name ?? '' }; });
  });
  protected readonly example = computed(() => {
    const ex = EMV_TAG_EXAMPLES[this.tag()!.tag];
    return ex ? { ...ex, len: berLength(ex.value.length / 2) } : undefined;
  });
  protected readonly note = computed(() => EMV_TAG_NOTES[this.tag()!.tag]);
  /** What the first tag byte encodes: class (bits 8-7), constructed (bit 6), more tag bytes (bits 5-1 all set). */
  protected readonly ber = computed(() => {
    const b = parseInt(this.tag()!.tag.slice(0, 2), 16);
    const cls = ['universal', 'application: defined by ISO/IEC 7816 and EMV for interchange', 'context-specific: its meaning comes from the EMV specifications', 'private: defined by a payment scheme or kernel, not by EMV'][b >> 6];
    return { cls, constructed: (b & 0x20) !== 0, more: (b & 0x1f) === 0x1f };
  });
  protected readonly lengthNote = computed(() => {
    const l = this.tag()!.main.length;
    return /^\d+$/.test(l) ? `This tag is always ${l} byte${l === '1' ? '' : 's'}, so its length byte is ${berLength(+l)}.` : `This tag's length is "${l}", so read the length byte rather than assuming it.`;
  });
  protected readonly related = computed<EmvTag[]>(() => relatedEmvTags(this.tag()!));
  protected path(tag: string): string { return emvTagPath(tag); }
}
