import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  LucideAngularModule,
  Calendar,
  Clock,
  Users,
  MapPin,
  Star,
  ArrowRight,
  CalendarDays
} from 'lucide-angular';

export interface UpcomingBooking {
  id: string;
  restaurantName: string;
  location: string;
  image: string;
  date: string;
  time: string;
  partySize: string;
}

export interface HistoryBooking {
  id: string;
  restaurant: string;
  dateTime: string;
  party: string;
  status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
}

export interface RecommendedRestaurant {
  id: string;
  title: string;
  cuisine: string;
  location: string;
  priceRange: string;
  rating: number;
  image: string;
  badges: string[];
  slots: { time: string; isAllSlots?: boolean }[];
}

@Component({
  selector: 'app-bookings',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideAngularModule],
  templateUrl: './bookings.html',
  styleUrl: './bookings.css'
})
export class Bookings {
  readonly Calendar = Calendar;
  readonly Clock = Clock;
  readonly Users = Users;
  readonly MapPin = MapPin;
  readonly Star = Star;
  readonly ArrowRight = ArrowRight;
  readonly CalendarDays = CalendarDays;

  userName = signal<string>('Sajal');

  upcomingBookings = signal<UpcomingBooking[]>([
    {
      id: 'b1',
      restaurantName: 'Flora Garden',
      location: 'Manhattan, NY',
      image: '/restaurant_1.png',
      date: '11/5/2026',
      time: '13:00 PM',
      partySize: '2 Guests'
    }
  ]);

  diningHistory = signal<HistoryBooking[]>([
    { id: 'h1', restaurant: "L'Essence", dateTime: '6/25/2026 at 22:00 PM', party: '2 Guests', status: 'CONFIRMED' },
    { id: 'h2', restaurant: 'Terraza Cielo', dateTime: '6/9/2026 at 20:00 PM', party: '2 Guests', status: 'CONFIRMED' },
    { id: 'h3', restaurant: 'L\'Artiste', dateTime: '6/9/2026 at 19:00 PM', party: '2 Guests', status: 'CONFIRMED' },
    { id: 'h4', restaurant: 'Flora Garden', dateTime: '11/5/2026 at 13:00 PM', party: '2 Guests', status: 'CANCELLED' }
  ]);

  recommendedRestaurants = signal<RecommendedRestaurant[]>([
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
        { time: 'ALL SLOTS', isAllSlots: true }
      ]
    }
  ]);

  cancelBooking(id: string): void {
    const bookingToCancel = this.upcomingBookings().find(b => b.id === id);
    if (bookingToCancel) {
      this.upcomingBookings.update(list => list.filter(b => b.id !== id));
      this.diningHistory.update(history => [
        {
          id: Date.now().toString(),
          restaurant: bookingToCancel.restaurantName,
          dateTime: `${bookingToCancel.date} at ${bookingToCancel.time}`,
          party: bookingToCancel.partySize,
          status: 'CANCELLED'
        },
        ...history
      ]);
    }
  }

  onSlotClick(restaurantId: string, slotTime: string): void {
    console.log(`Selected slot ${slotTime} for restaurant ID: ${restaurantId}`);
  }
}