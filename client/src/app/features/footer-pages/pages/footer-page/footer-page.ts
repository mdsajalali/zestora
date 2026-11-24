import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../../shared/services/api-service';
import { AuthModal } from '../../../../shared/components/auth-modal/auth-modal';

type FooterPageKey = 'about' | 'partner' | 'terms' | 'privacy' | 'cookies' | 'unsubscribe';

@Component({
  selector: 'app-footer-page',
  standalone: true,
  imports: [CommonModule, AuthModal, RouterLink],
  templateUrl: './footer-page.html',
  styleUrl: './footer-page.css',
})
export class FooterPage {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  readonly page = signal<FooterPageKey>('about');
  readonly partners = signal<{ name: string; image: string; cuisine: string }[]>([]);
  readonly partnerModalOpen = signal(false);
  readonly unsubscribeMessage = signal('');
  readonly unsubscribeLoading = signal(true);

  constructor() {
    this.route.data.pipe(takeUntilDestroyed()).subscribe(data => {
      const key = data['page'] as FooterPageKey;
      if (key) {
        this.page.set(key);
        if (key === 'partner') this.fetchPartners();
      }
    });

    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const token = params.get('token');
      if (token) this.unsubscribe(token);
    });
  }

  private unsubscribe(token: string): void {
    this.unsubscribeLoading.set(true);
    this.api.GET<{ message: string }>(`/newsletter/unsubscribe/${encodeURIComponent(token)}`)
      .then(response => this.unsubscribeMessage.set(response.data.message))
      .catch(error => this.unsubscribeMessage.set(error?.response?.data?.message || 'Unable to unsubscribe'))
      .finally(() => this.unsubscribeLoading.set(false));
  }

  private fetchPartners(): void {
    this.api.GET<{ name: string; image?: string; cuisine?: string }[]>('/restaurants/partners')
      .then(response => {
        this.partners.set((response.data ?? []).map(partner => ({
          name: partner.name,
          image: partner.image || '/restaurant_1.png',
          cuisine: partner.cuisine || 'Restaurant',
        })));
      })
      .catch(error => {
        console.error('Error fetching partner restaurants:', error);
        this.partners.set([]);
      });
  }

  openPartnerRegistration(): void {
    this.partnerModalOpen.set(true);
  }
}
