import { signal } from '@angular/core';

/**
 * What the Kyber post's widgets share. The lab writes; the noise chart and the
 * cheat-check animation further down the page read. Module state is fine
 * here: widgets mount only in the browser, and the lab resets it on mount.
 */

/** Centred decryption noise of the last Decaps, all 256 coefficients. */
export const labNoise = signal<number[] | null>(null);

/** Asks the cheat-check flow to replay; `id` changes on every request. */
export const foReplay = signal<{ ok: boolean; id: number } | null>(null);

export const reducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
