import { defineStorage } from '@aws-amplify/backend';
import { CONTRIBUTORS_GROUP, FLASH_ONLY_GROUP } from '../auth/groups';

type StorageAccess = NonNullable<Parameters<typeof defineStorage>[0]['access']>;

// - StudioContributors : droits historiques (lecture, écriture, suppression).
// - FlashOnly          : `get` sur images/* (URL signée du .img à flasher) et themes/*
//                        (couvertures du catalogue flash). Ni list, ni écriture, ni sons.
// - Compte connecté sans groupe : aucun accès.
// Le workflow GitHub Actions écrit dans le bucket avec ses propres credentials IAM.
export const storageAccess: StorageAccess = (allow) => ({
  'images/*': [
    allow.groups([CONTRIBUTORS_GROUP]).to(['read', 'write', 'delete']),
    allow.groups([FLASH_ONLY_GROUP]).to(['get']),
  ],
  'sounds/*': [allow.groups([CONTRIBUTORS_GROUP]).to(['read', 'write', 'delete'])],
  'themes/*': [
    allow.groups([CONTRIBUTORS_GROUP]).to(['read', 'write', 'delete']),
    allow.groups([FLASH_ONLY_GROUP]).to(['get']),
  ],
});

export const storage = defineStorage({
  name: 'machineStorage',
  access: storageAccess,
});
