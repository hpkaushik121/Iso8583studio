import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SitePage } from './site-page';
import { UiIcon } from '../../ui';
import { LONGFORM, LfBadge, LfTocEntry } from '../shared/longform';
import { TOOLS_APP_TOOLS } from './tools-app.data';

interface Row { capability: string; single: string; studio: string; link?: string; linkLabel?: string; }

/**
 * /compare: what ISO8583Studio covers next to a tool that covers the HSM or
 * cryptography layer only. A capability table and nothing else: no product is
 * named and no cell says one thing is better than another. Where the category
 * does not fix a property, the cell says so.
 */
@Component({
  selector: 'page-compare',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...LONGFORM, RouterLink, UiIcon],
  hostDirectives: [SitePage],
  host: { class: 'static-page page-compare' },
  template: `
    <lf-header [crumbs]="crumbs" [badge]="badge" title="ISO8583Studio and single-layer HSM or crypto tools" [meta]="meta"
               lede="Some payment test tools cover one layer: the HSM, or the cryptography around it. ISO8583Studio covers the chain a transaction travels: card (APDU), POS, ISO 8583 host and payShield HSM. This page lists what each covers, as facts." />

    <lf-body [toc]="toc">
      <section lfSection id="table" heading="Capability table">
        <div class="lf-table-wrap"><table class="lf-table">
          <thead><tr><th>Capability</th><th>Single-layer HSM or crypto tools</th><th>ISO8583Studio</th></tr></thead>
          <tbody>
            @for (r of rows; track r.capability) {
              <tr>
                <td>{{ r.capability }}</td>
                <td>{{ r.single }}</td>
                <td>{{ r.studio }} @if (r.link) { <a [routerLink]="r.link">{{ r.linkLabel }}</a> }</td>
              </tr>
            }
          </tbody>
        </table></div>
        <lf-note tone="neutral" icon="info" title="How to read the first column">
          It describes a category, not a product: a tool whose scope is the HSM or the cryptography layer. "Not in scope" follows from that definition. "Varies by product" means the category does not settle it; check the tool you are considering.
        </lf-note>
      </section>

      <section lfSection id="when" heading="Which one fits">
        <ul class="lf-ul lf-ul--def">
          <li><strong>You only need the HSM or a calculation.</strong> A single-layer tool covers it. So do the HSM simulator and the browser tools here.</li>
          <li><strong>You need to see a message travel.</strong> A card response becoming DE 55, a PIN block being translated on its way to the issuer, a 0210 coming back: that needs the layers connected. <a routerLink="/end-to-end">The end-to-end walkthrough</a> follows one transaction through all four.</li>
        </ul>
        <div class="ref-actions">
          <a class="btn btn--primary" routerLink="/end-to-end">See one transaction, end to end<ui-icon name="arrow-right" [size]="16" /></a>
          <a class="btn btn--secondary" routerLink="/simulator">All simulators</a>
          <a class="btn btn--secondary" routerLink="/download">Download</a>
        </div>
      </section>
    </lf-body>
  `,
})
export class ComparePage {
  protected readonly crumbs = [{ label: 'Home', link: '/' }, { label: 'Compare' }];
  protected readonly badge: LfBadge = { tone: 'neutral', label: 'Facts only' };
  protected readonly meta = [['Layers covered', 'Card, POS, host, HSM'], ['Licence', 'GNU AGPL v3'], ['Price', 'Free']] as const;
  protected readonly toc: LfTocEntry[] = [{ id: 'table', label: 'Capability table' }, { id: 'when', label: 'Which one fits' }];

  protected readonly rows: Row[] = [
    { capability: 'HSM simulator', single: 'Yes: this is the layer they cover.', studio: 'Yes: a Thales payShield 10K host-command simulator over TCP.', link: '/simulator/hsm', linkLabel: 'HSM simulator' },
    { capability: 'ISO 8583 host simulator', single: 'Not in scope.', studio: 'Yes: acquirer or issuer host in server, client or proxy mode.', link: '/simulator/host', linkLabel: 'Host simulator' },
    { capability: 'POS simulator', single: 'Not in scope.', studio: 'Yes: an Android POS terminal simulator (beta).', link: '/simulator/pos', linkLabel: 'POS simulator' },
    { capability: 'Card (APDU) simulator', single: 'Not in scope.', studio: 'Yes: an EMV card that answers APDUs (beta).', link: '/simulator/apdu', linkLabel: 'APDU simulator' },
    { capability: 'Browser tools', single: 'Varies by product.', studio: `Yes: ${TOOLS_APP_TOOLS.length} calculators that run in the browser; inputs stay on the page.`, link: '/tools/app', linkLabel: 'Tools in the browser' },
    { capability: 'Desktop app', single: 'Varies by product.', studio: 'Yes: installers for Windows and macOS; builds from source on Linux.', link: '/download', linkLabel: 'Download' },
    { capability: 'Open source', single: 'Varies by product.', studio: 'Yes: GNU AGPL v3, one public repository.', link: '/about', linkLabel: 'About' },
    { capability: 'Price', single: 'Varies by product.', studio: 'Free. A Pro edition is in early access.', link: '/pro', linkLabel: 'Pro' },
  ];
}
