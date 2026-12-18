// Groupes Cognito de La Machine Studio.
//
// L'ORDRE COMPTE : Amplify attribue la précédence Cognito selon l'index (0 = prioritaire).
// Un utilisateur membre des deux groupes reçoit donc le rôle IAM du premier
// (StudioContributors), ce qui garde l'accès contributeur prioritaire.
//
// Les noms sont dupliqués côté front dans src/app/services/auth-profile.ts
// (vérifié par tests/backend-auth.test.ts).

export const CONTRIBUTORS_GROUP = 'StudioContributors';
export const FLASH_ONLY_GROUP   = 'FlashOnly';

export const USER_GROUPS = [CONTRIBUTORS_GROUP, FLASH_ONLY_GROUP];
