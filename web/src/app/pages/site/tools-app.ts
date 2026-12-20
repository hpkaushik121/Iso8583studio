import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, PLATFORM_ID,
  afterNextRender, computed, inject, signal, viewChild,
} from '@angular/core';
import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { SitePage } from './site-page';
import {
  TOOLS_APP_CATEGORIES, TOOLS_APP_TOOLS, ToolsAppTool, relatedTools, toolNoun, toolsAppCategory, toolsAppPath,
  toolsAppHeading, toolsAppSeo, toolsAppTool,
} from './tools-app.data';
import { TOOLS_APP_VARIANTS, ToolsAppVariant, toolsAppVariant, toolsAppVariantPath, toolsAppVariantSeo, toolsAppVariantShare } from './tools-app.variants';
import { UiAccordion, UiIcon, UiIconButton } from '../../ui';
import { AnalyticsService } from '../../core/analytics';
import { TOOL_GUIDES } from '../../content/tool-guides';

/** Messages the embedded Kotlin/Wasm app posts to this page (same origin only). */
interface ToolMessage {
  source?: string;
  type?: string;
  tool?: string;
  tools?: number;
  reason?: string;
  [key: string]: unknown;
}

/** A GA4 event name the app may ask this page to report; anything else is dropped. */
const EVENT_TYPES = new Set(['calculation_run', 'tool_open', 'tool_close', 'app_ready', 'app_error', 'example_load', 'share_link_copy']);
/**
 * The share payload of a page hash `#/<tool>?s=<base64url>` (a tool's inputs, read only by the
 * app in the frame and never sent anywhere), or '' when the hash carries none.
 */
