import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs/operators';
import { SitePage } from './site-page';
import { UiIcon } from '../../ui';
import { GuideRich } from '../shared/guide';
import { LONGFORM, LfBadge, LfTocEntry } from '../shared/longform';
import { HsmField, HsmSegment } from '../../content/hsm-commands';
import { PAYSHIELD_INDEX_PATH, hsmCommand, hsmCommandPath, hsmCommandTitle, hsmGroupOf, relatedHsmCommands } from './reference.data';

/**
 * One payShield host command (/reference/payshield-commands/:code).
 *
 * A command with hand-written notes (content/reference/hsm-commands.json) gets
 * the full page, in this order: the one-line answer, when it is used, the
 * request layout with a colour-coded example, the response layout with the
 * example explained field by field, error codes, common mistakes, the link to
 * the simulator and related commands. A command without notes gets what the
 * simulator guide states about it and nothing invented: the notes sections
 * are simply absent.
 */
@Component({
  selector: 'page-reference-payshield-command',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...LONGFORM, NgTemplateOutlet, RouterLink, UiIcon, GuideRich],
  hostDirectives: [SitePage],
  host: { class: 'static-page page-reference-payshield-command' },
  template: `
    @if (cmd(); as c) {
      <lf-header [crumbs]="crumbs()" [badge]="badge" [title]="'payShield ' + c.code + ' command: ' + title()" [lede]="c.notes?.answer ?? c.summary" [meta]="meta()" />

      <lf-body [toc]="toc()">
        @if (c.notes; as n) {
          <section lfSection id="when" n="01" heading="When it is used in production">
            @for (p of paragraphs(); track $index) { <p class="lf-p" [gdRich]="p"></p> }
          </section>

          @if (n.request; as req) {
            <section lfSection id="request" n="02" heading="Request layout">
              <ng-container *ngTemplateOutlet="layout; context: { fields: req }" />
              @if (n.example_request; as ex) {
                <h3 class="lf-h3">Example request</h3>
                <ng-container *ngTemplateOutlet="wire; context: { segs: ex, label: 'Request · test data only' }" />
                @if (n.example_note) { <p class="lf-p" [gdRich]="n.example_note"></p> }
              }
            </section>
          }

          @if (n.response_fields; as res) {
            <section lfSection id="response" n="03" heading="Response layout">
              <ng-container *ngTemplateOutlet="layout; context: { fields: res }" />
              @if (n.example_response; as ex) {
                <h3 class="lf-h3">Example response, field by field</h3>
                <ng-container *ngTemplateOutlet="wire; context: { segs: ex, label: 'Response' }" />
                <div class="lf-table-wrap"><table class="lf-table">
                  <thead><tr><th>Value</th><th>Field</th><th>What it says</th></tr></thead>
                  <tbody>
                    @for (s of ex; track $index) {
                      <tr>
                        <td class="ref-mono" [class]="'ref-c' + (s.field % 8)">{{ s.text }}</td>
                        <td class="ref-field">{{ res[s.field].name }}</td>
                        <td>@if (s.placeholder) { Placeholder: the real value depends on your keys. } @if (res[s.field].note; as note) { <span [gdRich]="note"></span> }</td>
                      </tr>
                    }
                  </tbody>
                </table></div>
              }
            </section>
          }

          @if (n.common_errors; as errs) {
            <section lfSection id="errors" n="04" heading="Error codes and their usual causes">
              <div class="lf-table-wrap"><table class="lf-table">
                <thead><tr><th>Code</th><th>Meaning</th><th>Usual cause</th></tr></thead>
                <tbody>
                  <tr><td class="ref-mono">00</td><td>No error</td><td>The command succeeded and the response fields are present.</td></tr>
                  @for (e of errs; track e.code) {
                    <tr><td class="ref-mono">{{ e.code }}</td><td>{{ e.meaning }}</td><td [gdRich]="e.causes"></td></tr>
                  }
                </tbody>
              </table></div>
              <p class="lf-p">Other standard payShield error codes can be returned as well. The ISO8583Studio simulator implements a subset of them and reports most malformed requests as <code>15</code>.</p>
            </section>
          }

          @if (n.mistakes; as ms) {
            <section lfSection id="mistakes" n="05" heading="Common mistakes and debugging tips">
              <ul class="lf-ul">
                @for (m of ms; track $index) { <li [gdRich]="m"></li> }
              </ul>
            </section>
          }
        } @else {
          <section lfSection id="summary" n="01" heading="What it does">
            <p class="ref-answer">{{ c.summary }}</p>
            <div class="lf-table-wrap"><table class="lf-table">
              <tbody>
                <tr><td>Command code</td><td class="ref-mono">{{ c.code }}</td></tr>
                <tr><td>Response code</td><td class="ref-mono">{{ c.response }}</td></tr>
                <tr><td>Name</td><td>{{ c.name }}</td></tr>
                <tr><td>Group</td><td>{{ group().label }}</td></tr>
              </tbody>
            </table></div>
            <p class="lf-p">A request is the message header, <code>{{ c.code }}</code> and the command's fields; the response is the header, <code>{{ c.response }}</code>, a two-character error code (<code>00</code> for success) and the response fields. The <a [href]="'/simulator/hsm#' + c.section">{{ c.sectionTitle }}</a> section of the HSM simulator guide lists this command with the others in its family, and the simulator's Host Commands tab shows the wire format for the values you enter.</p>
          </section>
        }

        <section lfSection id="try" heading="Try it">
          @if (c.notes?.simulator_note; as sn) {
            <lf-note tone="warn" icon="warning" title="Simulator difference"><span [gdRich]="sn"></span></lf-note>
          }
          <div class="ref-actions">
            @if (c.notes?.try_link; as tl) {
              <a class="btn btn--primary" [routerLink]="tl.link">{{ tl.label }}<ui-icon name="arrow-right" [size]="16" /></a>
              <a class="btn btn--secondary" routerLink="/simulator/hsm">HSM simulator guide</a>
            } @else {
              <a class="btn btn--primary" [href]="'/simulator/hsm#' + c.section">Try it in the HSM simulator<ui-icon name="arrow-right" [size]="16" /></a>
              <a class="btn btn--secondary" routerLink="/download">Download ISO8583Studio</a>
            }
          </div>
          <p class="lf-p">The simulator is part of the free desktop app: create a Thales profile, load the test LMK and send the command from the Host Commands tab or from your own host over TCP. Use test keys only. To see where this command sits in a whole transaction, read the <a routerLink="/end-to-end">end-to-end walkthrough</a>.</p>
        </section>

        @if (related().length) {
          <section lfSection id="related" heading="Related commands">
            <ul class="ref-grid ref-grid--cmd">
              @for (r of related(); track r.code) {
                <li><a [routerLink]="path(r.code)"><b>{{ r.code }}</b><span>{{ r.name }}</span></a></li>
              }
            </ul>
            <p class="lf-p"><a [routerLink]="index">All payShield commands</a></p>
          </section>
        }
      </lf-body>

      <ng-template #layout let-fields="fields">
        <div class="lf-table-wrap"><table class="lf-table">
          <thead><tr><th>Field</th><th>Length</th><th>Format</th><th>Required</th><th>Notes</th></tr></thead>
          <tbody>
            @for (f of asFields(fields); track $index; let i = $index) {
              <tr>
                <td><span class="ref-dot" [class]="'ref-c' + (i % 8)"></span><span class="ref-field">{{ f.name }}</span></td>
                <td class="ref-mono">{{ f.length }}</td><td class="ref-mono">{{ f.format }}</td><td>{{ f.required }}</td>
                <td>@if (f.note) { <span [gdRich]="f.note"></span> }</td>
              </tr>
            }
          </tbody>
        </table></div>
        <p class="lf-fine">Formats: A alphanumeric, H hexadecimal, N numeric, B binary. Lengths are in characters, or bytes for binary fields.</p>
      </ng-template>

      <ng-template #wire let-segs="segs" let-label="label">
        <div class="ref-wire">
          <span class="ref-wire-label">{{ label }}</span>
          @for (s of asSegments(segs); track $index) {<span class="ref-seg" [class]="'ref-c' + (s.field % 8)" [class.ref-seg--ph]="s.placeholder">{{ s.text }}</span>}
        </div>
      </ng-template>
    }
  `,
})
export class ReferencePayshieldCommandPage {
  protected readonly cmd = toSignal(inject(ActivatedRoute).paramMap.pipe(map((p) => hsmCommand(p.get('code')))));
  protected readonly index = PAYSHIELD_INDEX_PATH;
  protected readonly badge: LfBadge = { tone: 'blue', label: 'payShield command reference' };

