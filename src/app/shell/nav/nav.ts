import { Component, Input, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuthProfileService } from '../../services/auth-profile.service';
import { desktopLinks } from '../nav-links';

@Component({
  selector: 'app-nav',
  imports: [RouterLink, RouterLinkActive, MatIconModule, MatButtonModule, MatTooltipModule],
  templateUrl: './nav.html',
  styleUrl: './nav.scss',
})
export class Nav {
  @Input() signOut?: () => void;

  private auth = inject(AuthProfileService);
  links         = computed(() => desktopLinks(this.auth.profile()));
  isContributor = this.auth.isContributor;

  logout() {
    this.signOut?.();
  }
}
