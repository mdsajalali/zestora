import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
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
  readonly Menu = Menu;
  readonly X = X;

  readonly isMobileMenuOpen = signal<boolean>(false);

  readonly isAuthModalOpen = signal<boolean>(false);
  readonly authModalInitialMode = signal<'signin' | 'signup'>('signin');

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