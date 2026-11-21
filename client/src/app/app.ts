import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { Header } from './shared/components/header/header';
import { Footer } from './shared/components/footer/footer';
import { ApiService } from './shared/services/api-service';
import { User } from './shared/models/user';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, Header, Footer],
  templateUrl: './app.html',
})
export class App implements OnInit {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly apiService = inject(ApiService);

  readonly userData = signal<User | null>(null);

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
    this.loadUserProfile();
  }

  loadUserProfile(): void {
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
        console.error('Failed to fetch user profile:', error);
        this.userData.set(null);
        localStorage.removeItem('userRole');
      });
  }

  logout(): void {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('userRole');
    this.userData.set(null);
  }
}
