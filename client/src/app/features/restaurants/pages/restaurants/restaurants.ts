import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule,
  Search,
  MapPin,
  SlidersHorizontal,
  Star,
  X,
  ChevronDown
} from 'lucide-angular';
import { RouterLink } from '@angular/router';

export interface TimeSlot {
  time: string;
  isAllSlots?: boolean;
}

export interface Restaurant {
  id: string;
  title: string;
  cuisine: string;
  location: string;
  priceRange: string;
  rating: number;
  image: string;
  badges: string[];
  slots: TimeSlot[];
}

@Component({
  selector: 'app-restaurant-listing',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, RouterLink],
  templateUrl: './restaurants.html',
  styleUrl: './restaurants.css'
})
export class Restaurants {
  readonly Search = Search;
  readonly MapPin = MapPin;
  readonly SlidersHorizontal = SlidersHorizontal;
  readonly Star = Star;
  readonly X = X;
  readonly ChevronDown = ChevronDown;

  searchQuery = signal<string>('');
  locationQuery = signal<string>('');
  selectedSort = signal<string>('Default (Newest)');

  isFilterOpen = signal<boolean>(false);

  selectedCuisines = signal<string[]>([]);
  selectedPriceRanges = signal<string[]>([]);

  restaurants = signal<Restaurant[]>([
    {
      id: '1',
      title: "L'Essence",
      cuisine: 'FRENCH',
      location: 'Manhattan, NY',
      priceRange: '$$$',
      rating: 4.8,
      image: '/restaurant_1.png',
      badges: ['RECOMMENDED'],
      slots: [
        { time: '20:00' },
        { time: '21:00' },
        { time: '22:00' },
        { time: 'ALL SLOTS', isAllSlots: true }
      ]
    },
    {
      id: '2',
      title: 'Terraza Cielo',
      cuisine: 'ITALIAN',
      location: 'Manhattan, NY',
      priceRange: '$$$',
      rating: 4.8,
      image: '/restaurant_2.jpg',
      badges: ['RECOMMENDED'],
      slots: [
        { time: '20:00' },
        { time: '21:00' },
        { time: 'ALL SLOTS', isAllSlots: true }
      ]
    },
    {
      id: '3',
      title: 'Kuro Omakase',
      cuisine: 'JAPANESE',
      location: 'Manhattan, NY',
      priceRange: '$$$',
      rating: 4.8,
      image: '/restaurant_3.jpg',
      badges: ['EXCLUSIVE', 'RECOMMENDED'],
      slots: [
        { time: '20:30' },
        { time: 'ALL SLOTS', isAllSlots: true }
      ]
    },
    {
      id: '4',
      title: 'Flora Garden',
      cuisine: 'VEGETARIAN',
      location: 'Manhattan, NY',
      priceRange: '$$',
      rating: 4.9,
      image: '/restaurant_4.png',
      badges: ['RECOMMENDED'],
      slots: [
        { time: 'ALL SLOTS', isAllSlots: true }
      ]
    },
    {
      id: '5',
      title: 'Terraza Cielo',
      cuisine: 'ITALIAN',
      location: 'Manhattan, NY',
      priceRange: '$$$',
      rating: 4.8,
      image: '/restaurant_5.png',
      badges: ['RECOMMENDED'],
      slots: [
        { time: '20:00' },
        { time: '21:00' },
        { time: 'ALL SLOTS', isAllSlots: true }
      ]
    },
    {
      id: '6',
      title: 'Kuro Omakase',
      cuisine: 'JAPANESE',
      location: 'Manhattan, NY',
      priceRange: '$$$',
      rating: 4.8,
      image: '/restaurant_6.png',
      badges: ['EXCLUSIVE', 'RECOMMENDED'],
      slots: [
        { time: '20:30' },
        { time: 'ALL SLOTS', isAllSlots: true }
      ]
    },
  ]);

  toggleFilterDrawer(): void {
    this.isFilterOpen.update(val => !val);
  }

  toggleCuisineFilter(cuisine: string): void {
    const current = this.selectedCuisines();
    if (current.includes(cuisine)) {
      this.selectedCuisines.set(current.filter(c => c !== cuisine));
    } else {
      this.selectedCuisines.set([...current, cuisine]);
    }
  }

  togglePriceFilter(price: string): void {
    const current = this.selectedPriceRanges();
    if (current.includes(price)) {
      this.selectedPriceRanges.set(current.filter(p => p !== price));
    } else {
      this.selectedPriceRanges.set([...current, price]);
    }
  }

  clearAllFilters(): void {
    this.selectedCuisines.set([]);
    this.selectedPriceRanges.set([]);
    this.searchQuery.set('');
    this.locationQuery.set('');
  }

  onUpdateSearch(event: Event): void {
    event.preventDefault();
    console.log('Updating search with:', this.searchQuery(), this.locationQuery());
  }

  onSlotClick(restaurantId: string, slotTime: string): void {
    console.log(`Slot clicked: ${slotTime} for restaurant ${restaurantId}`);
  }
}