import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // One prerendered file per EMV tag and per payShield command. The lists are
  // the generated reference rows (tools/build-reference.mjs), so a new tag or
  // command gets its page without touching this file.
  {
    path: 'reference/emv-tags/:tag',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => (await import('./pages/site/reference.data')).EMV_TAGS.map((t) => ({ tag: t.slug })),
  },
  {
    path: 'reference/payshield-commands/:code',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => (await import('./pages/site/reference.data')).HSM_COMMANDS.map((c) => ({ code: c.code.toLowerCase() })),
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender
  }
];
