import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Calendar, Clock, Users } from 'lucide-angular';
import { Pagination } from '../../../../../../shared/components/pagination/pagination';
import { Owner } from '../owner';

@Component({
  selector: 'app-owner-bookings',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, Pagination],
  templateUrl: './owner-bookings.html',
  styleUrl: './owner-bookings.css',
})
export class OwnerBookings implements OnInit {
  readonly owner = inject(Owner);
  readonly Calendar = Calendar;
  readonly Clock = Clock;
  readonly Users = Users;

  ngOnInit(): void {
    this.owner.fetchOwnerBookings();
  }
}
