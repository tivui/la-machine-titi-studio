import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { getUrl } from 'aws-amplify/storage';
import { LibraryService } from '../../library/services/library.service';
import { FlashService } from '../../flash/services/flash.service';
import { DeviceService } from '../../../services/device.service';
import { AuthProfileService } from '../../../services/auth-profile.service';
import { FlashCatalogService } from '../../../services/flash-catalog.service';
import { CatalogItem, ageOf, buildCatalog, countLabel } from '../../../services/flash-catalog';
import { BROWSER_HELP, HelpMessage, browserSupport, describeFlashError } from './flasher-help';
import { MachineMascot, MascotMood } from './machine-mascot';
import { ConfettiBurst } from './confetti-burst';

type FlashStatus = 'ready' | 'connecting' | 'flashing' | 'done' | 'error';
type Stage       = 'choose' | 'plug' | 'install';
export type View = 'choose' | 'plug' | 'install' | 'working' | 'done' | 'error';

/** Messages affichés à tour de rôle pendant l'écriture (~1 à 2 min). */
export const FUN_MESSAGES = [
  'On réveille la boîte…',
  'Les animaux entrent un par un…',
  'On accorde les cris et les chants…',
  'La patte mécanique s\'échauffe…',
  'On range les cartes dans le bon ordre…',
  'Un peu de poussière d\'étoiles…',
  'Ça mouline, ça mouline…',
  'Presque prêt, encore un instant…',
];
const FUN_MESSAGE_MS = 3200;

/**
 * Espace flash (profil FlashOnly, ouvert aussi aux contributeurs en aperçu).
 * Catalogue = thèmes publiés depuis la Library (FlashRelease) : disponibles, à venir, masqués.
 * Lecture seule côté AWS ; la seule écriture est celle du firmware sur la boîte (FlashService).
 */
@Component({
  selector: 'app-flasher',
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule, RouterLink, MachineMascot, ConfettiBurst],
  templateUrl: './flasher.html',
  styleUrl: './flasher.scss',
})
export class Flasher {
  private library = inject(LibraryService);
  private catalog = inject(FlashCatalogService);
  private flasher = inject(FlashService);
  private device  = inject(DeviceService);
  private profile = inject(AuthProfileService);

  readonly isContributor = this.profile.isContributor;

  // ── Catalogue ──────────────────────────────────────────────────────────────
  loading = computed(() => this.library.loading() || this.catalog.loading()
    || (!this.catalog.loaded() && !this.catalog.error()));
  loadError = computed(() => !this.catalog.loading() && !!this.catalog.error());

  /** Le service retombe sur des données d'exemple si AppSync échoue : jamais flashables. */
  private images = computed(() => this.library.source() === 'appsync' ? this.library.images() : []);
  items      = computed<CatalogItem[]>(() => buildCatalog(this.catalog.releases(), this.images()));
  readyCount = computed(() => this.items().filter(i => i.state === 'ready').length);
  coverUrls  = signal<Map<string, string>>(new Map());

  // ── Navigateur ─────────────────────────────────────────────────────────────
  support = computed(() => browserSupport({
    hasSerial: this.flasher.isWebSerialSupported,
    isSecure:  typeof window === 'undefined' || window.isSecureContext,
    isMobile:  this.device.isMobile(),
  }));
  browserHelp = computed(() => {
    const s = this.support();
    return s === 'ok' ? null : BROWSER_HELP[s];
  });

  // ── Parcours ───────────────────────────────────────────────────────────────
  selectedThemeId = signal('');
  stage           = signal<Stage>('choose');
  status          = signal<FlashStatus>('ready');
  progress        = signal(0);
  progressMessage = signal('');
  help            = signal<HelpMessage | null>(null);
  nudgedThemeId   = signal<string | null>(null);
  funIndex        = signal(0);

  selected = computed(() =>
    this.items().find(i => i.release.themeId === this.selectedThemeId() && i.state === 'ready') ?? null);
  busy     = computed(() => this.status() === 'connecting' || this.status() === 'flashing');
  canFlash = computed(() => this.support() === 'ok' && !!this.selected() && this.status() === 'ready');

  view = computed<View>(() => {
    switch (this.status()) {
      case 'connecting':
      case 'flashing': return 'working';
      case 'done':     return 'done';
      case 'error':    return 'error';
    }
    return this.selected() ? this.stage() : 'choose';
  });

  /** Étape courante (1 à 4) du fil d'Ariane. */
  currentStep = computed(() => {
    switch (this.view()) {
      case 'choose':  return 1;
      case 'plug':    return 2;
      case 'done':    return 4;
      default:        return 3;
    }
  });

  mood = computed<MascotMood>(() => {
    switch (this.view()) {
      case 'working': return 'working';
      case 'done':    return 'happy';
      case 'error':   return 'sad';
      default:        return 'idle';
    }
  });

  heroTitle = computed(() => {
    const name = this.selected()?.name ?? '';
    switch (this.view()) {
      case 'choose':  return 'Quel niveau installer aujourd\'hui ?';
      case 'plug':    return 'On branche la boîte';
      case 'install': return `Prêt à installer ${name} ?`;
      case 'working': return 'Installation en cours…';
      case 'done':    return 'Bravo, c\'est installé !';
      case 'error':   return 'Oups, un petit souci';
    }
  });

