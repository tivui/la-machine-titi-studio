import { Component, computed, effect, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { LibraryService } from '../../library/services/library.service';
import { FlashService } from '../../flash/services/flash.service';
import { DeviceService } from '../../../services/device.service';
import { ImageTheme } from '../../library/models/image-theme';
import { BROWSER_HELP, HelpMessage, browserSupport, describeFlashError } from './flasher-help';

type FlashStatus = 'ready' | 'connecting' | 'flashing' | 'done' | 'error';

/**
 * Parcours de flash USB guidé (profil FlashOnly, ouvert aussi aux contributeurs).
 * Lecture seule côté AWS : liste des images (AppSync) + URL signée du .img (S3 get).
 * La seule écriture est celle du firmware sur la boîte, via le FlashService existant.
 */
@Component({
  selector: 'app-flasher',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule, MatProgressSpinnerModule],
  templateUrl: './flasher.html',
  styleUrl: './flasher.scss',
})
export class Flasher {
  private library = inject(LibraryService);
  private flasher = inject(FlashService);
  private device  = inject(DeviceService);

  loading = this.library.loading;

  /** Le service retombe sur des données d'exemple si AppSync échoue : jamais flashables. */
  images = computed<ImageTheme[]>(() => this.library.source() === 'appsync' ? this.library.images() : []);

  support = computed(() => browserSupport({
    hasSerial: this.flasher.isWebSerialSupported,
    isSecure:  typeof window === 'undefined' || window.isSecureContext,
    isMobile:  this.device.isMobile(),
  }));
  browserHelp = computed(() => {
    const s = this.support();
    return s === 'ok' ? null : BROWSER_HELP[s];
  });

  selectedImageId = signal('');
  plugged         = signal(false);
  status          = signal<FlashStatus>('ready');
  progress        = signal(0);
  progressMessage = signal('');
  help            = signal<HelpMessage | null>(null);

  selectedImage = computed(() => this.images().find(i => i.id === this.selectedImageId()) ?? null);
  busy          = computed(() => this.status() === 'connecting' || this.status() === 'flashing');
  canFlash      = computed(() =>
    this.support() === 'ok' && !!this.selectedImage() && this.plugged() && this.status() === 'ready');

  /** Étape courante (1 à 4), pour la mise en avant visuelle et aria-current. */
  currentStep = computed(() => {
    if (this.status() !== 'ready') return 4;
    if (!this.selectedImage())     return 1;
    if (!this.plugged())           return 2;
    return 3;
  });

  constructor() {
    // Une seule image disponible : présélectionnée.
    effect(() => {
      const imgs = this.images();
      if (imgs.length === 1 && !this.selectedImageId()) this.selectedImageId.set(imgs[0].id);
    });
  }

  displayName(img: ImageTheme): string {
    return img.isOriginal ? 'La Machititine originale' : img.name;
  }

  formatDate(d: Date): string {
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  formatSize(kb?: number): string {
    if (!kb) return '';
    return kb >= 1024 ? `${(kb / 1024).toFixed(1).replace('.', ',')} Mo` : `${kb} Ko`;
  }

  selectImage(id: string): void {
    if (this.busy()) return;
    this.selectedImageId.set(id);
  }

  setPlugged(value: boolean): void { this.plugged.set(value); }

  reload(): void { void this.library.reload(); }

  async flash(): Promise<void> {
    const image = this.selectedImage();
    if (!image || !this.canFlash()) return;

    this.status.set('connecting');
    this.progress.set(0);
    this.progressMessage.set('');
    this.help.set(null);

    try {
      await this.flasher.flash(
        image.s3Key,
        ({ pct, message }) => { this.progress.set(pct); this.progressMessage.set(message); },
        () => this.status.set('flashing'),
      );
      this.status.set('done');
    } catch (err: unknown) {
      this.help.set(describeFlashError(err));
      // Sélecteur fermé sans choix : retour à l'étape 3 avec l'aide « aucun port ».
      this.status.set((err as { name?: string } | null)?.name === 'NotFoundError' ? 'ready' : 'error');
    }
  }

  restart(): void {
    this.status.set('ready');
    this.progress.set(0);
    this.progressMessage.set('');
    this.help.set(null);
  }
}
