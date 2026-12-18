import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { widgetMath } from '../post-widgets';
import {
  Decapsulation, Encapsulation, KeyPair, Poly, QUARTER_Q, SETS, SetId, centre, decaps, decompress, encaps,
  hex, keygen,
} from './kyber-engine';
import { foReplay, labNoise, reducedMotion } from './kyber-state';

type Tab = 'K' | 'E' | 'D';

/** One line of the trace: [plain title, the paper's formula, plain text, engineer text, values, failed?] */
type Row = [string, string, string, string, string, boolean?];

const f8 = (p: Poly, centred = false) =>
  `[${p.slice(0, 8).map((v) => (centred ? centre(v) : v)).join(', ')}, …]`;
const hx = (b: Uint8Array, n = 16) => `${hex(b.slice(0, n))}…`;
const bytes = (n: number) => `${n.toLocaleString('en-US')} B`;

/**
 * The lab: runs the paper's Kyber in the browser — KeyGen, Encaps, Decaps and
 * a one-bit tamper — and shows every intermediate value. Each Decaps feeds the
 * noise chart (labNoise) and replays the cheat-check flow (foReplay).
 *
 * The work runs on the main thread in a timeout, after the "working" state has
 * painted: the paranoid set takes a few hundred milliseconds with schoolbook
 * multiplication, which is fine for a demo.
 */
@Component({
  selector: 'app-kyber-lab',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pw-lab' },
  template: `
    <div class="pw-lab-top">
      <label class="pw-lab-set">
        <span>{{ simple() ? 'Lock size' : 'Parameter set' }}</span>
        <select [value]="setId()" (change)="choose($any($event.target).value)">
          <option value="light">Light (k = 2)</option>
          <option value="recommended">Recommended (k = 3)</option>
          <option value="paranoid">Paranoid (k = 4)</option>
        </select>
      </label>
      <div class="pw-lab-btns">
        <button type="button" class="pw-btn pw-btn--primary" [disabled]="busy()" (click)="run(doKey)">{{ simple() ? "1 · Make Asha's keys" : '1 · KeyGen' }}</button>
        <button type="button" class="pw-btn" [disabled]="busy() || !kp()" (click)="run(doEnc)">{{ simple() ? '2 · Bo locks a secret' : '2 · Encaps' }}</button>
        <button type="button" class="pw-btn" [disabled]="busy() || !en()" (click)="run(doDecHonest)">{{ simple() ? '3 · Asha unlocks' : '3 · Decaps' }}</button>
        <button type="button" class="pw-btn pw-btn--danger" [disabled]="busy() || !en()" (click)="run(doDecTamper)">{{ simple() ? '3b · Eve flips 1 bit' : '3b · Tamper 1 bit, then Decaps' }}</button>
        <button type="button" class="pw-btn pw-btn--ghost" [disabled]="busy()" (click)="runAll()">Run all</button>
      </div>
    </div>

    <dl class="pw-kpis">
      @for (k of kpis(); track k.l) { <div><dt>{{ k.l }}</dt><dd>{{ k.v }}</dd></div> }
    </dl>

    <div class="pw-tabs" role="tablist" aria-label="Lab steps">
      @for (t of tabs(); track t.id) {
        <button type="button" role="tab" class="pw-tab" [class.is-on]="tab() === t.id"
                [attr.aria-selected]="tab() === t.id" (click)="tab.set(t.id)">{{ t.label }}</button>
      }
    </div>

    <div class="pw-trace" role="tabpanel" aria-live="polite" [class.is-busy]="busy()">
      @for (r of rows(); track r.key) {
        <div class="pw-st" [class.is-bad]="r.bad" [style.animation-delay.s]="r.delay">
          <span class="pw-st-n">{{ r.n }}</span>
          <div>
            <h4 class="pw-st-title">{{ r.title }}</h4>
            <code class="pw-st-code">{{ r.code }}</code>
            <p>{{ r.text }}</p>
            @if (r.eq) { <pre class="pw-out">{{ r.eq }}</pre> }
          </div>
        </div>
      } @empty {
        <p class="pw-empty">{{ busy() ? 'Working…' : emptyText() }}</p>
      }
      @if (verdict(); as v) {
        <p class="pw-verdict" [class.is-bad]="!v.ok">{{ v.text }}</p>
      }
    </div>
  `,
})
export class KyberLab {
  protected readonly simple = signal(!widgetMath()).asReadonly();
  protected readonly setId = signal<SetId>('recommended');
  protected readonly tab = signal<Tab>('K');
  protected readonly busy = signal(false);

