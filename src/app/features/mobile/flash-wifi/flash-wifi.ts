import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { LibraryService } from '../../library/services/library.service';
import { ChoreographyService } from '../../editor/services/choreography.service';

@Component({
  selector: 'app-mobile-flash-wifi',
  imports: [FormsModule, MatIconModule, MatButtonModule, MatProgressBarModule],
  templateUrl: './flash-wifi.html',
  styleUrl: './flash-wifi.scss',
})
export class MobileFlashWifi implements OnInit {
  private route      = inject(ActivatedRoute);
  private router     = inject(Router);
  private librarySvc = inject(LibraryService);
  private choreoSvc  = inject(ChoreographyService);

  images  = this.librarySvc.images;
  loading = this.librarySvc.loading;

  selectedImageId = signal<string>('');
  deviceIp        = signal<string>('192.168.4.1');
  status          = signal<'idle' | 'connecting' | 'uploading' | 'done' | 'error'>('idle');
  progress        = signal<number>(0);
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
    // WiFi OTA not yet implemented in firmware — placeholder
    this.status.set('connecting');
    this.progress.set(0);
    await new Promise(r => setTimeout(r, 1200));
    this.status.set('error');
    this.errorMsg.set('Flash WiFi pas encore disponible. La fonctionnalité OTA est en cours de développement côté firmware.');
  }

  reset(): void {
    this.status.set('idle');
    this.progress.set(0);
    this.errorMsg.set('');
  }

  goBack(): void {
    this.router.navigate(['/mobile/themes']);
  }

  setIp(value: string): void {
    this.deviceIp.set(value);
  }

  setImageId(value: string): void {
    this.selectedImageId.set(value);
  }
}
