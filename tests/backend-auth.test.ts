// Vérifie les autorisations backend réellement générées (schéma AppSync + règles S3).
// Lancer : npm run test:backend
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { schema } from '../amplify/data/resource';
import { storageAccess } from '../amplify/storage/resource';
import { CONTRIBUTORS_GROUP, FLASH_ONLY_GROUP, USER_GROUPS } from '../amplify/auth/groups';
import { GROUP_CONTRIBUTORS, GROUP_FLASH_ONLY } from '../src/app/services/auth-profile';

const sdl = schema.transform().schema;

/** Bloc @auth(rules: [...]) d'un type ou d'une mutation. */
function authRules(head: string): string {
  const start = sdl.indexOf(head);
  assert.ok(start >= 0, `${head} absent du schéma`);
  const authStart = sdl.indexOf('@auth(rules: [', start);
  const authEnd = sdl.indexOf('])', authStart);
  return sdl.slice(authStart, authEnd + 2).replace(/\s+/g, ' ');
}

describe('Groupes Cognito', () => {
  it('contributeurs en premier (précédence 0, prioritaires si double appartenance)', () => {
    assert.deepEqual(USER_GROUPS, [CONTRIBUTORS_GROUP, FLASH_ONLY_GROUP]);
  });

  it('noms identiques côté front', () => {
    assert.equal(GROUP_CONTRIBUTORS, CONTRIBUTORS_GROUP);
    assert.equal(GROUP_FLASH_ONLY, FLASH_ONLY_GROUP);
  });
});

describe('AppSync', () => {
  it('aucune règle « tout utilisateur connecté » (compte sans groupe = aucun accès)', () => {
    assert.ok(!/allow: private/.test(sdl), 'allow.authenticated() ne doit plus apparaître');
  });

  for (const type of ['ImageTheme', 'Sound', 'FlashRelease']) {
    it(`${type} : FlashOnly en lecture seule, contributeurs en accès complet`, () => {
      const rules = authRules(`type ${type} @model`);
      assert.match(rules, /\{allow: groups, groups: \["StudioContributors"\]\}/);
      assert.match(rules, /\{allow: groups, operations: \[read\], groups: \["FlashOnly"\]\}/);
    });
  }

  for (const type of ['ChoreographyTheme', 'ChoreographyRecord', 'BuildJob']) {
    it(`${type} : inaccessible au profil FlashOnly`, () => {
      const rules = authRules(`type ${type} @model`);
      assert.match(rules, /StudioContributors/);
      assert.doesNotMatch(rules, /FlashOnly/);
    });
  }

  it('mutation triggerBuild réservée aux contributeurs', () => {
    const rules = authRules('triggerBuild(');
    assert.equal(rules, '@auth(rules: [{allow: groups, groups: ["StudioContributors"]}])');
  });
});

describe('Storage S3', () => {
  type Rule = { kind: string; groups?: string[]; actions: string[] };
  const builder = (kind: string, groups?: string[]) => ({
    to: (actions: string[]) => ({ kind, groups, actions }),
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const allow: any = {
    guest: builder('guest'),
    authenticated: builder('authenticated'),
    groups: (g: string[]) => builder('groups', g),
    entity: () => builder('entity'),
    resource: () => builder('resource'),
  };
  const access = storageAccess(allow) as unknown as Record<string, Rule[]>;
  const rulesFor = (path: string, group: string) =>
    access[path].filter(r => r.kind === 'groups' && r.groups?.includes(group)).flatMap(r => r.actions);

  it('aucun accès invité ni « tout utilisateur connecté »', () => {
    for (const rules of Object.values(access)) {
      assert.ok(rules.every(r => r.kind === 'groups'), JSON.stringify(rules));
    }
  });

  it('FlashOnly : get sur images/* (firmware) et themes/* (couvertures), rien sur sounds/*', () => {
    assert.deepEqual(rulesFor('images/*', FLASH_ONLY_GROUP), ['get']);
    assert.deepEqual(rulesFor('themes/*', FLASH_ONLY_GROUP), ['get']);
    assert.deepEqual(rulesFor('sounds/*', FLASH_ONLY_GROUP), []);
  });

  it('contributeurs : droits historiques conservés partout', () => {
    for (const path of ['images/*', 'sounds/*', 'themes/*']) {
      assert.deepEqual(rulesFor(path, CONTRIBUTORS_GROUP), ['read', 'write', 'delete']);
    }
  });
});
