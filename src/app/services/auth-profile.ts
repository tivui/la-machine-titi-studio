// Profils d'accès, déduits des groupes Cognito du jeton (claim `cognito:groups`).
// Logique pure, sans dépendance Angular/Amplify : testée dans auth-profile.spec.ts.
//
// Noms identiques à amplify/auth/groups.ts (vérifié par tests/backend-auth.test.ts).
export const GROUP_CONTRIBUTORS = 'StudioContributors';
export const GROUP_FLASH_ONLY   = 'FlashOnly';

/**
 * - contributor : application complète (éditeur, bibliothèque, builds, flash).
 * - flashOnly   : parcours de flash USB en lecture seule.
 * - none        : connecté mais sans groupe reconnu → aucun accès (page d'attente).
 */
export type Profile = 'contributor' | 'flashOnly' | 'none';

/** Un membre des deux groupes est contributeur : le profil le plus large l'emporte. */
export function resolveProfile(groups: unknown): Profile {
  const list = Array.isArray(groups) ? groups.filter((g): g is string => typeof g === 'string') : [];
  if (list.includes(GROUP_CONTRIBUTORS)) return 'contributor';
  if (list.includes(GROUP_FLASH_ONLY))   return 'flashOnly';
  return 'none';
}

export const FLASHER_PATH        = '/flasher';
export const PENDING_ACCESS_PATH = '/acces-en-attente';

/** Page d'accueil d'un profil. Toujours une route autorisée à ce profil (pas de boucle). */
export function homeFor(profile: Profile, isMobile: boolean): string {
  switch (profile) {
    case 'contributor': return isMobile ? '/mobile/themes' : '/library';
    case 'flashOnly':   return FLASHER_PATH;
    case 'none':        return PENDING_ACCESS_PATH;
  }
}

/** N'accepte qu'un chemin interne (« /… »), jamais une URL externe ou « //hôte ». */
export function safeInternalPath(value: unknown): string | null {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : null;
}
