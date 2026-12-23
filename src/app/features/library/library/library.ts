import { Component, ElementRef, OnInit, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { getUrl } from 'aws-amplify/storage';
import { LibraryService } from '../services/library.service';
import { BuildService } from '../services/build.service';
import { ChoreographyService } from '../../editor/services/choreography.service';
import { ImageTheme } from '../models/image-theme';
import { ChoreographyTheme } from '../../editor/models/choreography.model';
import { TARGET_PEAK, formatGainDb } from '../../../services/sound-processing';
import { FlashCatalogService } from '../../../services/flash-catalog.service';
import {
  VISIBILITY_OPTIONS, Visibility, isStale, itemCountFor, releaseFromTheme,
} from '../../../services/flash-catalog';

@Component({
  selector: 'app-library',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatSnackBarModule,
  ],
  templateUrl: './library.html',
  styleUrl: './library.scss',
})
export class Library implements OnInit {
  @ViewChild('soundImportInput') private soundImportRef!: ElementRef<HTMLInputElement>;

  private service   = inject(LibraryService);
  private buildSvc  = inject(BuildService);
  private choreoSvc = inject(ChoreographyService);
  private router    = inject(Router);
  private snackBar  = inject(MatSnackBar);
  private catalog   = inject(FlashCatalogService);

  loading       = this.service.loading;
  originalImage = computed(() => this.service.images().find(i => i.isOriginal));

  // Déduplique par nom (ou choreographyThemeId) : garde la plus récente par thème
  customImages = computed(() => {
    const all = this.service.images().filter(i => !i.isOriginal);
    const byKey = new Map<string, typeof all[0]>();
    for (const img of all) {
      const key = img.choreographyThemeId ?? img.name;
      const existing = byKey.get(key);
      if (!existing || img.buildDate > existing.buildDate) byKey.set(key, img);
    }
    return [...byKey.values()].sort((a, b) => b.buildDate.getTime() - a.buildDate.getTime());
  });

  totalSounds = computed(() => this.service.images().reduce((acc, img) => acc + img.sounds.filter(s => !s.isSystem).length, 0));

  themes         = this.choreoSvc.themes;
  buildJobs      = this.buildSvc.jobs;
  buildLoading   = this.buildSvc.loading;

  // Thèmes custom (non built-in) avec leurs chorégraphies
  customThemes = computed(() => this.choreoSvc.themes().filter(t => !t.isBuiltIn));

  // Map themeId → image la plus récente buildée
  imageByTheme = computed(() => {
    const map = new Map<string, ImageTheme>();
    for (const img of this.service.images()) {
      if (!img.choreographyThemeId) continue;
      const existing = map.get(img.choreographyThemeId);
      if (!existing || img.buildDate > existing.buildDate) {
        map.set(img.choreographyThemeId, img);
      }
    }
    return map;
  });

  // ── Espace flash (visibilité des thèmes pour les comptes FlashOnly) ──
  readonly visibilityOptions = VISIBILITY_OPTIONS;
  savingVisibility = signal<string | null>(null);
  catalogError     = this.catalog.error;

  importing       = signal(false);
  buildingId      = signal<string | null>(null);
  themeImageUrls  = signal<Map<string, string>>(new Map());

  constructor() {
    // Charger les URLs d'images signées quand les thèmes changent
    effect(() => {
      const themes = this.customThemes().filter(t => t.imageS3Key);
      if (themes.length > 0) this.loadThemeImageUrls(themes);
    });
  }

  private async loadThemeImageUrls(themes: ChoreographyTheme[]): Promise<void> {
    const entries = await Promise.all(
      themes.map(async t => {
        try {
          const { url } = await getUrl({ path: t.imageS3Key! });
          return [t.id, url.toString()] as [string, string];
        } catch { return null; }
      })
    );
    this.themeImageUrls.update(prev => {
      const next = new Map(prev);
      for (const e of entries) { if (e) next.set(e[0], e[1]); }
      return next;
    });
  }

  async ngOnInit(): Promise<void> {
    void this.catalog.load();
    await this.buildSvc.loadJobs();
    // Démarrer le polling si des builds actifs existent
    if (this.buildSvc.activeJobs().length > 0) {
      this.buildSvc.startPolling();
    }
  }

  goToEditor(): void {
    this.router.navigate(['/editor']);
  }

  // ── Actions images ──────────────────────────────────────────────────────────

  flash(image: ImageTheme): void {
    this.router.navigate(['/flash'], { queryParams: { imageId: image.id } });
  }

  restore(): void {
    const orig = this.originalImage();
    if (orig) this.flash(orig);
  }

  reload(): void {
    this.service.reload();
  }

  // ── Build ───────────────────────────────────────────────────────────────────

