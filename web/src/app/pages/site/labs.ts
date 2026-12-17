import { ChangeDetectionStrategy, Component, afterNextRender, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SitePage } from './site-page';
import { UiIcon } from '../../ui';
import { LONGFORM, LfBadge, LfHighlight, LfTocEntry } from '../shared/longform';
import { LeadForm } from '../shared/lead-form';
import { LABS, Lab, labPath } from './labs.data';
import { LabProgress, isDone, readProgress, resetProgress } from './labs.progress';

/** The tile icon of each lab, by number. */
const ICONS: Record<number, string> = { 1: 'package', 2: 'password', 3: 'tree-structure', 4: 'cards', 5: 'arrows-left-right', 6: 'seal-check' };

/**
 * /labs: the practice labs hub. Lists the labs as hub cards (analytics reports
 * a click as hub_card_click with the lab's title) and shows this browser's
 * progress, read from localStorage after the first render. The prerendered
 * page shows every lab as not started.
 */
@Component({
  selector: 'page-labs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...LONGFORM, RouterLink, UiIcon, LeadForm],
  hostDirectives: [SitePage],
  host: { class: 'static-page page-labs' },
  template: `
    <lf-header [crumbs]="crumbs" [badge]="badge" title="Payment crypto practice labs" [meta]="meta" [highlights]="highlights"
               lede="Six guided exercises in the work payment engineers do every week: key blocks, PIN translation, DUKPT, cryptograms, ISO 8583 messages and MACs. Each one gives you test keys, the steps, a link that opens the tool with the inputs filled in, and a check that tells you when your answer is right." />

    <lf-body [toc]="toc">
      <section lfSection id="labs" n="01" heading="The labs">
        <div class="labs-progress" aria-live="polite">
          <div class="labs-progress-head">
            <span class="labs-progress-k">Your progress</span>
            <span class="labs-progress-v">{{ doneCount() }} of {{ labs.length }} complete</span>
          </div>
          <div class="labs-meter" role="progressbar" aria-label="Labs completed" aria-valuemin="0" [attr.aria-valuemax]="labs.length" [attr.aria-valuenow]="doneCount()">
            <span class="labs-meter-fill" [style.width.%]="(doneCount() / labs.length) * 100"></span>
          </div>
          <p class="labs-progress-note">Saved in this browser only. There is no account and nothing is sent anywhere.
            @if (anyProgress()) { <button type="button" class="labs-reset" (click)="reset()">Clear my progress</button> }
          </p>
        </div>

        <div class="lf-cards labs-cards">
          @for (lab of labs; track lab.slug) {
            <a class="hub-card lf-card lab-card" [class.is-done]="status(lab) === 'done'" [attr.href]="path(lab)">
              <span class="lab-card-top">
                <span class="lf-card-ico"><ui-icon [name]="icon(lab)" [size]="17" /></span>
                <span class="lab-pill" [class.lab-pill--done]="status(lab) === 'done'" [class.lab-pill--started]="status(lab) === 'started'">
                  @if (status(lab) === 'done') { <ui-icon name="check" [size]="12" /> }{{ statusLabel(lab) }}
                </span>
              </span>
              <span class="lf-card-text">
                <span class="hub-title"><span class="lf-card-eyebrow">Lab {{ lab.n }} · {{ lab.minutes }} min · {{ lab.where }}</span>{{ ' ' }}<span class="badge">{{ lab.title }}</span></span>
                <span class="hub-desc">{{ lab.short }}</span>
              </span>
              <span class="hub-link">{{ status(lab) === 'done' ? 'Review the lab' : status(lab) === 'started' ? 'Continue' : 'Start the lab' }}<ui-icon name="arrow-right" [size]="14" /></span>
            </a>
          }
        </div>
      </section>

      <section lfSection id="how" n="02" heading="How the labs work">
        <ul class="lf-ul lf-ul--def">
          <li><strong>Test data only:</strong> every key is a published sample or an obvious test value, and every card number is from a test range. Never paste a live key or a real card number into a tool.</li>
          <li><strong>The tools run in your browser:</strong> the calculators are the desktop app's Kotlin code compiled to WebAssembly. A pre-filled link carries the inputs in its #fragment, which the browser never sends to a server. Lab 5 also uses the desktop host simulator.</li>
          <li><strong>The check never shows the answer:</strong> the page hashes what you paste (SHA-256) and compares it with the expected hash, so the answer is not in the page. The TR-31 lab unwraps your key block with the lab's test key instead, because every correct block is different.</li>
          <li><strong>Progress stays with you:</strong> it is stored in this browser's local storage, with no login. Clearing site data or switching browsers starts you again.</li>
        </ul>
        <div class="ref-actions">
          <a class="btn btn--primary" [routerLink]="firstOpen()">{{ doneCount() === labs.length ? 'Review lab 1' : doneCount() || anyProgress() ? 'Continue where you left off' : 'Start with lab 1' }}<ui-icon name="arrow-right" [size]="16" /></a>
          <a class="btn btn--secondary" routerLink="/tools/app">All tools in the browser</a>
          <a class="btn btn--secondary" routerLink="/end-to-end">One transaction, end to end</a>
        </div>
      </section>

      <section lfSection id="updates" n="03" heading="New labs">
        <app-lead-form surface="labs-next" variant="updates" anchor="next-lab"
                       heading="Send me the next lab"
                       lede="More labs are on the way. Leave an email address and we will send each one when it is published. Optional: the labs work without it."
                       submitLabel="Email me new labs"
                       fineprint="Optional. New labs only, no sharing."
                       sentText="We will email you when the next lab is published." />
      </section>
    </lf-body>
  `,
})
export class LabsPage {
  protected readonly labs = LABS;
  protected readonly crumbs = [{ label: 'Home', link: '/' }, { label: 'Practice labs' }];
  protected readonly badge: LfBadge = { tone: 'teal', label: 'Free, no login' };
  protected readonly meta = [['Labs', String(LABS.length)], ['Time', `About ${LABS.reduce((n, l) => n + l.minutes, 0)} minutes in all`], ['Progress', 'Kept in your browser']] as const;
  protected readonly highlights: LfHighlight[] = [
    { icon: 'key', tone: 'blue', title: 'Published test keys', body: 'Sample keys and test card numbers only, never live data.' },
    { icon: 'arrow-up-right', tone: 'teal', title: 'Tools open pre-filled', body: 'One click opens the browser tool with the lab’s inputs in place.' },
    { icon: 'check-circle', tone: 'neutral', title: 'Instant self-check', body: 'Paste your result; the page tells you if it is right without revealing it.' },
  ];
  protected readonly toc: LfTocEntry[] = [
    { id: 'labs', label: 'The labs', n: '01' }, { id: 'how', label: 'How the labs work', n: '02' }, { id: 'updates', label: 'New labs', n: '03' },
  ];

