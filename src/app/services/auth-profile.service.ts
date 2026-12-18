import { Injectable, computed, signal } from '@angular/core';
import { fetchAuthSession } from 'aws-amplify/auth';
import { Hub } from 'aws-amplify/utils';
import { Profile, resolveProfile } from './auth-profile';

/**
 * Profil de l'utilisateur connecté, lu dans le jeton d'accès Cognito.
 * Lecture seule : l'application ne modifie jamais l'appartenance aux groupes.
 * L'interface s'adapte au profil, mais la protection réelle est côté AppSync / S3.
 */
@Injectable({ providedIn: 'root' })
export class AuthProfileService {
  private readonly _signedIn = signal(false);
  private readonly _profile  = signal<Profile>('none');
  private loading: Promise<void> | null = null;

  readonly signedIn      = this._signedIn.asReadonly();
  readonly profile       = this._profile.asReadonly();
  readonly isContributor = computed(() => this._profile() === 'contributor');

  constructor() {
    // signedIn est géré par App (rafraîchit puis navigue) ; ici : session expirée ou fermée.
    Hub.listen('auth', ({ payload }) => {
      if (payload.event === 'signedOut') {
        this._signedIn.set(false);
        this._profile.set('none');
        this.loading = null;
      } else if (payload.event === 'tokenRefresh') {
        void this.refresh();
      }
    });
  }

  /** Charge la session une seule fois (gardes de route). */
  ensureLoaded(): Promise<void> {
    return (this.loading ??= this.refresh());
  }

  /** Relit la session. `forceRefresh` récupère un nouveau jeton (groupes modifiés par un admin). */
  async refresh(forceRefresh = false): Promise<void> {
    const task = this.read(forceRefresh);
    this.loading = task;
    return task;
  }

  private async read(forceRefresh: boolean): Promise<void> {
    try {
      const session = await fetchAuthSession({ forceRefresh });
      const payload = session.tokens?.accessToken?.payload;
      this._signedIn.set(!!payload);
      this._profile.set(resolveProfile(payload?.['cognito:groups']));
    } catch {
      this._signedIn.set(false);
      this._profile.set('none');
    }
  }
}
