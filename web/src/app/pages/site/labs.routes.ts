import { Routes } from '@angular/router';
import { styleBundles } from '../../core/route-styles';

/**
 * /labs and one route per lab. Spread into siteRoutes. Every path is static,
 * so the catch-all prerender entry in app.routes.server.ts emits them, and
 * postbuild's sitemap and llms.txt pick them up from the emitted files.
 *
 * As in reference.routes.ts, the head metadata is resolved through a dynamic
 * import, which keeps the lab copy and check hashes out of the initial bundle.
 * That is why the slugs are repeated here: they must match `slug` in
 * labs.data.ts, in order (a slug missing there renders lab 1 under the wrong URL).
 *
 * The labs use the long-form shell; their own rules (lab-, labs-) live in
 * styles/bundles/_labs.css, imported by longform.css.
 */
export const LAB_SLUGS = [
  'tr31-key-block-zpk',
  'translate-pin-block-tpk-to-zpk',
  'dukpt-aes-working-key',
  'generate-verify-arqc',
  'host-simulator-0200-0210',
  'retail-mac-iso-9797-alg-3',
] as const;

const data = () => import('./labs.data');

export const labsRoutes: Routes = [
  {
    path: 'labs',
    resolve: { styles: styleBundles('longform'), seo: () => data().then((m) => m.labsIndexSeo()) },
    loadComponent: () => import('./labs').then((c) => c.LabsPage),
  },
  ...LAB_SLUGS.map((slug) => ({
    path: `labs/${slug}`,
    data: { lab: slug },
    resolve: { styles: styleBundles('longform'), seo: () => data().then((m) => m.labSeo(m.labBySlug(slug) ?? m.LABS[0])) },
    loadComponent: () => import('./lab').then((c) => c.LabPage),
  })),
];
