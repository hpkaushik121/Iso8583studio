import { ChangeDetectionStrategy, Component, afterNextRender, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SitePage } from './site-page';
import { UiIcon } from '../../ui';
import { LONGFORM, LfBadge, LfTocEntry } from '../shared/longform';
import { LeadForm } from '../shared/lead-form';
import { AnalyticsService } from '../../core/analytics';
import { LABS, Lab, LabCheck, labBySlug, labPath, labToolHref } from './labs.data';
import { LabVerdict, canCheck, runCheck } from './labs.check';
import { isDone, markPassed, markStarted, readProgress } from './labs.progress';

/** A step's text split on `backticks`: odd pieces are inline code. */
/** The line under the tool buttons: which links carry the inputs, and where they go. */
function toolNote(lab: Lab): string {
  const tools = lab.tools.filter((t) => t.tool);
  const filled = tools.filter((t) => t.fields).length;
  if (!filled) return 'Tool links open in a new tab. This tool does not take pre-filled inputs yet: copy them from the table above.';
  const where = 'They ride in the link’s #fragment, which the browser never sends to a server, and the tools run in your browser.';
  if (filled === tools.length) return `Tool links open in a new tab with the inputs filled in. ${where}`;
  return `Tool links open in a new tab. Links marked pre-filled carry the inputs: ${where.charAt(0).toLowerCase()}${where.slice(1)} For the others, copy the inputs from the table above.`;
}

const parts = (s: string): { t: string; code: boolean }[] => s.split('`').map((t, i) => ({ t, code: i % 2 === 1 }));

/**
 * /labs/<slug>: one practice lab. The route passes the slug as `data.lab`
 * (labs.routes.ts); the copy, inputs, tool links and check hashes are in
 * labs.data.ts.
 *
 * Everything interactive is a browser-only enhancement. The prerendered page
 * shows the goal, inputs, steps and tool links in full; the check boxes need
 * script, and Web Crypto, to say anything. Progress is read after the first
 * render (localStorage), so the static file never depends on it.
 *
 * Tool links open in a new tab, so the inputs and the check box stay on screen
 * while the reader works in the tool; they carry .hub-app-link with
 * data-surface="lab", which analytics reports as tool_launch_click.
 */