  protected readonly kp = signal<KeyPair | null>(null);
  protected readonly en = signal<Encapsulation | null>(null);
  private readonly de = signal<Decapsulation | null>(null);
  private readonly received = signal<Uint8Array | null>(null);
  private readonly ms = signal<number | null>(null);
  private nonce = 0;

  private readonly P = computed(() => SETS[this.setId()]);

  constructor() {
    labNoise.set(null);
    foReplay.set(null);
  }

  protected choose(id: SetId): void {
    this.setId.set(id);
    this.kp.set(null); this.en.set(null); this.de.set(null); this.ms.set(null);
    this.tab.set('K');
    labNoise.set(null);
  }

  protected run(step: () => void): void {
    this.busy.set(true);
    setTimeout(() => { try { step(); } finally { this.busy.set(false); } }, 30);
  }

  protected runAll(): void {
    const pause = reducedMotion() ? 0 : 1400;
    this.run(this.doKey);
    setTimeout(() => this.run(this.doEnc), 60 + pause);
    setTimeout(() => this.run(this.doDecHonest), 120 + 2 * pause);
  }

  protected readonly doKey = () => {
    const kp = keygen(this.P());
    this.kp.set(kp); this.en.set(null); this.de.set(null); this.ms.set(kp.ms); this.tab.set('K');
  };

  protected readonly doEnc = () => {
    const kp = this.kp();
    if (!kp) return;
    const en = encaps(this.P(), kp.pk);
    this.en.set(en); this.de.set(null); this.ms.set(en.ms); this.tab.set('E');
  };

  protected readonly doDecHonest = () => this.decap(false);
  protected readonly doDecTamper = () => this.decap(true);

  private decap(tamper: boolean): void {
    const kp = this.kp(), en = this.en();
    if (!kp || !en) return;
    const c = en.c.slice();
    if (tamper) c[0] ^= 1;
    const de = decaps(this.P(), kp, c);
    this.received.set(c);
    this.de.set(de); this.ms.set(de.ms); this.tab.set('D');
    labNoise.set(de.dec.noise);
    foReplay.set({ ok: de.ok, id: ++this.nonce });
  }

  protected readonly tabs = computed(() => {
    const s = this.simple();
    return [
      { id: 'K' as const, label: s ? "Asha's keys" : 'KeyGen' },
      { id: 'E' as const, label: s ? 'Bo locks' : 'Encaps' },
      { id: 'D' as const, label: s ? 'Asha unlocks' : 'Decaps' },
    ];
  });

  protected readonly kpis = computed(() => {
    const s = this.simple(), kp = this.kp(), en = this.en(), ms = this.ms();
    return [
      { v: kp ? bytes(kp.pk.length) : '–', l: s ? 'open padlock (public key)' : 'public key' },
      { v: en ? bytes(en.c.length) : '–', l: s ? 'locked message' : 'ciphertext' },
      { v: kp ? bytes(kp.sk.length) : '–', l: s ? "Asha's secret key" : 'secret key' },
      { v: ms != null ? `${ms.toFixed(1)} ms` : '–', l: 'last step time' },
    ];
  });

