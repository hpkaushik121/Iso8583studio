import {
  ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, untracked,
} from '@angular/core';
import { widgetMath } from '../post-widgets';
import { Q, compress, decompress, centre } from './kyber-engine';
import { foReplay, reducedMotion } from './kyber-state';

/**
 * The small concept demos of the Kyber post, one component per placeholder.
 * Each is self-contained. A placeholder with data-mode="math" gets the
 * paper's terms (`eng`), any other plain words.
 */

/** setTimeout that is cleared when the component goes away. */
function timers() {
  const ids = new Set<ReturnType<typeof setTimeout>>();
  inject(DestroyRef).onDestroy(() => ids.forEach(clearTimeout));
  return {
    after(ms: number, fn: () => void) {
      const id = setTimeout(() => { ids.delete(id); fn(); }, reducedMotion() ? 0 : ms);
      ids.add(id);
    },
    clear() { ids.forEach(clearTimeout); ids.clear(); },
  };
}

/* ---- 1. The fruit puzzle: Learning With Errors at k = 1, n = 2 ---------- */

const CLUES: [number, number, number, number, string][] = [
  [2, 1, 8, 9, '+1'], [1, 3, 9, 8, '−1'], [4, 2, 16, 17, '+1'],
];

@Component({
  selector: 'app-kyber-puzzle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pw-card pw-puzzle' },
  template: `
    <div class="pw-head">
      <span class="pw-k">{{ eng ? 'LWE with k = 1, n = 2' : 'Guess my secret prices' }}</span>
      <label class="pw-switch">
        <input type="checkbox" [checked]="fibs()" (change)="fibs.set($any($event.target).checked)">
        <span class="pw-switch-track" aria-hidden="true"></span>
        {{ eng ? 'Errors e ∈ {−1, +1}' : 'Fibs' }} {{ fibs() ? 'on' : 'off' }}
      </label>
    </div>

    <div class="pw-puzzle-grid">
      <div class="pw-guess">
        @for (g of guessers(); track g.key) {
          <div class="pw-stepper">
            <span class="pw-fruit" [attr.data-fruit]="g.key" aria-hidden="true">{{ g.mark }}</span>
            <span class="pw-stepper-name">{{ g.name }}</span>
            <button type="button" class="pw-step" (click)="step(g.key, -1)" [attr.aria-label]="'Lower ' + g.name">−</button>
            <output class="pw-stepper-v">{{ g.v }}</output>
            <button type="button" class="pw-step" (click)="step(g.key, 1)" [attr.aria-label]="'Raise ' + g.name">+</button>
          </div>
        }
      </div>
      <ul class="pw-clues">
        @for (c of clues(); track $index) {
          <li class="pw-clue" [class.is-ok]="c.ok">
            <span class="pw-clue-text">{{ c.text }}</span>
            <span class="pw-clue-got">your guess gives {{ c.got }}</span>
            <span class="pw-chip" [class.pw-chip--ok]="c.ok" [class.pw-chip--bad]="!c.ok">{{ c.verdict }}</span>
          </li>
        }
      </ul>
    </div>
    <p class="pw-msg" [class.is-good]="solved()" aria-live="polite">{{ message() }}</p>
  `,
})
export class KyberPuzzle {
  protected readonly eng = widgetMath();
  protected readonly fibs = signal(false);
  private readonly a = signal(1);
  private readonly b = signal(1);

  protected readonly guessers = computed(() => [
    { key: 'a' as const, mark: 'A', name: this.eng ? 's₀ (apple)' : 'apple price', v: this.a() },
    { key: 'b' as const, mark: 'B', name: this.eng ? 's₁ (banana)' : 'banana price', v: this.b() },
  ]);

  protected readonly clues = computed(() => CLUES.map(([x, y, honest, fibbed, fib]) => {
    const rhs = this.fibs() ? fibbed : honest;
    const got = x * this.a() + y * this.b();
    const ok = got === rhs;
    return {
      text: `${x} apples + ${y} bananas = ${rhs}${this.fibs() ? ` (${fib} fib)` : ''}`,
      got, ok, verdict: ok ? 'fits ✓' : Math.abs(got - rhs) === 1 ? 'so close' : 'no',
    };
  }));

  protected readonly solved = computed(() => this.clues().every((c) => c.ok));
  protected readonly message = computed(() => this.solved()
    ? 'You cracked it! Apples cost 3 and bananas cost 2.'
    : this.fibs()
      ? 'With fibs on, no prices fit every clue. That is the whole trick.'
      : 'Find prices that fit all three clues.');

