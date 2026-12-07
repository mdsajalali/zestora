import { Component, inject, signal, OnInit } from '@angular/core';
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
import { ApiService } from '../../../../shared/services/api-service';
import { User } from '../../../../shared/models/user';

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
  _id: string;
  slug: string;
  title: string;
  cuisine: string;
  location: string;
  priceRange: string;
  rating: number;
  image: string;
  badges: string[];
  availableSlots: string[];
}

@Component({
  selector: 'app-bookings',
  standalone: true,
  imports: [CommonModule, RouterLink, LucideAngularModule],
  templateUrl: './bookings.html',
  styleUrl: './bookings.css'
})
export class Bookings implements OnInit {
  readonly Calendar = Calendar;
  readonly Clock = Clock;
  readonly Users = Users;
  readonly MapPin = MapPin;
  readonly Star = Star;
  readonly ArrowRight = ArrowRight;
  readonly CalendarDays = CalendarDays;

  userName = signal<string>('');
  loadingProfile = signal<boolean>(true);

  upcomingBookings = signal<UpcomingBooking[]>([]);
  diningHistory = signal<HistoryBooking[]>([]);
  recommendedRestaurants = signal<RecommendedRestaurant[]>([]);
  loadingBookings = signal<boolean>(true);
  loadingRecommendations = signal<boolean>(true);

  private apiService = inject(ApiService);

  ngOnInit(): void {
    this.loadUserProfile();
    this.loadMyBookings();
    this.loadFeaturedRestaurants();
  }

  private loadUserProfile(): void {
    this.apiService
      .GET<User | { data: User }>('/auth/me')
      .then(response => {
        const source = response.data;
        const user = 'data' in source ? source.data : source;
        this.userName.set(user.name);
      })
      .catch(error => {
        console.error('Error fetching user profile:', error);
      })
      .finally(() => this.loadingProfile.set(false));
  }

  // My bookings  (GET /bookings/my)
  private loadMyBookings(): void {
    this.loadingBookings.set(true);
    this.apiService
      .GET('/bookings/my')
      .then((response: any) => {
        const list: any[] = Array.isArray(response) ? response : response?.data ?? [];
        const now = new Date();

        const upcoming: { sortKey: number; item: UpcomingBooking }[] = [];
        const history: { sortKey: number; item: HistoryBooking }[] = [];

        for (const b of list) {
          const when = this.getBookingDateTime(b.date, b.time);
          const isCancelled = b.status === 'cancelled';
          const isUpcoming = !isCancelled && when.getTime() >= now.getTime();

          if (isUpcoming) {
            upcoming.push({
              sortKey: when.getTime(),
              item: {
                id: b._id,
                restaurantName: b.restaurant?.name ?? '',
                location: b.restaurant?.location ?? '',
                image: b.restaurant?.image ?? '',
                date: this.formatDate(b.date),
                time: b.time,
                partySize: this.formatGuests(b.guests)
              }
            });
          } else {
            history.push({
              sortKey: when.getTime(),
              item: {
                id: b._id,
                restaurant: b.restaurant?.name ?? '',
                dateTime: `${this.formatDate(b.date)} at ${b.time}`,
                party: this.formatGuests(b.guests),
                status: isCancelled ? 'CANCELLED' : 'CONFIRMED'
              }
            });
          }
        }

        upcoming.sort((a, b) => a.sortKey - b.sortKey);
        history.sort((a, b) => b.sortKey - a.sortKey);

        this.upcomingBookings.set(upcoming.map((u) => u.item));
        this.diningHistory.set(history.map((h) => h.item));
      })
      .catch((error) => {
        console.error('Error fetching my bookings:', error);
      })
      .finally(() => this.loadingBookings.set(false));
  }

  private getBookingDateTime(isoDate: string, time: string): Date {
    const d = new Date(isoDate);
    const [hours, minutes] = (time ?? '00:00').split(':').map(Number);
    return new Date(
      d.getUTCFullYear(),
      d.getUTCMonth(),
      d.getUTCDate(),
      hours || 0,
      minutes || 0
    );
  }

  private formatDate(isoDate: string): string {
    const d = new Date(isoDate);
    return `${d.getUTCMonth() + 1}/${d.getUTCDate()}/${d.getUTCFullYear()}`;
  }

  private formatGuests(guests: number): string {
    return `${guests} ${guests === 1 ? 'Guest' : 'Guests'}`;
  }

  private loadFeaturedRestaurants(): void {
    this.loadingRecommendations.set(true);
    this.apiService
      .GET('/restaurants/featured')
      .then((response: any) => {
        const list: any[] = response?.data ?? [];
        this.recommendedRestaurants.set(list.map((r) => this.mapRestaurant(r)));
      })
      .catch((error) => {
        console.error('Error fetching recommended restaurants:', error);
      })
      .finally(() => this.loadingRecommendations.set(false));
  }

  private mapRestaurant(r: any): RecommendedRestaurant {
    const badges: string[] = [];
    if (r.exclusive) badges.push('Exclusive');
    badges.push(...(r.tags ?? []).slice(0, r.exclusive ? 1 : 2));

    return {
      _id: r._id,
      slug: r.slug,
      title: r.name,
      cuisine: r.cuisine,
      location: r.location,
      priceRange: r.priceRange,
      rating: r.rating ?? 0,
      image: r.image,
      badges,
      availableSlots: r.availableSlots ?? []
    };
  }

  // Cancel booking
  cancelBooking(id: string): void {
    const bookingToCancel = this.upcomingBookings().find((b) => b.id === id);
    if (!bookingToCancel) return;

    this.apiService
      .PUT(`/bookings/${id}/cancel`, {})
      .then(() => {
        this.upcomingBookings.update((list) => list.filter((b) => b.id !== id));
        this.diningHistory.update((history) => [
          {
            id: bookingToCancel.id,
            restaurant: bookingToCancel.restaurantName,
            dateTime: `${bookingToCancel.date} at ${bookingToCancel.time}`,
            party: bookingToCancel.partySize,
            status: 'CANCELLED'
          },
          ...history
        ]);
      })
      .catch((error) => {
        console.error('Error cancelling booking:', error);
      });
  }

  onSlotClick(restaurantId: string, slotTime: string): void {
    console.log(`Selected slot ${slotTime} for restaurant ID: ${restaurantId}`);
  }
}