  async buildImage(theme: ChoreographyTheme): Promise<void> {
    const choreos = this.choreoSvc.choreos().filter(c => c.themeId === theme.id);
    if (choreos.length === 0) {
      this.snackBar.open('Aucune chorégraphie dans ce thème. Créez-en depuis l\'éditeur.', 'OK', { duration: 5000 });
      return;
    }

    this.buildingId.set(theme.id);
    try {
      const { workflowUrl } = await this.buildSvc.triggerBuild(theme, choreos);
      this.snackBar.open(
        `Build lancé pour "${theme.name}" ✓`,
        'Voir sur GitHub',
        { duration: 8000 },
      ).onAction().subscribe(() => window.open(workflowUrl, '_blank'));
    } catch (err) {
      this.snackBar.open(
        `Erreur : ${err instanceof Error ? err.message : String(err)}`,
        'OK',
        { duration: 10000 },
      );
    } finally {
      this.buildingId.set(null);
    }
  }

  latestBuildForTheme(themeId: string) {
    return this.buildSvc.latestJobForTheme(themeId);
  }

  buildStatusLabel(themeId: string): string {
    const job = this.latestBuildForTheme(themeId);
    if (!job) return '';
    switch (job.status) {
      case 'queued':  return 'En file d\'attente…';
      case 'running': return 'Build en cours (~10 min)…';
      case 'success': return 'Image prête ✓';
      case 'failed':  return 'Build échoué';
      default:        return '';
    }
  }

  openWorkflowRun(themeId: string): void {
    const job = this.latestBuildForTheme(themeId);
    if (!job?.workflowRunId) return;
    window.open(`https://github.com/tivui/la-machine-titi/actions/runs/${job.workflowRunId}`, '_blank');
  }

  // ── Espace flash ────────────────────────────────────────────────────────────

  visibilityOf(themeId: string): Visibility {
    return this.catalog.visibilityOf(themeId);
  }

  private themeItemCount(themeId: string): number {
    return itemCountFor(this.choreoSvc.choreos().filter(c => c.themeId === themeId).map(c => c.name));
  }

  /** Fiche publiée obsolète (thème renommé, nouvelle couverture, cartes ajoutées…). */
  releaseStale(theme: ChoreographyTheme): boolean {
    const release = this.catalog.byTheme().get(theme.id);
    return !!release && isStale(release, theme, this.themeItemCount(theme.id));
  }

  async setVisibility(theme: ChoreographyTheme, visibility: Visibility, force = false): Promise<void> {
    const current = this.visibilityOf(theme.id);
    if ((visibility === current && !force) || this.savingVisibility()) return;

    this.savingVisibility.set(theme.id);
    try {
      const release = visibility === 'hidden'
        ? undefined
        : releaseFromTheme(theme, visibility, this.themeItemCount(theme.id));
      await this.catalog.setVisibility(theme.id, visibility, release);
      const label = VISIBILITY_OPTIONS.find(o => o.value === visibility)!.label;
      this.snackBar.open(
        force ? `Fiche « ${theme.name} » mise à jour ✓` : `« ${theme.name} » : ${label.toLowerCase()} dans l'espace flash ✓`,
        undefined, { duration: 3000 },
      );
    } catch (err) {
      this.snackBar.open(
        `Espace flash : ${err instanceof Error ? err.message : String(err)}`, 'OK', { duration: 8000 },
      );
    } finally {
      this.savingVisibility.set(null);
    }
  }

  openFlashSpace(): void {
    this.router.navigate(['/flasher']);
  }

  // ── Sons ────────────────────────────────────────────────────────────────────

  triggerSoundImport(): void {
    this.soundImportRef.nativeElement.click();
  }

  async onSoundImport(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    (event.target as HTMLInputElement).value = '';

    this.importing.set(true);
    try {
      const result = await this.service.importSound(file);
      if (result.success) {
        const details = [
          result.durationSec ? `${result.durationSec.toFixed(1)} s` : '',
          result.converted ? 'stéréo → mono' : '',
          result.gain !== undefined ? `volume ${formatGainDb(result.gain)} → crête ${Math.round(TARGET_PEAK * 100)} %` : '',
        ].filter(Boolean).join(', ');
        this.snackBar.open(`"${file.name}" importé (${details}) ✓`, undefined, { duration: 5000 });
      } else {
        this.snackBar.open(result.error ?? 'Erreur inconnue.', 'OK', { duration: 8000 });
      }
    } finally {
      this.importing.set(false);
    }
  }

  // ── Utils ───────────────────────────────────────────────────────────────────

  choreoCount(themeId: string): number {
    return this.choreoSvc.choreos().filter(c => c.themeId === themeId).length;
  }

  formatSize(kb?: number): string {
    if (!kb) return '';
    return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
  }

  formatDate(date?: Date): string {
    if (!date) return '';
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  }
}
