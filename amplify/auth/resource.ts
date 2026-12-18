import { defineAuth } from '@aws-amplify/backend';
import { USER_GROUPS } from './groups';

export const auth = defineAuth({
  loginWith: {
    email: true,
  },
  // StudioContributors (précédence 0) puis FlashOnly (précédence 1) : voir groups.ts.
  // L'appartenance aux groupes se gère uniquement côté AWS (console ou CLI admin),
  // jamais depuis l'application.
  groups: USER_GROUPS,
});
