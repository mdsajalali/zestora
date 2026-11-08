import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule,
  Star,
  MapPin,
  ChefHat,
  Utensils,
  Clock,
  Users,
  Calendar,
  Plus,
  Trash2,
  X,
} from 'lucide-angular';

export interface Review {
  id: string;
  author: string;
  date: string;
  rating: number;
  comment: string;
}

export interface IRestaurantDetails {
  id: string;
  title: string;
  cuisine: string;
  rating: number;
  reviewsCount: number;
  priceRange: string;
  heroImage: string;
  chef: string;
  openingHours: string;
  about: string;
  address: string;
  availableTimes: string[];
  reviews: Review[];
}

@Component({
  selector: 'app-restaurant-details',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './restaurant-details.html',
  styleUrl: './restaurant-details.css',
})
export class RestaurantDetails {
  readonly Star = Star;
  readonly MapPin = MapPin;
  readonly ChefHat = ChefHat;
  readonly Utensils = Utensils;
  readonly Clock = Clock;
  readonly Users = Users;
  readonly Calendar = Calendar;
  readonly Plus = Plus;
  readonly Trash2 = Trash2;
  readonly X = X;

  partySize = signal<string>('2 Guests');
  reservationDate = signal<string>('');
  selectedTime = signal<string>('18:00');

  isReviewModalOpen = signal<boolean>(false);

  restaurant = signal<IRestaurantDetails>({
    id: '1',
    title: "L'Essence",
    cuisine: 'French',
    rating: 4.8,
    reviewsCount: 3,
    priceRange: '$$$',
    heroImage: '/restaurant_1.png',
    chef: 'Jean-Luc Picard',
    openingHours: '5:00 PM - 11:00 PM',
    about:
      "An intimate, Parisian-inspired fine dining chamber wrapped in dark velvet and soft golden candle glow. L'Essence specializes in meticulous plating of haute gastronomy, creating a rich sensory dialogue between modern culinary innovation and classic romance.",
    address: '115 Greenwich St, New York, NY 10006',
    availableTimes: ['18:00', '19:00', '20:00', '21:00', '22:00'],
    reviews: [
      {
        id: 'r1',
        author: 'Emily Watson',
        date: 'Visited 6/9/2026',
        rating: 5,
        comment:
          'Absolutely phenomenal experience! The ambience was perfect, and the food was cooked to perfection. A must-visit!',
      },
      {
        id: 'r2',
        author: 'Marcus Vance',
        date: 'Visited 6/9/2026',
        rating: 4,
        comment:
          'The signature dishes were incredible and the staff was extremely attentive. Will definitely come back for another dinner.',
      },
      {
        id: 'r3',
        author: 'Sophia Loren',
        date: 'Visited 6/8/2026',
        rating: 5,
        comment:
          'Every course of the tasting menu was a delightful surprise. The pairings were exquisite. High-end dining at its finest.',
      },
    ],
  });

  newReviewAuthor = signal<string>('');
  newReviewRating = signal<number>(5);
  newReviewComment = signal<string>('');

  selectTime(time: string): void {
    this.selectedTime.set(time);
  }

  setRating(rating: number): void {
    this.newReviewRating.set(rating);
  }

  toggleReviewModal(): void {
    this.isReviewModalOpen.update((val) => !val);
  }

  addReview(): void {
    if (!this.newReviewComment().trim() || !this.newReviewAuthor().trim()) return;

    const newRev: Review = {
      id: Date.now().toString(),
      author: this.newReviewAuthor().trim(),
      date: 'Visited Today',
      rating: this.newReviewRating(),
      comment: this.newReviewComment().trim(),
    };

    this.restaurant.update((curr) => ({
      ...curr,
      reviewsCount: curr.reviewsCount + 1,
      reviews: [newRev, ...curr.reviews],
    }));

    this.newReviewAuthor.set('');
    this.newReviewComment.set('');
    this.newReviewRating.set(5);
    this.isReviewModalOpen.set(false);
  }

  removeReview(reviewId: string): void {
    this.restaurant.update((curr) => ({
      ...curr,
      reviewsCount: Math.max(0, curr.reviewsCount - 1),
      reviews: curr.reviews.filter((r) => r.id !== reviewId),
    }));
  }

  onLoginToReserve(event: Event): void {
    event.preventDefault();
    console.log('Reserving table with:', {
      partySize: this.partySize(),
      date: this.reservationDate(),
      time: this.selectedTime(),
    });
  }
}
