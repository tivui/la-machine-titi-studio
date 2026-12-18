import { defineStorage } from '@aws-amplify/backend';
import { CONTRIBUTORS_GROUP, FLASH_ONLY_GROUP } from '../auth/groups';

type StorageAccess = NonNullable<Parameters<typeof defineStorage>[0]['access']>;

// - StudioContributors : droits historiques (lecture, écriture, suppression).
// - FlashOnly          : `get` sur images/* uniquement (URL signée du .img à flasher),
//                        ni list, ni écriture, ni accès aux sons et couvertures.
// - Compte connecté sans groupe : aucun accès.
// Le workflow GitHub Actions écrit dans le bucket avec ses propres credentials IAM.
export const storageAccess: StorageAccess = (allow) => ({
  'images/*': [
    allow.groups([CONTRIBUTORS_GROUP]).to(['read', 'write', 'delete']),
    allow.groups([FLASH_ONLY_GROUP]).to(['get']),
  ],
  'sounds/*': [allow.groups([CONTRIBUTORS_GROUP]).to(['read', 'write', 'delete'])],
  'themes/*': [allow.groups([CONTRIBUTORS_GROUP]).to(['read', 'write', 'delete'])],
});

export const storage = defineStorage({
  name: 'machineStorage',
  access: storageAccess,
});
