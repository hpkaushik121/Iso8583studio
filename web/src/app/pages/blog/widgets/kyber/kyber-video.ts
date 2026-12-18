import { ChangeDetectionStrategy, Component, ElementRef, computed, signal, viewChild } from '@angular/core';

const CHAPTERS: [number, string][] = [
  [0, 'Intro'], [9.65, 'The problem'], [24.7, 'The puzzle'], [43.3, 'Tiny fibs'],
  [54.6, 'Yes or no clock'], [70.33, 'Why Eve is stuck'], [82.75, 'Shorter messages'],
  [94.72, 'Catching a cheat'], [110.15, 'Real world'], [124.09, 'Your turn'],
];

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/**
 * The narrated two-minute explainer, with a chapter strip that seeks the video
 * and follows it as it plays. preload="none": the 6 MB file is fetched only
 * when the reader presses play or picks a chapter.
 */
@Component({
  selector: 'app-kyber-video',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pw-video' },
  template: `
    <div class="pw-video-frame">
      <video #video controls playsinline preload="none"
             poster="/media/poster/kyber-explained-1280.webp"
             (timeupdate)="now.set(video.currentTime)"
             aria-label="Narrated explainer: how Kyber keeps secrets safe from quantum computers">
        <source src="/media/video/kyber-explained-720.mp4" type="video/mp4">
      </video>
    </div>
    <ol class="pw-chapters" aria-label="Video chapters">
      @for (c of chapters; track c.at; let i = $index) {
        <li>
          <button type="button" class="pw-chapter" [class.is-on]="current() === i" (click)="seek(c.at)">
            <span class="pw-chapter-t">{{ c.time }}</span>{{ c.label }}
          </button>
        </li>
      }
    </ol>
    <p class="pw-caption">2:12 · narrated, with captions · made for all ages</p>
  `,
})
export class KyberVideo {
  protected readonly chapters = CHAPTERS.map(([at, label]) => ({ at, label, time: clock(at) }));
  protected readonly now = signal(0);
  protected readonly current = computed(() => {
    const t = this.now();
    let at = 0;
    this.chapters.forEach((c, i) => { if (t >= c.at) at = i; });
    return at;
  });

  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');

  protected seek(at: number): void {
    const v = this.video().nativeElement;
    v.currentTime = at + 0.05;
    this.now.set(at);
    v.play().catch(() => { /* autoplay refused: the reader presses play */ });
  }
}
