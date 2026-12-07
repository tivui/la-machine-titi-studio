import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs/operators';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { LibraryService } from '../../library/services/library.service';
import { FlashService } from '../services/flash.service';

type FlashState = 'ready' | 'connecting' | 'flashing' | 'success' | 'error';

@Component({
  selector: 'app-flash',
  imports: [
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTooltipModule,
  ],
  templateUrl: './flash.html',
  styleUrl: './flash.scss',
})
export class Flash {
  private route          = inject(ActivatedRoute);
  private router         = inject(Router);
  private libraryService = inject(LibraryService);
  private flashService   = inject(FlashService);

  private imageId = toSignal(this.route.queryParams.pipe(map(p => p['imageId'] as string | undefined)));

  selectedImage = computed(() => {
    const id = this.imageId();
    return id ? this.libraryService.images().find(i => i.id === id) ?? null : null;
  });

  readonly isWebSerialSupported = this.flashService.isWebSerialSupported;

  state         = signal<FlashState>('ready');
  progress      = signal(0);
  statusMessage = signal('');
  errorMessage  = signal('');

  async connectAndFlash(): Promise<void> {
    if (!this.isWebSerialSupported) return;
    const image = this.selectedImage();
    if (!image) return;

    this.state.set('connecting');
    this.progress.set(0);
    this.errorMessage.set('');

    try {
      await this.flashService.flash(
        image.s3Key,
        ({ pct, message }) => { this.progress.set(pct); this.statusMessage.set(message); },
        () => this.state.set('flashing'),
      );
      this.state.set('success');
    } catch (err: unknown) {
      const domErr = err as DOMException;
      if (domErr?.name === 'NotFoundError') {
        this.state.set('ready');
      } else {
        this.errorMessage.set(domErr?.message ?? String(err));
        this.state.set('error');
      }
    }
  }

  formatSize(kb?: number): string {
    if (!kb) return '';
    return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
  }

  reset(): void {
    this.state.set('ready');
    this.progress.set(0);
    this.statusMessage.set('');
    this.errorMessage.set('');
  }

  goToLibrary(): void {
    this.router.navigate(['/library']);
  }
}
