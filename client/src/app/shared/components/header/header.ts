import { Component, signal, computed, inject, HostListener, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { LucideAngularModule, Menu, X } from 'lucide-angular';
import { AuthModal } from '../auth-modal/auth-modal';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, LucideAngularModule, AuthModal],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  private readonly router = inject(Router);

  readonly Menu = Menu;
  readonly X = X;

  readonly isMobileMenuOpen = signal<boolean>(false);
  readonly isAuthModalOpen = signal<boolean>(false);
  readonly authModalInitialMode = signal<'signin' | 'signup'>('signin');

  // New state
  readonly isHomePage = signal<boolean>(this.checkIsHome(this.router.url));
  readonly isScrolled = signal<boolean>(false);

  // Background is shown: always on other routes, only after scrolling on home
  // (also keep it when the mobile menu is open so the dropdown looks connected)
  readonly hasBackground = computed(
    () => !this.isHomePage() || this.isScrolled() || this.isMobileMenuOpen(),
  );

  constructor() {
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((e) => {
        this.isHomePage.set(this.checkIsHome(e.urlAfterRedirects));
        this.onWindowScroll(); // re-sync scroll state after navigation
      });

    this.onWindowScroll(); // initial check
  }

  @HostListener('window:scroll')
  @HostListener('window:resize')
  onWindowScroll(): void {
    const threshold = window.innerWidth >= 768 ? 220 : 50;
    this.isScrolled.set(window.scrollY > threshold);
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
}