  protected readonly emptyText = computed(() => {
    if (this.tab() === 'K') return this.simple() ? "Press 1 to make Asha's keys, or Run all." : 'Press 1 · KeyGen or Run all to start.';
    if (this.tab() === 'E') return 'Not run yet. Make the keys first, then press 2.';
    return 'Not run yet. Press 3 or 3b once a message is locked.';
  });

  private readonly rawRows = computed<Row[]>(() => {
    const tab = this.tab();
    if (tab === 'K') return this.traceKey();
    if (tab === 'E') return this.traceEnc();
    return this.traceDec();
  });

  protected readonly rows = computed(() => {
    const s = this.simple(), motion = !reducedMotion();
    return this.rawRows().map((r, i) => ({
      key: `${this.tab()}-${i}-${this.ms()}`,
      n: String(i + 1), title: r[0], code: r[1], text: s ? r[2] : r[3], eq: r[4], bad: !!r[5],
      delay: motion ? i * 0.14 : 0,
    }));
  });

  protected readonly verdict = computed(() => {
    const de = this.de(), en = this.en();
    if (this.tab() !== 'D' || !de || !en) return null;
    const ok = hex(de.K) === hex(en.K);
    return {
      ok,
      text: ok
        ? (this.simple() ? 'Asha and Bo now share the same secret key ✓' : 'Shared key established ✓')
        : (this.simple() ? 'Keys differ: Eve was caught, and she cannot even tell ✗' : 'Keys differ: tampering detected ✗'),
    };
  });

  private traceKey(): Row[] {
    const kp = this.kp(), P = this.P(), k = P.k;
    if (!kp) return [];
    return [
      ['Pick two random seeds', 'ρ, σ := SHA3-512(32 random bytes)',
        'Two seeds: ρ is public and builds the big random grid, σ is private and makes the secret numbers.',
        'Two 32-byte seeds. ρ regenerates A, σ feeds the noise sampler.',
        `ρ = ${hx(kp.rho)}\nσ = ${hx(kp.sigma)}`],
      ['Grow the public grid A', 'A := Parse(SHAKE-128(ρ ‖ j ‖ i))',
        `From one short seed we grow ${(k * k * 256).toLocaleString('en-US')} random numbers. Anyone can grow the same grid from ρ, so it is never sent.`,
        `${k * k} polynomials × 256 coefficients mod 7681, by rejection sampling. Never transmitted.`,
        `A[0][0] = ${f8(kp.A[0][0])}`],
      ['Choose secret numbers and fibs', `s, e := CBD_${P.eta}(SHAKE-256(σ ‖ N))`,
        `Asha's secret numbers and her tiny fibs, all between −${P.eta} and +${P.eta}, from the coin game.`,
        `Coefficients in [−${P.eta}, ${P.eta}], variance η/2.`,
        `s[0] = ${f8(kp.s[0], true)}\ne[0] = ${f8(kp.e[0], true)}`],
      ['Write the clues', 't := A·s + e',
        'Multiply the grid by the secrets and add the fibs. These are the clues, and they look like pure noise.',
        'The Module-LWE sample.',
        `t[0] = ${f8(kp.tRaw[0])}`],
      ['Round them to save space', `t := Compress_q(t, ${P.dt})`,
        `Read each clue "in hours": keep ${P.dt} of 13 bits.`,
        `Saves ${((k * 256 * 2) / 8).toLocaleString('en-US')} bytes; decompressed values are off by at most ±2.`,
        `compressed   = ${f8(kp.tC[0])}\ndecompressed = ${f8(kp.tC[0].map((v) => decompress(v, P.dt)))}`],
      ['Publish the open padlock', 'pk := (t, ρ),  sk := (s, pk, H(pk), z)',
        'The clues plus the seed are the public padlock. Asha keeps the secrets, plus a spare random z for fake keys.',
        'sk also stores pk, H(pk) and z for implicit rejection.',
        `pk = ${bytes(kp.pk.length)}  ${hx(kp.pk)}\nsk = ${bytes(kp.sk.length)}\nz  = ${hx(kp.z)}`],
    ];
  }

