import { TestBed } from '@angular/core/testing';
import { computed, signal } from '@angular/core';
import {
  ActivatedRouteSnapshot, CanActivateFn, Route, Router, RouterStateSnapshot, UrlTree, provideRouter,
} from '@angular/router';
import { routes } from '../app.routes';
import { AuthProfileService } from './auth-profile.service';
import { DeviceService } from './device.service';
import { Profile, homeFor } from './auth-profile';

/** Faux service de profil : aucune dépendance Amplify. */
class FakeAuth {
  signedIn = signal(true);
  profile  = signal<Profile>('none');
  isContributor = computed(() => this.profile() === 'contributor');
  ensureLoaded = () => Promise.resolve();
  refresh      = () => Promise.resolve();
}

/** Gardes canActivate rencontrées le long d'un chemin (parents compris). */
function guardsFor(path: string): CanActivateFn[] {
  const segments = path.replace(/^\//, '').split('?')[0].split('/').filter(Boolean);
  const guards: CanActivateFn[] = [];
  let level: Route[] = routes;
  if (segments.length === 0) {
    const root = level.find(r => r.path === '');
    return (root?.canActivate ?? []) as CanActivateFn[];
  }
  let i = 0;
  while (i < segments.length) {
    const route = level.find(r => {
      const parts = (r.path ?? '').split('/').filter(Boolean);
      return parts.length > 0 && parts.every((p, k) => p.startsWith(':') || p === segments[i + k]);
    });
    if (!route) throw new Error(`Route introuvable : ${path}`);
    guards.push(...((route.canActivate ?? []) as CanActivateFn[]));
    i += (route.path ?? '').split('/').filter(Boolean).length;
    level = route.children ?? [];
  }
  return guards;
}

describe('Gardes de route par profil', () => {
  let auth: FakeAuth;
  let mobile: ReturnType<typeof signal<boolean>>;
  let router: Router;

  beforeEach(() => {
    auth   = new FakeAuth();
    mobile = signal(false);
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: AuthProfileService, useValue: auth },
        { provide: DeviceService, useValue: { isMobile: mobile } },
      ],
    });
    router = TestBed.inject(Router);
  });

  /** Résultat d'un accès direct : true, ou l'URL de redirection. */
  async function access(path: string): Promise<true | string> {
    for (const guard of guardsFor(path)) {
      const result = await TestBed.runInInjectionContext(() =>
        guard({} as ActivatedRouteSnapshot, { url: path } as RouterStateSnapshot));
      if (result instanceof UrlTree) return router.serializeUrl(result);
      if (result !== true) throw new Error(`Résultat inattendu pour ${path}`);
    }
    return true;
  }

  const contributorRoutes = ['/library', '/flash', '/editor', '/mobile/themes', '/mobile/theme/abc', '/mobile/flash'];

  describe('contributeur', () => {
    beforeEach(() => auth.profile.set('contributor'));

    it('accède à toutes les routes historiques et à /flasher', async () => {
      for (const path of [...contributorRoutes, '/flasher']) {
        expect(await access(path)).withContext(path).toBe(true);
      }
    });

    it('/acces-en-attente renvoie vers la bibliothèque', async () => {
      expect(await access('/acces-en-attente')).toBe('/library');
    });

    it('« / » renvoie vers la bibliothèque (desktop) ou les thèmes (mobile)', async () => {
      expect(await access('/')).toBe('/library');
      mobile.set(true);
      expect(await access('/')).toBe('/mobile/themes');
    });
  });

  describe('FlashOnly', () => {
    beforeEach(() => auth.profile.set('flashOnly'));

    it('accède au parcours /flasher', async () => {
      expect(await access('/flasher')).toBe(true);
    });

    it('accès direct aux routes contributeurs → redirection vers /flasher', async () => {
      for (const path of [...contributorRoutes, '/acces-en-attente']) {
        expect(await access(path)).withContext(path).toBe('/flasher');
      }
    });

    it('« / » renvoie vers /flasher, aussi sur mobile', async () => {
      expect(await access('/')).toBe('/flasher');
      mobile.set(true);
      expect(await access('/')).toBe('/flasher');
    });
  });

  describe('compte sans groupe', () => {
    beforeEach(() => auth.profile.set('none'));

    it('toute route applicative → /acces-en-attente', async () => {
      for (const path of [...contributorRoutes, '/flasher', '/']) {
        expect(await access(path)).withContext(path).toBe('/acces-en-attente');
      }
    });

    it('/acces-en-attente reste accessible (pas de boucle)', async () => {
      expect(await access('/acces-en-attente')).toBe(true);
    });
  });

  describe('non connecté', () => {
    beforeEach(() => auth.signedIn.set(false));

    it('mémorise la route demandée et renvoie vers l\'écran de connexion', async () => {
      expect(await access('/editor')).toBe('/?next=%2Feditor');
      expect(await access('/flasher')).toBe('/?next=%2Fflasher');
    });

    it('« / » est autorisé (écran de connexion)', async () => {
      expect(await access('/')).toBe(true);
    });
  });

  it('aucune boucle : l\'accueil de chaque profil lui est toujours autorisé', async () => {
    for (const profile of ['contributor', 'flashOnly', 'none'] as Profile[]) {
      for (const isMobile of [false, true]) {
        auth.profile.set(profile);
        mobile.set(isMobile);
        const home = homeFor(profile, isMobile);
        expect(await access(home)).withContext(`${profile} → ${home}`).toBe(true);
      }
    }
  });

  it('URL inconnue → redirection vers « / » (accueil du profil)', () => {
    const wildcard = routes.find(r => r.path === '**');
    expect(wildcard?.redirectTo).toBe('');
  });
});
