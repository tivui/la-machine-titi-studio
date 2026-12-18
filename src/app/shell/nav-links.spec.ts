import { TestBed } from '@angular/core/testing';
import { Type, computed, signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { Nav } from './nav/nav';
import { BottomNav } from './bottom-nav/bottom-nav';
import { AuthProfileService } from '../services/auth-profile.service';
import { Profile } from '../services/auth-profile';
import { desktopLinks, mobileLinks } from './nav-links';

class FakeAuth {
  signedIn = signal(true);
  profile  = signal<Profile>('contributor');
  isContributor = computed(() => this.profile() === 'contributor');
}

describe('Visibilité de la navigation', () => {
  it('liens par profil (données)', () => {
    expect(desktopLinks('contributor').map(l => l.path)).toEqual(['/library', '/flash', '/editor']);
    expect(desktopLinks('flashOnly').map(l => l.path)).toEqual(['/flasher']);
    expect(desktopLinks('none')).toEqual([]);
    expect(mobileLinks('contributor').map(l => l.path)).toEqual(['/mobile/themes', '/mobile/flash']);
    expect(mobileLinks('flashOnly').map(l => l.path)).toEqual(['/flasher']);
    expect(mobileLinks('none')).toEqual([]);
  });

  describe('rendu', () => {
    let auth: FakeAuth;

    beforeEach(() => {
      auth = new FakeAuth();
      TestBed.configureTestingModule({
        imports: [Nav, BottomNav],
        providers: [provideRouter([]), { provide: AuthProfileService, useValue: auth }],
      });
    });

    function render<T>(cmp: Type<T>, profile: Profile): HTMLElement {
      auth.profile.set(profile);
      const fixture = TestBed.createComponent(cmp);
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    }

    const labels = (el: HTMLElement, sel: string) =>
      Array.from(el.querySelectorAll(sel)).map(a => a.textContent?.trim() ?? '');

    it('menu desktop contributeur : Bibliothèque, Flash, Éditeur', () => {
      const el = render(Nav, 'contributor');
      expect(labels(el, 'a.nav-link span')).toEqual(['Bibliothèque', 'Flash', 'Éditeur']);
    });

    it('menu desktop FlashOnly : uniquement « Flasher ma boîte », pas d\'éditeur', () => {
      const el = render(Nav, 'flashOnly');
      const links = labels(el, 'a.nav-link');
      expect(links.length).toBe(1);
      expect(links[0]).toContain('Flasher ma boîte');
      expect(el.textContent).not.toContain('Éditeur');
      expect(el.textContent).not.toContain('Bibliothèque');
      expect(el.querySelector('.logout-btn')).withContext('déconnexion').not.toBeNull();
    });

    it('menu desktop sans groupe : aucun lien, déconnexion disponible', () => {
      const el = render(Nav, 'none');
      expect(el.querySelectorAll('a.nav-link').length).toBe(0);
      expect(el.querySelector('.logout-btn')).not.toBeNull();
    });

    it('barre mobile contributeur : Thèmes, Flash USB + Déconnexion', () => {
      const el = render(BottomNav, 'contributor');
      expect(labels(el, 'a.bottom-nav__tab .bottom-nav__label')).toEqual(['Thèmes', 'Flash USB']);
      expect(el.querySelector('button.bottom-nav__tab')?.textContent).toContain('Déconnexion');
    });

    it('barre mobile FlashOnly : Flasher + Déconnexion uniquement', () => {
      const el = render(BottomNav, 'flashOnly');
      const links = labels(el, 'a.bottom-nav__tab');
      expect(links.length).toBe(1);
      expect(links[0]).toContain('Flasher');
      expect(el.textContent).not.toContain('Thèmes');
    });
  });
});
