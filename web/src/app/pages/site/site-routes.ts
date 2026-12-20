import { Routes } from '@angular/router';
import { styleBundles } from '../../core/route-styles';
import { TOOLS_APP_TOOLS, toolsAppSeo } from './tools-app.data';
import { TOOLS_APP_VARIANTS, toolsAppVariantPath, toolsAppVariantSeo } from './tools-app.variants';
import { faqJsonLd } from '../../core/seo';
import { downloadJsonLd } from './catalog.data';
import { RELEASE } from '../../core/release';
import { CLOUD_SIMULATORS_FAQ, EMV_CERTIFICATION_FAQ, HOME_FAQ, KERNEL_FAQ, MIDDLEWARE_FAQ, PRO_FAQ } from './faq.data';
import { referenceRoutes } from './reference.routes';
import { labsRoutes } from './labs.routes';

/** One lazy component per page. */
export const siteRoutes: Routes = [
  {
    path: "",
    loadComponent: () => import('./home').then((c) => c.HomePage),
    resolve: { styles: styleBundles('home') },
    data: { seo: {
      "title": "ISO 8583 Simulator, HSM Emulator & EMV Tools | ISO8583Studio",
      "description": "Free ISO8583 simulator suite: host, Thales payShield HSM, POS and APDU simulators plus 70+ EMV, PIN block, DUKPT and key tools for Visa, Mastercard, ATM and POS testing.",
      "keywords": "ISO8583 simulator, ISO 8583 simulator, ISO 8583 Studio, payment testing tool, host simulator, HSM simulator, Thales payShield emulator, POS simulator, ATM simulator, EMV tools, PIN block calculator, DUKPT calculator, card payment testing, Visa MasterCard testing, payment regression testing, free ISO8583 software",
      "path": "/",
      "ogType": "website",
      "image": "https://iso8583.studio/images/img.png",
      "robots": "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      "author": "Sourabh Kaushik",
      "jsonLd": [{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": "https://iso8583.studio/#organization",
            "name": "AiCortex Solutions",
            "url": "https://iso8583.studio/",
            "logo": { "@type": "ImageObject", "url": "https://iso8583.studio/images/app.png", "width": 512, "height": 512 },
            "sameAs": [
              "https://github.com/hpkaushik121/Iso8583studio",
              "https://www.linkedin.com/company/iso8583-studio",
              "https://medium.com/@iso8583.studio"
            ]
          },
          {
            "@type": "Person",
            "@id": "https://iso8583.studio/#sourabh-kaushik",
            "name": "Sourabh Kaushik",
            "url": "https://iso8583.studio/authors/sourabh-kaushik",
            "sameAs": ["https://github.com/hpkaushik121", "https://www.linkedin.com/in/sourabh-kaushik/"],
            "worksFor": { "@id": "https://iso8583.studio/#organization" }
          },
          {
            "@type": "WebSite",
            "@id": "https://iso8583.studio/#website",
            "url": "https://iso8583.studio/",
            "name": "ISO8583Studio",
            "alternateName": "ISO 8583 Studio",
            "inLanguage": "en",
            "publisher": { "@id": "https://iso8583.studio/#organization" }
          },
          {
            "@type": "SoftwareApplication",
            "@id": "https://iso8583.studio/#software",
            "name": "ISO8583Studio",
            "description": "Free ISO 8583 simulator suite for payment engineers: five shipping simulators (host, Thales payShield HSM, HSM command console, POS, APDU), four in development, and 70+ tools for EMV, PIN block, DUKPT, MAC and key operations.",
            "url": "https://iso8583.studio/",
            "image": "https://iso8583.studio/images/img.png",
            "applicationCategory": "DeveloperApplication",
            "operatingSystem": "Windows 10+, macOS 10.14+",
            "softwareVersion": RELEASE.installers,
            "releaseNotes": "https://iso8583.studio/docs/versions",
            "downloadUrl": "https://iso8583.studio/download",
            "isAccessibleForFree": true,
            "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD", "availability": "https://schema.org/InStock", "url": "https://iso8583.studio/download" },
            "license": "https://github.com/hpkaushik121/Iso8583studio/blob/main/LICENSE",
            "author": { "@id": "https://iso8583.studio/#sourabh-kaushik" },
            "publisher": { "@id": "https://iso8583.studio/#organization" },
            "featureList": [
              "ISO 8583 message processing",
              "Host Simulator (acquirer, issuer, proxy)",
              "HSM Simulator (Thales payShield 10K)",
              "HSM Command Console",
              "POS Simulator",
              "APDU Simulator",
              "Gateway configuration (TCP/IP, REST, RS232, dial-up)",
              "EMV cryptogram and authentication tools",
              "PIN block operations",
              "Key management (DUKPT, TR-31, 3DES, AES)",
              "Real-time transaction monitoring"
            ]
          }
        ]
      }, faqJsonLd(HOME_FAQ)]
    } },
  },
  {
    path: "about",
    loadComponent: () => import('./about').then((c) => c.AboutPage),
    resolve: { styles: styleBundles('longform') },
    data: { seo: {
      "title": "About ISO8583Studio: who builds it and why",
      "description": "ISO8583Studio is a free, open-source payment testing workbench built and maintained by Sourabh Kaushik and published by AiCortext Solutions Pvt. Ltd. What it is, why it exists and how it is built.",
      "keywords": "about ISO8583Studio, who makes ISO8583Studio, AiCortex Solutions, Sourabh Kaushik, open source payment testing, AGPL payment simulator",
      "path": "/about",
      "ogType": "website",
      "image": "https://iso8583.studio/images/app.png",
      "jsonLd": {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        "@id": "https://iso8583.studio/about#page",
        "url": "https://iso8583.studio/about",
        "name": "About ISO8583Studio",
        "description": "What ISO8583Studio is, why it exists, who builds it and how it is built.",
        "inLanguage": "en",
        "isPartOf": { "@id": "https://iso8583.studio/#website" },
        "about": { "@id": "https://iso8583.studio/#software" },
        "mainEntity": {
          "@type": "Organization",
          "@id": "https://iso8583.studio/#organization",
          "name": "AiCortex Solutions",
          "legalName": "AiCortext Solutions Pvt. Ltd.",
          "url": "https://iso8583.studio/",
          "logo": { "@type": "ImageObject", "url": "https://iso8583.studio/images/app.png", "width": 512, "height": 512 },
          "email": "admin@iso8583.studio",
          "address": { "@type": "PostalAddress", "addressCountry": "IN" },
          "brand": { "@type": "Brand", "name": "ISO8583Studio" },
          "member": { "@id": "https://iso8583.studio/#sourabh-kaushik" },
          "sameAs": [
            "https://github.com/hpkaushik121/Iso8583studio",
            "https://www.linkedin.com/company/iso8583-studio",
            "https://medium.com/@iso8583.studio"
          ]
        }
      }
    } },
  },
  {
    path: "authors/sourabh-kaushik",
    loadComponent: () => import('./author-sourabh-kaushik').then((c) => c.AuthorSourabhKaushikPage),
    resolve: { styles: styleBundles('longform') },
    data: { seo: {
      "title": "Sourabh Kaushik: maintainer of ISO8583Studio",
      "description": "Payments engineer, maintainer of ISO8583Studio and author of its guides on ISO 8583, EMV, Thales payShield HSM emulation, PIN blocks, DUKPT and TR-31 key blocks.",
      "keywords": "Sourabh Kaushik, ISO8583Studio author, payments engineer, ISO 8583 expert, payShield simulator author, EMV certification engineer",
      "path": "/authors/sourabh-kaushik",
      "ogType": "website",
      "image": "https://iso8583.studio/images/app.png",
      "author": "Sourabh Kaushik",
      "jsonLd": {
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        "@id": "https://iso8583.studio/authors/sourabh-kaushik#page",
        "url": "https://iso8583.studio/authors/sourabh-kaushik",
        "name": "Sourabh Kaushik",
        "inLanguage": "en",
        "isPartOf": { "@id": "https://iso8583.studio/#website" },
        "mainEntity": {
          "@type": "Person",
          "@id": "https://iso8583.studio/#sourabh-kaushik",
          "name": "Sourabh Kaushik",
          "url": "https://iso8583.studio/authors/sourabh-kaushik",
          "jobTitle": "Payments engineer and maintainer of ISO8583Studio",
          "worksFor": {
            "@type": "Organization",
            "@id": "https://iso8583.studio/#organization",
            "name": "AiCortex Solutions",
            "legalName": "AiCortext Solutions Pvt. Ltd.",
            "url": "https://iso8583.studio/"
          },
          "sameAs": ["https://github.com/hpkaushik121", "https://www.linkedin.com/in/sourabh-kaushik/"],
          "knowsAbout": [
            "ISO 8583", "EMV", "Hardware security modules", "Thales payShield 10K", "ISO 9564 PIN blocks",
            "DUKPT", "TR-31 key blocks", "ISO 9797 MAC", "Payment terminal certification"
          ]
        }
      }
    } },
  },
  {
    path: "privacy-policy",
    loadComponent: () => import('./privacy-policy').then((c) => c.PrivacyPolicyPage),
    resolve: { styles: styleBundles('longform') },
    data: { seo: {
      "title": "Privacy Policy | ISO8583Studio",
      "description": "How ISO8583Studio handles your data: the desktop app keeps keys and test data on your machine; the website uses analytics and an enquiry form.",
      "keywords": "ISO8583Studio privacy policy, fintech privacy, payment software data protection, ISO 8583 data privacy, desktop application privacy, GDPR compliant fintech, CCPA compliant payment software, local data processing, financial data security, PCI DSS guidelines",
      "path": "/privacy-policy",
      "ogType": "website",
      "image": "https://iso8583.studio/images/app.png",
      "robots": "index, follow"
    } },
  },
  {
    path: "terms-and-conditions",
    loadComponent: () => import('./terms-and-conditions').then((c) => c.TermsAndConditionsPage),
    resolve: { styles: styleBundles('longform') },
    data: { seo: {
      "title": "Terms and Conditions | ISO8583Studio",
      "description": "Terms for the ISO8583Studio desktop app, free and open source under the GNU AGPL v3: your rights, copyleft obligations and the warranty disclaimer.",
      "keywords": "ISO8583Studio terms and conditions, ISO8583Studio license, AGPL v3, GNU Affero General Public License, copyleft, open source payment software, fintech software license, ISO 8583 software terms, payment processing software agreement, free payment software, open source fintech",
      "path": "/terms-and-conditions",
      "ogType": "website",
      "image": "https://iso8583.studio/images/app.png",
      "robots": "index, follow"
    } },
  },
  {
    path: "cloud-simulators",
    loadComponent: () => import('./cloud-simulators').then((c) => c.CloudSimulatorsPage),
    resolve: { styles: styleBundles('solutions') },
    data: { seo: {
      "title": "Cloud ISO8583 Host, HSM & POS Simulators | ISO8583Studio",
      "description": "Hosted ISO8583 host, Thales payShield HSM, POS, card, acquirer and issuer simulators with stable endpoints for CI pipelines and distributed teams. No hardware needed.",
      "keywords": "cloud ISO8583 simulator, hosted HSM simulator, payment simulator as a service, ISO 8583 test endpoint, CI payment testing, hosted POS simulator, payment sandbox",
      "path": "/cloud-simulators",
      "ogType": "website",
      "jsonLd": faqJsonLd(CLOUD_SIMULATORS_FAQ)
    } },
  },
  {
    path: "contact",
    loadComponent: () => import('./contact').then((c) => c.ContactPage),
    resolve: { styles: styleBundles('longform') },
    data: { seo: {
      "title": "Contact ISO8583Studio: Support, Certification & Middleware",
      "description": "Talk to the ISO8583Studio team — certification and middleware engagements, support, bug reports and feature requests.",
      "keywords": "contact ISO8583Studio, payment testing support, EMV certification enquiry, payment middleware consulting, ISO 8583 consulting",
      "path": "/contact",
      "ogType": "website"
    } },
  },
  {
    path: "download",
    loadComponent: () => import('./download').then((c) => c.DownloadPage),
    resolve: { styles: styleBundles('guide', 'docs', 'longform') },
    data: { seo: {
      "title": "Download Free ISO8583 Simulator (Windows, macOS) | ISO8583Studio",
      "description": "Free ISO8583 simulator download for Windows and macOS: host, payShield HSM, POS, APDU, ATM and switch simulators plus 70+ PIN block, DUKPT, TR-31, EMV, CVV and MAC tools.",
      "keywords": "download ISO8583 simulator, ISO 8583 simulator download, download host simulator, download HSM simulator, download Thales payShield simulator, download POS simulator, download ATM simulator, download APDU simulator, download payment switch simulator, download PIN block calculator, download DUKPT tool, download EMV tool, ISO8583 tools download, free payment simulator Windows macOS",
      "path": "/download",
      "ogType": "website",
      "jsonLd": downloadJsonLd(RELEASE.installers)
    } },
  },
  {
    path: "emv-certification",
    loadComponent: () => import('./emv-certification').then((c) => c.EmvCertificationPage),
    resolve: { styles: styleBundles('solutions') },
    data: { seo: {
      "title": "EMV Certification Services: L1, L2, L3 | ISO8583Studio",
      "description": "EMV Level 1, 2 and 3 certification and development services: kernel expertise, pre-certification testing and lab submission support.",
      "keywords": "EMV certification, EMV L1 L2 L3 certification, EMV kernel certification, terminal certification services, pre-certification testing, EMVCo lab submission, Visa Mastercard scheme certification",
      "path": "/emv-certification",
      "ogType": "website",
      "jsonLd": faqJsonLd(EMV_CERTIFICATION_FAQ)
    } },
  },
  {
    path: "kernel",
    loadComponent: () => import('./kernel').then((c) => c.KernelPage),
    resolve: { styles: styleBundles('solutions') },
    data: { seo: {
      "title": "Kernel Development & Hardware Integration | ISO8583Studio",
      "description": "Android kernel customization, device driver development and payment hardware integration for smart POS devices.",
      "keywords": "EMV L2 kernel development, Android POS kernel, payment terminal driver development, AOSP payment terminal, PCI PTS hardware integration, smart POS firmware, payment terminal BSP",
      "path": "/kernel",
      "ogType": "website",
      "jsonLd": faqJsonLd(KERNEL_FAQ)
    } },
  },
  {
    path: "middleware",
    loadComponent: () => import('./middleware').then((c) => c.MiddlewarePage),
    resolve: { styles: styleBundles('solutions') },
    data: { seo: {
      "title": "ISO 8583 Payment Middleware & Switch Routing | ISO8583Studio",
      "description": "ISO 8583 payment middleware: BIN and rule-based routing, protocol translation between ISO 8583, JSON, XML and REST, retries, reversals and full transaction traces.",
      "keywords": "ISO 8583 middleware, payment middleware, payment switch routing, ISO 8583 to JSON, ISO8583 to REST, protocol translation payments, BIN routing, transaction orchestration",
      "path": "/middleware",
      "ogType": "website",
      "jsonLd": faqJsonLd(MIDDLEWARE_FAQ)
    } },
  },
  {
    path: "pro",
    loadComponent: () => import('./pro').then((c) => c.ProPage),
    resolve: { styles: styleBundles('pro') },
    data: { seo: {
      "title": "ISO8583Studio Pro: Hosted Simulators & Certification Packs",
      "description": "ISO8583Studio Pro: hosted host and HSM simulator endpoints, scheme certification packs, unlimited scripted test suites and priority support. Register for early access.",
      "keywords": "ISO8583Studio Pro, hosted ISO8583 simulator, hosted HSM endpoint, scheme certification pack, payment test automation, priority support payment testing",
      "path": "/pro",
      "ogType": "website",
      "jsonLd": faqJsonLd(PRO_FAQ)
    } },
  },
  {
    path: "docs",
    loadComponent: () => import('./docs').then((c) => c.DocsPage),
    resolve: { styles: styleBundles('longform') },
    data: { seo: {
      "title": "ISO 8583 Simulator & Payment Tools Documentation | ISO8583Studio",
      "description": "Documentation for the ISO 8583 host, HSM, POS and APDU simulators and reference pages for the EMV, PIN block, DUKPT, key, MAC and cryptography tools.",
      "keywords": "ISO8583Studio documentation, ISO 8583 guide, host simulator tutorial, HSM simulator guide, payShield documentation, EMV tools reference, payment testing documentation",
      "path": "/docs",
      "ogType": "website",
      "robots": "index, follow"
    } },
  },
  {
    path: "simulator/apdu",
    loadComponent: () => import('./docs-apdu-simulator').then((c) => c.DocsApduSimulatorPage),
    resolve: { styles: styleBundles('guide', 'sims') },
    data: { seo: {
      "title": "EMV Card & APDU Simulator, PC/SC & STM32 | ISO8583Studio",
      "description": "EMV card and APDU simulator: run a card profile in-process, drive a real card over PC/SC or emulate one on STM32, trace every APDU and export an L3 report.",
      "keywords": "APDU simulator, EMV card emulator, ISO 7816-4 APDU, card profile, ATR, AID selection, PC/SC reader, smart card emulation, STM32 card emulator, USB-CDC card, EMV test plan, L3 certification report, Visa VCPS, Mastercard M/Chip, logic analyzer capture, sigrok, APDU trace, status word, issuer master key, EMV personalization",
      "path": "/simulator/apdu",
      "ogType": "article",
      "robots": "index, follow"
    } },
  },
  {
    path: "simulator/atm",
    loadComponent: () => import('./docs-atm-simulator').then((c) => c.DocsAtmSimulatorPage),
    resolve: { styles: styleBundles('guide', 'preview') },
    data: { seo: {
      "title": "ATM Simulator for ISO 8583 Host Testing | ISO8583Studio",
      "description": "ATM simulator (in development): drive cash withdrawal, balance and PIN change transactions to an ISO 8583 host with NDC and DDC device flows.",
      "keywords": "ATM simulator, NDC DDC simulator, cash withdrawal testing, ATM ISO 8583, ATM host testing, PIN change, balance inquiry",
      "path": "/simulator/atm",
      "ogType": "website"
    } },
  },
  {
    path: "tools/app",
    loadComponent: () => import('./tools-app').then((c) => c.ToolsAppPage),
    resolve: { styles: styleBundles('guide', 'tools') },
    data: { seo: {
      "title": "Online EMV & ISO8583 Payment Tools, Free | ISO8583Studio",
      "description": "Free online payment tools: ISO 8583 bitmap, EMV TLV parser, ARQC, PIN block, DUKPT, TR-31, CVV, MAC and DES/AES calculators. All run in your browser.",
      "keywords": "online payment tools, EMV tools online, ISO8583 tools online, online DUKPT calculator, pin block calculator online, 3DES calculator online, TR-31 key block calculator, ARQC calculator online, CVV calculator online, payment crypto tools browser",
      "path": "/tools/app",
      "ogType": "website",
      "robots": "index, follow"
    } },
  },
  // One crawlable page per web-ready tool: the same component, opened on that tool.
  ...TOOLS_APP_TOOLS.map((tool) => ({
    path: `tools/app/${tool.id}`,
    loadComponent: () => import('./tools-app').then((c) => c.ToolsAppPage),
    resolve: { styles: styleBundles('guide', 'tools') },
    data: { seo: toolsAppSeo(tool) },
  })),
  // Mode pages of a tool (the ISO 9564 PIN block formats): own title and canonical, same component.
  ...TOOLS_APP_VARIANTS.map((v) => ({
    path: toolsAppVariantPath(v).slice(1),
    loadComponent: () => import('./tools-app').then((c) => c.ToolsAppPage),
    resolve: { styles: styleBundles('guide', 'tools') },
    data: { seo: toolsAppVariantSeo(v) },
  })),
  {
    path: "tools/card-validation",
    loadComponent: () => import('./docs-card-validation').then((c) => c.DocsCardValidationPage),
    resolve: { styles: styleBundles('guide', 'docs') },
    data: { seo: {
      "title": "CVV, CVV2, iCVV & CVC3 Calculator Tools | ISO8583Studio",
      "description": "Card security code calculators: CVV, CVV2 and iCVV from PAN, expiry and service code under CVK A/B, Mastercard dynamic CVC3 and American Express CSC.",
      "keywords": "CVV calculator, CVV2, CVC2, CVC3, MasterCard CVC, AMEX CSC, card security code, card verification value, payment validation, dynamic CVC3",
      "path": "/tools/card-validation",
      "ogType": "website",
      "robots": "index, follow"
    } },
  },
  {
    path: "tools/cipher-tools",
    loadComponent: () => import('./docs-cipher-tools').then((c) => c.DocsCipherToolsPage),
    resolve: { styles: styleBundles('guide', 'tools') },
    data: { seo: {
      "title": "AES, DES/3DES, RSA & FPE Calculators | ISO8583Studio",
      "description": "Payment cryptography calculators: AES, DES and 3DES with KCV, RSA, ECDSA, SHA and MD5 hashes, Thales RSA and FF1/FF3-1 format-preserving encryption.",
      "keywords": "AES calculator, DES 3DES calculator, RSA calculator, ECDSA, FPE FF1 FF3, format preserving encryption, Thales RSA, payment encryption tools, hex key encryption, ECB CBC mode",
      "path": "/tools/cipher-tools",
      "ogType": "website",
      "robots": "index, follow"
    } },
  },
  {
    path: "docs/contributing",
    loadComponent: () => import('./docs-contributing').then((c) => c.DocsContributingPage),
    resolve: { styles: styleBundles('longform') },
    data: { seo: {
      "title": "How to Contribute | ISO8583Studio",
      "description": "Contribute to ISO8583Studio — Kotlin Multiplatform development setup, prerequisites, project layout, code style and the pull-request flow.",
      "keywords": "contribute ISO8583Studio, Kotlin Multiplatform payment project, open source ISO 8583 contribution, payment simulator development setup",
      "path": "/docs/contributing",
      "ogType": "website"
    } },
  },
  {
    path: "tools/dukpt-tools",
    loadComponent: () => import('./docs-dukpt-tools').then((c) => c.DocsDukptToolsPage),
    resolve: { styles: styleBundles('guide', 'docs') },
    data: { seo: {
      "title": "DUKPT Calculator: BDK, KSN, IPEK (TDES & AES) | ISO8583Studio",
      "description": "DUKPT calculator: derive IPEK from BDK, transaction PIN, MAC and data keys from the KSN, for TDES DUKPT (ANSI X9.24-1) and AES DUKPT (X9.24-3).",
      "keywords": "DUKPT calculator, DUKPT AES, DUKPT ISO 9797, BDK, KSN, IPEK, key serial number, base derivation key, ANSI X9.24-1, ANSI X9.24-3, transaction key derivation",
      "path": "/tools/dukpt-tools",
      "ogType": "website",
      "robots": "index, follow"
    } },
  },
  {
    path: "simulator/ecr",
    loadComponent: () => import('./docs-ecr-simulator').then((c) => c.DocsEcrSimulatorPage),
    resolve: { styles: styleBundles('guide', 'preview') },
    data: { seo: {
      "title": "ECR Simulator for POS Terminal Integration | ISO8583Studio",
      "description": "ECR simulator (in development): an electronic cash register driving a payment terminal with sale, void and refund messages over RS232 or TCP.",
      "keywords": "ECR simulator, electronic cash register, ECR POS integration, register terminal protocol, sale void refund, RS232 ECR, cash register payment",
      "path": "/simulator/ecr",
      "ogType": "website"
    } },
  },
  {
    path: "tools/emv-tools",
    loadComponent: () => import('./docs-emv-tools').then((c) => c.DocsEmvToolsPage),
    resolve: { styles: styleBundles('guide', 'tools') },
    data: { seo: {
      "title": "EMV Tools: ARQC, ARPC, SDA/DDA Calculators | ISO8583Studio",
      "description": "EMV tools: ARQC, ARPC, TC and AAC cryptogram calculators for EMV 4.1/4.2, Visa VSDC and Mastercard M/Chip, SDA and DDA verification, CAP tokens, TLV and ATR parsers.",
      "keywords": "EMV tools, SDA, DDA, UDK derivation, session key, application cryptogram, ARQC, TC, AAC, ARPC, M/Chip, VSDC, CAP token, EMV secure messaging, HCE, LUK, qVSDC",
      "path": "/tools/emv-tools",
      "ogType": "website",
      "robots": "index, follow"
    } },
  },
  {
    path: "simulator/host",
    loadComponent: () => import('./docs-host-simulator').then((c) => c.DocsHostSimulatorPage),
    resolve: { styles: styleBundles('guide', 'sims') },
    data: { seo: {
      "title": "ISO 8583 Simulator: Free Host for POS & ATM | ISO8583Studio",
      "description": "ISO 8583 host simulator: play acquirer or issuer for POS and ATM traffic over TCP/IP, REST or RS232, beside the payShield HSM, POS and APDU simulators.",
      "keywords": "ISO 8583 host simulator, payment host emulator, acquirer simulator, issuer simulator, POS terminal testing, ATM testing tool, ISO8583 message builder, transaction rule engine, payment gateway simulator, TCP/IP payment gateway, REST payment API, RS232 serial payment, dial-up payment connection, ISO 8583 message parser, MTI message type indicator, processing code, ISO 8583 field mapping, ByteArray message format, JSON ISO8583, XML ISO8583, payment proxy server, unsolicited message, host handler, transaction monitoring, payment protocol testing, financial message analysis, payment testing environment, gateway configuration, SSL TLS payment, DES 3DES AES encryption, payment log visualization",
      "path": "/simulator/host",
      "ogType": "article",
      "image": "https://iso8583.studio/images/app.png",
      "robots": "index, follow",
      "jsonLd": {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        "headline": "ISO8583 Host Simulator for POS & ATM Testing",
        "description": "Comprehensive documentation for the ISO8583Studio Host Simulator - simulate acquirer and issuer host responses for payment terminals, ATMs, and client applications.",
        "url": "https://iso8583.studio/simulator/host",
        "author": {
          "@type": "Organization",
          "name": "AiCortex Solutions",
          "url": "https://iso8583.studio/"
        },
        "about": [
          {
            "@type": "Thing",
            "name": "ISO 8583"
          },
          {
            "@type": "Thing",
            "name": "Payment Processing"
          },
          {
            "@type": "Thing",
            "name": "Host Simulation"
          }
        ]
      }
    } },
  },
  {
    path: "simulator/hsm-command-console",
    loadComponent: () => import('./docs-hsm-command-console').then((c) => c.DocsHsmCommandConsolePage),
    resolve: { styles: styleBundles('guide', 'sims') },
    data: { seo: {
      "title": "HSM Command Console: payShield, Futurex, Luna | ISO8583Studio",
      "description": "HSM command console for Thales payShield, Futurex, SafeNet Luna, Utimaco and nCipher: send host commands, chain scenarios and run load tests over TCP/IP or TLS.",
      "keywords": "HSM command console, Thales payShield console, HSM host commands, payShield 10K, Futurex Excrypt, SafeNet Luna, Utimaco CryptoServer, nCipher nShield, HSM load test, HSM scenario builder, HSM TLS client",
      "path": "/simulator/hsm-command-console",
      "ogType": "website"
    } },
  },
  {
    path: "simulator/hsm",
    loadComponent: () => import('./docs-hsm-simulator').then((c) => c.DocsHsmSimulatorPage),
    resolve: { styles: styleBundles('guide', 'sims') },
    data: { seo: {
      "title": "payShield 10K Simulator, Free & Open Source | ISO8583Studio",
      "description": "Free Thales payShield 10K HSM simulator: 44 host commands for keys, PIN, MAC, RSA and DUKPT. Runs beside the ISO 8583 host, POS and APDU simulators.",
      "keywords": "HSM simulator, HSM vendor profiles, SafeNet Luna, Utimaco CryptoServer, Futurex Excrypt, nCipher nShield, Thales payShield 10K emulator, payShield 9000, hardware security module, HSM emulator, payment HSM, key management, PIN block operations, PIN translation, PIN verification, DUKPT key derivation, ZMK zone master key, ZPK zone PIN key, TPK terminal PIN key, BDK base derivation key, ZEK zone encryption key, 3DES encryption, AES encryption, RSA key generation, MAC generation, ISO 9797, LMK local master key, key check value KCV, PIN block format, ISO 9564, VISA PVV, IBM 3624 PIN, cryptographic operations, payment security, HSM host commands, payShield commands, HSM testing, payment cryptography, financial HSM, key injection, secure key storage, HSM API, PIN encryption",
      "path": "/simulator/hsm",
      "ogType": "article",
      "image": "https://iso8583.studio/images/app.png",
      "robots": "index, follow",
      "jsonLd": {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        "headline": "Thales payShield 10K HSM Simulator, Free",
        "description": "Complete documentation for the ISO8583Studio HSM Simulator emulating a Thales payShield 10K. Covers key management, PIN operations, encryption, MAC, RSA, and 35+ host commands.",
        "url": "https://iso8583.studio/simulator/hsm",
        "author": {
          "@type": "Organization",
          "name": "AiCortex Solutions",
          "url": "https://iso8583.studio/"
        },
        "about": [
          {
            "@type": "Thing",
            "name": "Hardware Security Module"
          },
          {
            "@type": "Thing",
            "name": "Thales payShield"
          },
          {
            "@type": "Thing",
            "name": "Payment Cryptography"
          }
        ]
      }
    } },
  },
  {
    path: "docs/installation",
    loadComponent: () => import('./docs-installation').then((c) => c.DocsInstallationPage),
    resolve: { styles: styleBundles('longform') },
    data: { seo: {
      "title": "Install ISO8583Studio on Windows, macOS & Linux",
      "description": "How to install ISO8583Studio: the Windows and macOS installers, building from source on Linux with JDK 17+, and packaging a native installer.",
      "keywords": "install ISO8583 simulator, ISO8583Studio installation, payment simulator Windows macOS Linux, JDK 17 build from source, ISO 8583 software setup",
      "path": "/docs/installation",
      "ogType": "website"
    } },
  },
  {
    path: "simulator/issuer",
    loadComponent: () => import('./docs-issuer-simulator').then((c) => c.DocsIssuerSimulatorPage),
    resolve: { styles: styleBundles('guide', 'preview') },
    data: { seo: {
      "title": "Issuer Simulator: ISO 8583 Authorization Host | ISO8583Studio",
      "description": "Issuer simulator (in development): an authorization host that verifies PINs and ARQCs, applies limits and returns ISO 8583 0210 approvals or declines.",
      "keywords": "issuer simulator, issuer authorization host, ISO 8583 0210, PIN verification, stand-in authorization, card account validation, decline response codes",
      "path": "/simulator/issuer",
      "ogType": "website"
    } },
  },
  {
    path: "tools/key-tools",
    loadComponent: () => import('./docs-key-tools').then((c) => c.DocsKeyToolsPage),
    resolve: { styles: styleBundles('guide', 'tools') },
    data: { seo: {
      "title": "Key Management Tools: TR-31 & Thales Key Blocks | ISO8583Studio",
      "description": "Key management tools: TR-31 and Thales key blocks, Thales, Atalla and SafeNet key calculators, DES key parity and KCV, key shares for key ceremonies, X.509 certificates.",
      "keywords": "TR-31 key block, Thales key block, key calculator, Futurex key, Atalla key, Safenet key, keyshare splitting, SSL certificate, X.509, CSR, DES parity, key management, payment HSM keys",
      "path": "/tools/key-tools",
      "ogType": "website",
      "robots": "index, follow"
    } },
  },
  {
    path: "tools/mac-tools",
    loadComponent: () => import('./docs-mac-tools').then((c) => c.DocsMacToolsPage),
    resolve: { styles: styleBundles('guide', 'docs') },
    data: { seo: {
      "title": "MAC Calculator: ISO 9797-1, X9.19, HMAC, CMAC | ISO8583Studio",
      "description": "MAC calculators for payment messages: ISO/IEC 9797-1 algorithms 1 and 3, ANSI X9.9 and X9.19 retail MAC, TDES CBC-MAC, HMAC, CMAC and AS2805.",
      "keywords": "MAC calculator, HMAC, ISO 9797-1, ANSI X9.9, ANSI X9.19, TDES CBC MAC, message authentication code, payment integrity",
      "path": "/tools/mac-tools",
      "ogType": "website",
      "robots": "index, follow"
    } },
  },
  {
    path: "simulator",
    loadComponent: () => import('./docs-payment-simulators').then((c) => c.DocsPaymentSimulatorsPage),
    resolve: { styles: styleBundles('guide', 'docs', 'longform') },
    data: { seo: {
      "title": "ISO 8583 Simulators: Card, POS, Host and HSM | ISO8583Studio",
      "description": "Free simulators for the whole transaction: card (APDU), Android POS, ISO 8583 host and Thales payShield HSM. Switch, issuer, ATM and ECR in development.",
      "keywords": "payment simulators, ISO 8583 simulator, host simulator, HSM simulator, POS simulator, APDU simulator, payment switch, issuer simulator, ATM simulator, ECR simulator",
      "path": "/simulator",
      "ogType": "website"
    } },
  },
  {
    path: "simulator/payment-switch",
    loadComponent: () => import('./docs-payment-switch').then((c) => c.DocsPaymentSwitchPage),
    resolve: { styles: styleBundles('guide', 'preview') },
    data: { seo: {
      "title": "Payment Switch Simulator: ISO 8583 Routing | ISO8583Studio",
      "description": "Payment switch simulator (in development): BIN routing, protocol translation and stand-in processing for ISO 8583 traffic between acquirers and issuers.",
      "keywords": "payment switch simulator, ISO 8583 switch, transaction routing, BIN routing, protocol translation, acquirer issuer switch, stand-in processing",
      "path": "/simulator/payment-switch",
      "ogType": "website"
    } },
  },
  {
    path: "tools/pin-tools",
    loadComponent: () => import('./docs-pin-tools').then((c) => c.DocsPinToolsPage),
    resolve: { styles: styleBundles('guide', 'tools') },
    data: { seo: {
      "title": "PIN Block Calculator: ISO 9564 Formats 0–4 | ISO8583Studio",
      "description": "PIN block calculator for ISO 9564 formats 0–4 and AES format 4, TPK-to-ZPK translation, DUKPT PIN, PVV and IBM 3624 offsets, plus ISO 8583 bitmap and MAC utilities.",
      "keywords": "PIN block calculator, ISO 9564, PIN block format 0, format 1, format 3, format 4, AES PIN block, PIN block translation, TPK ZPK, DUKPT PIN, payment PIN testing",
      "path": "/tools/pin-tools",
      "ogType": "website",
      "robots": "index, follow"
    } },
  },
  {
    path: "simulator/pos",
    loadComponent: () => import('./docs-pos-simulator').then((c) => c.DocsPosSimulatorPage),
    resolve: { styles: styleBundles('guide', 'sims') },
    data: { seo: {
      "title": "POS Terminal Simulator & Emulator: Android, PAX, Sunmi | ISO8583Studio",
      "description": "POS terminal simulator and emulator for Android: boot PAX, Ingenico, Sunmi, Verifone, Kozen or Newland profiles and run your payment app against an ISO 8583 host.",
      "keywords": "POS simulator, POS emulator, POS terminal simulator, Android POS emulator, payment terminal emulator, PAX A910S emulator, PAX A920, Ingenico AXIUM, Sunmi P2, Verifone T650c, Kozen N2, Newland N910, NexGo N86, Telpo M1, AVD terminal profile, ro.product spoofing, Android emulator config.ini, terminal hardware profile, thermal printer simulation, PED PIN block, PC/SC card reader, payment app testing",
      "path": "/simulator/pos",
      "ogType": "website"
    } },
  },
  {
    path: "tools/utility-tools",
    loadComponent: () => import('./docs-utility-tools').then((c) => c.DocsUtilityToolsPage),
    resolve: { styles: styleBundles('guide', 'tools') },
    data: { seo: {
      "title": "Hex, BCD, EBCDIC, Base64 & Track 2 Converters | ISO8583Studio",
      "description": "Data converters for host work: hex, ASCII and EBCDIC, BCD packing, Base64 and Base94, Luhn and other check digits, and the Track 2 / EMV tag 57 codec.",
      "keywords": "Base64 encoder, Base94 encoder, BCD converter, binary coded decimal, character encoder, hex to ASCII, Luhn check digit, Mod 10, Track 2 codec, EMV tag 57, magstripe track 2",
      "path": "/tools/utility-tools",
      "ogType": "website",
      "robots": "index, follow"
    } },
  },
  {
    path: "docs/versions",
    loadComponent: () => import('./docs-versions').then((c) => c.DocsVersionsPage),
    resolve: { styles: styleBundles('longform') },
    data: { seo: {
      "title": "ISO8583Studio Versions & Release Notes",
      "description": "ISO8583Studio release versions — current release, download links and the release channel on GitHub.",
      "keywords": "ISO8583Studio versions, ISO8583 simulator release notes, latest ISO8583Studio release, payment simulator changelog",
      "path": "/docs/versions",
      "ogType": "website"
    } },
  },
  {
    path: "end-to-end",
    loadComponent: () => import('./end-to-end').then((c) => c.EndToEndPage),
    resolve: { styles: styleBundles('longform') },
    data: { seo: {
      "title": "End-to-End Payment Test: Card, POS, Host, HSM | ISO8583Studio",
      "description": "One chip-and-PIN test transaction, hop by hop: the card's ARQC, the POS 0200 with DE 55, the ISO 8583 host, payShield PIN translation and the 0210.",
      "keywords": "end to end payment testing, ISO 8583 0200 example, DE 55 example, ARQC ARPC flow, PIN translation CA command, payment transaction flow, POS host HSM simulator",
      "path": "/end-to-end",
      "ogType": "article",
      "author": "Sourabh Kaushik"
    } },
  },
  {
    path: "compare",
    loadComponent: () => import('./compare').then((c) => c.ComparePage),
    resolve: { styles: styleBundles('longform') },
    data: { seo: {
      "title": "ISO8583Studio vs Single-Layer HSM and Crypto Tools",
      "description": "A facts-only capability table: what single-layer HSM or crypto tools cover and what ISO8583Studio covers across card, POS, ISO 8583 host and HSM.",
      "keywords": "payment test tools comparison, HSM simulator comparison, ISO 8583 simulator vs HSM tool, payment crypto tools, end to end payment test lab",
      "path": "/compare",
      "ogType": "website"
    } },
  },
  // /reference/*: EMV tag and payShield command pages (reference.routes.ts).
  ...referenceRoutes,
  // /labs and /labs/<slug>: the practice labs (labs.routes.ts).
  ...labsRoutes,
];
