import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { Header } from './shared/components/header/header';
import { Footer } from './shared/components/footer/footer';
import { ToastContainer } from './shared/components/toast-container/toast-container';
import { ApiService } from './shared/services/api-service';
import { UserStateService } from './shared/services/user-state.service';
import { ToastService } from './shared/services/toast.service';
import { User } from './shared/models/user';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, Header, Footer, ToastContainer],
  templateUrl: './app.html',
})
export class App implements OnInit {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly apiService = inject(ApiService);
  private readonly userState = inject(UserStateService);
  private readonly toast = inject(ToastService);

  readonly userData = this.userState.user;
  readonly isProfileLoading = signal(
    typeof localStorage !== 'undefined' && !!localStorage.getItem('accessToken'),
  );

  readonly isHomePage = signal(this.checkIsHome(this.router.url));

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => this.isHomePage.set(this.checkIsHome(event.urlAfterRedirects)));
  }

  private checkIsHome(url: string): boolean {
    const path = url.split('?')[0].split('#')[0];
    return path === '/' || path === '';
  }

  ngOnInit(): void {
    if (new URLSearchParams(window.location.search).get('signedOut') === '1') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('userRole');
      window.history.replaceState({}, '', window.location.pathname + window.location.hash);
    }
    this.loadUserProfile();
  }

  loadUserProfile(): void {
    if (!localStorage.getItem('accessToken')) {
      this.userData.set(null);
      this.isProfileLoading.set(false);
      return;
    }

    if (!this.userData()) {
      this.isProfileLoading.set(true);
    }
    this.apiService.GET<{ data?: User } | User>('/auth/me')
      .then((response) => {
        const user = 'data' in response.data ? response.data.data : response.data;
        if (user && '_id' in user) {
          this.userData.set(user);
          localStorage.setItem('userRole', user.role);
        } else {
          this.userData.set(null);
          localStorage.removeItem('userRole');
        }
      })
      .catch((error) => {
        if (error?.response?.status === 401) {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('userRole');
          this.userData.set(null);
        } else {
          console.error('Failed to fetch user profile:', error);
        }
      })
      .finally(() => this.isProfileLoading.set(false));
  }

  logout(): void {
    this.apiService.POST('/auth/logout', {})
      .then(() => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('userRole');
        this.userData.set(null);
        this.isProfileLoading.set(false);
        this.toast.success('You have been signed out safely.', 'Signed out');
      })
      .catch(error => {
        console.error('Failed to sign out:', error);
        this.toast.error(error?.response?.data?.message || 'Unable to sign out. Please try again.', 'Sign out failed');
      });
  }
}