  protected step(key: 'a' | 'b', d: number): void {
    const s = key === 'a' ? this.a : this.b;
    s.update((v) => Math.max(0, Math.min(9, v + d)));
  }
}

/* ---- 2. Coins: the centred binomial distribution, η = 4 ---------------- */

const ETA = 4;
const flip = () => (crypto.getRandomValues(new Uint8Array(1))[0] & 1);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

@Component({
  selector: 'app-kyber-coins',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pw-card pw-coins' },
  template: `
    <div class="pw-coin-rows" [class.is-flipping]="flipping()">
      <div class="pw-coin-row">
        <span class="pw-coin-who">{{ eng ? 'aᵢ' : 'You' }}</span>
        @for (v of a(); track $index) { <span class="pw-coin" [class.is-one]="v">{{ v }}</span> }
      </div>
      <div class="pw-coin-row">
        <span class="pw-coin-who">{{ eng ? 'bᵢ' : 'Me' }}</span>
        @for (v of b(); track $index) { <span class="pw-coin pw-coin--b" [class.is-one]="v">{{ v }}</span> }
      </div>
      <p class="pw-coin-sum"><span>{{ sumA() }} − {{ sumB() }} =</span><b>{{ result() > 0 ? '+' : '' }}{{ result() }}</b></p>
    </div>
    <div class="pw-actions">
      <button type="button" class="pw-btn pw-btn--primary" (click)="once()">Flip once</button>
      <button type="button" class="pw-btn" (click)="thousand()">Sample 1,000</button>
      <button type="button" class="pw-btn pw-btn--ghost" (click)="reset()">Reset</button>
    </div>
    <div class="pw-piles" role="img" [attr.aria-label]="'Histogram of ' + total() + ' samples between −4 and +4'">
      @for (p of piles(); track p.label) {
        <div class="pw-pile" [class.is-zero]="p.label === '0'">
          <span class="pw-pile-bar" [style.height.%]="p.h"></span>
          <span class="pw-pile-n">{{ p.n }}</span>
          <span class="pw-pile-l">{{ p.label }}</span>
        </div>
      }
    </div>
    <p class="pw-caption">Where the fibs land · {{ total().toLocaleString('en-US') }} samples</p>
  `,
})
export class KyberCoins {
  protected readonly eng = widgetMath();
  protected readonly a = signal([0, 1, 1, 0]);
  protected readonly b = signal([1, 0, 0, 0]);
  protected readonly flipping = signal(false);
  private readonly hist = signal(new Array<number>(9).fill(0));
  private readonly t = timers();

  protected readonly sumA = computed(() => sum(this.a()));
  protected readonly sumB = computed(() => sum(this.b()));
  protected readonly result = computed(() => this.sumA() - this.sumB());
  protected readonly total = computed(() => sum(this.hist()));
  protected readonly piles = computed(() => {
    const h = this.hist(), mx = Math.max(1, ...h);
    return h.map((n, i) => ({ n, h: (n / mx) * 100, label: `${i - 4 > 0 ? '+' : ''}${i - 4}` }));
  });

  protected once(): void {
    this.flipping.set(true);
    this.t.after(220, () => {
      const a = Array.from({ length: ETA }, flip), b = Array.from({ length: ETA }, flip);
      this.a.set(a); this.b.set(b);
      this.add([sum(a) - sum(b)]);
      this.flipping.set(false);
    });
  }

  protected thousand(): void {
    for (let batch = 0; batch < 10; batch++) {
      this.t.after(batch * 70, () => this.add(Array.from({ length: 100 }, () => {
        let v = 0;
        for (let j = 0; j < ETA; j++) v += flip() - flip();
        return v;
      })));
    }
  }

  protected reset(): void { this.t.clear(); this.hist.set(new Array<number>(9).fill(0)); }

  private add(values: number[]): void {
    this.hist.update((h) => { const next = [...h]; for (const v of values) next[v + 4]++; return next; });
  }
}

/* ---- 3. The clock: one bit at 12 or 6, read by which half -------------- */

