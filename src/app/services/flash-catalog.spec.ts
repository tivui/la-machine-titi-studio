import {
  FlashRelease, ageOf, buildCatalog, countLabel, isStale, itemCountFor, levelOf, releaseFromTheme, splitTitle,
} from './flash-catalog';
import { ImageTheme } from '../features/library/models/image-theme';
import { ChoreographyTheme } from '../features/editor/models/choreography.model';

const theme: ChoreographyTheme = {
  id: 't2', name: "Animaux · P'tit Lapin", emoji: '🐰', isBuiltIn: false,
  description: 'Jeu de cartes — niveau 2 (dès 3 ans) : 36 cartes', imageS3Key: 'themes/t2/cover.jpg',
};

const img = (id: string, themeId: string, date: string): ImageTheme => ({
  id, name: id, description: '', buildDate: new Date(date), sounds: [], s3Key: `images/${themeId}/${id}.img`,
  isOriginal: false, choreographyThemeId: themeId,
});

const rel = (themeId: string, status: FlashRelease['status'], position: number, title = themeId): FlashRelease =>
  ({ themeId, status, title, position });

describe('flash-catalog', () => {
  it('splitTitle / levelOf / ageOf', () => {
    expect(splitTitle('Animaux · Petite Souris')).toEqual({ collection: 'Animaux', name: 'Petite Souris' });
    expect(splitTitle('PSG')).toEqual({ collection: null, name: 'PSG' });
    expect(levelOf(theme.description)).toBe(2);
    expect(levelOf('Sans niveau')).toBeNull();
    expect(ageOf(theme.description)).toBe('dès 3 ans');
    expect(ageOf('Sans âge')).toBeNull();
  });

  it('itemCountFor : cartes card_NN, sinon toutes les chorégraphies', () => {
    expect(itemCountFor(['card_01', 'card_02', 'card_intro_01', 'card_bravo_01'])).toBe(2);
    expect(itemCountFor(['joy_01', 'joy_02', 'meuh_01'])).toBe(3);
  });

  it('countLabel : « cartes » pour un jeu de cartes, « sons » sinon', () => {
    expect(countLabel({ itemCount: 36, description: theme.description })).toBe('36 cartes');
    expect(countLabel({ itemCount: 1, description: 'Supporters' })).toBe('1 son');
    expect(countLabel({ itemCount: 0, description: '' })).toBeNull();
  });

  it('releaseFromTheme : instantané (position = niveau) et détection de fiche obsolète', () => {
    const r = releaseFromTheme(theme, 'available', 36);
    expect(r).toEqual({
      themeId: 't2', status: 'available', title: "Animaux · P'tit Lapin", description: theme.description,
      emoji: '🐰', coverS3Key: 'themes/t2/cover.jpg', position: 2, itemCount: 36,
    });
    expect(isStale(r, theme, 36)).toBeFalse();
    expect(isStale(r, theme, 37)).toBeTrue();
    expect(isStale(r, { ...theme, name: 'Animaux · Lapin' }, 36)).toBeTrue();
    expect(isStale(r, { ...theme, imageS3Key: undefined }, 36)).toBeTrue();
  });

  it('buildCatalog : états, image la plus récente, tri par position', () => {
    const items = buildCatalog(
      [rel('t4', 'teaser', 4), rel('t1', 'available', 1), rel('t3', 'available', 3), rel('t2', 'available', 2)],
      [img('old', 't1', '2026-12-01'), img('new', 't1', '2026-12-20'), img('x', 't2', '2026-12-10'), img('h', 't4', '2026-12-10')],
    );
    expect(items.map(i => i.release.themeId)).toEqual(['t1', 't2', 't3', 't4']);
    expect(items.map(i => i.state)).toEqual(['ready', 'ready', 'preparing', 'teaser']);
    expect(items[0].image?.id).toBe('new');
    expect(items[3].image).withContext('un niveau à venir n\'est jamais flashable').toBeNull();
  });
});