  heroText = computed(() => {
    switch (this.view()) {
      case 'choose':  return 'Chaque niveau apporte de nouveaux animaux à découvrir. Choisissez, branchez… et c\'est parti !';
      case 'plug':    return 'Un câble USB-C, deux secondes, et La Machititine est prête à recevoir son nouveau niveau.';
      case 'install': return 'Un clic, on choisit la boîte dans la liste, et la magie opère. Environ deux minutes.';
      case 'working': return 'Ne débranchez pas le câble : La Machititine apprend ses nouveaux cris.';
      case 'done':    return 'La boîte a tout appris. Il ne reste plus qu\'à jouer !';
      case 'error':   return 'Rien de cassé : suivez les conseils ci-dessous et on réessaie.';
    }
  });

  funMessage = computed(() => FUN_MESSAGES[this.funIndex() % FUN_MESSAGES.length]);

  /** Circonférence de l'anneau de progression (r = 88). */
  readonly ringLength = 2 * Math.PI * 88;
  ringOffset = computed(() => this.ringLength * (1 - Math.min(100, this.progress()) / 100));

  readonly steps = [
    { n: 1, label: 'Niveau',       icon: 'auto_awesome' },
    { n: 2, label: 'Branchement',  icon: 'cable' },
    { n: 3, label: 'Installation', icon: 'bolt' },
    { n: 4, label: 'À jouer !',    icon: 'celebration' },
  ];

  readonly ageOf      = ageOf;
  readonly countLabel = countLabel;

  constructor() {
    void this.catalog.load();

    // Couvertures : URL signées (S3 get autorisé à FlashOnly sur themes/*).
    effect(() => {
      const missing = this.catalog.releases().filter(r => r.coverS3Key && !this.coverUrls().has(r.themeId));
      if (missing.length) void this.loadCovers(missing.map(r => [r.themeId, r.coverS3Key!] as const));
    });

    // Messages ludiques pendant l'installation.
    let timer: ReturnType<typeof setInterval> | null = null;
    effect(() => {
      const working = this.view() === 'working';
      if (working && !timer) {
        this.funIndex.set(0);
        timer = setInterval(() => this.funIndex.update(i => i + 1), FUN_MESSAGE_MS);
      } else if (!working && timer) {
        clearInterval(timer);
        timer = null;
      }
    });
    inject(DestroyRef).onDestroy(() => { if (timer) clearInterval(timer); });
  }

  private async loadCovers(entries: (readonly [string, string])[]): Promise<void> {
    const loaded = await Promise.all(entries.map(async ([id, key]) => {
      try { return [id, (await getUrl({ path: key })).url.toString()] as const; } catch { return null; }
    }));
    this.coverUrls.update(prev => {
      const next = new Map(prev);
      for (const e of loaded) if (e) next.set(e[0], e[1]);
      return next;
    });
  }

  // ── Actions ────────────────────────────────────────────────────────────────

  chooseLevel(item: CatalogItem): void {
    if (this.busy()) return;
    if (item.state !== 'ready') {
      // Niveau verrouillé : petite secousse + bulle « bientôt ».
      if (this.nudgedThemeId() === item.release.themeId) return;
      this.nudgedThemeId.set(item.release.themeId);
      setTimeout(() => this.nudgedThemeId.set(null), 1800);
      return;
    }
    this.selectedThemeId.set(item.release.themeId);
    this.help.set(null);
    this.stage.set('plug');
  }

  confirmPlugged(): void {
    if (this.selected()) this.stage.set('install');
  }

  back(): void {
    if (this.busy()) return;
    this.help.set(null);
    if (this.stage() === 'install') this.stage.set('plug');
    else this.backToLevels();
  }

  backToLevels(): void {
    if (this.busy()) return;
    this.status.set('ready');
    this.help.set(null);
    this.stage.set('choose');
  }

  reload(): void {
    void this.library.reload();
    void this.catalog.load();
  }

  async flash(): Promise<void> {
    const item = this.selected();
    if (!item?.image || !this.canFlash()) return;

    this.status.set('connecting');
    this.progress.set(0);
    this.progressMessage.set('');
    this.help.set(null);

    try {
      await this.flasher.flash(
        item.image.s3Key,
        ({ pct, message }) => { this.progress.set(pct); this.progressMessage.set(message); },
        () => this.status.set('flashing'),
      );
      this.status.set('done');
    } catch (err: unknown) {
      this.help.set(describeFlashError(err));
      // Sélecteur fermé sans choix : retour à l'étape d'installation avec l'aide « aucun port ».
      this.status.set((err as { name?: string } | null)?.name === 'NotFoundError' ? 'ready' : 'error');
    }
  }

  retry(): void {
    this.status.set('ready');
    this.progress.set(0);
    this.progressMessage.set('');
    this.help.set(null);
    this.stage.set('install');
  }

  restart(): void {
    this.status.set('ready');
    this.progress.set(0);
    this.progressMessage.set('');
    this.help.set(null);
    this.selectedThemeId.set('');
    this.stage.set('choose');
  }
}
