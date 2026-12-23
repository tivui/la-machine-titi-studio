import { Injectable, computed, signal } from '@angular/core';
import { generateClient } from 'aws-amplify/data';
import { FlashRelease, ReleaseStatus, Visibility } from './flash-catalog';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const client = generateClient<any>();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const releases = (): any => (client as any).models.FlashRelease;

/**
 * Entrées publiées de l'espace flash (modèle AppSync FlashRelease).
 * Lecture : FlashOnly et contributeurs. Écriture : contributeurs uniquement (Library).
 */
@Injectable({ providedIn: 'root' })
export class FlashCatalogService {
  private readonly _releases = signal<FlashRelease[]>([]);
  private readonly _loading  = signal(false);
  private readonly _loaded   = signal(false);
  private readonly _error    = signal<string | null>(null);

  readonly releases = this._releases.asReadonly();
  readonly loading  = this._loading.asReadonly();
  readonly loaded   = this._loaded.asReadonly();
  readonly error    = this._error.asReadonly();

  readonly byTheme = computed(() => new Map(this._releases().map(r => [r.themeId, r])));

  visibilityOf(themeId: string): Visibility {
    return this.byTheme().get(themeId)?.status ?? 'hidden';
  }

  async load(): Promise<void> {
    this._loading.set(true);
    this._error.set(null);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const items: any[] = [];
      let nextToken: string | null | undefined;
      do {
        const res = await releases().list({ limit: 1000, nextToken });
        if (res.errors?.length) throw new Error(res.errors[0].message);
        items.push(...res.data);
        nextToken = res.nextToken;
      } while (nextToken);
      this._releases.set(items.map(toRelease).filter((r): r is FlashRelease => r !== null));
      this._loaded.set(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('[FlashCatalog] chargement impossible :', msg);
      this._error.set(msg);
    } finally {
      this._loading.set(false);
    }
  }

  /**
   * Publie (ou republie avec un instantané à jour) un thème, ou le masque (suppression).
   * `release` est l'instantané à écrire, ignoré pour 'hidden'.
   */
  async setVisibility(themeId: string, visibility: Visibility, release?: FlashRelease): Promise<void> {
    const existing = this.byTheme().get(themeId);
    const models   = releases();

    if (visibility === 'hidden') {
      if (!existing) return;
      const { errors } = await models.delete({ themeId });
      if (errors?.length) throw new Error(errors[0].message);
      this._releases.update(list => list.filter(r => r.themeId !== themeId));
      return;
    }

    if (!release) throw new Error('Instantané du thème manquant');
    const payload: FlashRelease = { ...release, status: visibility as ReleaseStatus };
    // undefined → null : un champ vidé (couverture retirée…) doit être effacé côté DynamoDB.
    const input = Object.fromEntries(Object.entries(payload).map(([k, v]) => [k, v ?? null]));
    const { errors } = existing ? await models.update(input) : await models.create(input);
    if (errors?.length) throw new Error(errors[0].message);
    this._releases.update(list => [...list.filter(r => r.themeId !== themeId), payload]);
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toRelease(r: any): FlashRelease | null {
  if (!r?.themeId || (r.status !== 'available' && r.status !== 'teaser')) return null;
  return {
    themeId:     r.themeId,
    status:      r.status,
    title:       r.title ?? '',
    description: r.description ?? undefined,
    emoji:       r.emoji ?? undefined,
    coverS3Key:  r.coverS3Key ?? undefined,
    position:    r.position ?? 99,
    itemCount:   r.itemCount ?? undefined,
  };
}
