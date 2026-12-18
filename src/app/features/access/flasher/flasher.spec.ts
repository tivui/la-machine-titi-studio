import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Flasher } from './flasher';
import { BROWSER_HELP, NO_PORT_HELP, browserSupport, describeFlashError } from './flasher-help';
import { LibraryService } from '../../library/services/library.service';
import { FlashService, FlashProgress } from '../../flash/services/flash.service';
import { DeviceService } from '../../../services/device.service';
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

describe('Flasher (parcours FlashOnly)', () => {
  const image: ImageTheme = {
    id: 'img-1', name: 'Animaux · Petite Souris', description: 'Niveau 1',
    buildDate: new Date('2026-12-06'), sounds: [], s3Key: 'images/t1/la_machine.img',
    isOriginal: false, sizeKb: 3900,
  };

  let source: ReturnType<typeof signal<'appsync' | 'mock'>>;
  let images: ReturnType<typeof signal<ImageTheme[]>>;
  let flashImpl: (key: string, onP: (p: FlashProgress) => void, onS: (s: 'flashing') => void) => Promise<void>;
  let flashSpy: jasmine.Spy;
  let mobile: ReturnType<typeof signal<boolean>>;

  beforeEach(() => {
    source = signal<'appsync' | 'mock'>('appsync');
    images = signal<ImageTheme[]>([image]);
    mobile = signal(false);
    flashImpl = async (_k, onP, onS) => { onS('flashing'); onP({ pct: 100, message: 'ok' }); };
    flashSpy = jasmine.createSpy('flash').and.callFake((k: string, p: never, s: never) => flashImpl(k, p, s));

    TestBed.configureTestingModule({
      imports: [Flasher],
      providers: [
        { provide: LibraryService, useValue: {
          images: images.asReadonly(), loading: signal(false).asReadonly(), source: source.asReadonly(),
          reload: jasmine.createSpy('reload').and.resolveTo(),
        } },
        { provide: FlashService, useValue: { isWebSerialSupported: true, flash: flashSpy } },
        { provide: DeviceService, useValue: { isMobile: mobile } },
      ],
    });
  });

  function create() {
    const fixture = TestBed.createComponent(Flasher);
    fixture.detectChanges();
    return { fixture, cmp: fixture.componentInstance, el: fixture.nativeElement as HTMLElement };
  }

  it('n\'affiche aucune action réservée aux contributeurs', () => {
    const { el } = create();
    const text = el.textContent ?? '';
    for (const forbidden of ['Build', 'Rebuild', 'Éditeur', 'Supprimer', 'Importer', 'Nouveau thème']) {
      expect(text).withContext(forbidden).not.toContain(forbidden);
    }
    expect(text).toContain('Choisissez l\'image à installer');
  });

  it('étapes : image (présélectionnée si unique) → branchement → lancement', () => {
    const { fixture, cmp } = create();
    expect(cmp.selectedImageId()).toBe('img-1');
    expect(cmp.currentStep()).toBe(2);
    expect(cmp.canFlash()).toBeFalse();
    cmp.setPlugged(true);
    fixture.detectChanges();
    expect(cmp.currentStep()).toBe(3);
    expect(cmp.canFlash()).toBeTrue();
  });

  it('réutilise FlashService avec la clé S3 de l\'image et affiche la réussite', async () => {
    const { fixture, cmp, el } = create();
    cmp.setPlugged(true);
    await cmp.flash();
    fixture.detectChanges();
    expect(flashSpy).toHaveBeenCalledOnceWith('images/t1/la_machine.img', jasmine.any(Function), jasmine.any(Function));
    expect(cmp.status()).toBe('done');
    expect(el.textContent).toContain('La boîte est à jour');
  });

  it('sélecteur de port fermé : retour à l\'étape 3 avec l\'aide « aucun port »', async () => {
    flashImpl = () => Promise.reject(new DOMException('No port selected', 'NotFoundError'));
    const { fixture, cmp, el } = create();
    cmp.setPlugged(true);
    await cmp.flash();
    fixture.detectChanges();
    expect(cmp.status()).toBe('ready');
    expect(el.textContent).toContain('Aucun port sélectionné');
  });

  it('erreur de flash : message clair et bouton Réessayer', async () => {
    flashImpl = () => Promise.reject(new Error('Failed to connect with the device'));
    const { fixture, cmp, el } = create();
    cmp.setPlugged(true);
    await cmp.flash();
    fixture.detectChanges();
    expect(cmp.status()).toBe('error');
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('La boîte ne répond pas');
    expect(el.textContent).toContain('Réessayer');
  });

  it('données d\'exemple (AppSync indisponible) : jamais proposées au flash', () => {
    source.set('mock');
    const { el, cmp } = create();
    expect(cmp.images()).toEqual([]);
    expect(el.textContent).toContain('Aucune image disponible');
  });

  it('téléphone : flash désactivé avec explication accessible', () => {
    mobile.set(true);
    const { cmp, el } = create();
    cmp.setPlugged(true);
    expect(cmp.canFlash()).toBeFalse();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('ordinateur');
  });
});
