import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { getUrl } from 'aws-amplify/storage';
import { ChoreographyService } from '../../editor/services/choreography.service';
import { LibraryService } from '../../library/services/library.service';
import { BuildService } from '../../library/services/build.service';
import { ChoreographyTheme } from '../../editor/models/choreography.model';

@Component({
  selector: 'app-mobile-themes',
  imports: [MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  templateUrl: './themes.html',
  styleUrl: './themes.scss',
})
export class MobileThemes implements OnInit {
  private choreoSvc  = inject(ChoreographyService);
  private librarySvc = inject(LibraryService);
  private buildSvc   = inject(BuildService);
  private router     = inject(Router);

  loading         = this.choreoSvc.loading;
  customThemes    = computed(() => this.choreoSvc.themes().filter(t => !t.isBuiltIn));
  originalImage   = computed(() => this.librarySvc.images().find(i => i.isOriginal));
  themeImageUrls  = signal<Map<string, string>>(new Map());

  imageByTheme = computed(() => {
    const map = new Map<string, { buildDate: Date; id: string }>();
    for (const img of this.librarySvc.images()) {
      if (!img.choreographyThemeId) continue;
      const existing = map.get(img.choreographyThemeId);
      if (!existing || img.buildDate > existing.buildDate) {
        map.set(img.choreographyThemeId, img);
      }
    }
    return map;
  });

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

  flashOriginal(): void {
    this.router.navigate(['/mobile/flash'], { queryParams: { imageId: this.originalImage()?.id } });
  }
}