const sharePayload = (hash: string): string => /\?s=([A-Za-z0-9_-]+)$/.exec(hash)?.[1] ?? '';
/** The route part of a page hash: a tool id or `c/<category>`, without the leading `#/` or a share payload. */
const hashRoute = (hash: string): string => hash.replace(/^#\/?/, '').split('?')[0];
const HEADER_KEY = 'ta-header';

/**
 * /tools/app — the calculators, running in the browser.
 *
 * The Kotlin/Wasm build of the desktop tool screens lives at /app/ (copied there by
 * `npm run build:app`) and is embedded in an iframe. By default it takes the whole viewport as
 * a fixed layer over the page, with its own slim bar (status, deep link, exit); leaving that
 * layer shows the page underneath: the nav, a header band (full, or compact at the user's
 * choice) with the engine status, a copyable deep link and a control back into the full
 * layer, the frame filling the rest of the first viewport, and the site footer. This is the
 * page's own layer, never the browser's full-screen mode. The hash of this page deep-links
 * into a tool (`/tools/app#des-calculator`); the frame reports back every route change so the
 * address bar stays shareable, and forwards its usage events so they land in the site's GA4
 * stream under the site's consent rules.
 */
@Component({
  selector: 'page-tools-app',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NgTemplateOutlet, UiAccordion, UiIcon, UiIconButton],
  hostDirectives: [SitePage],
  host: { class: 'static-page page-tools-app' },
  template: `
    <div #band class="ta-band">
      @if (compact()) {
        <div class="ta-compact">
          <div class="ta-compact-text">
            <span class="ta-eyebrow">Tools · in the browser</span>
            <span class="ta-compact-sub">{{ heading() }}</span>
          </div>
          <ng-container *ngTemplateOutlet="controls" />
        </div>
      } @else {
        <header class="ta-head">
          <div class="ta-head-text">
            <p class="ta-eyebrow">Tools · in the browser</p>
            <!-- On a tool's own page the H1 names that tool; the hub keeps the generic heading. -->
            <h1 class="ta-title">{{ heading() }}</h1>
            <p class="ta-local"><ui-icon name="shield-check" [size]="14" />100% client-side, no data leaves your browser</p>
            @if (variant(); as v) {
              <p class="ta-lede">{{ v.intro }}</p>
            } @else {
              <p class="ta-lede">
                The same DES/3DES, DUKPT, TR-31, key-component, PIN-block and EMV tools as the desktop
                app, compiled to WebAssembly from the same Kotlin code. Keys and card data stay on this page:
                nothing you type is sent anywhere.
              </p>
            }
          </div>
          <div class="ta-head-side">
            <ng-container *ngTemplateOutlet="controls" />
            <span class="ta-req">Needs WebAssembly GC: Chrome/Edge 119+, Firefox 120+, Safari 18.2+</span>
            <a class="ta-prefer" routerLink="/download">Prefer an app? Download ISO8583Studio</a>
          </div>
        </header>
      }
    </div>

    <ng-template #controls>
      <div class="ta-controls">
        @if (tool()) {
          <button type="button" class="ta-route" title="Copy link to this tool" (click)="copyLink()">
            <span class="ta-route-hash">#</span><span class="ta-route-id">{{ tool() }}</span>
            <ui-icon name="link-simple" [size]="13" />
          </button>
        }
        <span class="ta-status lit-capsule" [class.ta-status--off]="status() === 'unsupported'" [class.ta-status--wait]="status() === 'loading'">
          <span class="ta-dot" aria-hidden="true"></span>
          <span class="ta-status-text" role="status">{{ statusText() }}</span>
          <span class="ta-status-tag">WASM</span>
        </span>
        <ui-icon-button icon="arrows-out" label="Fill the window" [size]="30" (click)="enterFullscreen()" />
        @if (compact()) {
          <ui-icon-button icon="arrows-out-simple" label="Show header" [size]="30" (click)="setCompact(false)" />
        } @else {
          <ui-icon-button icon="arrows-in-simple" label="Hide header" [size]="30" (click)="setCompact(true)" />
        }
      </div>
    </ng-template>

    <section class="ta-frame-wrap" aria-label="ISO8583Studio tools"
             [class.ta-frame-wrap--overlay]="overlay()" [class.ta-frame-wrap--ready]="ready()"
             [style.--ta-band.px]="bandHeight()">
      @if (unsupported()) {
        <div class="ta-notice" role="alert">
          <ui-icon name="warning-circle" [size]="22" />
          <div>
            <strong>This browser cannot run the in-browser tools yet.</strong>
            Update to Chrome/Edge 119+, Firefox 120+ or Safari 18.2+, or
            <a routerLink="/download">download the desktop app</a>.
          </div>
        </div>
      }
      @if (full()) {
        <div class="ta-fsbar" [class.ta-fsbar--min]="barMin()">
          <span class="ta-fsdots">
            <button type="button" class="ta-dot ta-dot--close" [title]="route() ? 'Back to all tools' : 'Show the page'" [attr.aria-label]="route() ? 'Back to all tools' : 'Show the page'" (click)="closeLight()"></button>
            <button type="button" class="ta-dot ta-dot--min" [title]="barMin() ? 'Expand the bar' : 'Collapse the bar'" [attr.aria-label]="barMin() ? 'Expand the bar' : 'Collapse the bar'" (click)="barMin.set(!barMin())"></button>
            <button type="button" class="ta-dot ta-dot--zoom" [title]="nativeFull() ? 'Exit full screen' : 'Full screen'" [attr.aria-label]="nativeFull() ? 'Exit full screen' : 'Full screen'" (click)="toggleNativeFullscreen()"></button>
          </span>
          <span class="ta-fstitle">ISO8583Studio tools</span>
          <span class="ta-fsgrow"></span>
          @if (tool()) {
            <button type="button" class="ta-route" title="Copy link to this tool" (click)="copyLink()">
              <span class="ta-route-hash">#</span><span class="ta-route-id">{{ tool() }}</span>
              <ui-icon name="link-simple" [size]="13" />
            </button>
          }
          <span class="ta-status lit-capsule" [class.ta-status--off]="status() === 'unsupported'" [class.ta-status--wait]="status() === 'loading'">
            <span class="ta-dot" aria-hidden="true"></span>
            <span class="ta-status-text">{{ statusText() }}</span>
            <span class="ta-status-tag">WASM</span>
          </span>
          <button type="button" class="btn btn--secondary btn--sm" (click)="exitFullscreen()">
            <ui-icon name="arrows-in" [size]="14" /> Show the page
          </button>
        </div>
      }
      <iframe #frame class="ta-frame" [src]="frameSrc" title="ISO8583Studio tools"
              loading="eager" allow="clipboard-write"></iframe>
    </section>

    <!-- Crawlable copy. The app itself is a canvas, so this is what search engines and screen
         readers get: the open tool's words, then every tool with its own page. -->
    @if (pageTool(); as t) {
      <section class="ta-about">
        <div class="ta-about-in">
          <p class="ta-eyebrow">{{ pageCategory()!.label }}</p>
          @if (variant(); as v) {
            <h2 class="ta-about-title">{{ v.aboutTitle }}</h2>
            @for (p of v.about; track $index) { <p class="ta-about-blurb">{{ p }}</p> }
            <p class="ta-about-links">
              @for (o of variants(); track o.slug) {
                <a [routerLink]="variantPath(o)">{{ o.h1.split(' PIN Block')[0] }}</a><span aria-hidden="true">·</span>
              }
              <a [routerLink]="toolPath(t.id)">All PIN block formats</a>
            </p>
          }
          <h2 class="ta-about-title">{{ aboutHeading() }}</h2>
          <p class="ta-about-blurb">{{ t.blurb }} Free {{ noun() }} in your browser: nothing you enter leaves the page.</p>
          <p class="ta-about-known">Also searched for as</p>
          <ul class="ta-keywords">
            @for (k of t.keywords; track k) { <li>{{ k }}</li> }
          </ul>

          <h2 id="how-to" class="ta-about-title">How to use the {{ t.label }}</h2>
          <ol class="ta-steps">
            @for (s of t.steps; track $index) { <li>{{ s }}</li> }
          </ol>

          <h2 class="ta-about-title">Frequently asked questions</h2>
          <ui-accordion class="ta-faq" [items]="t.faq" [defaultOpen]="-1" />

          @if (related().length) {
            <h2 class="ta-about-title">Related tools</h2>
            <ul class="ta-siblings">
              @for (r of related(); track r.id) {
                <li><a class="hub-app-link" [routerLink]="toolPath(r.id)" [attr.data-tool]="r.id">{{ r.label }}</a><span>{{ r.desc }}</span></li>
              }
            </ul>
          }

          @if (guides().length) {
            <h2 class="ta-about-title">Guides</h2>
            <ul class="ta-siblings ta-guides">
              @for (g of guides(); track g.path) {
                <li><a class="ta-guide" [routerLink]="g.path">{{ g.title }}</a></li>
              }
            </ul>
          }

          <p class="ta-about-links">
            <a [routerLink]="pageCategory()!.docs">{{ pageCategory()!.label }} documentation</a>
            <span aria-hidden="true">·</span>
            <a routerLink="/tools/app">All tools in the browser</a>
            <span aria-hidden="true">·</span>
            <a routerLink="/download">Download the desktop app</a>
            <span aria-hidden="true">·</span>
            <a routerLink="/labs">Practice labs</a>
          </p>
          @if (siblings().length) {
            <h3 class="ta-about-sub">More {{ pageCategory()!.label }}</h3>
            <ul class="ta-siblings">
              @for (s of siblings(); track s.id) {
                <li><a class="hub-app-link" [routerLink]="toolPath(s.id)" [attr.data-tool]="s.id">{{ s.label }}</a><span>{{ s.desc }}</span></li>
              }
            </ul>
          }
        </div>
      </section>
    }
    <section class="ta-dir" aria-labelledby="ta-dir-title">
      <div class="ta-about-in">
        <h2 id="ta-dir-title" class="ta-about-title">{{ tools.length }} free online EMV, ISO8583 & payment cryptography tools</h2>
        <p class="ta-about-blurb">Every calculator below is the desktop app's own Kotlin code compiled to WebAssembly. Each has its own page; open one and the app starts on it.</p>
        @for (c of categories; track c.id) {
          <div class="ta-dir-cat">
            <h3 class="ta-about-sub"><a [routerLink]="c.docs">{{ c.label }}</a></h3>
            <ul class="ta-siblings">
              @for (t of toolsIn(c.id); track t.id) {
                <li><a class="hub-app-link" [routerLink]="toolPath(t.id)" [attr.data-tool]="t.id">{{ t.label }}</a><span>{{ t.keywords[0] }} · {{ t.desc }}</span></li>
              }
            </ul>
          </div>
        }
      </div>
    </section>

    @if (toast()) {
      <div class="ta-toast" role="status">
        <ui-icon name="check-circle" [size]="18" />
        <div><b>Link copied</b><span>{{ toast() }}</span></div>
      </div>
    }
  `,
  styles: `
    :host { display: block; --bar-h: var(--nav-h, 72px); }
    .ta-band { padding-top: var(--bar-h); }
    .ta-eyebrow { font-family: var(--mono); font-size: var(--fs-xs); letter-spacing: 0.12em; text-transform: uppercase; color: var(--blue-hi); white-space: nowrap; }
    p.ta-eyebrow { margin: 0 0 5px; }

    /* Full band. */
    .ta-head {
      display: flex; align-items: flex-end; justify-content: space-between; gap: 24px;
      width: 100%; max-width: var(--nav-max, 1300px); margin: 0 auto; box-sizing: border-box;
      padding: 18px var(--gutter, 1rem) 14px;
    }
    .ta-head-text { min-width: 0; }
    .ta-title { margin: 0; font-size: clamp(19px, 1.6vw, 24px); font-weight: 500; letter-spacing: var(--ls-snug); line-height: 1.2; text-wrap: balance; }
    .ta-lede {
      margin: 6px 0 0; max-width: 78ch; font-size: var(--fs-sm); line-height: 1.5; color: var(--muted);
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    }
    .ta-head-side { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 7px; text-align: right; max-width: 100%; }
    .ta-req { font-family: var(--mono); font-size: var(--fs-xs); letter-spacing: 0.04em; color: var(--faint); }
    .ta-prefer { font-family: var(--mono); font-size: var(--fs-xs); letter-spacing: 0.04em; color: var(--blue-hi); text-decoration: none; }
    .ta-prefer:hover { color: var(--teal-hi); text-decoration: underline; text-underline-offset: 3px; }

    /* Compact band. */
    .ta-compact {
      display: flex; align-items: center; justify-content: space-between; gap: 16px;
      width: 100%; max-width: var(--nav-max, 1300px); margin: 0 auto; box-sizing: border-box;
      padding: 6px var(--gutter, 1rem) 8px;
    }
    .ta-compact-text { display: flex; align-items: center; gap: 12px; min-width: 0; overflow: hidden; }
    .ta-compact-text .ta-eyebrow { overflow: hidden; text-overflow: ellipsis; }
    .ta-compact-sub { font-size: var(--fs-sm); color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    /* Controls: link chip, status capsule, full screen, header toggle. */
    .ta-controls { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 0 1 auto; }
    .ta-controls > * { flex: none; }
    .ta-controls > .ta-status, .ta-controls > .ta-route { flex: 0 1 auto; min-width: 0; }
    .ta-route {
      display: inline-flex; align-items: center; gap: 7px; height: 30px; min-width: 0; padding: 0 10px 0 11px; margin: 0;
      border: 0; border-radius: var(--r-pill); background: transparent; box-shadow: inset 0 0 0 1px var(--line2); cursor: pointer;
      font: inherit; font-family: var(--mono); font-size: var(--fs-xs); letter-spacing: 0.02em; color: var(--muted);
      transition: color var(--dur) var(--ease), background var(--dur) var(--ease);
    }
    .ta-route:hover { background: var(--neutral-wash); color: var(--text); }
    .ta-route-hash { color: var(--faint); }
    .ta-route-id { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 22ch; }
    .ta-route ui-icon { color: var(--blue-hi); }
    .ta-status { gap: 8px; padding: 6px 12px 6px 10px; font-size: var(--fs-caption); color: var(--text); white-space: nowrap; min-width: 0; --dot: var(--teal-hi); }
    .ta-status--wait { --dot: var(--amber-hi); }
    .ta-status--off { --dot: var(--red-hi); }
    .ta-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--dot); box-shadow: 0 0 10px var(--dot); flex: none; }
    .ta-status--wait .ta-dot { animation: ta-pulse 1.2s ease-in-out infinite; }
    .ta-status-text { overflow: hidden; text-overflow: ellipsis; }
    .ta-status-tag { font-family: var(--mono); font-size: var(--fs-2xs); letter-spacing: 0.1em; color: var(--faint); }

    /* The frame takes the rest of the first viewport, but never less than the hub needs. */
    .ta-frame-wrap {
      position: relative; display: flex; flex-direction: column; background: var(--canvas); border-top: 1px solid var(--line2);
      height: max(660px, calc(100dvh - var(--bar-h) - var(--ta-band, 120px)));
    }
    .ta-frame { display: block; flex: 1 1 auto; min-height: 0; width: 100%; border: 0; background: var(--canvas); }
    /* The full layer: the frame and its bar over everything, the whole viewport. */
    .ta-frame-wrap--overlay { position: fixed; inset: 0; z-index: calc(var(--z-nav) + 1); height: 100dvh; width: 100%; border-top: 0; }
    .ta-fsbar { flex: none; height: 46px; display: flex; align-items: center; gap: 10px; padding: 0 10px 0 14px; background: var(--bg-deep); border-bottom: 1px solid var(--line2); }
    /* The window lights: close (show the page), minimise (collapse the bar), zoom (true full screen). */
    .ta-fsdots { display: inline-flex; gap: 3px; flex: none; margin-left: -4px; }
    .ta-dot {
      position: relative; width: 16px; height: 16px; padding: 0; margin: 0; border: 0; background: none; cursor: pointer; border-radius: 50%;
    }
    .ta-dot::before {
      content: ''; position: absolute; inset: 4px; border-radius: 50%; background: #3c4256;
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .25);
      transition: background var(--dur) var(--ease), transform var(--dur) var(--ease);
    }
    .ta-fsdots:hover .ta-dot--close::before, .ta-dot--close:focus-visible::before { background: #ff5f57; }
    .ta-fsdots:hover .ta-dot--min::before, .ta-dot--min:focus-visible::before { background: #febc2e; }
    .ta-fsdots:hover .ta-dot--zoom::before, .ta-dot--zoom:focus-visible::before { background: #28c840; }
    .ta-dot:hover::before { transform: scale(1.18); }
    .ta-dot:focus-visible { outline: 2px solid var(--blue-hi); outline-offset: 1px; }
    .ta-fsbar--min { height: 18px; padding: 0 10px 0 14px; }
    .ta-fsbar--min > :not(.ta-fsdots) { display: none; }
    .ta-fstitle { font-size: var(--fs-sm); font-weight: 500; letter-spacing: var(--ls-snug); white-space: nowrap; }
    .ta-fsgrow { flex: 1; }
    .ta-notice { flex: none; display: flex; gap: 12px; align-items: flex-start; margin: 12px var(--gutter, 1rem) 0; padding: 14px 16px; border-radius: var(--r-lg); border: 1px solid var(--amber-line); background: var(--amber-wash); color: var(--amber-hi); font-size: var(--fs-sm); line-height: 1.55; }
    .ta-notice ui-icon { flex: none; }
    .ta-notice strong { font-weight: 500; }
    .ta-notice a { color: var(--amber-hi); text-decoration: underline; text-underline-offset: 3px; }

    /* The crawlable copy under the frame: how-to steps and the FAQ. */
    .ta-steps { margin: 0 0 var(--sp-6, 24px); padding-left: 1.4em; max-width: 78ch; font-size: var(--fs-sm); line-height: 1.6; color: var(--muted); }
    .ta-steps li { margin: 0 0 6px; }
    .ta-steps li::marker { color: var(--blue-hi); font-family: var(--mono); }
    .ta-faq { display: block; max-width: 78ch; margin: 0 0 var(--sp-6, 24px); }

    .ta-toast {
      position: fixed; right: 20px; bottom: 20px; z-index: var(--z-toast); display: flex; gap: 10px; align-items: flex-start; max-width: min(420px, calc(100vw - 40px));
      padding: 12px 14px; border-radius: var(--r-lg); border: 1px solid var(--line); background: var(--surface); color: var(--text); box-shadow: 0 16px 40px rgba(0, 0, 0, .4);
      animation: ds-fade-in .22s var(--ease-out) both;
    }
    .ta-toast ui-icon { color: var(--teal-hi); flex: none; margin-top: 1px; }
    .ta-toast b { display: block; font-weight: 500; font-size: var(--fs-sm); }
    .ta-toast span { display: block; font-family: var(--mono); font-size: var(--fs-xs); color: var(--muted); overflow-wrap: anywhere; }

    @keyframes ta-pulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(.92); opacity: .7; } }
    @keyframes ds-fade-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }

    @media (max-width: 860px) { :host { --bar-h: var(--nav-h, 64px); } }
    @media (max-width: 760px) {
      .ta-head { flex-direction: column; align-items: flex-start; gap: 10px; padding: 12px var(--gutter, 1rem) 12px; }
      .ta-lede, .ta-req, .ta-compact-sub { display: none; }
      .ta-head-side { flex-direction: row; align-items: center; flex-wrap: wrap; gap: 12px; text-align: left; }
      .ta-frame-wrap { height: max(560px, calc(100dvh - var(--bar-h) - var(--ta-band, 80px))); }
    }
    @media (max-width: 560px) {
      .ta-route, .ta-status-tag { display: none; }
    }
    @media (max-width: 480px) {
      .ta-prefer, .ta-fstitle { display: none; }
    }
    @media (prefers-reduced-motion: reduce) { .ta-status--wait .ta-dot, .ta-toast { animation: none; } }
  `,
})
export class ToolsAppPage {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly analytics = inject(AnalyticsService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly frame = viewChild.required<ElementRef<HTMLIFrameElement>>('frame');
  private readonly band = viewChild.required<ElementRef<HTMLElement>>('band');

  protected readonly ready = signal(false);
  protected readonly unsupported = signal(false);
  protected readonly toolCount = signal(0);
  protected readonly compact = signal(false);
  protected readonly route = signal('');
  protected readonly bandHeight = signal(120);
  protected readonly toast = signal<string | null>(null);
  /** The full layer: on by default, off while the visitor looks at the page around the frame. */
  protected readonly overlay = signal(true);
  /** The layer's bar collapsed to a strip with just the window lights. */
  protected readonly barMin = signal(false);
  /** The browser's own full screen, only ever entered from the green light. */
  protected readonly nativeFull = signal(false);
  protected readonly full = computed(() => this.overlay());
  /** The open tool's id, for the deep-link chip; empty on the hub and on a category view. */
  protected readonly tool = computed(() => { const r = this.route(); return r && !r.startsWith('c/') ? r : ''; });
  protected readonly tools = TOOLS_APP_TOOLS;
  protected readonly categories = TOOLS_APP_CATEGORIES;
  /** The open tool's entry in the catalog, for the crawlable copy. */
  protected readonly pageTool = computed(() => toolsAppTool(this.tool()));
  protected readonly pageCategory = computed(() => { const t = this.pageTool(); return t ? toolsAppCategory(t.category) : undefined; });
  protected readonly siblings = computed(() => { const t = this.pageTool(); return t ? TOOLS_APP_TOOLS.filter((o) => o.category === t.category && o.id !== t.id) : []; });
  /** Tools from other categories that share vocabulary with the open one. */
  protected readonly related = computed(() => { const t = this.pageTool(); return t ? relatedTools(t) : []; });
  /** Blog posts that walk through the open tool (their `tools:` front matter), at most four. */
  protected readonly guides = computed(() => { const t = this.pageTool(); return t ? (TOOL_GUIDES[t.id] ?? []).slice(0, 4) : []; });
  /** What the open tool is called in a sentence ("3DES calculator"), as the description says it. */
  protected readonly noun = computed(() => { const t = this.pageTool(); return t ? toolNoun(t) : ''; });
  /** The H1: the tool on its own page, the generic line on the hub. */
  protected readonly heading = computed(() => { const t = this.pageTool(); return this.variant()?.h1 ?? (t ? toolsAppHeading(t) : 'Payment cryptography calculators, no install'); });
  /** The mode page this is (/tools/app/<tool>/<slug>), while its tool is the one open. */
  protected readonly variant = signal<ToolsAppVariant | undefined>(undefined);
  /** The other mode pages of the open tool, for the links under a mode page's copy. */
  protected readonly variants = computed(() => { const v = this.variant(); return v ? TOOLS_APP_VARIANTS.filter((o) => o.tool === v.tool && o.slug !== v.slug) : []; });
  protected variantPath(v: ToolsAppVariant): string { return toolsAppVariantPath(v); }
  /** Heading of the tool's general copy: "ARQC calculator: what it does". */
  protected readonly aboutHeading = computed(() => { const n = this.noun(); return n ? `${n.charAt(0).toUpperCase()}${n.slice(1)}: what it does` : ''; });
  protected toolPath(id: string): string { return toolsAppPath(id); }
  protected toolsIn(category: string): ToolsAppTool[] { return TOOLS_APP_TOOLS.filter((t) => t.category === category); }
  protected readonly status = computed<'ready' | 'loading' | 'unsupported'>(() => this.unsupported() ? 'unsupported' : this.ready() ? 'ready' : 'loading');
  protected readonly statusText = computed(() => {
    switch (this.status()) {
      case 'ready': return `Engine ready · ${this.toolCount()} tools`;
      case 'loading': return 'Downloading the calculator engine';
      default: return 'WebAssembly GC unavailable';
    }
  });
  /** Deep link: /tools/app#des-calculator -> /app/#/des-calculator, decided before the frame loads. */
  protected readonly frameSrc: SafeResourceUrl;
  /** Set once the app is up and has been told the page's hash; route reports before that are stale. */
  private synced = false;
  /** Set once the page is going away, so a tool_close goes out even if the tab still reads as visible. */
  private leaving = false;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    const browser = isPlatformBrowser(this.platformId);
    // The page's own path names the tool (/tools/app/<id>); a hash (#<id>, #c/<slug>) is the older link form.
    const url = inject(Router).url;
    const fromPath = /^\/tools\/app\/([a-z0-9-]+)/.exec(url)?.[1] ?? '';
    const variant = toolsAppVariant(url);
    this.variant.set(variant);
    const initial = fromPath || (browser ? hashRoute(location.hash) : '');
    // A share link (#/<tool>?s=...) hands its payload to the frame when it names the tool being opened.
    // A mode page (/tools/app/pin-block-calculator/iso-0) opens the tool with its own preset unless a share link says otherwise.
    const share = (browser && initial && hashRoute(location.hash) === initial ? sharePayload(location.hash) : '') || (variant ? toolsAppVariantShare(variant) : '');
    this.route.set(initial);
    // Same-origin, fixed prefix and a slug that only ever reaches the hash: safe to trust.
    this.frameSrc = this.sanitizer.bypassSecurityTrustResourceUrl(initial ? `/app/#/${initial}${share ? `?s=${share}` : ''}` : '/app/');
    if (browser) {
      try { this.compact.set(localStorage.getItem(HEADER_KEY) === 'compact'); } catch { /* storage blocked */ }
    }
    afterNextRender(() => this.wire());
  }

