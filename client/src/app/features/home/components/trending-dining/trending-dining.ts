import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, MapPin, Star, ArrowRight } from 'lucide-angular';
import { ApiService } from '../../../../shared/services/api-service';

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
}