@Component({
  selector: 'page-lab',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...LONGFORM, RouterLink, UiIcon, LeadForm],
  hostDirectives: [SitePage],
  host: { class: 'static-page page-lab' },
  template: `
    <lf-header [crumbs]="crumbs" [badge]="badge" [title]="lab.title" [meta]="meta" [lede]="lab.goal" />

    <lf-body [toc]="toc">
      <section lfSection id="background" n="01" heading="Background">
        @for (p of lab.background; track $index) { <p class="lf-p">{{ p }}</p> }
        <ul class="lab-teaches" aria-label="What this lab covers">
          @for (t of lab.teaches; track t) { <li>{{ t }}</li> }
        </ul>
      </section>

      <section lfSection id="inputs" n="02" heading="Test inputs">
        <p class="lf-p">Every value is test data: published sample keys and card numbers from the test ranges. Never put a live key or a real card number into a tool, here or anywhere else.</p>
        <div class="lf-table-wrap"><table class="lf-table lab-inputs">
          <tbody>
            @for (i of lab.inputs; track i.label) {
              <tr>
                <td>{{ i.label }}</td>
                <td>
                  <span class="lab-value">
                    <span class="ref-mono">{{ i.value }}</span>
                    <button type="button" class="lab-copy" [class.is-copied]="copied() === i.label" (click)="copy(i.label, i.value)"
                            [attr.aria-label]="'Copy ' + i.label">
                      @if (copied() === i.label) { <ui-icon name="check" [size]="13" /> } @else { <ui-icon name="copy" [size]="13" /> }
                    </button>
                  </span>
                  @if (i.note) { <span class="lab-note">{{ i.note }}</span> }
                </td>
              </tr>
            }
          </tbody>
        </table></div>
        @if (lab.table; as t) {
          <h3 class="lf-h3">{{ t.caption }}</h3>
          <div class="lf-table-wrap"><table class="lf-table">
            <thead><tr>@for (h of t.head; track h) { <th>{{ h }}</th> }</tr></thead>
            <tbody>@for (r of t.rows; track r[0]) { <tr>@for (c of r; track $index) { <td>{{ c }}</td> }</tr> }</tbody>
          </table></div>
        }
        @if (lab.wire; as w) { <lf-code [label]="w.label" [code]="wireLines(w.hex)" /> }
      </section>

      <section lfSection id="steps" n="03" heading="Steps">
        <ol class="lf-steps">
          @for (s of lab.steps; track $index) {
            <li>@for (p of parts(s); track $index) {@if (p.code) {<code>{{ p.t }}</code>} @else {<span>{{ p.t }}</span>}}</li>
          }
        </ol>
        <div class="ref-actions">
          @for (t of lab.tools; track t.label) {
            @if (t.tool) {
              <a class="btn hub-app-link" [class.btn--primary]="t.primary" [class.btn--secondary]="!t.primary"
                 [attr.href]="toolHref(t)" target="_blank" rel="noopener" [attr.data-tool]="t.tool" data-surface="lab"
                 (click)="started('tool_link')">{{ t.label }}<ui-icon name="arrow-up-right" [size]="16" /></a>
            } @else {
              <a class="btn" [class.btn--primary]="t.primary" [class.btn--secondary]="!t.primary" [attr.href]="toolHref(t)"
                 (click)="started('download_link')">{{ t.label }}<ui-icon name="arrow-right" [size]="16" /></a>
            }
          }
        </div>
        <p class="lab-fine">{{ toolNote }}</p>
      </section>

      <section lfSection id="check" n="04" heading="Check your answer">
        <p class="lf-p">Paste what the tool gave you. The page hashes it (SHA-256, upper-case, spaces removed) and compares the hash with the expected one. The answer itself is not in this page, and what you paste stays in your browser.</p>
        @for (c of lab.checks; track c.id) {
          <div class="lab-check" [class.is-pass]="verdicts()[c.id]?.ok || passed().includes(c.id)">
            <label class="lab-check-label" [attr.for]="'lab-in-' + c.id">
              {{ c.label }}
              @if (passed().includes(c.id)) { <span class="lab-pill lab-pill--done"><ui-icon name="check" [size]="12" />Passed</span> }
            </label>
            <div class="lab-check-row">
              @if (c.long) {
                <textarea class="lab-input" [id]="'lab-in-' + c.id" rows="3" spellcheck="false" autocomplete="off"
                          [placeholder]="c.placeholder" (focus)="started('check')" (input)="edit(c.id, $event)"></textarea>
              } @else {
                <input class="lab-input" type="text" [id]="'lab-in-' + c.id" spellcheck="false" autocomplete="off"
                       [placeholder]="c.placeholder" (focus)="started('check')" (input)="edit(c.id, $event)"
                       (keydown.enter)="check(c)">
              }
              <button type="button" class="btn btn--primary lab-check-go" [disabled]="busy() === c.id" (click)="check(c)">Check</button>
            </div>
            @if (verdicts()[c.id]; as v) {
              <p class="lab-verdict" [class.lab-verdict--ok]="v.ok" [class.lab-verdict--bad]="!v.ok" role="status">
                @if (v.ok) { <ui-icon name="check-circle" [size]="18" />Correct. } @else { <ui-icon name="x-circle" [size]="18" />{{ v.reason }} }
              </p>
            }
          </div>
        }
        @if (done()) {
          <lf-note tone="teal" icon="seal-check" title="Lab complete">
            Every check passed. Your progress is saved in this browser only; the labs page shows it.
            @if (next) { Next up: <a [routerLink]="nextPath">{{ next.title }}</a>. }
          </lf-note>
        }
      </section>

      <section lfSection id="next" n="05" heading="What next">
        <div class="lab-nav">
          @if (prev) { <a class="lab-nav-link" [routerLink]="prevPath"><span class="lab-nav-k">Previous lab</span>{{ prev.title }}</a> }
          <a class="lab-nav-link" routerLink="/labs"><span class="lab-nav-k">All labs</span>Practice labs</a>
          @if (next) { <a class="lab-nav-link lab-nav-link--next" [routerLink]="nextPath"><span class="lab-nav-k">Next lab</span>{{ next.title }}</a> }
        </div>
        <h3 class="lf-h3">Read more</h3>
        <ul class="lf-ul">
          @for (r of lab.related; track r.link) { <li><a [routerLink]="r.link">{{ r.label }}</a></li> }
        </ul>
        <app-lead-form surface="labs-next" variant="updates" anchor="next-lab"
                       heading="Send me the next lab"
                       lede="New labs are added over time. Leave an email address and we will send each one when it is published. Optional: the labs work without it."
                       submitLabel="Email me new labs"
                       fineprint="Optional. New labs only, no sharing."
                       sentText="We will email you when the next lab is published." />
      </section>
    </lf-body>
  `,
})
export class LabPage {
  private readonly analytics = inject(AnalyticsService);

