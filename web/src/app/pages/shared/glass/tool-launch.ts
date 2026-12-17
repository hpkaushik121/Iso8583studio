import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiIcon } from '../../../ui';

/**
 * The links that take a reader from a tool reference page into the same tool
 * running in the browser (/tools/app). Three pieces, shared by the glass tool
 * guides (tool-guide.ts) and the screenshot references (DUKPT, MAC, Card
 * Validation).
 *
 * Every link into the browser app carries .hub-app-link, data-tool and
 * data-surface: core/analytics.ts reports the click as tool_launch_click with
 * app_tool and link_surface read from those attributes. The surfaces are
 * `top_strip` (the line under the hero), `hub_tile` (a tool tile) and
 * `section_cta` (the buttons closing a tool's section).
 *
 * Plain hrefs, not routerLink: /tools/app boots a WebAssembly frame, and a
 * full navigation gives it a clean document to start in.
 *
 * Styles: styles/bundles/guide.css (.tl-*).
 */

/** A browser tool named on a reference page. `app` is its slug under /tools/app/. */
export interface ToolAppLink {
  app: string;
  name: string;
}

/**
 * ToolStrip — the line under a tool guide's hero: the tools run in the browser,
 * with a link to this category in the browser app.
 *
 *   <app-tool-strip gdHeroFoot class="gd-hero-foot ds-fade" [style.--d]="1400" category="emv-tools" />
 *
 * Input: category — the category slug the browser app routes on (#c/<slug>;
 * the same slugs as TOOLS_APP_CATEGORIES and the Kotlin ToolCategory).
 */
@Component({
  selector: 'app-tool-strip',
  imports: [UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'tl-strip' },
  template: `
    <ui-icon name="browser" [size]="16" />
    <span>These tools run free in your browser. Nothing leaves the page.</span>
    <a class="tl-strip-go hub-app-link" href="/tools/app#c/{{ category() }}" data-surface="top_strip">Open them in the browser<ui-icon name="arrow-right" [size]="13" /></a>
  `,
})
export class ToolStrip {
  readonly category = input.required<string>();
}

/**
 * ToolRun — the two buttons that close a tool's section: the tool in the
 * browser (primary) and the desktop download (secondary). Without `app` — a
 * tool that only runs on the desktop — the download is the only button.
 *
 *   <app-tool-run [app]="'cmac'" />
 */
@Component({
  selector: 'app-tool-run',
  imports: [RouterLink, UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'tl-run' },
  template: `
    @if (app(); as slug) {
      <a class="btn btn--primary hub-app-link" href="/tools/app/{{ slug }}" [attr.data-tool]="slug" data-surface="section_cta">Run in browser, no install<ui-icon name="arrow-up-right" [size]="16" /></a>
      <a class="btn btn--secondary" routerLink="/download">Download desktop<ui-icon name="download-simple" [size]="16" /></a>
    } @else {
      <a class="btn btn--primary" routerLink="/download">Download desktop<ui-icon name="download-simple" [size]="16" /></a>
    }
  `,
})
export class ToolRun {
  /** Slug of the tool in the browser app; null when it runs on the desktop only. */
  readonly app = input<string | null | undefined>(null);
}

/**
 * ToolLinks — a row of tiles, one per browser tool of a category, for the
 * reference pages that have no drawn hub. The whole tile is the link.
 *
 *   <app-tool-links [tools]="[{ app: 'hmac', name: 'HMAC' }]" />
 */
@Component({
  selector: 'app-tool-links',
  imports: [UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'tl-links' },
  template: `
    @for (tool of tools(); track tool.app) {
      <a class="tl-link hub-app-link" href="/tools/app/{{ tool.app }}" [attr.data-tool]="tool.app" data-surface="hub_tile">
        <span class="tl-link-name">{{ tool.name }}</span>
        <span class="tl-link-go">Open in browser<ui-icon name="arrow-up-right" [size]="13" /></span>
      </a>
    }
  `,
})
export class ToolLinks {
  readonly tools = input.required<readonly ToolAppLink[]>();
}
