/**
 * Lab progress, kept in this browser's localStorage and nowhere else: no
 * account, no server. One key holds every lab:
 *
 *   iso8583_labs = { "<lab slug>": { "c": ["<check id>", …], "s": "2026-12-17", "d": "2026-12-17" } }
 *
 * `c` is the checks passed, `s` the day the lab was started, `d` the day its
 * last check passed. Only ids and dates are stored, never what was pasted.
 *
 * Every function is a no-op (or returns empty) when storage is unavailable:
 * during prerender, in a private window that blocks it, or with cookies off.
 * Callers run them from afterNextRender or a click, never during render.
 */
import { LABS, Lab } from './labs.data';

const KEY = 'iso8583_labs';

export interface LabState { c: string[]; s?: string; d?: string; }
export type LabProgress = Record<string, LabState>;

const today = (): string => new Date().toISOString().slice(0, 10);

function storage(): Storage | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

export function readProgress(): LabProgress {
  const ls = storage();
  if (!ls) return {};
  try {
    const raw = JSON.parse(ls.getItem(KEY) || '{}') as unknown;
    if (!raw || typeof raw !== 'object') return {};
    const out: LabProgress = {};
    for (const lab of LABS) {
      const s = (raw as Record<string, unknown>)[lab.slug] as Partial<LabState> | undefined;
      if (!s || typeof s !== 'object') continue;
      const ids = new Set(lab.checks.map((c) => c.id));
      out[lab.slug] = {
        c: Array.isArray(s.c) ? s.c.filter((id): id is string => typeof id === 'string' && ids.has(id)) : [],
        ...(typeof s.s === 'string' ? { s: s.s } : {}),
        ...(typeof s.d === 'string' ? { d: s.d } : {}),
      };
    }
    return out;
  } catch { return {}; }
}

function write(p: LabProgress): void {
  try { storage()?.setItem(KEY, JSON.stringify(p)); } catch { /* full or blocked */ }
}

/** The lab was opened in earnest (a tool link or a check box). */
export function markStarted(lab: Lab): void {
  const p = readProgress();
  if (p[lab.slug]?.s) return;
  p[lab.slug] = { ...p[lab.slug], c: p[lab.slug]?.c ?? [], s: today() };
  write(p);
}

/** Records a passed check; answers whether this pass completed the lab for the first time. */
export function markPassed(lab: Lab, checkId: string): boolean {
  const p = readProgress();
  const state: LabState = p[lab.slug] ?? { c: [] };
  const wasDone = isDone(lab, state);
  if (!state.c.includes(checkId)) state.c = [...state.c, checkId];
  state.s ??= today();
  const nowDone = isDone(lab, state);
  if (nowDone && !wasDone) state.d = today();
  p[lab.slug] = state;
  write(p);
  return nowDone && !wasDone;
}

export function isDone(lab: Lab, state: LabState | undefined): boolean {
  return !!state && lab.checks.every((c) => state.c.includes(c.id));
}

export function resetProgress(): void {
  try { storage()?.removeItem(KEY); } catch { /* blocked */ }
}
