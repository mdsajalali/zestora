import { Component, signal, computed, inject, HostListener, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { LucideAngularModule, Menu, X } from 'lucide-angular';
import { AuthModal } from '../auth-modal/auth-modal';
import { User } from '../../models/user';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, LucideAngularModule, AuthModal],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly userData = input<User | null>(null);
  readonly isProfileLoading = input(false);
  readonly authenticated = output<void>();
  readonly loggedOut = output<void>();

  readonly Menu = Menu;
  readonly X = X;

  readonly isMobileMenuOpen = signal<boolean>(false);
  readonly isAuthModalOpen = signal<boolean>(false);
  readonly authModalInitialMode = signal<'signin' | 'signup'>('signin');
  readonly isProfileMenuOpen = signal<boolean>(false);
  readonly isProfile = computed(() => this.userData() !== null);
  readonly ownerPortalUrl = environment.portalOrigins.owner;
  readonly adminPortalUrl = environment.portalOrigins.admin;

  readonly isHomePage = signal<boolean>(this.checkIsHome(this.router.url));
  readonly isScrolled = signal<boolean>(false);

  readonly hasBackground = computed(
    () => !this.isHomePage() || this.isScrolled() || this.isMobileMenuOpen(),
  );

  constructor() {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed())
      .subscribe(params => {
        if (params.get('auth') === 'signin') {
          this.storeReturnUrl(params.get('returnUrl'));
          this.openAuthModal('signin');
        }
      });

    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        this.isHomePage.set(this.checkIsHome(e.urlAfterRedirects));
        this.onWindowScroll();
        this.closeProfileMenu();
      });

    this.onWindowScroll();

  }



  @HostListener('window:scroll')
  @HostListener('window:resize')
  onWindowScroll(): void {
    const threshold = window.innerWidth >= 768 ? 220 : 50;
    this.isScrolled.set(window.scrollY > threshold);
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.closeProfileMenu();
  }

  private checkIsHome(url: string): boolean {
    const path = url.split('?')[0].split('#')[0];
    return path === '/' || path === '';
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((open) => !open);
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
  }

  openAuthModal(mode: 'signin' | 'signup'): void {
    this.authModalInitialMode.set(mode);
    this.isAuthModalOpen.set(true);
    this.closeMobileMenu();
  }

  closeAuthModal(): void {
    this.isAuthModalOpen.set(false);
  }

  onAuthenticated(): void {
    this.authenticated.emit();
    this.closeAuthModal();
    const returnUrl = sessionStorage.getItem('returnUrl');
    if (!returnUrl) return;

    let target: URL;
    try {
      target = new URL(returnUrl);
    } catch {
      sessionStorage.removeItem('returnUrl');
      return;
    }

    if (target.origin !== window.location.origin) return;

    sessionStorage.removeItem('returnUrl');
    void this.router.navigateByUrl(`${target.pathname}${target.search}${target.hash}`);
  }

  private storeReturnUrl(returnUrl: string | null): void {
    if (!returnUrl) {
      sessionStorage.removeItem('returnUrl');
      return;
    }

    let target: URL;
    try {
      target = new URL(returnUrl);
    } catch {
      sessionStorage.removeItem('returnUrl');
      return;
    }

    const allowedOrigins = Object.values(environment.portalOrigins)
      .filter(Boolean)
      .map(origin => new URL(origin).origin);
    if (allowedOrigins.includes(target.origin)) {
      sessionStorage.setItem('returnUrl', target.href);
    } else {
      sessionStorage.removeItem('returnUrl');
    }
  }

  toggleProfileMenu(event: Event): void {
    event.stopPropagation();
    this.isProfileMenuOpen.update((open) => !open);
  }

  closeProfileMenu(): void {
    this.isProfileMenuOpen.set(false);
  }

  logout(): void {
    this.loggedOut.emit();
    this.closeProfileMenu();
    this.closeMobileMenu();
    this.router.navigate(['/']);
  }
}