import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { getUrl } from 'aws-amplify/storage';
import { ChoreographyService } from '../../editor/services/choreography.service';
import { LibraryService } from '../../library/services/library.service';
import { BuildService } from '../../library/services/build.service';
import { ChoreographyTheme } from '../../editor/models/choreography.model';
import { ImageTheme } from '../../library/models/image-theme';

@Component({
  selector: 'app-mobile-themes',
  imports: [DatePipe, MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  templateUrl: './themes.html',
  styleUrl: './themes.scss',
})
export class MobileThemes implements OnInit {
  private choreoSvc  = inject(ChoreographyService);
  private librarySvc = inject(LibraryService);
  private buildSvc   = inject(BuildService);
  private router     = inject(Router);

  loading = computed(() => this.choreoSvc.loading() || this.librarySvc.loading());

  // Thèmes custom (non built-in) avec leur dernière image buildée
  customThemes = computed(() => this.choreoSvc.themes().filter(t => !t.isBuiltIn));

  // Image officielle originale
  originalImage = computed(() => this.librarySvc.images().find(i => i.isOriginal));

  // Dernière image buildée par thème choreography
  imageByTheme = computed(() => {
    const map = new Map<string, ImageTheme>();
    for (const img of this.librarySvc.images()) {
      if (!img.choreographyThemeId) continue;
      const existing = map.get(img.choreographyThemeId);
      if (!existing || img.buildDate > existing.buildDate) {
        map.set(img.choreographyThemeId, img);
      }
    }
    return map;
  });

  // Images sans thème choreography associé (James Bond, SEB, etc.)
  orphanImages = computed(() => {
    const themeIds = new Set(this.librarySvc.images()
      .filter(i => !i.isOriginal && i.choreographyThemeId)
      .map(i => i.choreographyThemeId!));
    // Déduplique par nom : garde la plus récente
    const byName = new Map<string, ImageTheme>();
    for (const img of this.librarySvc.images()) {
      if (img.isOriginal || img.choreographyThemeId) continue;
      const existing = byName.get(img.name);
      if (!existing || img.buildDate > existing.buildDate) byName.set(img.name, img);
    }
    return [...byName.values()];
  });

  themeImageUrls = signal<Map<string, string>>(new Map());

  constructor() {
    effect(() => {
      const themes = this.customThemes().filter(t => t.imageS3Key);
      if (themes.length > 0) this.loadThemeImageUrls(themes);
    });
  }

  async ngOnInit(): Promise<void> {
    await this.buildSvc.loadJobs();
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

  choreoCount(themeId: string): number {
    return this.choreoSvc.choreos().filter(c => c.themeId === themeId).length;
  }

  hasBuild(themeId: string): boolean {
    return this.imageByTheme().has(themeId);
  }

  buildStatus(themeId: string): string {
    const job = this.buildSvc.latestJobForTheme(themeId);
    if (!job) return '';
    if (job.status === 'queued')  return 'En file…';
    if (job.status === 'running') return 'Build en cours…';
    if (job.status === 'success') return 'Prêt ✓';
    if (job.status === 'failed')  return 'Échec';
    return '';
  }

  openTheme(themeId: string): void {
    this.router.navigate(['/mobile/theme', themeId]);
  }

  flashImage(imageId: string): void {
    this.router.navigate(['/mobile/flash'], { queryParams: { imageId } });
  }

  flashOriginal(): void {
    const orig = this.originalImage();
    if (orig) this.flashImage(orig.id);
  }
}
