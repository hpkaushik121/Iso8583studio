import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SitePage } from './site-page';
import { UiIcon } from '../../ui';
import { LONGFORM, LfBadge, LfTocEntry } from '../shared/longform';
import { EMV_TAGS, EMV_TAG_GROUPS, emvTagPath } from './reference.data';

/**
 * EMV tag reference index (/reference/emv-tags): every tag of the dictionary
 * the EMV tools ship, grouped by the kernel that defines it, each linking to
 * its own page. Long-form shell; the grid is `ref-grid` in longform.css.
 */
@Component({
  selector: 'page-reference-emv-tags',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...LONGFORM, RouterLink, UiIcon],
  hostDirectives: [SitePage],
  host: { class: 'static-page page-reference-emv-tags' },
  template: `
    <lf-header [crumbs]="crumbs" [badge]="badge" title="EMV tag list and reference" [meta]="meta"
               lede="Every EMV data element with a page of its own: the tag, its name, format, length, who supplies it and the template it lives in. The list is the same dictionary the EMV tools in ISO8583Studio use, covering EMV Book 3 and the contactless kernels." />

    <lf-body [toc]="toc" tocLabel="Kernels">
      <div class="ref-actions">
        <a class="btn btn--primary hub-app-link" routerLink="/tools/app/emv-data-parser" data-tool="emv-data-parser">Parse a TLV string in your browser<ui-icon name="arrow-right" [size]="16" /></a>
        <a class="btn btn--secondary hub-app-link" routerLink="/tools/app/emv-tag-decoder" data-tool="emv-tag-decoder">Decode TVR, TSI, AIP bit by bit</a>
      </div>
      @for (g of groups; track g.id) {
        <section lfSection [id]="g.id" [heading]="g.label" [count]="g.tags.length">
          <ul class="ref-grid">
            @for (t of g.tags; track t.tag) {
              <li><a [routerLink]="path(t.tag)"><b>{{ t.tag }}</b><span>{{ t.main.name }}</span></a></li>
            }
          </ul>
        </section>
      }
      <section lfSection id="reading" heading="Reading a tag page">
        <p class="lf-p">Each page gives the fields a terminal or host developer looks up: <strong>format</strong> (b for binary, n for BCD numeric, cn for compressed numeric, an and ans for text), <strong>length</strong> in bytes, <strong>source</strong> (the card, the terminal or the issuer) and the <strong>template</strong> the tag is found in. Where a value can be decoded exactly, the page shows a test value and what each part of it means.</p>
        <p class="lf-p">A tag that more than one kernel defines, such as 9F66, has one page listing each definition. To look tags up inside the app, use the <a routerLink="/tools/app/emv-tag-dictionary">EMV Tag Dictionary</a>; for the calculators around them see the <a routerLink="/tools/emv-tools">EMV tools guide</a>.</p>
      </section>
    </lf-body>
  `,
})
export class ReferenceEmvTagsPage {
  protected readonly groups = EMV_TAG_GROUPS;
  protected readonly crumbs = [{ label: 'Home', link: '/' }, { label: 'EMV tag reference' }];
  protected readonly badge: LfBadge = { tone: 'blue', label: 'Reference' };
  protected readonly meta = [['Tags', String(EMV_TAGS.length)], ['Kernels', String(EMV_TAG_GROUPS.length)], ['Source', 'ISO8583Studio tag dictionary']] as const;
  protected readonly toc: LfTocEntry[] = [
    ...EMV_TAG_GROUPS.map((g) => ({ id: g.id, label: g.label, count: g.tags.length })),
    { id: 'reading', label: 'Reading a tag page' },
  ];
  protected path(tag: string): string { return emvTagPath(tag); }
}
