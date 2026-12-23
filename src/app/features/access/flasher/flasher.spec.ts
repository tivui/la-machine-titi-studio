import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Flasher } from './flasher';
import { BROWSER_HELP, NO_PORT_HELP, browserSupport, describeFlashError } from './flasher-help';
import { LibraryService } from '../../library/services/library.service';
import { FlashService, FlashProgress } from '../../flash/services/flash.service';
import { DeviceService } from '../../../services/device.service';
import { AuthProfileService } from '../../../services/auth-profile.service';
import { FlashCatalogService } from '../../../services/flash-catalog.service';
import { FlashRelease } from '../../../services/flash-catalog';
import { ImageTheme } from '../../library/models/image-theme';

describe('flasher-help', () => {
  it('browserSupport', () => {
    expect(browserSupport({ hasSerial: true,  isSecure: true,  isMobile: false })).toBe('ok');
    expect(browserSupport({ hasSerial: true,  isSecure: true,  isMobile: true  })).toBe('mobile');
    expect(browserSupport({ hasSerial: false, isSecure: true,  isMobile: false })).toBe('unsupported');
    expect(browserSupport({ hasSerial: true,  isSecure: false, isMobile: false })).toBe('insecure');
  });

  it('messages d\'aide navigateur en français', () => {
    expect(BROWSER_HELP.unsupported.steps.join(' ')).toContain('Chrome');
    expect(BROWSER_HELP.mobile.title).toContain('ordinateur');
  });

  it('describeFlashError : sélecteur fermé, port occupé, accès refusé, boîte muette, inconnu', () => {
    expect(describeFlashError(new DOMException('x', 'NotFoundError'))).toBe(NO_PORT_HELP);
    expect(describeFlashError(new DOMException('Failed to open serial port.', 'NetworkError')).title)
      .toContain('déjà utilisé');
    expect(describeFlashError(new Error('Téléchargement échoué : HTTP 403')).title).toContain('refusé');
    expect(describeFlashError(new Error('Téléchargement échoué : HTTP 500')).title).toContain('Téléchargement');
    expect(describeFlashError(new Error('Failed to connect with the device')).title).toContain('ne répond pas');
    const unknown = describeFlashError('boum');
    expect(unknown.title).toBe('Le flash a échoué');
    expect(unknown.detail).toBe('boum');
  });
});

