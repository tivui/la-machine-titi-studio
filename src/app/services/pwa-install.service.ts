import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class PwaInstallService {
  private deferredPrompt: any = null;

  readonly canInstall = signal(false);
  readonly dismissed = signal(false);
  readonly isStandalone = signal(false);

  private readonly DISMISS_KEY = 'pwa-install-dismissed';
  private readonly DISMISS_DAYS = 14;

  constructor() {
    this.isStandalone.set(
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    );

    const dismissedAt = localStorage.getItem(this.DISMISS_KEY);
    if (dismissedAt) {
      const elapsed = Date.now() - parseInt(dismissedAt, 10);
      if (elapsed < this.DISMISS_DAYS * 24 * 60 * 60 * 1000) {
        this.dismissed.set(true);
      } else {
        localStorage.removeItem(this.DISMISS_KEY);
      }
    }

    window.addEventListener('beforeinstallprompt', (e: Event) => {
      e.preventDefault();
      this.deferredPrompt = e;
      this.canInstall.set(true);
    });

    window.addEventListener('appinstalled', () => {
      this.canInstall.set(false);
      this.deferredPrompt = null;
    });
  }

  async promptInstall(): Promise<boolean> {
    if (!this.deferredPrompt) return false;
    this.deferredPrompt.prompt();
    const { outcome } = await this.deferredPrompt.userChoice;
    this.deferredPrompt = null;
    this.canInstall.set(false);
    return outcome === 'accepted';
  }

  dismiss(): void {
    this.dismissed.set(true);
    localStorage.setItem(this.DISMISS_KEY, Date.now().toString());
  }
}
