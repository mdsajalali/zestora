import { Component, signal, computed, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { LucideAngularModule, Menu, X } from 'lucide-angular';
import { AuthModal } from '../auth-modal/auth-modal';
import { ApiService } from '../../services/api-service';

export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, LucideAngularModule, AuthModal],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  private readonly router = inject(Router);
  private apiService = inject(ApiService);

  userData = signal<User | null>(null);

  readonly isProfile = computed(() => this.userData() !== null);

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
    this.fetchUserProfile();
  }

  fetchUserProfile(): void {
    this.apiService.GET('/auth/me')
      .then((response: any) => {
        const user = response?.data || response;
        if (user && user._id) {
          this.userData.set(user);
        }
      })
      .catch((error) => {
        console.error('Failed to fetch user profile:', error);
        this.userData.set(null);
      });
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

  toggleProfileMenu(event: Event): void {
    event.stopPropagation();
    this.isProfileMenuOpen.update((open) => !open);
  }

  closeProfileMenu(): void {
    this.isProfileMenuOpen.set(false);
  }

  logout(): void {
    this.userData.set(null);
    this.closeProfileMenu();
    this.closeMobileMenu();
    this.router.navigate(['/']);
  }
}