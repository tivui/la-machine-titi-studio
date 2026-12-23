import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type MascotMood = 'idle' | 'working' | 'happy' | 'sad';

/**
 * La Machititine en SVG animé : la boîte jaune dont le bras sort pour appuyer sur le bouton.
 * - idle    : cligne des yeux, appuie de temps en temps
 * - working : appuie en boucle, frémit (installation en cours)
 * - happy   : saute de joie, le bras salue
 * - sad     : bouche triste, immobile
 * Décoratif (aria-hidden) ; animations coupées si prefers-reduced-motion.
 */
@Component({
  selector: 'app-machine-mascot',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-mood]': 'mood()', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 200 180" class="mascot" focusable="false">
      <ellipse class="shadow" cx="100" cy="166" rx="62" ry="7" />
      <g class="rig">
        <!-- Bras : dessiné avant la boîte, il en sort -->
        <g class="arm">
          <rect class="arm__limb" x="112" y="38" width="14" height="50" rx="7" />
          <circle class="arm__tip" cx="119" cy="40" r="8" />
        </g>
        <!-- Couvercle + bouton rouge -->
        <g class="lid">
          <rect class="btn" x="62" y="59" width="22" height="12" rx="6" />
          <rect class="lid__plate" x="36" y="68" width="128" height="16" rx="8" />
        </g>
        <!-- Corps -->
        <rect class="body" x="40" y="80" width="120" height="80" rx="18" />
        <rect class="body__shine" x="50" y="88" width="34" height="7" rx="3.5" />
        <g class="face">
          <g class="eyes">
            <circle cx="80" cy="116" r="6" />
            <circle cx="120" cy="116" r="6" />
          </g>
          <circle class="cheek" cx="66" cy="130" r="6.5" />
          <circle class="cheek" cx="134" cy="130" r="6.5" />
          <path class="mouth mouth--smile" d="M89 130 Q100 139 111 130" />
          <path class="mouth mouth--grin"  d="M86 127 Q100 146 114 127 Z" />
          <path class="mouth mouth--sad"   d="M89 136 Q100 127 111 136" />
        </g>
      </g>
    </svg>
  `,
  styles: [`
    :host { display: inline-block; width: 160px; line-height: 0; }
    .mascot { width: 100%; height: auto; overflow: visible; }

    .shadow      { fill: rgba(0,0,0,0.10); transform-origin: 100px 166px; }
    .body        { fill: var(--yellow); stroke: rgba(0,0,0,0.16); stroke-width: 2; }
    .body__shine { fill: var(--yellow-lt); }
    .lid__plate  { fill: var(--yellow-lt); stroke: rgba(0,0,0,0.16); stroke-width: 2; }
    .btn         { fill: var(--red); stroke: rgba(0,0,0,0.18); stroke-width: 1.5; }
    .arm__limb   { fill: var(--tx-2); }
    .arm__tip    { fill: var(--tx-1); }
    .eyes circle { fill: var(--tx-1); }
    .cheek       { fill: rgba(196,32,0,0.16); }
    .mouth       { fill: none; stroke: var(--tx-1); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
    .mouth--grin { fill: var(--red); stroke-width: 2.5; }
    .mouth--grin, .mouth--sad { display: none; }

    :host([data-mood='happy']) .mouth--smile { display: none; }
    :host([data-mood='happy']) .mouth--grin  { display: inline; }
    :host([data-mood='sad'])   .mouth--smile { display: none; }
    :host([data-mood='sad'])   .mouth--sad   { display: inline; }

    /* Pivots (coordonnées du viewBox) */
    .rig  { transform-origin: 100px 160px; }
    .lid  { transform-origin: 36px 76px; }
    .btn  { transform-origin: 73px 71px; }
    .arm  { transform-origin: 119px 88px; transform: translateY(46px); }
    .eyes { transform-origin: 100px 116px; animation: blink 4.2s infinite; }

    /* ── idle : un appui toutes les 6 s ── */
    :host([data-mood='idle']) .lid { animation: lid 6s infinite ease-in-out; }
    :host([data-mood='idle']) .arm { animation: press 6s infinite ease-in-out; }
    :host([data-mood='idle']) .btn { animation: btn 6s infinite; }

    /* ── working : appuis rapides + frémissement ── */
    :host([data-mood='working']) .lid { animation: lid 1.6s infinite ease-in-out; }
    :host([data-mood='working']) .arm { animation: press 1.6s infinite ease-in-out; }
    :host([data-mood='working']) .btn { animation: btn 1.6s infinite; }
    :host([data-mood='working']) .rig { animation: shiver 0.32s infinite linear; }

    /* ── happy : saute, le bras salue ── */
    :host([data-mood='happy']) .rig    { animation: hop 0.9s infinite cubic-bezier(.3,.7,.4,1); }
    :host([data-mood='happy']) .shadow { animation: squash 0.9s infinite cubic-bezier(.3,.7,.4,1); }
    :host([data-mood='happy']) .lid    { transform: rotate(-14deg); }
    :host([data-mood='happy']) .arm    { animation: wave 0.9s infinite ease-in-out; }

    @keyframes blink {
      0%, 92%, 100% { transform: scaleY(1); }
      95%           { transform: scaleY(0.1); }
    }
    @keyframes lid {
      0%, 38%, 80%, 100% { transform: rotate(0); }
      46%, 70%           { transform: rotate(-14deg); }
    }
    @keyframes press {
      0%, 38%, 80%, 100% { transform: translateY(46px) rotate(0); }
      48%                { transform: translateY(0) rotate(0); }
      56%, 60%           { transform: translateY(0) rotate(-54deg); }
      68%                { transform: translateY(0) rotate(0); }
    }
    @keyframes btn {
      0%, 55%, 64%, 100% { transform: scaleY(1); }
      58%, 61%           { transform: scaleY(0.55); }
    }
    @keyframes shiver {
      0%, 100% { transform: translateX(0); }
      25%      { transform: translateX(-1.2px) rotate(-0.6deg); }
      75%      { transform: translateX(1.2px) rotate(0.6deg); }
    }
    @keyframes hop {
      0%, 100% { transform: translateY(0) scale(1.03, 0.97); }
      45%      { transform: translateY(-18px) scale(0.98, 1.02); }
    }
    @keyframes squash {
      0%, 100% { transform: scaleX(1); }
      45%      { transform: scaleX(0.72); opacity: 0.6; }
    }
    @keyframes wave {
      0%, 100% { transform: translateY(0) rotate(-18deg); }
      50%      { transform: translateY(0) rotate(22deg); }
    }

    @media (prefers-reduced-motion: reduce) {
      .rig, .lid, .arm, .btn, .eyes, .shadow { animation: none !important; }
    }
  `],
})
export class MachineMascot {
  readonly mood = input<MascotMood>('idle');
}
