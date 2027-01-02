import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, MapPin, Star, ArrowRight, Clock, Calendar } from 'lucide-angular';
import { ApiService } from '../../../../shared/services/api-service';
import {
  getTomorrowIsoDate,
  isTodaySlotExpired,
} from '../../../../shared/utils/slot-time';

export interface Restaurant {
  _id: string;
  name: string;
  slug: string;
  description: string;
  cuisine: string;
  priceRange: string;
  rating: number;
  reviewCount: number;
  location: string;
  address: string;
  image: string;
  chef: string;
  tags: string[];
  availableSlots: string[];
  featured: boolean;
  exclusive: boolean;
  owner: string;
  status: string;
  totalSeats: number;
}

@Component({
  selector: 'app-trending-dining',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideAngularModule],
  templateUrl: './trending-dining.html',
  styleUrl: './trending-dining.css'
})
export class TrendingDining {
  readonly MapPin = MapPin;
  readonly Star = Star;
  readonly ArrowRight = ArrowRight;
  readonly Clock = Clock;
  readonly Calendar = Calendar;

  private apiService = inject(ApiService);
  restaurants = signal<Restaurant[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.fetchTrendingRestaurants();
  }

  retryFetch(): void {
    this.fetchTrendingRestaurants();
  }

  fetchTrendingRestaurants(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.apiService.GET<any>('/restaurants/featured')
      .then(response => {
        const data = response?.data || response;
        this.restaurants.set(Array.isArray(data) ? data : []);
      })
      .catch(error => {
        console.error('Error fetching trending restaurants:', error);
        this.restaurants.set([]);
        this.errorMessage.set(
          error?.response?.data?.message || 'Unable to load trending restaurants right now.',
        );
      })
      .finally(() => this.isLoading.set(false));
  }

  onSlotClick(restaurantId: string, slotTime: string): void {
    console.log(`Selected slot ${slotTime} for restaurant ID: ${restaurantId}`);
  }

  isSlotExpiredToday(slot: string): boolean {
    return isTodaySlotExpired(slot);
  }

  areAllSlotsExpiredToday(slots: string[] | undefined): boolean {
    if (!slots || slots.length === 0) return false;
    return slots.every((slot) => isTodaySlotExpired(slot));
  }

  getActiveSlotCountToday(slots: string[] | undefined): number {
    if (!slots || slots.length === 0) return 0;
    return slots.filter((slot) => !isTodaySlotExpired(slot)).length;
  }

  getCardDisplaySlots(slots: string[] | undefined): string[] {
    if (!slots || slots.length === 0) return [];
    const active = slots.filter((slot) => !isTodaySlotExpired(slot));
    const expired = slots.filter((slot) => isTodaySlotExpired(slot));
    const ordered = [...active, ...expired];
    return ordered.length <= 4 ? ordered : ordered.slice(0, 3);
  }

  get tomorrowDate(): string {
    return getTomorrowIsoDate();
  }
}