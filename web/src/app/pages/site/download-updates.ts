import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { LeadForm } from '../shared/lead-form';

/** An installer link: the same file types core/analytics.ts reports as app_download. */
const INSTALLER = /\.(dmg|msi|exe|deb|rpm)(\?|#|$)/i;

/**
 * The optional release-notes sign-up on the download page.
 *
 * It stays hidden until a download has started — a click on one of the page's
 * installer links — and then asks for an email address, nothing else. The
 * download never waits on it: the click is only observed, never prevented,
 * and without script the block simply never appears.
 *
 * The first click on an installer link usually opens the Pro interstitial
 * (shell/pro-download-modal.ts), which cancels that click; the download
 * starts from the link inside the dialog. So a cancelled click is ignored
 * here: the block appears only for the click that really fetches the file.
 *
 * It is the shared lead form in its `updates` variant, so the sign-up posts,
 * returns and is counted exactly like an enquiry: `form_start` on the first
 * field focused and `generate_lead` once Web3Forms has accepted it, both with
 * the surface `download-updates` (cta_location / lead_surface).
 *
 * The form is in the document from the start, hidden, because the return from
 * Web3Forms (?enquiry=sent) lands on a fresh page load with no click to reveal
 * it: the form reads that return itself and `delivered` shows the thank-you.
 *
 * A <div>, not a <section>, and hidden blocks are never intersecting, so the
 * section funnel reports it (as "enquiry") only once it is on screen.
 *
 * Styles: styles/bundles/docs.css (.dx-updates).
 */
@Component({
  selector: 'app-download-updates',
  imports: [LeadForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'dx-updates-host', '(document:click)': 'onClick($event)' },
  template: `
    <div class="dx-updates" [hidden]="!shown()" aria-live="polite">
      <app-lead-form surface="download-updates" variant="updates" anchor="updates"
                     heading="Get release notes and new simulators"
                     lede="Your download has started. If you want to hear when a new release or simulator ships, leave an email address. The download works either way."
                     (delivered)="shown.set(true)" />
    </div>
  `,
})
export class DownloadUpdates {
  protected readonly shown = signal(false);

  protected onClick(event: Event): void {
    if (this.shown()) return;
    const link = (event.target as Element | null)?.closest?.('a[href]');
    if (!link || !INSTALLER.test(link.getAttribute('href') ?? '')) return;
    // Decide after every other click handler has run, so a click the Pro
    // interstitial cancelled is known to be cancelled.
    setTimeout(() => { if (!event.defaultPrevented) this.shown.set(true); });
  }
}
