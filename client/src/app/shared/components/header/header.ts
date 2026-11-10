import { Component, signal, computed, inject, HostListener, DestroyRef, OnInit } from '@angular/core';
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
export class Header implements OnInit {
  private readonly router = inject(Router);
  isProfile = signal<boolean>(false);

  readonly Menu = Menu;
  readonly X = X;

  readonly isMobileMenuOpen = signal<boolean>(false);
  readonly isAuthModalOpen = signal<boolean>(false);
  readonly authModalInitialMode = signal<'signin' | 'signup'>('signin');

  readonly isProfileMenuOpen = signal<boolean>(false);

  readonly isHomePage = signal<boolean>(this.checkIsHome(this.router.url));
  readonly isScrolled = signal<boolean>(false);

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
        this.onWindowScroll();
        this.closeProfileMenu();
      });

    this.onWindowScroll();
  }

  ngOnInit(): void {
    this.isProfile.set(localStorage.getItem('isProfile') === 'true');
  }

  @HostListener('window:scroll')
  @HostListener('window:resize')
  onWindowScroll(): void {
    const threshold = window.innerWidth >= 768 ? 220 : 50;
    this.isScrolled.set(window.scrollY > threshold);
  }

  // NEW: click anywhere outside closes the profile dropdown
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

  toggleProfileMenu(event: Event): void {
    event.stopPropagation();
    this.isProfileMenuOpen.update((open) => !open);
  }

  closeProfileMenu(): void {
    this.isProfileMenuOpen.set(false);
  }

  // logout
  logout(): void {
    localStorage.removeItem('isProfile');
    this.isProfile.set(false);
    this.closeProfileMenu();
    this.closeMobileMenu();
    this.router.navigate(['/']);
  }
}