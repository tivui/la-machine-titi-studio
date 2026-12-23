// Catalogue de l'espace flash : logique pure (testée dans flash-catalog.spec.ts).
//
// Visibilité d'un thème pour les comptes FlashOnly :
//   - hidden    : pas d'entrée FlashRelease → invisible
//   - teaser    : affiché verrouillé, « bientôt »
//   - available : flashable dès qu'une image est construite (sinon « en préparation »)

import type { ImageTheme } from '../features/library/models/image-theme';
import type { ChoreographyTheme } from '../features/editor/models/choreography.model';

export type ReleaseStatus = 'available' | 'teaser';
export type Visibility    = 'hidden' | ReleaseStatus;

export const VISIBILITY_OPTIONS: { value: Visibility; label: string; icon: string; hint: string }[] = [
  { value: 'hidden',    label: 'Masqué',     icon: 'visibility_off', hint: 'Invisible dans l\'espace flash' },
  { value: 'teaser',    label: 'À venir',    icon: 'lock_clock',     hint: 'Affiché verrouillé, « bientôt »' },
  { value: 'available', label: 'Disponible', icon: 'bolt',           hint: 'Proposé au flash' },
];

/** Entrée publiée (miroir du modèle AppSync FlashRelease). */
export interface FlashRelease {
  themeId:      string;
  status:       ReleaseStatus;
  title:        string;
  description?: string;
  emoji?:       string;
  coverS3Key?:  string;
  position:     number;
  itemCount?:   number;
}

export type CatalogState = 'ready' | 'preparing' | 'teaser';

/** Niveau tel qu'affiché dans l'espace flash. */
export interface CatalogItem {
  release:     FlashRelease;
  collection:  string | null;   // « Animaux » dans « Animaux · Petite Souris »
  name:        string;          // « Petite Souris »
  level:       number | null;   // « niveau 2 » dans la description
  state:       CatalogState;
  image:       ImageTheme | null;
}

const DEFAULT_POSITION = 99;

/** « Animaux · Petite Souris » → collection « Animaux », nom « Petite Souris ». */
export function splitTitle(title: string): { collection: string | null; name: string } {
  const parts = title.split(/\s+[·•|]\s+/);
  if (parts.length < 2) return { collection: null, name: title.trim() };
  return { collection: parts[0].trim(), name: parts.slice(1).join(' · ').trim() };
}

/** « Jeu de cartes — niveau 2 (5-6 ans) » → 2. */
export function levelOf(description: string | null | undefined): number | null {
  const m = /niveau\s*(\d+)/i.exec(description ?? '');
  return m ? Number(m[1]) : null;
}

/** « Jeu de cartes — niveau 2 (dès 3 ans) : 36 cartes » → « dès 3 ans ». */
export function ageOf(description: string | null | undefined): string | null {
  const m = /\(([^()]*\d+\s*ans[^()]*)\)/i.exec(description ?? '');
  return m ? m[1].trim() : null;
}

/** « 12 cartes » pour un jeu de cartes, sinon « 12 sons ». */
export function countLabel(release: Pick<FlashRelease, 'itemCount' | 'description'>): string | null {
  const n = release.itemCount ?? 0;
  if (n <= 0) return null;
  const unit = /carte/i.test(release.description ?? '') ? 'carte' : 'son';
  return `${n} ${unit}${n > 1 ? 's' : ''}`;
}

/** Nombre de cartes (card_NN) du thème, à défaut nombre de chorégraphies. */
export function itemCountFor(choreoNames: string[]): number {
  const cards = choreoNames.filter(n => /^card_\d+$/.test(n)).length;
  return cards > 0 ? cards : choreoNames.length;
}

/** Instantané d'un thème pour publication (FlashOnly ne lit pas ChoreographyTheme). */
export function releaseFromTheme(theme: ChoreographyTheme, status: ReleaseStatus, itemCount: number): FlashRelease {
  return {
    themeId:     theme.id,
    status,
    title:       theme.name,
    description: theme.description || undefined,
    emoji:       theme.emoji || undefined,
    coverS3Key:  theme.imageS3Key || undefined,
    position:    levelOf(theme.description) ?? DEFAULT_POSITION,
    itemCount,
  };
}

/** L'instantané publié ne reflète plus le thème (renommé, nouvelle couverture, cartes ajoutées…). */
export function isStale(release: FlashRelease, theme: ChoreographyTheme, itemCount: number): boolean {
  const fresh = releaseFromTheme(theme, release.status, itemCount);
  return (['title', 'description', 'emoji', 'coverS3Key', 'position', 'itemCount'] as const)
    .some(k => (release[k] ?? null) !== (fresh[k] ?? null));
}

/** Image la plus récente construite pour chaque thème. */
export function latestImageByTheme(images: ImageTheme[]): Map<string, ImageTheme> {
  const map = new Map<string, ImageTheme>();
  for (const img of images) {
    if (!img.choreographyThemeId) continue;
    const prev = map.get(img.choreographyThemeId);
    if (!prev || img.buildDate > prev.buildDate) map.set(img.choreographyThemeId, img);
  }
  return map;
}

/** Niveaux visibles, triés (position, puis nom en tri naturel). */
export function buildCatalog(releases: FlashRelease[], images: ImageTheme[]): CatalogItem[] {
  const byTheme = latestImageByTheme(images);
  return releases
    .map((release): CatalogItem => {
      const image = release.status === 'available' ? byTheme.get(release.themeId) ?? null : null;
      return {
        release,
        ...splitTitle(release.title),
        level: levelOf(release.description),
        state: release.status === 'teaser' ? 'teaser' : image ? 'ready' : 'preparing',
        image,
      };
    })
    .sort((a, b) => (a.release.position - b.release.position)
      || a.release.title.localeCompare(b.release.title, 'fr', { numeric: true }));
}
