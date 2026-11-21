import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../../shared/services/api-service';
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

interface AvailabilitySlot {
  time: string;
  availableSeats: number;
  isAvailable: boolean;
}

@Component({
  selector: 'app-restaurant-details',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './restaurant-details.html',
  styleUrl: './restaurant-details.css',
})
export class RestaurantDetails {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly apiService = inject(ApiService);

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
  selectedTime = signal<string>('');
  slotsAvailability = signal<AvailabilitySlot[]>([]);
  loading = signal<boolean>(true);
  loadingSlots = signal<boolean>(false);
  errorMessage = signal<string>('');
  reservationMessage = signal<string>('');
  reservationError = signal<string>('');

  isReviewModalOpen = signal<boolean>(false);

  restaurant = signal<IRestaurantDetails | null>(null);

  newReviewAuthor = signal<string>('');
  newReviewRating = signal<number>(5);
  newReviewComment = signal<string>('');

  constructor() {
    const today = new Date();
    const localDate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');
    this.reservationDate.set(localDate);

    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const slug = params.get('slug');
      if (slug) this.fetchRestaurant(slug);
    });
  }

  private fetchRestaurant(slug: string): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.apiService.GET<any>(`/restaurants/${slug}`)
      .then(response => this.applyRestaurant(response.data))
      .catch(async () => {
        // Support existing listing links that may still pass a MongoDB ID.
        try {
          const response = await this.apiService.GET<any[]>('/restaurants');
          const match = (response.data ?? []).find(item =>
            item._id === slug || item.slug === slug
          );
          if (!match) throw new Error('Restaurant not found');
          this.applyRestaurant(match);
        } catch (error: any) {
          console.error('Error fetching restaurant:', error);
          this.errorMessage.set(error?.response?.data?.message || 'Restaurant not found');
        } finally {
          this.loading.set(false);
        }
      });
  }

  private applyRestaurant(source: any): void {
    const mapped: IRestaurantDetails = {
      id: source._id ?? source.id,
      title: source.name ?? source.title ?? 'Restaurant',
      cuisine: source.cuisine ?? 'Dining',
      rating: Number(source.rating ?? 0),
      reviewsCount: Number(source.reviewCount ?? source.reviewsCount ?? 0),
      priceRange: source.priceRange ?? '$$',
      heroImage: source.image ?? source.heroImage ?? '/restaurant_1.png',
      chef: source.chef ?? 'Executive Chef',
      openingHours: source.openingHours ?? 'Available for reservations',
      about: source.description ?? source.about ?? 'A memorable dining experience.',
      address: source.address ?? source.location ?? '',
      availableTimes: source.availableSlots ?? [],
      reviews: Array.isArray(source.reviews) ? source.reviews : [],
    };

    this.restaurant.set(mapped);
    this.selectedTime.set(mapped.availableTimes[0] ?? '');
    this.loading.set(false);
    this.fetchAvailability();
  }

  private fetchAvailability(): void {
    const current = this.restaurant();
    if (!current?.id || !this.reservationDate()) return;

    this.loadingSlots.set(true);
    this.apiService
      .GET<AvailabilitySlot[]>(
        `/restaurants/${current.id}/availability?date=${encodeURIComponent(this.reservationDate())}`
      )
      .then(response => {
        const slots = response.data ?? [];
        this.slotsAvailability.set(slots);
        const times = slots.map(slot => slot.time);
        this.restaurant.update(curr => curr ? { ...curr, availableTimes: times } : curr);
        if (times.length && !times.includes(this.selectedTime())) {
          this.selectedTime.set(times.find(time => {
            return slots.find(slot => slot.time === time)?.isAvailable;
          }) ?? '');
        }
      })
      .catch(error => {
        console.error('Error fetching availability:', error);
        this.slotsAvailability.set([]);
      })
      .finally(() => this.loadingSlots.set(false));
  }

  onReservationDateChange(date: string): void {
    this.reservationDate.set(date);
    this.fetchAvailability();
  }

  isSlotAvailable(time: string): boolean {
    const slot = this.slotsAvailability().find(item => item.time === time);
    return !slot || slot.isAvailable;
  }

  selectTime(time: string): void {
    if (!this.isSlotAvailable(time)) return;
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

    this.restaurant.update((curr) => curr ? ({
      ...curr,
      reviewsCount: curr.reviewsCount + 1,
      reviews: [newRev, ...curr.reviews],
    }) : curr);

    this.newReviewAuthor.set('');
    this.newReviewComment.set('');
    this.newReviewRating.set(5);
    this.isReviewModalOpen.set(false);
  }

  removeReview(reviewId: string): void {
    this.restaurant.update((curr) => curr ? ({
      ...curr,
      reviewsCount: Math.max(0, curr.reviewsCount - 1),
      reviews: curr.reviews.filter((r) => r.id !== reviewId),
    }) : curr);
  }

  onLoginToReserve(event: Event): void {
    event.preventDefault();
    const current = this.restaurant();
    if (!current) return;

    if (!this.selectedTime()) {
      this.reservationError.set('Please select an available dining time.');
      return;
    }

    const token = localStorage.getItem('accessToken');
    if (!token) {
      this.reservationError.set('Please sign in before reserving a table.');
      return;
    }

    const guests = Number.parseInt(this.partySize(), 10) || 2;
    this.reservationMessage.set('');
    this.reservationError.set('');

    this.apiService.POST<any>('/bookings', {
      restaurantId: current.id,
      date: this.reservationDate(),
      time: this.selectedTime(),
      guests,
    }).then(() => {
      this.reservationMessage.set('Reservation confirmed.');
      this.fetchAvailability();
      window.setTimeout(() => this.router.navigate(['/bookings']), 500);
    }).catch(error => {
      console.error('Error creating reservation:', error);
      this.reservationError.set(error?.response?.data?.message || 'Unable to create reservation.');
    });
  }
}
