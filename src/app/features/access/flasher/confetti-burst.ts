import { ChangeDetectionStrategy, Component } from '@angular/core';

interface Piece { x: number; y: number; rot: number; delay: number; dur: number; size: number; color: number; shape: number; }

const COLORS = 5;   // data-c 0…4 → couleurs de la charte (voir styles)

/** Pluie de confettis aux couleurs de La Machine (décoratif, coupée si prefers-reduced-motion). */
@Component({
  selector: 'app-confetti-burst',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  template: `
    @for (p of pieces; track $index) {
      <span class="piece"
            [attr.data-c]="p.color" [attr.data-s]="p.shape"
            [style.--x]="p.x + 'px'" [style.--y]="p.y + 'px'" [style.--r]="p.rot + 'deg'"
            [style.--d]="p.delay + 'ms'" [style.--t]="p.dur + 'ms'" [style.--w]="p.size + 'px'"></span>
    }
  `,
  styles: [`
    :host { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
    .piece {
      position: absolute; left: 50%; top: 38%;
      width: var(--w); height: calc(var(--w) * 0.45);
      border-radius: 2px; opacity: 0;
      animation: burst var(--t) cubic-bezier(.15,.7,.35,1) var(--d) forwards;
    }
    .piece[data-s='1'] { height: var(--w); border-radius: 50%; }
    .piece[data-s='2'] { height: var(--w); clip-path: polygon(50% 0, 100% 100%, 0 100%); }
    .piece[data-c='0'] { background: var(--yellow); }
    .piece[data-c='1'] { background: var(--red); }
    .piece[data-c='2'] { background: var(--yellow-lt); }
    .piece[data-c='3'] { background: var(--green-lt); }
    .piece[data-c='4'] { background: var(--tx-1); }

    @keyframes burst {
      0%   { opacity: 1; transform: translate(-50%, -50%) rotate(0) scale(0.4); }
      35%  { opacity: 1; transform: translate(calc(var(--x) * 0.8), calc(var(--y) * 0.55)) rotate(calc(var(--r) * 0.5)) scale(1); }
      100% { opacity: 0; transform: translate(var(--x), calc(var(--y) + 260px)) rotate(var(--r)) scale(0.9); }
    }
    @media (prefers-reduced-motion: reduce) { .piece { display: none; } }
  `],
})
export class ConfettiBurst {

  readonly pieces: Piece[] = Array.from({ length: 70 }, (_, i) => {
    const angle = (i / 70) * Math.PI * 2 + Math.random() * 0.4;
    const dist  = 140 + Math.random() * 260;
    return {
      x:     Math.cos(angle) * dist,
      y:     Math.sin(angle) * dist * 0.6 - 120,
      rot:   (Math.random() - 0.5) * 900,
      delay: Math.random() * 250,
      dur:   1600 + Math.random() * 1400,
      size:  7 + Math.random() * 8,
      color: i % COLORS,
      shape: i % 3,
    };
  });
}
