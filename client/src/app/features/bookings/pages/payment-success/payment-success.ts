import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../../../shared/services/api-service';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="min-h-[70vh] flex items-center justify-center px-4">
      <div class="max-w-lg w-full text-center border rounded-2xl p-10">
        <h1 class="text-3xl font-display text-primary">
          {{ confirmed() ? 'Payment confirmed' : 'Checking payment' }}
        </h1>
        <p class="mt-3 text-sm text-on-primary-container">{{ message() }}</p>
        <a routerLink="/bookings" class="inline-block mt-6 bg-primary text-on-primary px-6 py-3 rounded-lg">MY BOOKINGS</a>
      </div>
    </div>
  `,
})
export class PaymentSuccess implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  confirmed = signal(false);
  message = signal('Waiting for Stripe confirmation...');

  ngOnInit(): void {
    const bookingId = this.route.snapshot.queryParamMap.get('booking_id');
    if (!bookingId) {
      this.message.set('Booking reference is missing.');
      return;
    }
    this.pollStatus(bookingId, 0);
  }

  private pollStatus(bookingId: string, attempts: number): void {
    if (attempts >= 30) {
      this.message.set('Payment is still processing. Check My Bookings in a moment.');
      return;
    }
    this.api.GET<any>(`/bookings/${bookingId}/status`)
      .then(response => {
        if (response.data.status === 'CONFIRMED') {
          this.confirmed.set(true);
          this.message.set('Your booking is confirmed and has been paid.');
          return;
        }
        window.setTimeout(() => this.pollStatus(bookingId, attempts + 1), 1000);
      })
      .catch(() => window.setTimeout(() => this.pollStatus(bookingId, attempts + 1), 1000));
  }
}
