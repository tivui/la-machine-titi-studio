import { defineFunction } from '@aws-amplify/backend';
import { FLASH_ONLY_GROUP } from '../../auth/groups';

/**
 * Trigger Cognito « post confirmation » : tout compte créé via « Créer un compte »
 * rejoint automatiquement le groupe FlashOnly. Les contributeurs sont promus à la main
 * (scripts/cognito-groups.ps1).
 */
export const postConfirmation = defineFunction({
  name: 'postConfirmation',
  entry: './handler.ts',
  resourceGroupName: 'auth',   // même stack que le user pool (sinon dépendance circulaire)
  environment: { GROUP_NAME: FLASH_ONLY_GROUP },
  timeoutSeconds: 10,
});
