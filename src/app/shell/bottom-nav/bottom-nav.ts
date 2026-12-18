import { Component, Input, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthProfileService } from '../../services/auth-profile.service';
import { mobileLinks } from '../nav-links';

@Component({
  selector: 'app-bottom-nav',
  imports: [RouterLink, RouterLinkActive, MatIconModule],
  templateUrl: './bottom-nav.html',
  styleUrl: './bottom-nav.scss',
})
export class BottomNav {
  @Input() signOut?: () => void;

  private auth = inject(AuthProfileService);
  links = computed(() => mobileLinks(this.auth.profile()));

  logout() {
    this.signOut?.();
  }
}
