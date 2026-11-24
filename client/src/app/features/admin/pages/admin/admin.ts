import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  LucideAngularModule,
  ShieldCheck,
  CheckCircle2,
  BarChart3,
  Check,
  X,
  Utensils,
  MapPin,
  Users,
  Plus,
  Edit,
  Trash2,
  Eye,
  Mail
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
}

export interface BookingActivity {
  refCode: string;
  dinerName: string;
  dinerEmail: string;
  restaurant: string;
  details: string;
  status: 'CONFIRMED' | 'CANCELLED';
}

export interface CuisineSummary {
  cuisine: string;
  count: number;
}

export interface AdminRestaurant {
  _id: string;
  name: string;
  description: string;
  cuisine: string;
  priceRange: "$" | "$$" | "$$$" | "$$$$";
  location: string;
  address: string;
  chef: string;
  phone: string;
  openingHours: string;
  tags: string[];
  availableSlots: string[];
  totalSeats: number;
  image: string;
  galleryImages: string[];
  status: "pending" | "approved" | "rejected";
  slug?: string;
  rating?: number;
  reviewCount?: number;
  featured?: boolean;
  exclusive?: boolean;
  createdAt?: string;
  owner?: { _id: string; name: string; email: string; phone?: string };
}

export interface AdminOwner {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: "owner" | "user";
}

export interface Subscriber {
  _id: string;
  email: string;
  active: boolean;
  subscribedAt: string;
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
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
  readonly Plus = Plus;
  readonly Edit = Edit;
  readonly Trash2 = Trash2;
  readonly Eye = Eye;
  readonly Mail = Mail;

  activeTab = signal<'approvals' | 'restaurants' | 'analytics' | 'cuisines' | 'newsletter'>('approvals');
  loading = signal<boolean>(true);
  actionLoading = signal<string | null>(null);
  errorMessage = signal<string>('');

  pendingRequests = signal<PendingRequest[]>([]);
  establishments = signal<RegisteredEstablishment[]>([]);
  recentBookings = signal<BookingActivity[]>([]);
  cuisines = signal<CuisineSummary[]>([]);
  adminRestaurants = signal<AdminRestaurant[]>([]);
  owners = signal<AdminOwner[]>([]);
  isRestaurantModalOpen = signal(false);
  isRestaurantDetailsOpen = signal(false);
  selectedRestaurant = signal<AdminRestaurant | null>(null);
  restaurantForm = signal({
    name: '',
    description: '',
    cuisine: '',
    priceRange: '$$' as "$" | "$$" | "$$$" | "$$$$",
    location: '',
    address: '',
    chef: '',
    phone: '',
    openingHours: '09:00 - 21:00',
    tags: '',
    availableSlots: '12:00,13:00,17:00,18:00,19:00,20:00,21:00',
    totalSeats: 20,
    status: 'pending' as "pending" | "approved" | "rejected",
    ownerId: '',
    ownerName: '',
    ownerEmail: '',
    ownerPhone: '',
  });
  selectedCover: File | null = null;
  selectedGallery: File[] = [];
  coverPreview = signal('');
  galleryPreviews = signal<string[]>([]);
  removedGalleryUrls = signal<string[]>([]);
  subscribers = signal<Subscriber[]>([]);
  campaignSubject = signal('');
  campaignTitle = signal('');
  campaignMessage = signal('');
  campaignStatus = signal('');
  campaignProviderErrors = signal<{ email: string; message: string }[]>([]);
  stats = signal({
    activeDiners: 0,
    partners: 0,
    venues: 0,
    bookings: 0,
  });

  pendingCount = computed(() => this.pendingRequests().length);
  activeSubscriberCount = computed(() => this.subscribers().filter(subscriber => subscriber.active).length);

