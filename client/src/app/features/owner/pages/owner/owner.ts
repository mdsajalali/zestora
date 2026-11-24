import { Component, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule,
  Calendar,
  Settings,
  Users,
  Clock,
  Upload,
  Check,
  X,
  Star
} from 'lucide-angular';
import { Router } from '@angular/router';
import { ApiService } from '../../../../shared/services/api-service';

export interface Reservation {
  id: string;
  refCode: string;
  partySize: string;
  time: string;
  date: string;
  status: 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
}

export interface OwnerReview {
  id: string;
  reviewerName: string;
  rating: number;
  comment: string;
  date: string;
}

@Component({
  selector: 'app-owner',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './owner.html',
  styleUrl: './owner.css',
})
export class Owner implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly router = inject(Router);

  readonly Calendar = Calendar;
  readonly Settings = Settings;
  readonly Users = Users;
  readonly Clock = Clock;
  readonly Upload = Upload;
  readonly Check = Check;
  readonly X = X;
  readonly Star = Star;

  activeTab = signal<'bookings' | 'profile' | 'reviews'>('bookings');
  loading = signal<boolean>(true);
  ownerRestaurant = signal<any>(null);
  selectedImage: File | null = null;
  saving = signal<boolean>(false);
  saveMessage = signal<string>('');
  saveError = signal<string>('');
  reviews = signal<OwnerReview[]>([]);
  loadingReviews = signal<boolean>(false);

  restaurantInfo = signal({
    name: '',
    status: 'PENDING',
    cuisine: '',
    description: '',
    priceRange: '$$',
    city: '',
    capacity: 20,
    address: '',
    chef: '',
    tags: '',
    coverImage: '',
  });

  timeSlots = signal<string[]>([
    '12:00', '13:00', '14:00', '17:00', '17:30',
    '18:00', '18:30', '19:00', '19:30', '20:00',
    '20:30', '21:00', '21:30'
  ]);

  selectedSlots = signal<string[]>([]);

  reservations = signal<Reservation[]>([
    { id: '1', refCode: 'GR-71B448A7', partySize: '2 Guests', time: '22:00 PM', date: '6/25/2026', status: 'CONFIRMED' },
    { id: '2', refCode: 'GR-17743C76', partySize: '2 Guests', time: '20:00 PM', date: '6/19/2026', status: 'CONFIRMED' },
    { id: '3', refCode: 'GR-F82DDD63', partySize: '2 Guests', time: '19:00 PM', date: '6/19/2026', status: 'CONFIRMED' }
  ]);

  bookingsCount = computed(() => this.reservations().filter(r => r.status === 'CONFIRMED').length);

  ngOnInit(): void {
    this.fetchOwnerData();
  }

  private fetchOwnerData(): void {
    this.loading.set(true);
    this.apiService.GET<any>('/owner/restaurant')
      .then(response => {
        const restaurant = response.data;
        this.ownerRestaurant.set(restaurant);
        if (!restaurant) {
          this.activeTab.set('profile');
          return;
        }
        if (restaurant.status !== 'approved') {
          this.activeTab.set('profile');
        }

        this.restaurantInfo.set({
          name: restaurant.name ?? '',
          status: (restaurant.status ?? 'pending').toUpperCase(),
          cuisine: restaurant.cuisine ?? '',
          description: restaurant.description ?? '',
          priceRange: restaurant.priceRange ?? '$$',
          city: restaurant.location ?? '',
          capacity: restaurant.totalSeats ?? 20,
          address: restaurant.address ?? '',
          chef: restaurant.chef ?? '',
          tags: (restaurant.tags ?? []).join(', '),
          coverImage: restaurant.image || '/restaurant_1.png',
        });
        this.selectedSlots.set(restaurant.availableSlots ?? []);

        if (restaurant.status === 'approved') {
          this.fetchOwnerBookings();
          this.fetchOwnerReviews();
        }
      })
      .catch(error => {
        console.error('Error fetching owner restaurant:', error);
        this.saveError.set(error?.response?.data?.message || 'Failed to load owner data');
      })
      .finally(() => this.loading.set(false));
  }

  private fetchOwnerBookings(): void {
    this.apiService.GET<any[]>('/owner/bookings')
      .then(response => {
        const list = Array.isArray(response.data) ? response.data : [];
        this.reservations.set(list.map((booking: any) => ({
          id: booking._id,
          refCode: booking._id,
          partySize: `${booking.guests} ${booking.guests === 1 ? 'Guest' : 'Guests'}`,
          time: booking.time,
          date: this.formatDate(booking.date),
          status: booking.status === 'cancelled'
            ? 'CANCELLED'
            : booking.status === 'completed'
              ? 'COMPLETED'
              : 'CONFIRMED',
        })));
      })
      .catch(error => console.error('Error fetching owner bookings:', error));
  }

  private fetchOwnerReviews(): void {
    this.loadingReviews.set(true);
    this.apiService.GET<any[]>('/owner/reviews')
      .then(response => {
        const list = Array.isArray(response.data) ? response.data : [];
        this.reviews.set(list.map(review => ({
          id: review._id,
          reviewerName: review.user?.name ?? 'Guest',
          rating: Number(review.rating),
          comment: review.comment,
          date: this.formatDate(review.createdAt),
        })));
      })
      .catch(error => {
        console.error('Error fetching owner reviews:', error);
        this.saveError.set(error?.response?.data?.message || 'Failed to load reviews');
      })
      .finally(() => this.loadingReviews.set(false));
  }

  private formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
  }

  switchTab(tab: 'bookings' | 'profile' | 'reviews'): void {
    this.activeTab.set(tab);
  }

  toggleSlot(slot: string): void {
    const current = this.selectedSlots();
    if (current.includes(slot)) {
      this.selectedSlots.set(current.filter(s => s !== slot));
    } else {
      this.selectedSlots.set([...current, slot]);
    }
  }

  updateReservationStatus(id: string, status: 'COMPLETED' | 'CANCELLED'): void {
    const apiStatus = status.toLowerCase();
    this.apiService.PUT<any>(`/owner/bookings/${id}/status`, { status: apiStatus })
      .then(() => {
        this.reservations.update(list =>
          list.map(res => res.id === id ? { ...res, status } : res)
        );
      })
      .catch(error => {
        console.error('Error updating booking status:', error);
        this.saveError.set(error?.response?.data?.message || 'Failed to update booking');
      });
  }

  onSaveProfile(event: Event): void {
    event.preventDefault();
    const info = this.restaurantInfo();
    const priceRange = info.priceRange.includes('$') && !info.priceRange.includes(' ')
      ? info.priceRange
      : info.priceRange.startsWith('$$$$')
        ? '$$$$'
        : info.priceRange.startsWith('$$$')
          ? '$$$'
          : '$$';

    const formData = new FormData();
    formData.append('name', info.name);
    formData.append('description', info.description);
    formData.append('cuisine', info.cuisine);
    formData.append('priceRange', priceRange);
    formData.append('location', info.city);
    formData.append('address', info.address);
    formData.append('chef', info.chef);
    formData.append('tags', info.tags);
    formData.append('availableSlots', this.selectedSlots().join(','));
    formData.append('totalSeats', String(info.capacity));
    if (this.selectedImage) formData.append('image', this.selectedImage);

    this.saving.set(true);
    this.saveMessage.set('');
    this.saveError.set('');

    const request = this.ownerRestaurant()
      ? this.apiService.PUT<any>('/owner/restaurant', formData)
      : this.apiService.POST<any>('/owner/restaurant', formData);

    request.then(response => {
      this.ownerRestaurant.set(response.data);
      this.saveMessage.set(this.ownerRestaurant().status === 'pending'
        ? 'Registration submitted for approval.'
        : 'Restaurant profile updated.');
      this.fetchOwnerData();
    }).catch(error => {
      console.error('Error saving owner restaurant:', error);
      this.saveError.set(error?.response?.data?.message || 'Failed to save restaurant profile');
    }).finally(() => this.saving.set(false));
  }

  onSignOut(): void {
    localStorage.removeItem('accessToken');
    this.router.navigate(['/']);
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.selectedImage = file;
    const reader = new FileReader();
    reader.onload = () => {
      this.restaurantInfo.update(info => ({
        ...info,
        coverImage: String(reader.result),
      }));
    };
    reader.readAsDataURL(file);
  }
}