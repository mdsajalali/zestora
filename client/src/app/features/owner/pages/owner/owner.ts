import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule,
  Calendar,
  Settings,
  Users,
  Clock,
  Upload,
  Check,
  X
} from 'lucide-angular';

export interface Reservation {
  id: string;
  refCode: string;
  partySize: string;
  time: string;
  date: string;
  status: 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
}

@Component({
  selector: 'app-owner',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './owner.html',
  styleUrl: './owner.css',
})
export class Owner {
  readonly Calendar = Calendar;
  readonly Settings = Settings;
  readonly Users = Users;
  readonly Clock = Clock;
  readonly Upload = Upload;
  readonly Check = Check;
  readonly X = X;

  activeTab = signal<'bookings' | 'profile'>('bookings');

  restaurantInfo = signal({
    name: "L'Essence",
    status: 'APPROVED',
    cuisine: 'French',
    description: "An intimate, Parisian-inspired fine dining chamber wrapped in dark velvet and soft golden candle glow. L'Essence specializes in meticulous plating of haute gastronomy, creating a rich sensory dialogue between modern culinary innovation and classic romance.",
    priceRange: '$$$$ (Fine Dining)',
    city: 'Manhattan, NY',
    capacity: 45,
    address: '115 Greenwich St, New York, NY 10006',
    chef: 'Jean-Luc Picard',
    tags: 'Romantic, Velvet Booths, Candlelit, Haute Cuisine',
    coverImage: '/restaurant_1.png',
  });

  timeSlots = signal<string[]>([
    '12:00', '13:00', '14:00', '17:00', '17:30',
    '18:00', '18:30', '19:00', '19:30', '20:00',
    '20:30', '21:00', '21:30'
  ]);

  selectedSlots = signal<string[]>([
    '18:00', '19:00', '20:00', '21:00'
  ]);

  reservations = signal<Reservation[]>([
    { id: '1', refCode: 'GR-71B448A7', partySize: '2 Guests', time: '22:00 PM', date: '6/25/2026', status: 'CONFIRMED' },
    { id: '2', refCode: 'GR-17743C76', partySize: '2 Guests', time: '20:00 PM', date: '6/19/2026', status: 'CONFIRMED' },
    { id: '3', refCode: 'GR-F82DDD63', partySize: '2 Guests', time: '19:00 PM', date: '6/19/2026', status: 'CONFIRMED' }
  ]);

  bookingsCount = computed(() => this.reservations().filter(r => r.status === 'CONFIRMED').length);

  switchTab(tab: 'bookings' | 'profile'): void {
    this.activeTab.set(tab);
  }

  toggleSlot(slot: string): void {
    const current = this.selectedSlots();
    if (current.includes(slot)) {
      this.selectedSlots.set(current.filter(s => s !== slot));
    } else {
      this.selectedSlots.set([...current, slot]);
    }
  }

  updateReservationStatus(id: string, status: 'COMPLETED' | 'CANCELLED'): void {
    this.reservations.update(list =>
      list.map(res => res.id === id ? { ...res, status } : res)
    );
  }

  onSaveProfile(event: Event): void {
    event.preventDefault();
    console.log('Saved restaurant profile details:', this.restaurantInfo());
    console.log('Active slots:', this.selectedSlots());
  }

  onSignOut(): void {
    console.log('Owner signed out');
  }
}