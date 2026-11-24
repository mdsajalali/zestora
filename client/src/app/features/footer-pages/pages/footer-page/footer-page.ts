import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../../shared/services/api-service';
import { AuthModal } from '../../../../shared/components/auth-modal/auth-modal';

type FooterPageKey = 'about' | 'partner' | 'terms' | 'privacy' | 'cookies';

@Component({
  selector: 'app-footer-page',
  standalone: true,
  imports: [CommonModule, AuthModal],
  templateUrl: './footer-page.html',
  styleUrl: './footer-page.css',
})
export class FooterPage {
  private readonly route = inject(ActivatedRoute);
  readonly page = signal<FooterPageKey>('about');
  readonly partners = signal<{ name: string; image: string; cuisine: string }[]>([]);
  readonly partnerModalOpen = signal(false);
  private readonly api = inject(ApiService);

  constructor() {
    this.route.data.pipe(takeUntilDestroyed()).subscribe(data => {
      const key = data['page'] as FooterPageKey;
      if (key) {
        this.page.set(key);
        if (key === 'partner') this.fetchPartners();
      }
    });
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
