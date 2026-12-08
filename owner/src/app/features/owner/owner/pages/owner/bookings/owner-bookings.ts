import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Calendar, Clock, Users } from 'lucide-angular';
import { Owner } from '../owner';

@Component({
  selector: 'app-owner-bookings',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './owner-bookings.html',
  styleUrl: './owner-bookings.css',
})
export class OwnerBookings {
  readonly owner = inject(Owner);
  readonly Calendar = Calendar;
  readonly Clock = Clock;
  readonly Users = Users;
}
