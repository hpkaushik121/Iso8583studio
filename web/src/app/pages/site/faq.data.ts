/**
 * The questions each page answers in its FAQ accordion.
 *
 * One array per page, used twice: the component renders it, and the route's
 * `jsonLd` turns the same array into a schema.org FAQPage (core/seo.ts
 * faqJsonLd), so what crawlers read in the structured data is exactly what
 * readers see. Kept apart from the components so site-routes.ts can import
 * them without pulling a lazily loaded page into the main bundle.
 */
import { FaqItem } from '../../core/seo';
import { catalogToolsLabel } from './catalog.data';
import { GST_PERCENT, PRO_MONTHLY_LABEL, PRO_MONTHLY_USD, PRO_RESERVE_USD, RESERVE_LABEL } from '../pro/pro-pricing';

export const HOME_FAQ: FaqItem[] = [
  { q: 'What is ISO8583Studio?', a: `A desktop workbench for payment engineers: nine simulators — five shipping (host, HSM, HSM command console, POS, APDU) and four in development (switch, issuer, ATM, ECR) — and ${catalogToolsLabel()} tools for ISO 8583, EMV, PIN, MAC and key work. Installers for Windows and macOS, build from source on Linux, free and open source under the GNU AGPL v3.` },
  { q: 'Can I test ISO 8583 transactions without a production host?', a: 'Yes. Stand up an authorization host on your laptop, script any MTI and response code, and run a full 0200 → 0210 flow with no bank connection, no lab booking and no scheme contact.' },
  { q: 'Do I need a real payShield HSM to test PIN blocks and MACs?', a: 'No. The HSM Simulator implements payShield 10K host commands for key management, PIN block translation and ISO 9797 MAC verification, and implements the 44 host commands documented on the HSM Simulator page.' },
  { q: 'Does it help with EMV L2/L3 certification?', a: 'That is what it is built for. Drive APDU dialogues command by command, work through certification test cases, validate cryptograms and capture logs — so you cut lab time and re-submission cycles before you book a slot.' },
  { q: 'Which protocols and message formats are supported?', a: 'Binary ISO 8583, hexadecimal, JSON, XML, key-value and YAML mapping, carried over TCP/IP, RS232, REST or dial-up — mapped on the way in and out.' },
  { q: 'Can I run the simulators in CI?', a: 'Yes. Cloud Simulators expose hosted host and HSM endpoints so pipelines and distributed teams point at a stable URL instead of standing up an environment per branch.' },
  { q: 'Is ISO8583Studio really free?', a: 'The desktop studio is free and open source under the GNU AGPL v3 — no trial, no seat limit. Pro adds hosted endpoints, a higher CPS ceiling, the full algorithm set and priority support.' },
];

export const EMV_CERTIFICATION_FAQ: FaqItem[] = [
  { q: 'Which EMV levels do you cover?', a: 'All three. Level 1 for the electrical, mechanical and protocol layer, Level 2 for kernel behaviour and card processing, Level 3 for acquirer and scheme end-to-end acceptance — plus the scheme-specific test plans that sit on top.' },
  { q: 'Can you work with our existing kernel?', a: 'Yes. Most engagements start from a terminal and kernel you already have. We map the current configuration against the target requirements, then work through the gaps rather than replacing what already passes.' },
  { q: 'How does Studio tooling shorten certification?', a: 'Pre-certification runs happen on your machine against simulated hosts, HSMs and card profiles, so defects surface before the lab slot instead of during it. Failing cases replay deterministically with the same keys, clock and responses.' },
  { q: 'Do you handle the lab submission itself?', a: 'We prepare and coordinate it: log packages, evidence bundles and submission paperwork, then work through lab findings with a defect-resolution loop until sign-off.' },
  { q: 'What happens after sign-off?', a: 'Rollout support, parameter management across the estate, and a plan for the next kernel update or re-certification window so the approval does not expire unnoticed.' },
  { q: 'Which standards do you test against?', a: 'EMVCo Level 1, 2 and 3 specifications, ISO 8583 and ISO 9564, plus scheme requirements from the networks your acceptance environment needs to support.' },
  // Five questions visitors arrive with. No figures: cost, duration and scheme
  // coverage are scoped per engagement, and the answers say so rather than quote one.
  { q: 'How is the cost of EMV certification scoped?', a: 'Per engagement, not from a price list. The scope is set by the levels involved (L1, L2, L3), the kernels and interfaces (contact, contactless), the schemes whose test plans apply, and how far the current build is from the target requirements. The assessment step establishes that scope first, so the quote follows your project.' },
  { q: 'How long does EMV certification take?', a: 'It is scoped per kernel, level and scheme, and it depends on how many gaps the assessment finds. The assessment step produces a certification plan with milestones, so you get a timeline for your project rather than a generic one.' },
  { q: 'Are test cards and test tools included?', a: 'Pre-certification runs use the Studio simulators — hosts, HSMs and card profiles — which are free and open source. Whether physical test cards or scheme-qualified test tools are needed, and who supplies them, is scoped per kernel and scheme during the assessment.' },
  { q: 'Can the work be delivered remotely?', a: 'That is scoped per engagement. Pre-certification runs against simulated hosts, HSMs and card profiles happen on your own machines; anything that needs the physical terminal or a lab is agreed during the assessment.' },
  { q: 'Which card schemes do you cover?', a: 'Scheme coverage is scoped per engagement: we work to the scheme test plans of the networks your acceptance environment needs to support, on top of EMVCo Level 1, 2 and 3.' },
];

