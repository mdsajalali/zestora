import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../../../shared/services/api-service';

@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="min-h-[70vh] flex items-center justify-center px-4">
      <div class="max-w-lg w-full text-center border rounded-2xl p-10">
        <h1 class="text-3xl font-display text-primary">Payment cancelled</h1>
        <p class="mt-3 text-sm text-on-primary-container">No booking was confirmed and no payment was taken.</p>
        <a routerLink="/restaurants" class="inline-block mt-6 bg-primary text-on-primary px-6 py-3 rounded-lg">BACK TO RESTAURANTS</a>
      </div>
    </div>
  `,
})
export class PaymentCancel implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);

  ngOnInit(): void {
    const bookingId = this.route.snapshot.queryParamMap.get('booking_id');
    if (bookingId) {
      this.api.PUT(`/bookings/${bookingId}/cancel`, {}).catch(() => undefined);
    }
  }
}