@Component({
  selector: 'app-kyber-clock',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pw-card pw-clock' },
  template: `
    <div class="pw-clock-grid">
      <svg viewBox="0 0 200 200" class="pw-dial" role="img"
           [attr.aria-label]="'Clock: the hand points at ' + round(norm()) + ' degrees; Asha reads ' + (readYes() ? 'yes' : 'no')">
        <path d="M100 100 L10 100 A90 90 0 0 1 190 100 Z" class="pw-dial-no" />
        <path d="M100 100 L190 100 A90 90 0 0 1 10 100 Z" class="pw-dial-yes" />
        <circle cx="100" cy="100" r="90" class="pw-dial-rim" />
        @for (t of ticks; track t.a) {
          <line x1="100" [attr.y1]="12" x2="100" [attr.y2]="12 + t.h" [attr.transform]="'rotate(' + t.a + ' 100 100)'"
                class="pw-dial-tick" [style.opacity]="t.o" />
        }
        <line x1="10" y1="100" x2="190" y2="100" class="pw-dial-edge" />
        <text x="100" y="36" class="pw-dial-label">12 · {{ eng ? '0' : 'NO' }}</text>
        <text x="100" y="172" class="pw-dial-label">6 · {{ eng ? '⌈q/2⌋' : 'YES' }}</text>
        <g class="pw-dial-hand" [style.transform]="'rotate(' + angle() + 'deg)'" [class.is-wrong]="wrong()">
          <line x1="100" y1="100" x2="100" y2="24" />
          <circle cx="100" cy="24" r="5" />
        </g>
        <circle cx="100" cy="100" r="5" class="pw-dial-pin" />
      </svg>

      <div class="pw-clock-ctl">
        <div class="pw-seg pw-seg--small" role="radiogroup" aria-label="Bit to send">
          <button type="button" role="radio" class="pw-seg-btn" [class.is-on]="bit() === 0" [attr.aria-checked]="bit() === 0" (click)="pick(0)">Send NO</button>
          <button type="button" role="radio" class="pw-seg-btn" [class.is-on]="bit() === 1" [attr.aria-checked]="bit() === 1" (click)="pick(1)">Send YES</button>
        </div>
        <label class="pw-range">
          <span>{{ eng ? 'Noise magnitude' : 'How big are the fibs?' }} <b>{{ sizeLabel() }}</b></span>
          <input type="range" min="0" max="100" [value]="size()" (input)="size.set(+$any($event.target).value)">
        </label>
        <button type="button" class="pw-btn pw-btn--primary" (click)="send()">Bo sends it</button>
        <p class="pw-msg" [class.is-good]="sent() && !wrong()" [class.is-bad]="wrong()" aria-live="polite">{{ message() }}</p>
        <div class="pw-eve">
          <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" /><line x1="20" y1="20" x2="20" y2="6" class="pw-eve-hand" /></svg>
          <span>What Eve sees without the secret: a hand spinning at random.</span>
        </div>
      </div>
    </div>
  `,
})
export class KyberClock {
  protected readonly eng = widgetMath();
  protected readonly round = Math.round;
  protected readonly bit = signal(1);
  protected readonly size = signal(30);
  private readonly wobble = signal(0);
  protected readonly sent = signal(false);
  protected readonly ticks = Array.from({ length: 12 }, (_, i) => ({ a: i * 30, h: i % 3 === 0 ? 14 : 7, o: i % 3 === 0 ? .85 : .4 }));

  protected readonly angle = computed(() => this.bit() * 180 + this.wobble());
  protected readonly norm = computed(() => ((this.angle() % 360) + 360) % 360);
  protected readonly readYes = computed(() => this.norm() > 90 && this.norm() < 270);
  protected readonly wrong = computed(() => this.sent() && this.readYes() !== (this.bit() === 1));
  protected readonly sizeLabel = computed(() => {
    const deg = Math.round((this.size() / 100) * 150);
    return this.eng ? `up to ±${Math.round((deg / 360) * Q)} of 7681` : `up to ${deg}°`;
  });
  protected readonly message = computed(() => {
    if (!this.sent()) return 'Pick yes or no, then press "Bo sends it".';
    const read = this.readYes() ? 'YES' : 'NO';
    if (this.wrong()) return `Oops! The wiggle passed a quarter turn, so Asha read ${read}. Kyber keeps fibs much smaller than this.`;
    return `Asha reads ${read} ✓ (the hand wiggled ${Math.round(Math.abs(this.wobble()))}°, and the danger line is 90°)`;
  });

  protected pick(b: number): void { this.bit.set(b); this.wobble.set(0); this.sent.set(false); }

  protected send(): void {
    const max = (this.size() / 100) * 150;
    this.wobble.set((Math.random() * 2 - 1) * max);
    this.sent.set(true);
  }
}

/* ---- 4. Compression: read the clock in hours, not seconds -------------- */

const DS = [
  { d: 1, label: 'd = 1 · message' },
  { d: 3, label: 'd = 3 · v' },
  { d: 11, label: 'd = 11 · t and u' },
];

