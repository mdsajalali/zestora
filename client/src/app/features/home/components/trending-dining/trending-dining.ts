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
  pricePerPerson?: number;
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

  ngOnInit(): void {
    this.fetchTrendingRestaurants();
  }

  fetchTrendingRestaurants(): void {
    this.apiService.GET<any>('/restaurants/featured')
      .then(response => {
        const data = response?.data || response;
        this.restaurants.set(data);
      })
      .catch(error => {
        console.error('Error fetching trending restaurants:', error);
      })
      .finally(() => this.isLoading.set(false));
  }

  onSlotClick(restaurantId: string, slotTime: string): void {
    console.log(`Selected slot ${slotTime} for restaurant ID: ${restaurantId}`);
  }
}