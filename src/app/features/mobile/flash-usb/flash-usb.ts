import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { LibraryService } from '../../library/services/library.service';
import { ChoreographyService } from '../../editor/services/choreography.service';
import { FlashService } from '../../flash/services/flash.service';

@Component({
  selector: 'app-mobile-flash-usb',
  imports: [MatIconModule, MatProgressBarModule],
  templateUrl: './flash-usb.html',
  styleUrl: './flash-usb.scss',
})
export class MobileFlashUsb implements OnInit {
  private route        = inject(ActivatedRoute);
  private router       = inject(Router);
  private librarySvc   = inject(LibraryService);
  private choreoSvc    = inject(ChoreographyService);
  private flashService = inject(FlashService);

  images  = this.librarySvc.images;
  loading = this.librarySvc.loading;

  readonly isWebSerialSupported = this.flashService.isWebSerialSupported;

  selectedImageId = signal<string>('');
  status          = signal<'idle' | 'connecting' | 'flashing' | 'done' | 'error'>('idle');
  progress        = signal<number>(0);
  message         = signal<string>('');
  errorMsg        = signal<string>('');

  selectedImage = computed(() => this.images().find(i => i.id === this.selectedImageId()));

  ngOnInit(): void {
    const imageId = this.route.snapshot.queryParamMap.get('imageId');
    if (imageId) this.selectedImageId.set(imageId);
    else if (this.images().length > 0) this.selectedImageId.set(this.images()[0].id);
  }

  imageName(id: string): string {
    const img = this.images().find(i => i.id === id);
    if (!img) return '';
    if (img.isOriginal) return 'La Machititine originale';
    const theme = this.choreoSvc.themes().find(t => t.id === img.choreographyThemeId);
    return theme ? `${theme.emoji} ${theme.name}` : img.name;
  }

  async flash(): Promise<void> {
    const image = this.selectedImage();
    if (!image || !this.isWebSerialSupported) return;

    this.status.set('connecting');
    this.progress.set(0);
    this.errorMsg.set('');

    try {
      await this.flashService.flash(
        image.s3Key,
        ({ pct, message }) => { this.progress.set(pct); this.message.set(message); },
        () => this.status.set('flashing'),
      );
      this.status.set('done');
    } catch (err: unknown) {
      const domErr = err as DOMException;
      if (domErr?.name === 'NotFoundError') {
        // Sélecteur de port fermé sans choix
        this.status.set('idle');
      } else {
        this.errorMsg.set(domErr?.message ?? String(err));
        this.status.set('error');
      }
    }
  }

  reset(): void {
    this.status.set('idle');
    this.progress.set(0);
    this.message.set('');
    this.errorMsg.set('');
  }

  goBack(): void {
    this.router.navigate(['/mobile/themes']);
  }

  setImageId(value: string): void {
    this.selectedImageId.set(value);
  }
}