  private traceEnc(): Row[] {
    const en = this.en(), P = this.P();
    if (!en) return [];
    const e = en.enc;
    return [
      ['Bo picks a random message', 'm ← {0,1}²⁵⁶',
        '256 random yes/no bits. They become the shared key later.',
        'Fresh 256-bit message; it seeds the key, it is not the key.',
        `m = ${hex(en.m)}`],
      ['Turn it into dice and a check value', '(K̂, r, d) := G(H(pk), m)',
        'Hashing the message gives a pre-key, the "dice" Bo will use, and a check value. Same message, same dice: that is how Asha can check later.',
        "Coins r make encryption deterministic in m; d is the paper's extra hash.",
        `K̂ = ${hx(en.Kh)}\nr  = ${hx(en.r)}\nd  = ${hx(en.d)}`],
      ['Bo makes his own secrets and fibs', `r, e₁, e₂ := CBD_${P.eta}(SHAKE-256(r ‖ N))`,
        'Small numbers again, from the coin game.',
        'Sender secret and errors, all derived from the coins.',
        `r[0]  = ${f8(e.r[0], true)}\ne₁[0] = ${f8(e.e1[0], true)}\ne₂    = ${f8(e.e2, true)}`],
      ['Write fresh clues', `u := Compress(Aᵀ·r + e₁, ${P.du})`,
        "New clues with Bo's secrets inside, rounded to 11 bits.",
        'A Module-LWE sample with secret r.',
        `Aᵀr + e₁ [0] = ${f8(e.uRaw[0])}\nu[0] (11-bit) = ${f8(e.uC[0])}`],
      ['Hide each bit on the clock', `v := Compress(tᵀ·r + e₂ + ⌈q/2⌋·m, ${P.dv})`,
        'Each bit points the hand at 12 (0) or 6 (3841), then gets buried under a big random turn only Asha can undo.',
        'Message encoded as 0 or 3841, masked by tᵀr; 3 bits kept.',
        `m as clock   = ${f8(e.mp)}\nhidden       = ${f8(e.vRaw)}\nv (3-bit)    = ${f8(e.vC)}`],
      ['Send it and make the key', 'c := (u, v, d),  K := H(K̂, H(c))',
        "The locked message goes to Asha. Bo's key is tied to this exact message.",
        'The shared key binds the pre-key to this exact ciphertext.',
        `c = ${bytes(en.c.length)}  ${hx(en.c)}\nK = ${hex(en.K)}`],
    ];
  }

