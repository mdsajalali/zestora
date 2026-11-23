import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule,
  ShieldCheck,
  CheckCircle2,
  BarChart3,
  Check,
  X,
  Utensils,
  MapPin,
  Users
} from 'lucide-angular';
import { Router } from '@angular/router';
import { ApiService } from '../../../../shared/services/api-service';

export interface PendingRequest {
  id: string;
  name: string;
  description: string;
  cuisine: string;
  city: string;
  capacity: string;
  ownerName: string;
  ownerEmail: string;
}

export interface RegisteredEstablishment {
  id: string;
  establishment: string;
  cuisineCity: string;
  ownerAccount: string;
  status: 'APPROVED' | 'SUSPENDED';
  earnings: number;
  paidBookings: number;
}

export interface BookingActivity {
  refCode: string;
  dinerName: string;
  dinerEmail: string;
  restaurant: string;
  details: string;
  status: 'CONFIRMED' | 'CANCELLED';
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class Admin implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly router = inject(Router);

  readonly ShieldCheck = ShieldCheck;
  readonly CheckCircle2 = CheckCircle2;
  readonly BarChart3 = BarChart3;
  readonly Check = Check;
  readonly X = X;
  readonly Utensils = Utensils;
  readonly MapPin = MapPin;
  readonly Users = Users;

  activeTab = signal<'approvals' | 'analytics'>('approvals');
  loading = signal<boolean>(true);
  actionLoading = signal<string | null>(null);
  errorMessage = signal<string>('');

  pendingRequests = signal<PendingRequest[]>([]);
  establishments = signal<RegisteredEstablishment[]>([]);
  recentBookings = signal<BookingActivity[]>([]);
  stats = signal({
    activeDiners: 0,
    partners: 0,
    venues: 0,
    bookings: 0,
    totalEarnings: 0,
  });
  earningsPerRestaurant = signal<any[]>([]);

  pendingCount = computed(() => this.pendingRequests().length);

  switchTab(tab: 'approvals' | 'analytics'): void {
    this.activeTab.set(tab);
  }

  ngOnInit(): void {
    this.fetchAdminData();
  }

  private fetchAdminData(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    Promise.all([
      this.apiService.GET<any[]>('/admin/restaurants'),
      this.apiService.GET<any>('/admin/stats'),
      this.apiService.GET<any>('/admin/overview'),
    ]).then(([restaurantsResponse, statsResponse, overviewResponse]) => {
      const restaurants = Array.isArray(restaurantsResponse.data)
        ? restaurantsResponse.data
        : [];

      this.pendingRequests.set(restaurants
        .filter((restaurant: any) => restaurant.status === 'pending')
        .map((restaurant: any) => ({
          id: restaurant._id,
          name: restaurant.name,
          description: restaurant.description ?? '',
          cuisine: restaurant.cuisine ?? '',
          city: restaurant.location ?? '',
          capacity: `${restaurant.totalSeats ?? 0} seats`,
          ownerName: restaurant.owner?.name ?? 'Unknown owner',
          ownerEmail: restaurant.owner?.email ?? '',
        })));

      const earningsByRestaurant = Array.isArray(overviewResponse.data?.earningsPerRestaurant)
        ? overviewResponse.data.earningsPerRestaurant
        : [];
      this.earningsPerRestaurant.set(earningsByRestaurant);

      this.establishments.set(restaurants
        .filter((restaurant: any) => restaurant.status !== 'pending')
        .map((restaurant: any) => {
          const earnings = earningsByRestaurant.find(
            (item: any) => item.restaurantId?.toString() === restaurant._id.toString(),
          );
          return {
            id: restaurant._id,
            establishment: restaurant.name,
            cuisineCity: `${restaurant.cuisine ?? ''} • ${restaurant.location ?? ''}`,
            ownerAccount: restaurant.owner?.name ?? 'Unknown owner',
            status: restaurant.status === 'rejected' ? 'SUSPENDED' : 'APPROVED',
            earnings: Number(earnings?.earnings ?? 0),
            paidBookings: Number(earnings?.bookings ?? 0),
          };
        }));

      const statsData = statsResponse.data ?? {};
      this.stats.set({
        activeDiners: statsData.users?.totalUsers ?? 0,
        partners: statsData.users?.totalOwners ?? 0,
        venues: statsData.restaurants?.total ?? 0,
        bookings: statsData.bookings?.total ?? 0,
        totalEarnings: Number(overviewResponse.data?.totalEarnings ?? 0),
      });

      this.recentBookings.set((statsData.latestBookings ?? []).map((booking: any) => ({
        refCode: booking._id,
        dinerName: booking.user?.name ?? 'Unknown diner',
        dinerEmail: booking.user?.email ?? '',
        restaurant: booking.restaurant?.name ?? '',
        details: `${this.formatDate(booking.date)} at ${booking.time} • ${booking.guests} ${booking.guests === 1 ? 'Guest' : 'Guests'}`,
        status: booking.status === 'cancelled' ? 'CANCELLED' : 'CONFIRMED',
      })));
    }).catch(error => {
      console.error('Error fetching admin data:', error);
      this.errorMessage.set(error?.response?.data?.message || 'Failed to fetch admin data');
    }).finally(() => this.loading.set(false));
  }

  private formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
  }

  approveRequest(id: string): void {
    this.updateRestaurantStatus(id, 'approved');
  }

  rejectRequest(id: string): void {
    this.updateRestaurantStatus(id, 'rejected');
  }

  toggleEstablishmentStatus(id: string): void {
    const establishment = this.establishments().find(item => item.id === id);
    if (!establishment) return;
    this.updateRestaurantStatus(
      id,
      establishment.status === 'APPROVED' ? 'rejected' : 'approved',
    );
  }

  private updateRestaurantStatus(
    id: string,
    status: 'approved' | 'rejected',
  ): void {
    this.actionLoading.set(id);
    this.apiService.PUT<any>(`/admin/restaurants/${id}/approve`, { status })
      .then(() => this.fetchAdminData())
      .catch(error => {
        console.error('Error updating restaurant status:', error);
        this.errorMessage.set(error?.response?.data?.message || 'Failed to update restaurant status');
      })
      .finally(() => this.actionLoading.set(null));
  }

  onSignOut(): void {
    localStorage.removeItem('accessToken');
    this.router.navigate(['/']);
  }
}