  protected readonly lab: Lab = labBySlug(inject(ActivatedRoute).snapshot.data['lab']) ?? LABS[0];
  protected readonly prev = LABS[this.lab.n - 2];
  protected readonly next = LABS[this.lab.n];
  protected readonly prevPath = this.prev ? labPath(this.prev) : '/labs';
  protected readonly nextPath = this.next ? labPath(this.next) : '/labs';

  protected readonly crumbs = [{ label: 'Home', link: '/' }, { label: 'Practice labs', link: '/labs' }, { label: `Lab ${this.lab.n}` }];
  protected readonly badge: LfBadge = { tone: 'blue', label: `Lab ${String(this.lab.n).padStart(2, '0')} of ${LABS.length}` };
  protected readonly meta = [
    ['Time', `About ${this.lab.minutes} minutes`], ['Level', this.lab.level], ['Runs in', this.lab.where],
    ['Checks', String(this.lab.checks.length)],
  ] as const;
  protected readonly toc: LfTocEntry[] = [
    { id: 'background', label: 'Background', n: '01' }, { id: 'inputs', label: 'Test inputs', n: '02' },
    { id: 'steps', label: 'Steps', n: '03' }, { id: 'check', label: 'Check your answer', n: '04' },
    { id: 'next', label: 'What next', n: '05' },
  ];
  protected readonly toolNote = toolNote(this.lab);
  protected readonly parts = parts;

  /** Check ids passed in this browser, from localStorage after the first render. */
  protected readonly passed = signal<string[]>([]);
  protected readonly done = signal(false);
  protected readonly verdicts = signal<Record<string, LabVerdict>>({});
  protected readonly busy = signal<string | null>(null);
  protected readonly copied = signal<string | null>(null);
  private readonly values: Record<string, string> = {};
  private copyTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    afterNextRender(() => {
      const state = readProgress()[this.lab.slug];
      this.passed.set(state?.c ?? []);
      this.done.set(isDone(this.lab, state));
    });
  }

  protected toolHref = labToolHref;

  protected wireLines(hex: string): string {
    return hex.match(/.{1,32}/g)?.join('\n') ?? hex;
  }

  protected started(via: string): void {
    this.analytics.reportLabStart(this.lab.id, via);
    markStarted(this.lab);
  }

  protected edit(id: string, event: Event): void {
    this.values[id] = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    if (this.verdicts()[id]) this.verdicts.update((v) => { const { [id]: _drop, ...rest } = v; return rest; });
  }

  protected async check(c: LabCheck): Promise<void> {
    if (this.busy()) return;
    this.started('check');
    if (!canCheck()) {
      this.verdicts.update((v) => ({ ...v, [c.id]: { ok: false, reason: 'This browser does not offer Web Crypto here (it needs https), so the check cannot run.' } }));
      return;
    }
    this.busy.set(c.id);
    let verdict: LabVerdict;
    try {
      verdict = await runCheck(c, this.values[c.id] ?? '');
    } catch {
      verdict = { ok: false, reason: 'That could not be read. Paste the value exactly as the tool shows it.' };
    }
    this.busy.set(null);
    this.verdicts.update((v) => ({ ...v, [c.id]: verdict }));
    // An empty box is not an attempt.
    if (!(this.values[c.id] ?? '').trim()) return;
    this.analytics.reportLabCheck(this.lab.id, c.id, verdict.ok);
    if (!verdict.ok) return;
    const completedNow = markPassed(this.lab, c.id);
    const state = readProgress()[this.lab.slug];
    this.passed.set(state?.c ?? [...this.passed(), c.id]);
    this.done.set(isDone(this.lab, state) || completedNow);
    if (completedNow) this.analytics.reportLabComplete(this.lab.id);
  }

  /** Only ever runs from a click. */
  protected copy(label: string, value: string): void {
    void navigator.clipboard?.writeText(value).catch(() => undefined);
    this.copied.set(label);
    if (this.copyTimer) clearTimeout(this.copyTimer);
    this.copyTimer = setTimeout(() => this.copied.set(null), 1600);
  }
}
