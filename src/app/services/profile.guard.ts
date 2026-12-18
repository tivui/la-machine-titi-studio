import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthProfileService } from './auth-profile.service';
import { DeviceService } from './device.service';
import { Profile, homeFor } from './auth-profile';

/**
 * Autorise la route aux seuls profils listés. Sinon, redirection vers l'accueil du profil
 * (toujours autorisé à ce profil → pas de boucle).
 * Non connecté : renvoi vers « / » en mémorisant la cible (`next`), reprise après connexion.
 */
export function requireProfile(...allowed: Profile[]): CanActivateFn {
  return async (_route, state) => {
    const auth   = inject(AuthProfileService);
    const router = inject(Router);
    const device = inject(DeviceService);

    await auth.ensureLoaded();
    if (!auth.signedIn()) {
      return router.createUrlTree(['/'], { queryParams: { next: state.url } });
    }
    if (allowed.includes(auth.profile())) return true;
    return router.parseUrl(homeFor(auth.profile(), device.isMobile()));
  };
}

/** « / » : affiche l'écran de connexion si besoin, sinon renvoie vers l'accueil du profil. */
export const homeRedirectGuard: CanActivateFn = async () => {
  const auth   = inject(AuthProfileService);
  const router = inject(Router);
  const device = inject(DeviceService);

  await auth.ensureLoaded();
  if (!auth.signedIn()) return true;
  return router.parseUrl(homeFor(auth.profile(), device.isMobile()));
};
