import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../../../shared/services/api-service';
import { ToastService } from '../../../../shared/services/toast.service';
import { User } from '../../../../shared/models/user';

@Component({
  selector: 'app-booking-confirmation',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './booking-confirmation.html',
  styleUrl: './booking-confirmation.css',
})
export class BookingConfirmation implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private apiService = inject(ApiService);
  private toast = inject(ToastService);

  restaurant = signal<any>(null);
  confirmedBooking = signal<any>(null);
  loading = signal<boolean>(true);
  confirming = signal<boolean>(false);
  errorMessage = signal<string>('');
  slug = signal<string>('');
  selectedSlot = signal<string>('');
  selectedDate = signal<string>('');
  guestCount = signal<number>(2);

  occasions: string[] = [
    'Birthday',
    'Anniversary',
    'Date Night',
    'Business Dining',
    'Casual Dining',
    'Other',
  ];

  reservationForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.pattern(/\S/)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/\S/)]],
    occasion: ['', [Validators.required]],
    otherOccasion: [''],
    specialRequests: [''],
  });

  constructor() {
    this.route.paramMap.subscribe(params => this.slug.set(params.get('slug') ?? ''));
    this.route.queryParamMap.subscribe(params => {
      this.selectedSlot.set(params.get('slot') ?? '');
      this.selectedDate.set(params.get('date') ?? '');
      const parsedGuests = Number.parseInt(params.get('guests') ?? '2', 10);
      this.guestCount.set(Number.isSafeInteger(parsedGuests) && parsedGuests >= 1 ? parsedGuests : 2);
    });

    this.reservationForm.controls.occasion.valueChanges.subscribe((value) => {
      const otherControl = this.reservationForm.controls.otherOccasion;
      if (value === 'Other') {
        otherControl.setValidators([Validators.required, Validators.pattern(/\S/)]);
      } else {
        otherControl.clearValidators();
        otherControl.setValue('');
      }
      otherControl.updateValueAndValidity();
    });
  }

  ngOnInit(): void {
    this.fetchUser();
    if (this.slug()) this.fetchRestaurant();
  }

  private fetchUser(): void {
    this.apiService.GET<User | { data: User }>('/auth/me')
      .then(response => {
        const source = response.data as User | { data: User };
        const user = 'data' in source ? source.data : source;
        if (!user) return;
        this.reservationForm.patchValue({
          fullName: user.name ?? '',
          email: user.email ?? '',
          phone: user.phone ?? '',
        });
      })
      .catch(error => console.error('Error fetching user profile:', error));
  }

  private fetchRestaurant(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.apiService.GET<any>(`/restaurants/${this.slug()}`)
      .then(response => this.restaurant.set(response.data))
      .catch(error => {
        console.error('Error fetching restaurant:', error);
        this.errorMessage.set(error?.response?.data?.message || 'Restaurant not found');
      })
      .finally(() => this.loading.set(false));
  }

  formatDate(date: string): string {
    if (!date) return '';
    const parsed = new Date(`${date}T00:00:00`);
    return Number.isNaN(parsed.getTime())
      ? date
      : parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  onSubmit(): void {
    if (this.reservationForm.invalid) {
      this.reservationForm.markAllAsTouched();
      this.toast.warning('Please complete all required guest details.', 'Check this');
      return;
    }
    if (!this.restaurant()?._id) {
      this.errorMessage.set('Restaurant details are missing.');
      return;
    }
    if (!this.selectedSlot() || !this.selectedDate()) {
      this.errorMessage.set('Reservation details are missing. Return to restaurant details.');
      return;
    }

    const payload = this.reservationForm.getRawValue();
    const resolvedOccasion =
      payload.occasion === 'Other' ? payload.otherOccasion.trim() : payload.occasion;
    this.confirming.set(true);
    this.errorMessage.set('');

    this.apiService.POST<any>('/bookings', {
      restaurantId: this.restaurant()._id,
      date: this.selectedDate(),
      time: this.selectedSlot(),
      guests: this.guestCount(),
      occasion: resolvedOccasion,
      specialRequests: payload.specialRequests.trim(),
      guestName: payload.fullName.trim(),
      guestEmail: payload.email.trim(),
      guestPhone: payload.phone.trim(),
      tzOffset: new Date().getTimezoneOffset(),
    }).then(response => {
      this.confirmedBooking.set(response.data);
      this.toast.success(
        `Your table at ${this.restaurant().name} is reserved.`,
        'Reservation confirmed',
      );
    }).catch(error => {
      console.error('Error creating booking:', error);
      const message = error?.response?.data?.message || 'Unable to create reservation.';
      this.errorMessage.set(message);
      this.toast.error(message, 'Booking failed');
    }).finally(() => this.confirming.set(false));
  }
}
