import { Component, effect, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { AmplifyAuthenticatorModule } from '@aws-amplify/ui-angular';
import { Nav } from './shell/nav/nav';
import { BottomNav } from './shell/bottom-nav/bottom-nav';
import { DeviceService } from './services/device.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Nav, BottomNav, AmplifyAuthenticatorModule],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  device = inject(DeviceService);
  private router = inject(Router);

  constructor() {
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
