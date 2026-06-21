import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { PwaInstallService } from '../../services/pwa-install.service';

@Component({
  selector: 'app-pwa-install-banner',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './pwa-install-banner.html',
  styleUrl: './pwa-install-banner.scss',
})
export class PwaInstallBanner {
  private readonly pwa = inject(PwaInstallService);

  readonly visible = computed(
    () => this.pwa.canInstall() && !this.pwa.dismissed() && !this.pwa.isStandalone()
  );

  async install() {
    await this.pwa.promptInstall();
  }

  dismiss() {
    this.pwa.dismiss();
  }
}
