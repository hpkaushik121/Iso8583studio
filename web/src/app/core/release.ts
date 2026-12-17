import { LATEST_RELEASE, ReleaseAsset } from '../content/release.generated';

/**
 * The release facts a page states: the current version, when it shipped and
 * which version the installers are built from. One place, so the provenance
 * strip on the heroes, the versions page and the hero mockup cannot disagree.
 *
 * Two versions, from two sources:
 *  - `version` / `date` are the current SOURCE release, the newest version tag
 *    in the repository. Bump these by hand with each tag.
 *  - `installers` and everything in INSTALLERS are the newest release PUBLISHED
 *    on GitHub with a .dmg and an .exe. tools/build-release.mjs reads that at
 *    build time, so publishing a release (.github/workflows/release.yml) moves
 *    every download link forward with no change here.
 */
export const RELEASE = {
  /** Current source release. */
  version: '1.0.19',
  /** ISO date of that release. */
  date: '2026-12-17',
  /** The same date as readers see it. */
  dateLabel: 'Dec 17, 2026',
  /** What changed in it, as the milestone lists put it. */
  summary: 'HSM simulator answers CW, CY and KQ: CVV generation and verification, ARQC verification and ARPC generation.',
  /** The version the Windows and macOS installers are built from. */
  installers: LATEST_RELEASE.version,
  license: 'AGPL v3',
  licenseUrl: 'https://github.com/hpkaushik121/Iso8583studio/blob/main/LICENSE',
} as const;

/** The published installers: version, date, direct asset URLs and checksums. */
export const INSTALLERS = LATEST_RELEASE;

/** True once the published installers are the current source release. */
export const INSTALLERS_CURRENT = LATEST_RELEASE.version === RELEASE.version;

/** The installers that have a published SHA-256, for the checksum table. */
export const INSTALLER_SUMS: readonly { file: string; sha256: string }[] =
  [LATEST_RELEASE.dmg, LATEST_RELEASE.dmgArm, LATEST_RELEASE.exe, LATEST_RELEASE.deb]
    .filter((a): a is ReleaseAsset & { sha256: string } => !!a?.sha256)
    .map((a) => ({ file: a.file, sha256: a.sha256 }));
