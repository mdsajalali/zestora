import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, MapPin, Star, ArrowRight } from 'lucide-angular';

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

  readonly restaurants = signal<Restaurant[]>([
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
    }
  ]);

  onSlotClick(restaurantId: string, slotTime: string): void {
    console.log(`Selected slot ${slotTime} for restaurant ID: ${restaurantId}`);
  }
}