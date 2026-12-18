import { Profile } from '../services/auth-profile';

export interface NavLink { path: string; icon: string; label: string; }

/** Liens du menu latéral (desktop) selon le profil. */
export function desktopLinks(profile: Profile): NavLink[] {
  switch (profile) {
    case 'contributor': return [
      { path: '/library', icon: 'library_music', label: 'Bibliothèque' },
      { path: '/flash',   icon: 'bolt',          label: 'Flash' },
      { path: '/editor',  icon: 'tune',          label: 'Éditeur' },
    ];
    case 'flashOnly': return [
      { path: '/flasher', icon: 'usb', label: 'Flasher ma boîte' },
    ];
    case 'none': return [];
  }
}

/** Onglets de la barre mobile selon le profil. */
export function mobileLinks(profile: Profile): NavLink[] {
  switch (profile) {
    case 'contributor': return [
      { path: '/mobile/themes', icon: 'library_music', label: 'Thèmes' },
      { path: '/mobile/flash',  icon: 'usb',           label: 'Flash USB' },
    ];
    case 'flashOnly': return [
      { path: '/flasher', icon: 'usb', label: 'Flasher' },
    ];
    case 'none': return [];
  }
}
