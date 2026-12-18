import {
  GROUP_CONTRIBUTORS, GROUP_FLASH_ONLY, Profile, homeFor, resolveProfile, safeInternalPath,
} from './auth-profile';

describe('resolveProfile', () => {
  it('contributeur', () => {
    expect(resolveProfile([GROUP_CONTRIBUTORS])).toBe('contributor');
  });

  it('flash seul', () => {
    expect(resolveProfile([GROUP_FLASH_ONLY])).toBe('flashOnly');
  });

  it('membre des deux groupes : le profil contributeur l\'emporte', () => {
    expect(resolveProfile([GROUP_FLASH_ONLY, GROUP_CONTRIBUTORS])).toBe('contributor');
    expect(resolveProfile([GROUP_CONTRIBUTORS, GROUP_FLASH_ONLY])).toBe('contributor');
  });

  it('aucun groupe, claim absent ou invalide : aucun accès', () => {
    expect(resolveProfile(undefined)).toBe('none');
    expect(resolveProfile(null)).toBe('none');
    expect(resolveProfile([])).toBe('none');
    expect(resolveProfile('StudioContributors')).toBe('none');   // pas un tableau
    expect(resolveProfile([42, {}])).toBe('none');
  });

  it('groupe inconnu ou casse différente : aucun accès', () => {
    expect(resolveProfile(['Admins'])).toBe('none');
    expect(resolveProfile(['studiocontributors', 'flashonly'])).toBe('none');
  });
});

describe('homeFor', () => {
  const cases: Array<[Profile, boolean, string]> = [
    ['contributor', false, '/library'],
    ['contributor', true,  '/mobile/themes'],
    ['flashOnly',   false, '/flasher'],
    ['flashOnly',   true,  '/flasher'],
    ['none',        false, '/acces-en-attente'],
    ['none',        true,  '/acces-en-attente'],
  ];
  for (const [profile, mobile, expected] of cases) {
    it(`${profile} ${mobile ? 'mobile' : 'desktop'} → ${expected}`, () => {
      expect(homeFor(profile, mobile)).toBe(expected);
    });
  }
});

describe('safeInternalPath', () => {
  it('accepte un chemin interne', () => {
    expect(safeInternalPath('/editor')).toBe('/editor');
    expect(safeInternalPath('/flash?imageId=abc')).toBe('/flash?imageId=abc');
  });

  it('refuse une URL externe ou une valeur absente', () => {
    expect(safeInternalPath('https://exemple.com')).toBeNull();
    expect(safeInternalPath('//exemple.com')).toBeNull();
    expect(safeInternalPath(undefined)).toBeNull();
    expect(safeInternalPath(['/editor'])).toBeNull();
  });
});
