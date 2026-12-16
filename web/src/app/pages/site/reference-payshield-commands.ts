import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SitePage } from './site-page';
import { UiIcon } from '../../ui';
import { LONGFORM, LfBadge, LfTocEntry } from '../shared/longform';
import { HSM_COMMANDS, HSM_COMMAND_GROUPS, hsmCommandPath, hsmCommandTitle } from './reference.data';

/**
 * payShield host command reference index (/reference/payshield-commands): the
 * commands grouped by what they are for, each linking to its own page.
 */
@Component({
  selector: 'page-reference-payshield-commands',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...LONGFORM, RouterLink, UiIcon],
  hostDirectives: [SitePage],
  host: { class: 'static-page page-reference-payshield-commands' },
  template: `
    <lf-header [crumbs]="crumbs" [badge]="badge" title="payShield host command reference" [meta]="meta"
               lede="Thales payShield 10K host commands, one page per command: what it does, where it sits in a transaction, the request and response fields, an example with test keys and the error codes it returns. Every command the ISO8583Studio HSM simulator answers is listed." />

    <lf-body [toc]="toc" tocLabel="Command groups">
      <div class="ref-actions">
        <a class="btn btn--primary" routerLink="/simulator/hsm">Try them in the HSM simulator<ui-icon name="arrow-right" [size]="16" /></a>
        <a class="btn btn--secondary" routerLink="/end-to-end">See them in one transaction</a>
      </div>
      @for (g of groups; track g.id) {
        <section lfSection [id]="g.id" [heading]="g.label" [count]="g.commands.length" [sub]="g.blurb">
          <ul class="ref-grid ref-grid--cmd">
            @for (c of g.commands; track c.code) {
              <li><a [routerLink]="path(c.code)"><b>{{ c.code }}</b><span>{{ title(c) }}<small>Response {{ c.response }}{{ c.notes ? ' · fields, example, errors' : '' }}{{ c.inSimulator ? '' : ' · not in the simulator yet' }}</small></span></a></li>
            }
          </ul>
        </section>
      }
      <section lfSection id="format" heading="How a host command is framed">
        <p class="lf-p">Every command is a message header of a length set on the HSM, a two-character command code and the command's fields, sent as text. Over TCP it is preceded by a two-byte length. The response repeats the header, then a response code (the command code with its second character advanced by one, so <code>CA</code> answers <code>CB</code>), a two-character error code and the response fields. <code>00</code> means no error.</p>
        <p class="lf-p">Keys never appear in clear: each key field holds the key encrypted under the HSM's local master key (LMK), prefixed with a scheme character such as <code>U</code> for a double-length key. The <a routerLink="/simulator/hsm">HSM simulator guide</a> covers the framing, key types, PIN block format codes and LMK storage in full, and the <a routerLink="/simulator/hsm-command-console">HSM Command Console</a> sends these commands to a real or simulated HSM.</p>
      </section>
    </lf-body>
  `,
})
export class ReferencePayshieldCommandsPage {
  protected readonly groups = HSM_COMMAND_GROUPS;
  protected readonly crumbs = [{ label: 'Home', link: '/' }, { label: 'payShield command reference' }];
  protected readonly badge: LfBadge = { tone: 'blue', label: 'Reference' };
  protected readonly meta = [
    ['Commands', String(HSM_COMMANDS.length)],
    ['In the simulator', String(HSM_COMMANDS.filter((c) => c.inSimulator).length)],
    ['Device', 'Thales payShield 10K'],
  ] as const;
  protected readonly toc: LfTocEntry[] = [
    ...HSM_COMMAND_GROUPS.map((g) => ({ id: g.id, label: g.label, count: g.commands.length })),
    { id: 'format', label: 'Framing' },
  ];
  protected path(code: string): string { return hsmCommandPath(code); }
  protected title(c: (typeof HSM_COMMANDS)[number]): string { return hsmCommandTitle(c); }
}
