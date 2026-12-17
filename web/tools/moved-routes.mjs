/**
 * Old URL -> its new home. Simulator pages moved from /docs/* to /simulator/*
 * (suffix dropped: /docs/hsm-simulator -> /simulator/hsm) and tool pages to
 * /tools/*; blog posts merged into another post redirect to the survivor.
 * postbuild.mjs turns each entry into a meta-refresh stub on GitHub
 * Pages (HOSTING=github) or into 301 lines in _redirects on Cloudflare Pages
 * (HOSTING=cloudflare); check-links.mjs verifies either against this map.
 * Any prefix works. Adding a moved route is one line here, nothing else; for a
 * merged post, also delete its content/blog/*.md, or the build fails because a
 * real page would be emitted at the moved route.
 */
export const MOVED_ROUTES = {
  '/docs/host-simulator': '/simulator/host',
  '/docs/hsm-simulator': '/simulator/hsm',
  '/docs/hsm-command-console': '/simulator/hsm-command-console',
  '/docs/pos-simulator': '/simulator/pos',
  '/docs/apdu-simulator': '/simulator/apdu',
  '/docs/payment-switch': '/simulator/payment-switch',
  '/docs/issuer-simulator': '/simulator/issuer',
  '/docs/atm-simulator': '/simulator/atm',
  '/docs/ecr-simulator': '/simulator/ecr',
  '/docs/payment-simulators': '/simulator',
  '/docs/emv-tools': '/tools/emv-tools',
  '/docs/cipher-tools': '/tools/cipher-tools',
  '/docs/key-tools': '/tools/key-tools',
  '/docs/pin-tools': '/tools/pin-tools',
  '/docs/utility-tools': '/tools/utility-tools',
  '/docs/card-validation': '/tools/card-validation',
  '/docs/dukpt-tools': '/tools/dukpt-tools',
  '/docs/mac-tools': '/tools/mac-tools',
  // Thin product posts merged on 2026-12-17.
  '/blogs/iso8583-studio-feature-overview': '/blogs/what-is-iso8583-studio',
  '/blogs/cross-platform-payment-testing-tool': '/blogs/what-is-iso8583-studio',
  '/blogs/why-payment-developers-need-iso8583-studio': '/blogs/iso8583-studio-vs-manual-testing',
  '/blogs/fintech-developer-essential-toolkit': '/blogs/iso8583-studio-vs-manual-testing',
};
