import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, RedirectCommand, ResolveFn, Router, Routes } from '@angular/router';
import { styleBundles } from '../../core/route-styles';
import { PageSeo } from '../../core/seo';

/**
 * Routes of the reference section. Spread into siteRoutes.
 *
 * The head metadata is resolved, not written inline like the other routes:
 * a tag or command page takes its title from its row, and resolving through a
 * dynamic import keeps the 235 tags and the command notes out of the initial
 * bundle. SeoService reads `data.seo` after navigation, which is where a
 * resolved value lands. An unknown tag or command redirects to the 404 page.
 *
 * The parameterised routes are prerendered one file per tag and command:
 * app.routes.server.ts lists the parameters.
 *
 * `resolve` is written before `loadComponent` on purpose: tools/build-page-dates.mjs
 * recognises a dated route by `path` followed directly by `loadComponent`, and
 * these routes carry no inline `"path"` for it to read.
 */
const data = () => import('./reference.data');

const emvTagSeo: ResolveFn<PageSeo> = (route: ActivatedRouteSnapshot) => {
  const router = inject(Router);
  return data().then((m) => { const t = m.emvTag(route.paramMap.get('tag')); return t ? m.emvTagSeo(t) : new RedirectCommand(router.parseUrl('/404')); });
};

const commandSeo: ResolveFn<PageSeo> = (route: ActivatedRouteSnapshot) => {
  const router = inject(Router);
  return data().then((m) => { const c = m.hsmCommand(route.paramMap.get('code')); return c ? m.hsmCommandSeo(c) : new RedirectCommand(router.parseUrl('/404')); });
};

export const referenceRoutes: Routes = [
  {
    path: 'reference/emv-tags',
    resolve: { styles: styleBundles('longform'), seo: () => data().then((m) => m.emvTagsIndexSeo()) },
    loadComponent: () => import('./reference-emv-tags').then((c) => c.ReferenceEmvTagsPage),
  },
  {
    path: 'reference/emv-tags/:tag',
    resolve: { styles: styleBundles('longform'), seo: emvTagSeo },
    loadComponent: () => import('./reference-emv-tag').then((c) => c.ReferenceEmvTagPage),
  },
  {
    path: 'reference/payshield-commands',
    resolve: { styles: styleBundles('longform'), seo: () => data().then((m) => m.payshieldIndexSeo()) },
    loadComponent: () => import('./reference-payshield-commands').then((c) => c.ReferencePayshieldCommandsPage),
  },
  {
    path: 'reference/payshield-commands/:code',
    resolve: { styles: styleBundles('longform'), seo: commandSeo },
    loadComponent: () => import('./reference-payshield-command').then((c) => c.ReferencePayshieldCommandPage),
  },
];