  private readonly progress = signal<LabProgress>({});
  protected readonly doneCount = computed(() => LABS.filter((l) => isDone(l, this.progress()[l.slug])).length);
  protected readonly anyProgress = computed(() => Object.keys(this.progress()).length > 0);
  /** The first lab not yet complete, or lab 1. */
  protected readonly firstOpen = computed(() => labPath(LABS.find((l) => !isDone(l, this.progress()[l.slug])) ?? LABS[0]));

  constructor() {
    afterNextRender(() => this.progress.set(readProgress()));
  }

  protected path = labPath;
  protected icon(lab: Lab): string { return ICONS[lab.n] ?? 'flask'; }

  protected status(lab: Lab): 'done' | 'started' | 'new' {
    const s = this.progress()[lab.slug];
    if (isDone(lab, s)) return 'done';
    return s && (s.s || s.c.length) ? 'started' : 'new';
  }

  protected statusLabel(lab: Lab): string {
    const st = this.status(lab);
    if (st === 'done') return 'Done';
    if (st === 'new') return 'Not started';
    const n = this.progress()[lab.slug]?.c.length ?? 0;
    return n ? `${n} of ${lab.checks.length} checks` : 'Started';
  }

  /** Only ever runs from a click. */
  protected reset(): void {
    resetProgress();
    this.progress.set({});
  }
}
