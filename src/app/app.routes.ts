import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'library', pathMatch: 'full' },

  // ── Desktop routes ────────────────────────────────────────────────────────
  {
    path: 'library',
    loadComponent: () => import('./features/library/library/library').then(m => m.Library),
  },
  {
    path: 'flash',
    loadComponent: () => import('./features/flash/flash/flash').then(m => m.Flash),
  },
  {
    path: 'editor',
    loadComponent: () => import('./features/editor/editor/editor').then(m => m.Editor),
  },

  // ── Mobile routes ─────────────────────────────────────────────────────────
  {
    path: 'mobile',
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
        loadComponent: () => import('./features/mobile/flash-wifi/flash-wifi').then(m => m.MobileFlashWifi),
      },
    ],
  },
];