export const KERNEL_FAQ: FaqItem[] = [
  { q: 'What does an engagement usually start from?', a: 'A board and a target product. We work through bring-up of the interfaces that matter first — card reader, contactless controller, PIN pad, printer — then build the platform around them.' },
  { q: 'Do you build the Android platform itself?', a: 'Yes. Device-specific AOSP builds, HAL and HIDL/AIDL work, SELinux policy, platform services and device lockdown for a payment terminal rather than a general-purpose phone.' },
  { q: 'Can you work with our existing kernel tree?', a: 'That is the common case. We take the vendor tree, add or maintain the peripheral drivers, and adapt power management and real-time behaviour to the timing budgets a transaction needs.' },
  { q: 'How does this relate to EMV certification?', a: 'Kernel engineering and certification usually run together: the L2 kernel and the platform it sits on are developed here, then taken through pre-certification and lab submission on the EMV certification service.' },
  { q: 'What about secure boot, TEE and key injection?', a: 'We integrate secure boot, TrustZone and trusted execution, protected storage, key provisioning and attestation, and align the design with payment hardware security requirements such as PCI PTS.' },
  { q: 'What do we get at the end?', a: 'A maintainable platform: source, build configuration, driver and integration documentation, plus ongoing support for security patches, OS updates and the next hardware revision.' },
];

export const MIDDLEWARE_FAQ: FaqItem[] = [
  { q: 'What sits inside the middleware layer?', a: 'Three building blocks: a bridge for protocol translation, an orchestrator for routing policy and transaction lifecycle, and an integration hub that holds the provider connections. Channels talk to one interface; provider specifics stay behind it.' },
  { q: 'How are routing decisions configured?', a: 'As rules over the request: BIN, amount, currency, scheme or provider availability, with an explicit priority order. The selected route, the rule that matched and the resulting format are all visible in the transaction trace.' },
  { q: 'Which formats and transports are supported?', a: 'Binary ISO 8583 and its dialects, JSON, XML and REST, carried over the transports each provider requires — mapped on the way in and on the way out.' },
  { q: 'What happens when a provider times out?', a: 'The orchestrator owns retries, automatic reversals, store-and-forward and connection recovery, so a provider outage becomes a routing decision rather than a channel-side failure.' },
  { q: 'How much visibility do operators get?', a: 'Field-level views of every message with formatted and raw data side by side, correlated across hops, plus throughput, approval-rate and latency percentiles per route.' },
  { q: 'Is this the same engine as the Studio simulators?', a: 'Yes. The middleware is built on the Studio engine, so the same message parsing, cryptographic tooling and traces you use for testing carry into the production switch layer.' },
];

export const CLOUD_SIMULATORS_FAQ: FaqItem[] = [
  { q: 'What runs in the cloud, and what runs locally?', a: 'The same simulators ship in the desktop Studio and as hosted endpoints. Locally they run on your machine for development; hosted, they give pipelines and distributed teams a stable URL instead of an environment per branch.' },
  { q: 'Can I drive the simulators from CI?', a: 'Yes. Provisioning and control interfaces are documented, and simulator runs can be scripted from command-line workflows, so repeatable payment checks become part of every build.' },
  { q: 'Which simulators are included?', a: 'Host, HSM, POS, APDU / card, acquirer and issuer — exercised individually or connected for an end-to-end chain from terminal to authorization decision.' },
  { q: 'Is any real card or production data involved?', a: 'No. Hosted environments run on synthetic card, track, amount and EMV data, isolated from production rails.' },
  { q: 'Can I reproduce timeouts and malformed responses?', a: 'That is the point of a simulator. Custom responses, response-window expiry, partial responses and malformed fields are all configurable, so those branches get exercised before production does.' },
  { q: 'How do I get endpoints for my team?', a: 'Hosted endpoints come with Pro. Tell us the simulators and the volume you need and we will provision the environment; the desktop Studio stays free and open source under the GNU AGPL v3.' },
];

export const PRO_FAQ: FaqItem[] = [
  {
    q: 'Does the free studio change?',
    a: 'No. Every simulator and tool that is free today stays free, offline and unrestricted. Pro is additive.',
  },
  {
    q: 'How much does Pro cost?',
    a: `${PRO_MONTHLY_LABEL} per month (about $${PRO_MONTHLY_USD}), billed once Pro launches. Reserving a `
      + `seat today costs ${RESERVE_LABEL} (about $${PRO_RESERVE_USD}), including ${GST_PERCENT}% GST, `
      + 'charged in rupees at checkout.',
  },
  {
    q: 'What happens after I pay?',
    a: 'Your workspace is provisioned by hand, and your credentials are sent to the work email you '
      + 'registered with.',
  },
  {
    q: 'Which platforms does Pro run on?',
    a: 'The same as the free build: Windows 10+ and macOS 10.14+ as native installers with the runtime '
      + 'bundled; on Linux (Ubuntu 18.04+) you build from source with JDK 17+.',
  },
  {
    q: 'Need an invoice, PO or annual contract?',
    a: 'Write to admin@iso8583.studio and we\'ll bill your organisation directly instead.',
  },
];