  private traceDec(): Row[] {
    const de = this.de(), en = this.en(), c = this.received();
    if (!de || !en || !c) return [];
    const d = de.dec;
    const same = hex(d.m) === hex(en.m);
    const max = Math.max(...d.noise.map(Math.abs));
    let diff = -1;
    for (let i = 0; i < c.length; i++) if (c[i] !== de.c2[i]) { diff = i; break; }
    const tampered = c[0] !== en.c[0];

    const rows: Row[] = [];
    if (tampered) {
      rows.push(['Eve flips one bit', 'c[0] ^= 1',
        'Eve changes the very last bit of the first byte on the way.',
        'The lowest bit of the first byte of u is flipped in transit: one coefficient of u moves by about 4 of 7681.',
        `original byte 0 = ${en.c[0]}   tampered = ${c[0]}`, true]);
    }
    rows.push(
      ['Unpack the message', 'u, v := Decompress(c)',
        'Turn the short "hours" back into full-size numbers.',
        'Expand u and v back to full-size coefficients, approximately.',
        `u[0] = ${f8(d.u[0])}\nv    = ${f8(d.v)}`],
      ['Read each bit on the clock', "w := v − sᵀ·u,  m′ := Compress_q(w, 1)",
        `Asha's secrets cancel the big random turn. Each number lands near 12 or near 6. Biggest wiggle this time: ${max}, far from the 1920 danger line.`,
        `The large terms cancel. Each coefficient lands near 0 or 3841. max |noise| = ${max}, against the 1920 bound.`,
        `w    = ${f8(d.w)}\nbits = ${f8(d.bits)}\nm′   = ${hex(d.m)}\nm′ = m ? ${same ? 'yes' : 'no'}`],
      ['Roll the same dice', "(K̂′, r′, d′) := G(H(pk), m′)",
        'Asha rolls the dice exactly as Bo did.',
        'Re-derive the coins exactly as the sender did.',
        `K̂′ = ${hx(de.Kh)}\nr′ = ${hx(de.r)}`],
      ['Build a copy', "c′ := (Enc(pk, m′; r′), d′)",
        'She writes the whole message again herself.',
        'Re-encrypt m′ with the re-derived coins. An honest ciphertext is rebuilt byte for byte.',
        `c′ = ${hx(de.c2)}\nc  = ${hx(c)}`],
      ['Compare copy and original', 'c′ = c ?',
        de.ok ? 'Every byte matches, so the message is real.'
          : `They differ at byte ${diff}. ${same ? 'The bits even read the same, but the copy check still caught the change.' : 'The message was changed.'}`,
        de.ok ? 'Every byte matches: the ciphertext is genuine.'
          : `Mismatch at byte ${diff}. ${same ? 'Decryption still produced the same m; the re-encryption check caught it.' : 'The ciphertext was modified.'}`,
        '', !de.ok],
      [de.ok ? 'Make the shared key' : 'Hand back a fake key',
        de.ok ? 'K := H(K̂′, H(c))' : 'K := H(z, H(c))   (implicit rejection)',
        de.ok ? 'Asha and Bo now hold the same 256-bit key.' : 'A random-looking key from the spare z. No error is shown, so Eve learns nothing.',
        de.ok ? 'Both sides hold the same 256-bit key.' : 'A pseudo-random key from the secret z. No error is returned.',
        `receiver K = ${hex(de.K)}\nsender   K = ${hex(en.K)}`, !de.ok],
    );
    return rows;
  }
}

/**
 * The 256 decryption-noise values of the lab's last Decaps, as a swarm
 * against the ±q/4 lines where a bit would decode wrongly.
 */
@Component({
  selector: 'app-kyber-noise',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pw-card pw-noise' },
  template: `
    <div class="pw-swarm" role="img" [attr.aria-label]="text()">
      <span class="pw-swarm-line pw-swarm-line--l"></span>
      <span class="pw-swarm-mid"></span>
      <span class="pw-swarm-line pw-swarm-line--r"></span>
      @for (d of dots(); track $index) {
        <i [style.left.%]="d.x" [style.top.%]="d.y"></i>
      }
    </div>
    <div class="pw-swarm-axis"><span>−1920 · wrong</span><span>0 · perfect</span><span>wrong · +1920</span></div>
    <p class="pw-caption" aria-live="polite">{{ text() }}</p>
  `,
})
export class KyberNoise {
  private readonly math = widgetMath();
  protected readonly dots = computed(() => {
    const noise = labNoise();
    if (!noise) return [];
    let seed = 3;
    const r = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    return noise.map((v) => ({
      x: ((Math.max(-QUARTER_Q, Math.min(QUARTER_Q, v)) + QUARTER_Q) / (2 * QUARTER_Q)) * 100,
      y: +(12 + r() * 76).toFixed(1),
    }));
  });

  protected readonly text = computed(() => {
    const noise = labNoise();
    if (!noise) return 'Unlock a message in the lab above to fill this chart.';
    const max = Math.max(...noise.map(Math.abs)), pct = Math.round((max / QUARTER_Q) * 100);
    return this.math
      ? `256 coefficients. max |noise| = ${max} (${pct}% of q/4). Every bit decoded correctly.`
      : `Biggest wiggle: ${max} out of 1920. That is only ${pct}% of the way to a mistake.`;
  });
}
