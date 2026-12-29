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
import { ToastService } from '../../../../shared/services/toast.service';
import { Pagination } from '../../../../shared/components/pagination/pagination';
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
  restaurantSlug: string;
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
  imports: [CommonModule, RouterLink, LucideAngularModule, Pagination],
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
  loadingUpcoming = signal<boolean>(true);
  loadingHistory = signal<boolean>(true);
  loadingRecommendations = signal<boolean>(true);
  cancellingBookingId = signal<string | null>(null);
  cancelError = signal<string>('');
  upcomingError = signal<string>('');
  historyError = signal<string>('');
  recommendationsError = signal<string>('');

  readonly upcomingPageSize = 5;
  readonly historyPageSize = 6;
  upcomingPage = signal<number>(1);
  upcomingTotalPages = signal<number>(1);
  upcomingTotal = signal<number>(0);
  historyPage = signal<number>(1);
  historyTotalPages = signal<number>(1);
  historyTotal = signal<number>(0);

  private apiService = inject(ApiService);
  private toast = inject(ToastService);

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
    Promise.all([
      this.loadUpcomingBookings(this.upcomingPage()),
      this.loadDiningHistory(this.historyPage()),
    ]).finally(() => this.loadingBookings.set(false));
  }

  loadUpcomingBookings(page: number): Promise<void> {
    this.loadingUpcoming.set(true);
    this.upcomingError.set('');
    return this.apiService
      .GET<any>(`/bookings/my?section=upcoming&page=${page}&limit=${this.upcomingPageSize}`)
      .then((response) => {
        const payload = response.data;
        const container = payload?.data && !Array.isArray(payload.data) ? payload.data : payload;
        const list: any[] = Array.isArray(payload)
          ? payload
          : Array.isArray(container?.bookings)
            ? container.bookings
            : Array.isArray(payload?.data)
              ? payload.data
              : [];
        const pagination = container?.pagination ?? payload?.pagination;

        this.upcomingBookings.set(
          list.map((b) => ({
            id: b._id,
            restaurantName: b.restaurant?.name ?? '',
            location: b.restaurant?.location ?? '',
            image: b.restaurant?.image ?? '',
            date: this.formatDate(b.date),
            time: b.time,
            partySize: this.formatGuests(b.guests),
          })),
        );
        this.upcomingPage.set(pagination?.currentPage ?? pagination?.page ?? page);
        this.upcomingTotalPages.set(pagination?.totalPages ?? 1);
        this.upcomingTotal.set(pagination?.totalItems ?? pagination?.total ?? list.length);
      })
      .catch((error) => {
        console.error('Error fetching upcoming bookings:', error);
        this.upcomingError.set(
          error?.response?.data?.message || 'Unable to load upcoming bookings right now.',
        );
      })
      .finally(() => this.loadingUpcoming.set(false));
  }

  loadDiningHistory(page: number): Promise<void> {
    this.loadingHistory.set(true);
    this.historyError.set('');
    return this.apiService
      .GET<any>(`/bookings/my?section=history&page=${page}&limit=${this.historyPageSize}`)
      .then((response) => {
        const payload = response.data;
        const container = payload?.data && !Array.isArray(payload.data) ? payload.data : payload;
        const list: any[] = Array.isArray(payload)
          ? payload
          : Array.isArray(container?.bookings)
            ? container.bookings
            : Array.isArray(payload?.data)
              ? payload.data
              : [];
        const pagination = container?.pagination ?? payload?.pagination;

        this.diningHistory.set(
          list.map((b) => ({
            id: b._id,
            restaurant: b.restaurant?.name ?? '',
            restaurantSlug: b.restaurant?.slug ?? '',
            dateTime: `${this.formatDate(b.date)} at ${b.time}`,
            party: this.formatGuests(b.guests),
            status:
              b.status === 'cancelled'
                ? 'CANCELLED'
                : b.status === 'completed'
                  ? 'COMPLETED'
                  : 'CONFIRMED',
          })),
        );
        this.historyPage.set(pagination?.currentPage ?? pagination?.page ?? page);
        this.historyTotalPages.set(pagination?.totalPages ?? 1);
        this.historyTotal.set(pagination?.totalItems ?? pagination?.total ?? list.length);
      })
      .catch((error) => {
        console.error('Error fetching dining history:', error);
        this.historyError.set(
          error?.response?.data?.message || 'Unable to load dining history right now.',
        );
      })
      .finally(() => this.loadingHistory.set(false));
  }

  onUpcomingPageChange(page: number): void {
    void this.loadUpcomingBookings(page);
  }

  onHistoryPageChange(page: number): void {
    void this.loadDiningHistory(page);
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

  loadFeaturedRestaurants(): void {
    this.loadingRecommendations.set(true);
    this.recommendationsError.set('');
    this.apiService
      .GET('/restaurants/featured')
      .then((response: any) => {
        const list: any[] = response?.data ?? [];
        this.recommendedRestaurants.set(list.map((r) => this.mapRestaurant(r)));
      })
      .catch((error) => {
        console.error('Error fetching recommended restaurants:', error);
        this.recommendedRestaurants.set([]);
        this.recommendationsError.set(
          error?.response?.data?.message || 'Unable to load recommended restaurants right now.',
        );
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
    if (this.cancellingBookingId()) return;
    const bookingToCancel = this.upcomingBookings().find((b) => b.id === id);
    if (!bookingToCancel) return;

    if (
      !window.confirm(
        `Cancel your reservation at ${bookingToCancel.restaurantName} on ${bookingToCancel.date} at ${bookingToCancel.time}?`,
      )
    ) {
      return;
    }

    this.cancellingBookingId.set(id);
    this.cancelError.set('');
    this.apiService
      .PUT(`/bookings/${id}/cancel`, {})
      .then(() => {
        this.toast.success('Your reservation has been cancelled.', 'Booking cancelled');
        this.loadMyBookings();
      })
      .catch((error) => {
        console.error('Error cancelling booking:', error);
        const message =
          error?.response?.data?.message || 'Unable to cancel reservation. Please try again.';
        this.cancelError.set(message);
        this.toast.error(message, 'Cancellation failed');
      })
      .finally(() => this.cancellingBookingId.set(null));
  }

  onSlotClick(restaurantId: string, slotTime: string): void {
    console.log(`Selected slot ${slotTime} for restaurant ID: ${restaurantId}`);
  }
}