  switchTab(tab: 'approvals' | 'restaurants' | 'analytics' | 'cuisines' | 'newsletter'): void {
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
      this.apiService.GET<CuisineSummary[]>('/restaurants/cuisines/counts'),
      this.apiService.GET<AdminOwner[]>('/admin/owners'),
    ]).then(([restaurantsResponse, statsResponse, cuisinesResponse, ownersResponse]) => {
      const restaurants = Array.isArray(restaurantsResponse.data)
        ? restaurantsResponse.data
        : [];
      this.adminRestaurants.set(restaurants as AdminRestaurant[]);
      this.owners.set(Array.isArray(ownersResponse.data) ? ownersResponse.data : []);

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

      this.establishments.set(restaurants
        .filter((restaurant: any) => restaurant.status !== 'pending')
        .map((restaurant: any) => ({
          id: restaurant._id,
          establishment: restaurant.name,
          cuisineCity: `${restaurant.cuisine ?? ''} • ${restaurant.location ?? ''}`,
          ownerAccount: restaurant.owner?.name ?? 'Unknown owner',
          status: restaurant.status === 'rejected' ? 'SUSPENDED' : 'APPROVED',
        })));

      const statsData = statsResponse.data ?? {};
      this.stats.set({
        activeDiners: statsData.users?.totalUsers ?? 0,
        partners: statsData.users?.totalOwners ?? 0,
        venues: statsData.restaurants?.total ?? 0,
        bookings: statsData.bookings?.total ?? 0,
      });

      this.recentBookings.set((statsData.latestBookings ?? []).map((booking: any) => ({
        refCode: booking._id,
        dinerName: booking.user?.name ?? 'Unknown diner',
        dinerEmail: booking.user?.email ?? '',
        restaurant: booking.restaurant?.name ?? '',
        details: `${this.formatDate(booking.date)} at ${booking.time} • ${booking.guests} ${booking.guests === 1 ? 'Guest' : 'Guests'}`,
        status: booking.status === 'cancelled' ? 'CANCELLED' : 'CONFIRMED',
      })));
      this.cuisines.set(Array.isArray(cuisinesResponse.data) ? cuisinesResponse.data : []);
      this.fetchSubscribers();
    }).catch(error => {
      console.error('Error fetching admin data:', error);
      this.errorMessage.set(error?.response?.data?.message || 'Failed to fetch admin data');
    }).finally(() => this.loading.set(false));
  }

  private formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
  }

  fetchSubscribers(): void {
    this.apiService.GET<Subscriber[]>('/admin/subscribers')
      .then(response => this.subscribers.set(Array.isArray(response.data) ? response.data : []))
      .catch(error => {
        this.errorMessage.set(error?.response?.data?.message || 'Failed to load subscribers');
      });
  }

  unsubscribeSubscriber(subscriber: Subscriber): void {
    this.actionLoading.set(subscriber._id);
    this.apiService.DELETE<any>(`/admin/subscribers/${subscriber._id}`)
      .then(() => this.fetchSubscribers())
      .catch(error => {
        this.errorMessage.set(error?.response?.data?.message || 'Failed to unsubscribe subscriber');
      })
      .finally(() => this.actionLoading.set(null));
  }

  sendCampaign(): void {
    const subject = this.campaignSubject().trim();
    const title = this.campaignTitle().trim();
    const message = this.campaignMessage().trim();
    if (subject.length < 3 || title.length < 2 || message.length < 10) {
      this.campaignStatus.set('Please complete the subject, offer title, and offer message.');
      return;
    }

    this.actionLoading.set('campaign');
    this.campaignStatus.set('');
    this.campaignProviderErrors.set([]);
    this.apiService.POST<any>('/admin/newsletter/send', { subject, title, message })
      .then(response => {
        this.campaignStatus.set(response.data.message);
        this.campaignProviderErrors.set(Array.isArray(response.data.providerErrors) ? response.data.providerErrors : []);
        this.campaignSubject.set('');
        this.campaignTitle.set('');
        this.campaignMessage.set('');
      })
      .catch(error => {
        this.campaignStatus.set(error?.response?.data?.message || 'Failed to send campaign');
      })
      .finally(() => this.actionLoading.set(null));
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

  openCreateRestaurant(): void {
    this.selectedRestaurant.set(null);
    this.selectedCover = null;
    this.selectedGallery = [];
    this.coverPreview.set('');
    this.galleryPreviews.set([]);
    this.removedGalleryUrls.set([]);
    this.restaurantForm.set({
      name: '',
      description: '',
      cuisine: '',
      priceRange: '$$',
      location: '',
      address: '',
      chef: '',
      phone: '',
      openingHours: '09:00 - 21:00',
      tags: '',
      availableSlots: '12:00,13:00,17:00,18:00,19:00,20:00,21:00',
      totalSeats: 20,
      status: 'pending',
      ownerId: '',
      ownerName: '',
      ownerEmail: '',
      ownerPhone: '',
    });
    this.isRestaurantModalOpen.set(true);
  }

  openEditRestaurant(restaurant: AdminRestaurant): void {
    this.selectedRestaurant.set(restaurant);
    this.selectedCover = null;
    this.selectedGallery = [];
    this.coverPreview.set(restaurant.image || '');
    this.galleryPreviews.set([...(restaurant.galleryImages ?? [])]);
    this.removedGalleryUrls.set([]);
    this.restaurantForm.set({
      name: restaurant.name ?? '',
      description: restaurant.description ?? '',
      cuisine: restaurant.cuisine ?? '',
      priceRange: restaurant.priceRange ?? '$$',
      location: restaurant.location ?? '',
      address: restaurant.address ?? '',
      chef: restaurant.chef ?? '',
      phone: restaurant.phone ?? '',
      openingHours: restaurant.openingHours ?? '09:00 - 21:00',
      tags: (restaurant.tags ?? []).join(', '),
      availableSlots: (restaurant.availableSlots ?? []).join(', '),
      totalSeats: restaurant.totalSeats ?? 20,
      status: restaurant.status ?? 'pending',
      ownerId: restaurant.owner?._id ?? '',
      ownerName: restaurant.owner?.name ?? '',
      ownerEmail: restaurant.owner?.email ?? '',
      ownerPhone: restaurant.owner?.phone ?? '',
    });
    this.isRestaurantModalOpen.set(true);
  }

  openRestaurantDetails(restaurant: AdminRestaurant): void {
    this.selectedRestaurant.set(restaurant);
    this.isRestaurantDetailsOpen.set(true);
  }

  onOwnerChange(ownerId: string): void {
    const owner = this.owners().find(item => item._id === ownerId);
    this.restaurantForm.update(form => ({
      ...form,
      ownerId,
      ownerName: owner?.name ?? '',
      ownerEmail: owner?.email ?? '',
      ownerPhone: owner?.phone ?? '',
    }));
  }

  onCoverSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedCover = input.files?.[0] ?? null;
    if (this.selectedCover) {
      const reader = new FileReader();
      reader.onload = () => this.coverPreview.set(String(reader.result));
      reader.readAsDataURL(this.selectedCover);
    }
  }

  removeCover(): void {
    this.selectedCover = null;
    this.coverPreview.set('');
  }

  onGallerySelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    const available = 8 - this.galleryPreviews().length;
    const newFiles = files.slice(0, Math.max(0, available));
    this.selectedGallery = [...this.selectedGallery, ...newFiles].slice(0, 8);
    newFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => this.galleryPreviews.update(previews => [...previews, String(reader.result)]);
      reader.readAsDataURL(file);
    });
  }

  removeGalleryPreview(index: number): void {
    const preview = this.galleryPreviews()[index];
    if (preview && preview.startsWith('http')) {
      this.removedGalleryUrls.update(urls => [...urls, preview]);
    } else {
      const previewIndex = this.galleryPreviews().slice(0, index).filter(item => !item.startsWith('http')).length;
      this.selectedGallery = this.selectedGallery.filter((_, fileIndex) => fileIndex !== previewIndex);
    }
    this.galleryPreviews.update(previews => previews.filter((_, itemIndex) => itemIndex !== index));
  }

  saveRestaurant(): void {
    const form = this.restaurantForm();
    if (!form.name || !form.description || !form.cuisine || !form.location || !form.address || !form.chef || !form.ownerId) {
      this.errorMessage.set('Please complete all required restaurant and owner fields.');
      return;
    }

    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (key !== 'ownerName' && key !== 'ownerEmail' && key !== 'ownerPhone') {
        formData.append(key, String(value));
      }
    });
    formData.append('ownerName', form.ownerName);
    formData.append('ownerEmail', form.ownerEmail);
    formData.append('ownerPhone', form.ownerPhone);
    if (this.selectedCover) formData.append('image', this.selectedCover);
    if (!this.coverPreview() && this.selectedRestaurant()) formData.append('removeCover', 'true');
    if (this.removedGalleryUrls().length) {
      formData.append('removeGallery', JSON.stringify(this.removedGalleryUrls()));
    }
    this.selectedGallery.forEach(file => formData.append('galleryImages', file));

    this.actionLoading.set(this.selectedRestaurant()?._id ?? 'create');
    const existing = this.selectedRestaurant();
    const request = existing
      ? this.apiService.PUT<any>(`/admin/restaurants/${existing._id}`, formData)
      : this.apiService.POST<any>('/admin/restaurants', formData);

    request.then(() => {
      this.isRestaurantModalOpen.set(false);
      this.selectedRestaurant.set(null);
      this.fetchAdminData();
    }).catch(error => {
      this.errorMessage.set(error?.response?.data?.message || 'Failed to save restaurant');
    }).finally(() => this.actionLoading.set(null));
  }

  deleteRestaurant(restaurant: AdminRestaurant): void {
    if (!window.confirm(`Delete ${restaurant.name}? Related bookings and reviews will also be deleted.`)) return;
    this.actionLoading.set(restaurant._id);
    this.apiService.DELETE<any>(`/admin/restaurants/${restaurant._id}`)
      .then(() => {
        if (this.selectedRestaurant()?._id === restaurant._id) this.isRestaurantDetailsOpen.set(false);
        this.fetchAdminData();
      })
      .catch(error => {
        this.errorMessage.set(error?.response?.data?.message || 'Failed to delete restaurant');
      })
      .finally(() => this.actionLoading.set(null));
  }

  onSignOut(): void {
    localStorage.removeItem('accessToken');
    this.router.navigate(['/']);
  }
}