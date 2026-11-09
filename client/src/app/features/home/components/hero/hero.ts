import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  LucideAngularModule,
  Search,
  MapPin,
  Calendar,
  Users,
  ChevronDown
} from 'lucide-angular';

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class Hero {
  private router = inject(Router);

  readonly Search = Search;
  readonly MapPin = MapPin;
  readonly Calendar = Calendar;
  readonly Users = Users;
  readonly ChevronDown = ChevronDown;

  searchQuery = signal<string>('');
  locationQuery = signal<string>('');
  selectedDate = signal<string>('');
  selectedGuests = signal<string>('2');

  onFindTable(event: Event): void {
    event.preventDefault();

    this.router.navigate(['/restaurants'], {
      queryParams: {
        search: this.searchQuery().trim(),
        location: this.locationQuery().trim(),
        date: this.selectedDate(),
        guests: this.selectedGuests()
      }
    });
  }
}