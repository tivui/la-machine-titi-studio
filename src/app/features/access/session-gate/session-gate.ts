import { Component } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

/** Route « / » : rien à afficher, la garde redirige vers l'accueil du profil. */
@Component({
  selector: 'app-session-gate',
  imports: [MatProgressSpinnerModule],
  template: `
    <div class="session-gate" role="status">
      <mat-spinner diameter="28" />
      <span>Chargement de votre espace…</span>
    </div>
  `,
  styles: `
    .session-gate {
      display: flex; align-items: center; justify-content: center; gap: 0.75rem;
      min-height: 60vh; color: var(--tx-3); font-size: 0.875rem;
    }
  `,
})
export class SessionGate {}
