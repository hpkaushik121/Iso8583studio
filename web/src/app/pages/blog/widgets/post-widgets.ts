import {
  ApplicationRef, ComponentRef, EnvironmentInjector, InjectionToken, Injector, Type, createComponent, inject,
} from '@angular/core';

/**
 * Interactive pieces inside a Markdown post.
 *
 * A post body is HTML rendered at build time and bound with [innerHTML], so
 * it cannot hold Angular components. Instead the Markdown carries a
 * placeholder:
 *
 *   <div class="bp-widget" data-widget="kyber-lab">
 *     <p class="bp-widget-fallback">What this demo does, for readers without JS.</p>
 *   </div>
 *
 * and once the page is hydrated, BlogPost calls mountPostWidgets(), which
 * swaps each placeholder for the component named here. Each entry is a lazy
 * import, so a widget's code (and anything it pulls in, such as the Kyber
 * engine) is fetched only by the posts that use it.
 *
 * The prerendered page keeps the fallback text, so search engines and readers
 * without JavaScript still get a sentence about what the demo shows.
 *
 * A placeholder may add data-mode="math" for a widget that sits in a post's
 * math section, so it labels itself in the paper's terms (widgetMath()).
 *
 * An unknown name is left as its fallback and logged, rather than failing the
 * whole post.
 */
export const POST_WIDGETS: Record<string, () => Promise<Type<unknown>>> = {
  'kyber-video': () => import('./kyber/kyber-video').then((m) => m.KyberVideo),
  'kyber-puzzle': () => import('./kyber/kyber-demos').then((m) => m.KyberPuzzle),
  'kyber-coins': () => import('./kyber/kyber-demos').then((m) => m.KyberCoins),
  'kyber-clock': () => import('./kyber/kyber-demos').then((m) => m.KyberClock),
  'kyber-compress': () => import('./kyber/kyber-demos').then((m) => m.KyberCompress),
  'kyber-fo': () => import('./kyber/kyber-demos').then((m) => m.KyberFoFlow),
  'kyber-ntt': () => import('./kyber/kyber-demos').then((m) => m.KyberNtt),
  'kyber-lab': () => import('./kyber/kyber-lab').then((m) => m.KyberLab),
  'kyber-noise': () => import('./kyber/kyber-lab').then((m) => m.KyberNoise),
};

/** How a widget words itself: plain words, or the paper's notation. */
export type WidgetMode = 'plain' | 'math';
const WIDGET_MODE = new InjectionToken<WidgetMode>('WIDGET_MODE', { factory: () => 'plain' });

/** In a widget's field initialiser: true when its placeholder says data-mode="math". */
export const widgetMath = (): boolean => inject(WIDGET_MODE) === 'math';

/**
 * Mounts every widget placeholder under `root`. Returns a disposer that
 * destroys the components it created; call it when the post is torn down.
 */
export function mountPostWidgets(
  root: HTMLElement,
  injector: EnvironmentInjector,
  appRef: ApplicationRef,
): () => void {
  const refs: ComponentRef<unknown>[] = [];
  let disposed = false;

  for (const host of Array.from(root.querySelectorAll<HTMLElement>('[data-widget]'))) {
    const name = host.dataset['widget'] ?? '';
    const load = POST_WIDGETS[name];
    if (!load) {
      console.warn(`post widget "${name}" is not registered in POST_WIDGETS`);
      continue;
    }
    load().then((type) => {
      if (disposed || !host.isConnected) return;
      // A component's `host: { class }` replaces the element's class list, so
      // the placeholder's own classes (.bp-widget, --wide) are put back after.
      const keep = [...host.classList];
      host.replaceChildren();
      const mode: WidgetMode = host.dataset['mode'] === 'math' ? 'math' : 'plain';
      const elementInjector = Injector.create({ providers: [{ provide: WIDGET_MODE, useValue: mode }] });
      const ref = createComponent(type, { environmentInjector: injector, elementInjector, hostElement: host });
      host.classList.add(...keep, 'is-live');
      appRef.attachView(ref.hostView);
      refs.push(ref);
    }).catch((err) => console.warn(`post widget "${name}" failed to load`, err));
  }

  return () => {
    disposed = true;
    for (const ref of refs) {
      appRef.detachView(ref.hostView);
      ref.destroy();
    }
  };
}