@Component({
  selector: 'app-kyber-compress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pw-card pw-compress' },
  template: `
    <div class="pw-compress-grid">
      <svg viewBox="0 0 200 200" class="pw-ring" role="img"
           [attr.aria-label]="'x = ' + x() + ' rounds to ' + back() + ' after keeping ' + d() + ' bits'">
        <circle cx="100" cy="100" r="85" class="pw-ring-track" />
        @for (m of marks(); track $index) { <circle [attr.cx]="m.x" [attr.cy]="m.y" r="3" class="pw-ring-mark" /> }
        <line [attr.x1]="px().x" [attr.y1]="px().y" [attr.x2]="pb().x" [attr.y2]="pb().y" class="pw-ring-gap" />
        <circle [attr.cx]="px().x" [attr.cy]="px().y" r="7" class="pw-ring-x" />
        <circle [attr.cx]="pb().x" [attr.cy]="pb().y" r="5" class="pw-ring-back" />
        <text x="100" y="96" class="pw-ring-big">{{ buckets() }}</text>
        <text x="100" y="114" class="pw-ring-small">marks</text>
      </svg>
      <div>
        <label class="pw-range">
          <span>Number x = <b>{{ x() }}</b> of 7681</span>
          <input type="range" min="0" max="7680" [value]="x()" (input)="x.set(+$any($event.target).value)">
        </label>
        <div class="pw-seg pw-seg--small" role="radiogroup" aria-label="Bits kept">
          @for (o of options; track o.d) {
            <button type="button" role="radio" class="pw-seg-btn" [class.is-on]="d() === o.d" [attr.aria-checked]="d() === o.d" (click)="d.set(o.d)">{{ o.label }}</button>
          }
        </div>
        <pre class="pw-out">{{ readout() }}</pre>
      </div>
    </div>
  `,
})
export class KyberCompress {
  protected readonly eng = widgetMath();
  protected readonly options = DS;
  protected readonly x = signal(2900);
  protected readonly d = signal(3);

  protected readonly sent = computed(() => compress(this.x(), this.d()));
  protected readonly back = computed(() => decompress(this.sent(), this.d()));
  protected readonly err = computed(() => centre(this.back() - this.x()));
  protected readonly buckets = computed(() => (2 ** this.d()).toLocaleString('en-US'));

  private readonly at = (v: number) => {
    const a = (v / Q) * 2 * Math.PI - Math.PI / 2;
    return { x: +(100 + 85 * Math.cos(a)).toFixed(2), y: +(100 + 85 * Math.sin(a)).toFixed(2) };
  };
  protected readonly px = computed(() => this.at(this.x()));
  protected readonly pb = computed(() => this.at(this.back()));
  protected readonly marks = computed(() => {
    const n = 2 ** this.d();
    return n > 64 ? [] : Array.from({ length: n }, (_, i) => this.at(decompress(i, this.d())));
  });
  protected readonly readout = computed(() => {
    const d = this.d(), e = this.err();
    return this.eng
      ? `Compress_q(${this.x()}, ${d}) = ⌈(2^${d}/q)·x⌋ mod 2^${d} = ${this.sent()}\n`
        + `Decompress_q(${this.sent()}, ${d}) = ⌈(q/2^${d})·y⌋ = ${this.back()}\n`
        + `error = ${e >= 0 ? '+' : ''}${e}   (|error| ≤ ${Math.round(Q / 2 ** (d + 1))})`
      : `sent: ${this.sent()}  (${d} bits, not 13)\n`
        + `back: ${this.back()}\n`
        + `off by ${Math.abs(e)}  (never more than ${Math.round(Q / 2 ** (d + 1))})`;
  });
}

/* ---- 5. The cheat check: re-encrypt and compare (Fujisaki–Okamoto) ----- */

@Component({
  selector: 'app-kyber-fo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pw-card pw-fo' },
  template: `
    <ol class="pw-flow">
      @for (c of cells(); track $index) {
        <li class="pw-flow-step" [class.is-on]="c.on" [class.is-ok]="c.state === 'ok'" [class.is-bad]="c.state === 'bad'">
          <b>{{ c.head }}</b><span>{{ c.body }}</span>
        </li>
      }
    </ol>
    <div class="pw-actions">
      <button type="button" class="pw-btn" (click)="play(true)">Play an honest message</button>
      <button type="button" class="pw-btn pw-btn--danger" (click)="play(false)">Play Eve's changed message</button>
    </div>
  `,
})
export class KyberFoFlow {
  protected readonly eng = widgetMath();
  private readonly stepAt = signal(-1);
  private readonly ok = signal(true);
  private readonly t = timers();

