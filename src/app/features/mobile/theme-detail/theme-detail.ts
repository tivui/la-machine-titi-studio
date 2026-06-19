import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { getUrl } from 'aws-amplify/storage';
import { ChoreographyService } from '../../editor/services/choreography.service';
import { LibraryService } from '../../library/services/library.service';
import { BuildService } from '../../library/services/build.service';

@Component({
  selector: 'app-mobile-theme-detail',
  imports: [MatIconModule, MatButtonModule, MatProgressSpinnerModule],
  templateUrl: './theme-detail.html',
  styleUrl: './theme-detail.scss',
})
export class MobileThemeDetail implements OnInit {
  private route      = inject(ActivatedRoute);
  private router     = inject(Router);
  private choreoSvc  = inject(ChoreographyService);
  private librarySvc = inject(LibraryService);
  private buildSvc   = inject(BuildService);

  themeId = signal<string>('');

  theme = computed(() => this.choreoSvc.themes().find(t => t.id === this.themeId()));
  choreos = computed(() => this.choreoSvc.choreos().filter(c => c.themeId === this.themeId()));

  latestImage = computed(() => {
    const images = this.librarySvc.images().filter(i => i.choreographyThemeId === this.themeId());
    return images.sort((a, b) => b.buildDate.getTime() - a.buildDate.getTime())[0] ?? null;
  });

  coverUrl = signal<string | null>(null);
  latestJob = computed(() => this.buildSvc.latestJobForTheme(this.themeId()));

  async ngOnInit(): Promise<void> {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.themeId.set(id);
    await this.buildSvc.loadJobs();

    const theme = this.choreoSvc.themes().find(t => t.id === id);
    if (theme?.imageS3Key) {
      try {
        const { url } = await getUrl({ path: theme.imageS3Key });
        this.coverUrl.set(url.toString());
      } catch { /* no cover */ }
    }
  }

  goBack(): void {
    this.router.navigate(['/mobile/themes']);
  }

  flashImage(): void {
    const img = this.latestImage();
    if (img) {
      this.router.navigate(['/mobile/flash'], { queryParams: { imageId: img.id } });
    }
  }

  buildStatusLabel(): string {
    const job = this.latestJob();
    if (!job) return '';
    switch (job.status) {
      case 'queued':  return 'En file d\'attente…';
      case 'running': return 'Build en cours (~10 min)…';
      case 'success': return 'Image prête ✓';
      case 'failed':  return 'Build échoué';
      default: return '';
    }
  }

  formatDuration(ms: number): string {
    if (!ms) return '';
    const s = (ms / 1000).toFixed(1);
    return `${s}s`;
  }
}
