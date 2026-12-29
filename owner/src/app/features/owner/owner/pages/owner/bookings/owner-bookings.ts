import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule,
  Calendar,
  Clock,
  Users,
  Search,
  X,
  Phone,
  Sparkles,
  MessageSquare,
  CheckCircle2,
  Star,
} from 'lucide-angular';
import { Pagination } from '../../../../../../shared/components/pagination/pagination';
import { Owner } from '../owner';

@Component({
  selector: 'app-owner-bookings',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, Pagination],
  templateUrl: './owner-bookings.html',
  styleUrl: './owner-bookings.css',
})
export class OwnerBookings implements OnInit {
  readonly owner = inject(Owner);
  readonly Calendar = Calendar;
  readonly Clock = Clock;
  readonly Users = Users;
  readonly Search = Search;
  readonly X = X;
  readonly Phone = Phone;
  readonly Sparkles = Sparkles;
  readonly MessageSquare = MessageSquare;
  readonly CheckCircle2 = CheckCircle2;
  readonly Star = Star;

  ngOnInit(): void {
    this.owner.fetchOwnerBookings();
  }
}