  protected readonly title = computed(() => hsmCommandTitle(this.cmd()!));
  protected readonly group = computed(() => hsmGroupOf(this.cmd()!));
  protected readonly crumbs = computed(() => [{ label: 'Home', link: '/' }, { label: 'payShield command reference', link: PAYSHIELD_INDEX_PATH }, { label: this.cmd()?.code ?? '' }]);
  protected readonly meta = computed(() => {
    const c = this.cmd()!;
    return [['Command', c.code], ['Response', c.response], ['Group', this.group().label]] as const;
  });
  protected readonly paragraphs = computed(() => (this.cmd()!.notes?.production_notes ?? '').split(/\n\s*\n/).filter(Boolean));
  protected readonly related = computed(() => relatedHsmCommands(this.cmd()!));
  protected readonly toc = computed<LfTocEntry[]>(() => {
    const n = this.cmd()!.notes;
    const out: LfTocEntry[] = n
      ? [
        { id: 'when', n: '01', label: 'When it is used' },
        ...(n.request ? [{ id: 'request', n: '02', label: 'Request layout' }] : []),
        ...(n.response_fields ? [{ id: 'response', n: '03', label: 'Response layout' }] : []),
        ...(n.common_errors ? [{ id: 'errors', n: '04', label: 'Error codes' }] : []),
        ...(n.mistakes ? [{ id: 'mistakes', n: '05', label: 'Common mistakes' }] : []),
      ]
      : [{ id: 'summary', n: '01', label: 'What it does' }];
    out.push({ id: 'try', label: 'Try it' });
    if (this.related().length) out.push({ id: 'related', label: 'Related commands' });
    return out;
  });

  protected path(code: string): string { return hsmCommandPath(code); }
  protected asFields(x: unknown): HsmField[] { return x as HsmField[]; }
  protected asSegments(x: unknown): HsmSegment[] { return x as HsmSegment[]; }
}