describe('Flasher (espace flash)', () => {
  const desc = (n: number) => `Jeu de cartes — niveau ${n} (dès ${n + 1} ans) : ${n * 12} cartes`;
  const releases: FlashRelease[] = [
    { themeId: 't1', status: 'available', title: 'Animaux · Petite Souris', description: desc(1), emoji: '🐭', position: 1, itemCount: 12 },
    { themeId: 't2', status: 'available', title: "Animaux · P'tit Lapin",   description: desc(2), emoji: '🐰', position: 2, itemCount: 36 },
    { themeId: 't3', status: 'teaser',    title: 'Animaux · Renard Futé',   description: desc(3), emoji: '🦊', position: 3, itemCount: 72 },
  ];
  const image = (themeId: string): ImageTheme => ({
    id: `img-${themeId}`, name: themeId, description: '', buildDate: new Date('2026-12-20'), sounds: [],
    s3Key: `images/${themeId}/la_machine.img`, isOriginal: false, choreographyThemeId: themeId,
  });

  let source: ReturnType<typeof signal<'appsync' | 'mock'>>;
  let images: ReturnType<typeof signal<ImageTheme[]>>;
  let catalogError: ReturnType<typeof signal<string | null>>;
  let flashImpl: (key: string, onP: (p: FlashProgress) => void, onS: (s: 'flashing') => void) => Promise<void>;
  let flashSpy: jasmine.Spy;
  let mobile: ReturnType<typeof signal<boolean>>;
  let contributor: ReturnType<typeof signal<boolean>>;

  beforeEach(() => {
    source       = signal<'appsync' | 'mock'>('appsync');
    // Renard (à venir) a une image construite : elle ne doit jamais être proposée.
    images       = signal<ImageTheme[]>([image('t1'), image('t2'), image('t3'), { ...image('hidden'), id: 'img-hidden' }]);
    catalogError = signal<string | null>(null);
    mobile       = signal(false);
    contributor  = signal(false);
    flashImpl = async (_k, onP, onS) => { onS('flashing'); onP({ pct: 100, message: 'ok' }); };
    flashSpy = jasmine.createSpy('flash').and.callFake((k: string, p: never, s: never) => flashImpl(k, p, s));

    TestBed.configureTestingModule({
      imports: [Flasher],
      providers: [
        provideRouter([]),
        { provide: LibraryService, useValue: {
          images: images.asReadonly(), loading: signal(false).asReadonly(), source: source.asReadonly(),
          reload: jasmine.createSpy('reload').and.resolveTo(),
        } },
        { provide: FlashCatalogService, useValue: {
          releases: signal(releases).asReadonly(), loading: signal(false).asReadonly(),
          loaded: signal(true).asReadonly(), error: catalogError.asReadonly(),
          load: jasmine.createSpy('load').and.resolveTo(),
        } },
        { provide: FlashService, useValue: { isWebSerialSupported: true, flash: flashSpy } },
        { provide: DeviceService, useValue: { isMobile: mobile } },
        { provide: AuthProfileService, useValue: { isContributor: contributor } },
      ],
    });
  });

  function create() {
    const fixture = TestBed.createComponent(Flasher);
    fixture.detectChanges();
    return { fixture, cmp: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }
  const levelCards = (el: HTMLElement) => Array.from(el.querySelectorAll<HTMLButtonElement>('.fx-level'));

  it('affiche uniquement les niveaux publiés, triés, avec leur état', () => {
    const { el } = create();
    const cards = levelCards(el);
    expect(cards.map(c => c.querySelector('.fx-level__name')?.textContent?.trim()))
      .toEqual(['Petite Souris', "P'tit Lapin", 'Renard Futé']);
    expect(cards.map(c => c.dataset['state'])).toEqual(['ready', 'ready', 'teaser']);
    expect(cards[2].textContent).toContain('Bientôt');
    expect(cards[0].textContent).toContain('12 cartes');
    expect(cards[0].textContent).toContain('dès 2 ans');
  });

  it('n\'affiche aucune action réservée aux contributeurs', () => {
    const { el } = create();
    const text = el.textContent ?? '';
    for (const forbidden of ['Build', 'Rebuild', 'Éditeur', 'Supprimer', 'Importer', 'Nouveau thème', 'Aperçu']) {
      expect(text).withContext(forbidden).not.toContain(forbidden);
    }
  });

  it('contributeur : bandeau d\'aperçu', () => {
    contributor.set(true);
    const { el } = create();
    expect(el.querySelector('.fx-preview')?.textContent).toContain('Aperçu');
  });

  it('niveau à venir : non sélectionnable, bulle « bientôt »', () => {
    const { fixture, cmp, el } = create();
    levelCards(el)[2].click();
    fixture.detectChanges();
    expect(cmp.view()).toBe('choose');
    expect(cmp.selected()).toBeNull();
    expect(el.querySelector('.fx-level__bubble')?.textContent).toContain('bientôt');
  });

  it('parcours : niveau → branchement → installation → réussite, avec la clé S3 du niveau', async () => {
    const { fixture, cmp, el } = create();
    levelCards(el)[1].click();
    fixture.detectChanges();
    expect(cmp.view()).toBe('plug');
    expect(cmp.currentStep()).toBe(2);

    cmp.confirmPlugged();
    fixture.detectChanges();
    expect(cmp.view()).toBe('install');
    expect(el.textContent).toContain("P'tit Lapin");
    expect(cmp.canFlash()).toBeTrue();

    await cmp.flash();
    fixture.detectChanges();
    expect(flashSpy).toHaveBeenCalledOnceWith('images/t2/la_machine.img', jasmine.any(Function), jasmine.any(Function));
    expect(cmp.view()).toBe('done');
    expect(el.textContent).toContain("P'tit Lapin est installé");
    expect(el.querySelector('app-confetti-burst')).not.toBeNull();
  });

  it('sélecteur de port fermé : reste sur l\'installation avec l\'aide « aucun port »', async () => {
    flashImpl = () => Promise.reject(new DOMException('No port selected', 'NotFoundError'));
    const { fixture, cmp, el } = create();
    cmp.chooseLevel(cmp.items()[0]);
    cmp.confirmPlugged();
    await cmp.flash();
    fixture.detectChanges();
    expect(cmp.view()).toBe('install');
    expect(el.textContent).toContain('Aucun port sélectionné');
  });

  it('erreur de flash : message clair, Réessayer revient à l\'installation', async () => {
    flashImpl = () => Promise.reject(new Error('Failed to connect with the device'));
    const { fixture, cmp, el } = create();
    cmp.chooseLevel(cmp.items()[0]);
    cmp.confirmPlugged();
    await cmp.flash();
    fixture.detectChanges();
    expect(cmp.view()).toBe('error');
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('La boîte ne répond pas');
    cmp.retry();
    expect(cmp.view()).toBe('install');
  });

  it('données d\'exemple (AppSync indisponible) : aucun niveau flashable', () => {
    source.set('mock');
    const { cmp } = create();
    expect(cmp.items().every(i => i.state !== 'ready')).toBeTrue();
  });

  it('catalogue indisponible : message et bouton Réessayer', () => {
    catalogError.set('Unauthorized');
    const { el } = create();
    expect(el.textContent).toContain('Impossible de charger les niveaux');
    expect(el.textContent).toContain('Réessayer');
  });

  it('téléphone : installation désactivée avec explication', () => {
    mobile.set(true);
    const { cmp, el } = create();
    cmp.chooseLevel(cmp.items()[0]);
    cmp.confirmPlugged();
    expect(cmp.canFlash()).toBeFalse();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('ordinateur');
  });
});
