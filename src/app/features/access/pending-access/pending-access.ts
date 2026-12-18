import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthProfileService } from '../../../services/auth-profile.service';

/** Compte connecté sans groupe Cognito reconnu : aucun accès tant qu'un admin n'a rien attribué. */
@Component({
  selector: 'app-pending-access',
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './pending-access.html',
  styleUrl: './pending-access.scss',
})
export class PendingAccess {
  private auth   = inject(AuthProfileService);
  private router = inject(Router);

  checking   = signal(false);
  stillNone  = signal(false);

  /** Récupère un nouveau jeton : les groupes ajoutés par un admin y apparaissent. */
  async checkAgain(): Promise<void> {
    this.checking.set(true);
    this.stillNone.set(false);
    try {
      await this.auth.refresh(true);
      if (this.auth.profile() === 'none') {
        this.stillNone.set(true);
      } else {
        await this.router.navigateByUrl('/', { onSameUrlNavigation: 'reload' });
      }
    } finally {
      this.checking.set(false);
    }
  }
}
