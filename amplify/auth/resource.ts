import { defineAuth } from '@aws-amplify/backend';
import { USER_GROUPS } from './groups';
import { postConfirmation } from '../functions/post-confirmation/resource';

export const auth = defineAuth({
  loginWith: {
    email: true,
  },
  // StudioContributors (précédence 0) puis FlashOnly (précédence 1) : voir groups.ts.
  groups: USER_GROUPS,
  // Inscription confirmée → FlashOnly par défaut (seule écriture de groupe automatique).
  // La promotion en StudioContributors reste manuelle (scripts/cognito-groups.ps1).
  triggers: { postConfirmation },
  access: (allow) => [allow.resource(postConfirmation).to(['addUserToGroup'])],
});
