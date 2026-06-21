import { Component, effect, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AmplifyAuthenticatorModule } from '@aws-amplify/ui-angular';
import { Nav } from './shell/nav/nav';
import { BottomNav } from './shell/bottom-nav/bottom-nav';
import { DeviceService } from './services/device.service';
import { AppUpdateService } from './services/app-update.service';
import { PwaInstallBanner } from './shell/pwa-install-banner/pwa-install-banner';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Nav, BottomNav, AmplifyAuthenticatorModule, PwaInstallBanner],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  device = inject(DeviceService);
  private router = inject(Router);
  private appUpdate = inject(AppUpdateService);

  private setCanvasFavicon(): void {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const r = 14;
    // Background jaune
    ctx.fillStyle = '#FAB900';
    ctx.beginPath();
    ctx.roundRect(0, 0, 64, 64, r);
    ctx.fill();
    // Corps machine
    ctx.fillStyle = '#120F0A';
    ctx.beginPath();
    ctx.roundRect(12, 20, 40, 26, 5);
    ctx.fill();
    // Antenne
    ctx.fillStyle = '#120F0A';
    ctx.beginPath();
    ctx.roundRect(28, 7, 8, 14, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(32, 6, 4, 0, Math.PI * 2);
    ctx.fill();
    // Bouton extérieur
    ctx.beginPath();
    ctx.arc(32, 52, 6, 0, Math.PI * 2);
    ctx.fill();
    // Bouton intérieur rouge
    ctx.fillStyle = '#C42000';
    ctx.beginPath();
    ctx.arc(32, 52, 4, 0, Math.PI * 2);
    ctx.fill();

    const link: HTMLLinkElement =
      document.querySelector("link[rel='icon']") ?? document.createElement('link');
    link.rel = 'icon';
    link.href = canvas.toDataURL('image/png');
    document.head.appendChild(link);
  }

  constructor() {
    this.appUpdate.init();
    this.setCanvasFavicon();
    // Redirect to mobile routes when on a phone and navigating to a desktop route
    effect(() => {
      if (this.device.isMobile()) {
        const url = this.router.url;
        if (url === '/' || url.startsWith('/library') || url.startsWith('/editor') || url.startsWith('/flash')) {
          this.router.navigate(['/mobile/themes'], { replaceUrl: true });
        }
      }
    });
  }
}
