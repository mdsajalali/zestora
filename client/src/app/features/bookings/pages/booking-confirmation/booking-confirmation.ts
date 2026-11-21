import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-booking-confirmation',
  imports: [ReactiveFormsModule],
  templateUrl: './booking-confirmation.html',
  styleUrl: './booking-confirmation.css',
})
export class BookingConfirmation {
  private fb = inject(FormBuilder);

  occasions: string[] = [
    'None',
    'Birthday',
    'Anniversary',
    'Date Night',
    'Business Dining',
  ];

  reservationForm = this.fb.nonNullable.group({
    fullName: ['Sajal', [Validators.required]],
    email: ['sajal@gmail.com', [Validators.required, Validators.email]],
    phone: ['sajal@gmail.com', [Validators.required]],
    occasion: ['None'],
    specialRequests: [''],
    subscribe: [false],
  });

  onSubmit(): void {
    if (this.reservationForm.invalid) {
      this.reservationForm.markAllAsTouched();
      return;
    }

    const payload = this.reservationForm.getRawValue();
    console.log('Reservation Submitted (Reactive Form):', payload);
    alert(`Table booked for ${payload.fullName}!`);
  }
}
