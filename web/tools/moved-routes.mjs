/**
 * Old /docs/* URL -> its new home. Simulator pages live under /simulator/*
 * (suffix dropped: /docs/hsm-simulator -> /simulator/hsm) and tool pages under
 * /tools/*. postbuild.mjs turns each entry into a meta-refresh stub on GitHub
 * Pages (HOSTING=github) or into 301 lines in _redirects on Cloudflare Pages
 * (HOSTING=cloudflare); check-links.mjs verifies either against this map.
 * Adding a moved route is one line here, nothing else.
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
};
