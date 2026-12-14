import { Routes } from '@angular/router';
import { siteRoutes } from './pages/site/site-routes';
import { blogRoutes } from './content/blog-routes';
import { PageSeo } from './core/seo';
import { styleBundles } from './core/route-styles';

const BLOG_INDEX_SEO: PageSeo = {
  title: 'Payment Testing Blog: ISO 8583, EMV, HSM Guides | ISO8583Studio',
  description:
    'Guides on ISO8583 message formats, MTIs, response codes, EMV cryptograms, Thales payShield HSM ' +
    'commands, PIN blocks, DUKPT and TR-31 key blocks, written for payment testers and integrators.',
  keywords:
    'ISO 8583 blog, ISO8583 guide, payment testing guides, HSM simulator tutorial, payShield commands, EMV tools guide, ' +
    'PIN block formats, DUKPT key derivation, TR-31 key block, MAC calculation, fintech blog',
  path: '/blogs',
  ogType: 'website',
  jsonLd: {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'ISO8583Studio Blog',
    description:
      'Expert guides on payment testing, ISO 8583, HSM simulation, EMV tools, and fintech development.',
    url: 'https://iso8583.studio/blogs',
    publisher: { '@type': 'Organization', name: 'AiCortex Solutions', url: 'https://iso8583.studio/' },
  },
};

export const routes: Routes = [
  ...siteRoutes,
  {
    path: 'blogs',
    // Lazy, like the posts: the index imports every post's metadata.
    loadComponent: () => import('./pages/blog/blog-index').then((m) => m.BlogIndex),
    resolve: { styles: styleBundles('blog') },
    data: { seo: BLOG_INDEX_SEO },
  },
  ...blogRoutes,
  {
    path: 'design-system',
    loadComponent: () => import('./pages/design-system/design-system').then((m) => m.DesignSystem),
    data: {
      seo: {
        title: 'Design System - ISO8583Studio',
        description: 'Every primitive in the ISO8583Studio design system, in every variant.',
        path: '/design-system',
        // Internal reference page: never indexed, never in the sitemap.
        robots: 'noindex, nofollow',
      } satisfies PageSeo,
    },
  },
  {
    // Prerendered so the deploy has a real 404.html to serve; noindex keeps it
    // out of the sitemap and out of search results.
    path: '404',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
    data: {
      // The wildcard route does not change the URL, so pageInfo() would file
      // /docs/<typo> as a successful docs_guide view. Declared here instead.
      pageGroup: 'not_found',
      seo: {
        title: 'Page not found - ISO8583Studio',
        description: 'That page does not exist.',
        path: '/404',
        robots: 'noindex, nofollow',
      } satisfies PageSeo,
    },
  },
  {
    path: '**',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
    data: {
      // The wildcard route does not change the URL, so pageInfo() would file
      // /docs/<typo> as a successful docs_guide view. Declared here instead.
      pageGroup: 'not_found',
      seo: {
        title: 'Page not found - ISO8583Studio',
        description: 'That page does not exist.',
        path: '/404',
        robots: 'noindex, nofollow',
      } satisfies PageSeo,
    },
  },
];