  protected readonly cells = computed(() => {
    const simple = !this.eng, at = this.stepAt(), ok = this.ok();
    const heads = simple
      ? ['1 · Open it', '2 · Same dice', '3 · Build a copy', '4 · Compare', '5 · Key']
      : ['1 · Decrypt', '2 · Re-derive', '3 · Re-encrypt', '4 · Compare', '5 · Output'];
    const bodies = simple
      ? ['Read the bits on the clock', 'Roll the dice Bo would roll', 'Write the letter again', 'Copy = arrived?', 'Which key?']
      : ['m′ = Dec(s, c)', 'K̂′, r′, d′ = G(H(pk), m′)', 'c′ = Enc(pk, m′; r′)', 'c′ = c ?', 'K'];
    return heads.map((head, i) => {
      const on = at >= i;
      let body = bodies[i];
      if (i === 3 && on) body = ok ? (simple ? 'Match ✓' : 'c′ = c ✓') : (simple ? 'Different ✗' : 'c′ ≠ c ✗');
      if (i === 4 && on) {
        body = ok ? (simple ? 'The real shared key' : 'K = H(K̂′, H(c))')
          : (simple ? 'A fake key. Eve learns nothing' : 'K = H(z, H(c)), implicit rejection');
      }
      return { head, body, on, state: on && i >= 3 ? (ok ? 'ok' : 'bad') : '' };
    });
  });

  constructor() {
    // The lab's Decaps replays this with the result it actually got.
    effect(() => {
      const req = foReplay();
      if (req) untracked(() => this.play(req.ok));
    });
  }

  protected play(ok: boolean): void {
    this.t.clear();
    this.ok.set(ok);
    this.stepAt.set(-1);
    for (let i = 0; i < 5; i++) this.t.after(450 * (i + 1), () => this.stepAt.set(i));
  }
}

/* ---- 6. NTT: the butterfly network ------------------------------------ */

const BX = [40, 190, 340, 490];
const BY = (i: number) => 22 + i * 26;

@Component({
  selector: 'app-kyber-ntt',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pw-card pw-ntt' },
  template: `
    <svg viewBox="0 0 530 240" class="pw-bfly" role="img" aria-label="8-point NTT butterfly network with three stages">
      @for (l of lines(); track $index) {
        <line [attr.x1]="l.x1" [attr.y1]="l.y1" [attr.x2]="l.x2" [attr.y2]="l.y2"
              [class.is-cross]="l.cross" [class.is-on]="l.on" />
      }
      @for (n of nodes(); track $index) {
        <circle [attr.cx]="n.x" [attr.cy]="n.y" r="5.5" [class.is-on]="n.on" />
      }
      @for (s of stageLabels; track $index) {
        <text [attr.x]="s.x" y="232">{{ s.t }}</text>
      }
    </svg>
    <div class="pw-actions">
      <button type="button" class="pw-btn pw-btn--primary" (click)="play()">Watch the pairs meet</button>
      <span class="pw-note">8-point example. Kyber's NTT has 256 points and 8 stages.</span>
    </div>
    <div class="pw-bars">
      <div class="pw-bar"><span>Schoolbook</span><i style="width:100%"></i><b>65,536</b></div>
      <div class="pw-bar pw-bar--hot"><span>NTT route</span><i style="width:5.1%"></i><b>3,328</b></div>
    </div>
  `,
})
export class KyberNtt {
  private readonly stage = signal(-1);
  private readonly t = timers();
  protected readonly stageLabels = ['input', 'stage 1', 'stage 2', 'stage 3'].map((t, i) => ({ t, x: BX[i] }));

  protected readonly lines = computed(() => {
    const out: { x1: number; y1: number; x2: number; y2: number; cross: boolean; on: boolean }[] = [];
    for (let st = 0; st < 3; st++) {
      const h = 4 >> st, on = this.stage() === st;
      for (let i = 0; i < 8; i++) {
        const j = Math.floor(i / h) % 2 === 0 ? i + h : i - h;
        out.push({ x1: BX[st], y1: BY(i), x2: BX[st + 1], y2: BY(i), cross: false, on });
        out.push({ x1: BX[st], y1: BY(i), x2: BX[st + 1], y2: BY(j), cross: true, on });
      }
    }
    return out;
  });

  protected readonly nodes = computed(() => {
    const out: { x: number; y: number; on: boolean }[] = [];
    for (let c = 0; c < 4; c++) for (let i = 0; i < 8; i++) out.push({ x: BX[c], y: BY(i), on: c > 0 && this.stage() >= c - 1 });
    return out;
  });

  protected play(): void {
    this.t.clear();
    for (let st = 0; st < 3; st++) this.t.after(st * 850, () => this.stage.set(st));
    this.t.after(3 * 850 + 600, () => this.stage.set(-1));
  }
}