  protected setCompact(on: boolean): void {
    this.compact.set(on);
    try { localStorage.setItem(HEADER_KEY, on ? 'compact' : 'full'); } catch { /* storage blocked */ }
  }

  protected copyLink(): void {
    const v = this.variant();
    const url = `${location.origin}${v && v.tool === this.tool() ? toolsAppVariantPath(v) : toolsAppPath(this.tool())}`;
    const done = () => {
      this.toast.set(url);
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => this.toast.set(null), 3200);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done); else done();
  }

  /** The frame as a layer over the whole viewport: the page's own layer, never the browser's full-screen mode. */
  protected enterFullscreen(): void { this.setOverlay(true); }

  protected exitFullscreen(): void { this.setOverlay(false); }

  /** The red light closes what is open: a tool or category goes back to the app's home, the home shows the page. */
  protected closeLight(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (this.route()) {
      history.pushState(history.state, '', `/tools/app${location.search}`);
      this.route.set('');
      this.frame().nativeElement.contentWindow?.postMessage({ source: 'iso8583-site', type: 'navigate', tool: '' }, location.origin);
      return;
    }
    this.exitFullscreen();
  }

  /** The green light: the browser's real full screen, in and out. Escape leaves it like any full screen. */
  protected toggleNativeFullscreen(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => { /* already left */ }); return; }
    document.documentElement.requestFullscreen?.().catch(() => { /* not allowed here; the layer already fills the window */ });
  }

  private setOverlay(on: boolean): void {
    this.overlay.set(on);
    if (isPlatformBrowser(this.platformId)) {
      document.body.style.overflow = on ? 'hidden' : '';
      this.frame().nativeElement.contentWindow?.postMessage({ source: 'iso8583-site', type: 'fullscreen', on }, location.origin);
    }
  }

  private wire(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const frame = this.frame().nativeElement;
    const tell = (msg: Record<string, unknown>) =>
      frame.contentWindow?.postMessage({ source: 'iso8583-site', ...msg }, location.origin);
    const pushHash = () => {
      const tool = /^\/tools\/app\/([a-z0-9-]+)/.exec(location.pathname)?.[1] ?? hashRoute(location.hash);
      this.route.set(tool);
      // The share payload rides along only when the hash names this tool; without one the app keeps what it has.
      tell({ type: 'navigate', tool, share: tool && hashRoute(location.hash) === tool ? sharePayload(location.hash) : '' });
    };
    // The address bar follows the app: a tool gets its own path, a category the hash, home neither.
    const reflect = (tool: string) => {
      // A share link's fragment stays in the address bar for as long as its own tool is the one open.
      const kept = tool && !tool.startsWith('c/') && hashRoute(location.hash) === tool && sharePayload(location.hash) ? location.hash : '';
      // A mode page keeps its own path and title for as long as its tool is the one open.
      const variant = this.variant()?.tool === tool ? this.variant() : undefined;
      if (!variant) this.variant.set(undefined);
      const target = (variant ? toolsAppVariantPath(variant) : tool && !tool.startsWith('c/') ? toolsAppPath(tool) : `/tools/app${tool ? `#${tool}` : ''}`) + kept;
      if (`${location.pathname}${location.hash}` !== target) history.replaceState(history.state, '', `${target.split('#')[0]}${location.search}${target.includes('#') ? `#${target.split('#')[1]}` : ''}`);
      const entry = toolsAppTool(tool);
      document.title = variant ? toolsAppVariantSeo(variant).title : entry ? toolsAppSeo(entry).title : 'Payment Crypto Calculators in Your Browser - ISO8583Studio';
    };

    const onMessage = (ev: MessageEvent<ToolMessage>) => {
      if (ev.origin !== location.origin || ev.source !== frame.contentWindow) return;
      const msg = ev.data;
      if (!msg || msg.source !== 'iso8583-tools' || typeof msg.type !== 'string') return;

      switch (msg.type) {
        case 'route': {
          if (!this.synced) return;
          const tool = typeof msg.tool === 'string' ? msg.tool : '';
          reflect(tool);
          this.route.set(tool);
          this.analytics.toolRouteChanged(tool || 'home');
          return;
        }
        case 'unsupported':
          this.unsupported.set(true);
          this.analytics.reportToolEvent('app_error', { reason: 'wasm_gc' });
          return;
        case 'app_ready':
          this.ready.set(true);
          if (typeof msg.tools === 'number') this.toolCount.set(msg.tools);
          // The app started from whatever hash its frame had; make sure it matches the page.
          pushHash();
          tell({ type: 'fullscreen', on: this.full() });
          this.synced = true;
          break;
      }
      if (EVENT_TYPES.has(msg.type)) {
        const { source: _s, type: _t, ...params } = msg;
        this.analytics.reportToolEvent(msg.type, params);
      }
    };
    window.addEventListener('message', onMessage);

    // Time in a tool. The frame keeps the open tool's visit in window.__iso8583Activity (active
    // seconds, runs, and whether it was reported); when the tab is hidden or the page goes away
    // nothing posted from the frame would arrive in time, so this page reads the record itself
    // (same origin) and sends tool_close as a beacon. `sent` is shared with the frame, so the
    // visit is reported once whichever side gets there first. Input on this page (scrolling the
    // docs under the frame) keeps the clock running too.
    type Activity = { tool: string; opened: number; active: number; runs: number; sent: boolean; last: number };
    const activity = (): Activity | undefined => {
      try { return (frame.contentWindow as unknown as { __iso8583Activity?: Activity } | null)?.__iso8583Activity; } catch { return undefined; }
    };
    const onExit = () => {
      if (document.visibilityState === 'visible' && !this.leaving) return;
      const a = activity();
      if (!a || a.sent || !a.tool) return;
      a.sent = true;
      this.analytics.reportToolEvent('tool_close', {
        tool_id: a.tool, duration_seconds: Math.round((Date.now() - a.opened) / 1000),
        active_seconds: a.active, runs: a.runs, exit: 'page_hide', transport_type: 'beacon',
      });
    };
    const onPageHide = () => { this.leaving = true; onExit(); };
    const onInput = () => { const a = activity(); if (a) a.last = Date.now(); };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onExit);
    for (const t of ['scroll', 'pointerdown', 'keydown'] as const) window.addEventListener(t, onInput, { passive: true });

    // Browser back/forward on this page, and any in-page hash change (a site link to a tool
    // while this page is already open): push the new hash down into the frame.
    const onPop = () => pushHash();
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);

    // Escape leaves the full layer (the browser handles Escape for its own full screen first);
    // the page under the layer does not scroll while it is up.
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && this.overlay() && !document.fullscreenElement) this.setOverlay(false); };
    window.addEventListener('keydown', onKey);
    const onFs = () => this.nativeFull.set(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    document.body.style.overflow = this.overlay() ? 'hidden' : '';

    // The band's height sets the frame's: measure it, and again whenever it changes.
    const band = this.band().nativeElement;
    const fit = () => this.bandHeight.set(band.offsetHeight);
    fit();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(band); else window.addEventListener('resize', fit);

    this.destroyRef.onDestroy(() => {
      // Leaving /tools/app for another page of the site is a page exit too.
      this.leaving = true;
      onExit();
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onExit);
      for (const t of ['scroll', 'pointerdown', 'keydown'] as const) window.removeEventListener(t, onInput);
      window.removeEventListener('message', onMessage);
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFs);
      document.body.style.overflow = '';
      if (ro) ro.disconnect(); else window.removeEventListener('resize', fit);
      if (this.toastTimer) clearTimeout(this.toastTimer);
    });
  }
}
