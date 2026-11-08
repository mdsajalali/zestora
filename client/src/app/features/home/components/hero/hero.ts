import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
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
  readonly Search = Search;
  readonly MapPin = MapPin;
  readonly Calendar = Calendar;
  readonly Users = Users;
  readonly ChevronDown = ChevronDown;

  searchQuery = signal<string>('');
  locationQuery = signal<string>('');
  selectedDate = signal<string>('');
  selectedGuests = signal<string>('2 Guests');

  onFindTable(event: Event): void {
    event.preventDefault();
    console.log('Finding table with:', {
      cuisine: this.searchQuery(),
      location: this.locationQuery(),
      date: this.selectedDate(),
      guests: this.selectedGuests()
    });
  }
}