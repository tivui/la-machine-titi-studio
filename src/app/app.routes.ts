import { Routes } from '@angular/router';
import { homeRedirectGuard, requireProfile } from './services/profile.guard';

// Accès par profil (groupes Cognito, voir services/auth-profile.ts) :
// - contributor : toutes les routes historiques (desktop + mobile) et /flasher
// - flashOnly   : /flasher uniquement
// - none        : /acces-en-attente uniquement
// Chaque garde renvoie vers l'accueil du profil, lui-même autorisé → aucune boucle.
const contributorOnly = requireProfile('contributor');

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [homeRedirectGuard],
    runGuardsAndResolvers: 'always',   // ré-évalué après connexion (même URL)
    loadComponent: () => import('./features/access/session-gate/session-gate').then(m => m.SessionGate),
  },

  // ── Desktop routes (contributeurs) ────────────────────────────────────────
  {
    path: 'library',
    canActivate: [contributorOnly],
    loadComponent: () => import('./features/library/library/library').then(m => m.Library),
  },
  {
    path: 'flash',
    canActivate: [contributorOnly],
    loadComponent: () => import('./features/flash/flash/flash').then(m => m.Flash),
  },
  {
    path: 'editor',
    canActivate: [contributorOnly],
    loadComponent: () => import('./features/editor/editor/editor').then(m => m.Editor),
  },

  // ── Parcours flash simplifié (FlashOnly, ouvert aussi aux contributeurs) ──
  {
    path: 'flasher',
    canActivate: [requireProfile('flashOnly', 'contributor')],
    title: 'Flasher ma boîte · La Machititine',
    loadComponent: () => import('./features/access/flasher/flasher').then(m => m.Flasher),
  },

  // ── Compte sans groupe reconnu ────────────────────────────────────────────
  {
    path: 'acces-en-attente',
    canActivate: [requireProfile('none')],
    title: 'Accès en attente · La Machititine',
    loadComponent: () => import('./features/access/pending-access/pending-access').then(m => m.PendingAccess),
  },

  // ── Mobile routes (contributeurs) ─────────────────────────────────────────
  {
    path: 'mobile',
    canActivate: [contributorOnly],
    children: [
      { path: '', redirectTo: 'themes', pathMatch: 'full' },
      {
        path: 'themes',
        loadComponent: () => import('./features/mobile/themes/themes').then(m => m.MobileThemes),
      },
      {
        path: 'theme/:id',
        loadComponent: () => import('./features/mobile/theme-detail/theme-detail').then(m => m.MobileThemeDetail),
      },
      {
        path: 'flash',
        loadComponent: () => import('./features/mobile/flash-usb/flash-usb').then(m => m.MobileFlashUsb),
      },
    ],
  },

  // URL inconnue → accueil du profil
  { path: '**', redirectTo: '' },
];
