import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
  LogOut,
  Menu,
  Store,
} from 'lucide-angular';
import { ApiService } from '../../../../../shared/services/api-service';
import { environment } from '../../../../../../environments/environment';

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
  priceRange: '$' | '$$' | '$$$' | '$$$$';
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
  status: 'pending' | 'approved' | 'rejected';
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
  role: 'owner' | 'user';
}

type AdminSection = 'approvals' | 'restaurants' | 'analytics' | 'cuisines' | 'profile';

const isAdminSection = (value: string | null): value is AdminSection =>
  value === 'approvals'
  || value === 'restaurants'
  || value === 'analytics'
  || value === 'cuisines'
  || value === 'profile';

interface AdminProfile {
  name: string;
  email: string;
  phone?: string;
  profileImage?: string;
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class Admin implements OnInit, OnDestroy {
  private readonly apiService = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private restaurantsObserver?: IntersectionObserver;

  @ViewChild('adminRestaurantsSentinel')
  set adminRestaurantsSentinel(el: ElementRef<HTMLElement> | undefined) {
    this.restaurantsObserver?.disconnect();
    if (!el || typeof IntersectionObserver === 'undefined') return;
    this.restaurantsObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          this.loadMoreAdminRestaurants();
        }
      },
      { rootMargin: '220px' },
    );
    this.restaurantsObserver.observe(el.nativeElement);
  }

  readonly clientPortalUrl = environment.portalOrigins.client;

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
  readonly LogOut = LogOut;
  readonly Menu = Menu;
  readonly Store = Store;

  readonly skeletonTwo = [1, 2];
  readonly skeletonFour = [1, 2, 3, 4];
  readonly skeletonFive = [1, 2, 3, 4, 5];
  readonly skeletonSix = [1, 2, 3, 4, 5, 6];

  activeTab = signal<AdminSection>('approvals');
  mobileSidebarOpen = signal(false);

  adminProfile = signal<AdminProfile | null>(null);
  profilePhone = signal('');
  profileImagePreview = signal('');
  profileError = signal('');
  profileMessage = signal('');
  profileLoading = signal(true);
  profileSaving = signal(false);
  private selectedProfileImage: File | null = null;

  approvalsLoading = signal(true);
  analyticsLoading = signal(true);
  cuisinesLoading = signal(true);
  restaurantsLoading = signal(true);
  restaurantsLoadingMore = signal(false);
  readonly adminRestaurantsPageSize = 12;
  adminRestaurantsPage = signal(1);
  adminRestaurantsHasMore = signal(false);
  totalAdminRestaurants = signal(0);
  pendingTotalCount = signal<number | null>(null);
  actionLoading = signal<string | null>(null);
  errorMessage = signal<string>('');
  restaurantsLoaded = signal(false);
  cuisinesLoaded = signal(false);
  private sidebarPreloaded = false;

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
    priceRange: '$$' as '$' | '$$' | '$$$' | '$$$$',
    location: '',
    address: '',
    chef: '',
    phone: '',
    openingHours: '09:00 - 21:00',
    tags: '',
    availableSlots: '12:00,13:00,17:00,18:00,19:00,20:00,21:00',
    totalSeats: 20,
    status: 'pending' as 'pending' | 'approved' | 'rejected',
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
  stats = signal({
    activeDiners: 0,
    partners: 0,
    venues: 0,
    bookings: 0,
  });

  pendingCount = computed(() => this.pendingTotalCount() ?? this.pendingRequests().length);

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (this.activeTab() !== 'restaurants') return;
    if (this.restaurantsLoading() || this.restaurantsLoadingMore() || !this.adminRestaurantsHasMore()) {
      return;
    }
    const scrollBottom = window.innerHeight + window.scrollY;
    const docHeight = document.documentElement.scrollHeight;
    if (docHeight - scrollBottom <= 320) {
      this.loadMoreAdminRestaurants();
    }
  }

  ngOnDestroy(): void {
    this.restaurantsObserver?.disconnect();
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isRestaurantModalOpen()) {
      this.isRestaurantModalOpen.set(false);
    } else if (this.isRestaurantDetailsOpen()) {
      this.isRestaurantDetailsOpen.set(false);
    } else if (this.mobileSidebarOpen()) {
      this.mobileSidebarOpen.set(false);
    }
  }

  toggleMobileSidebar(): void {
    this.mobileSidebarOpen.update((open) => !open);
  }

  closeMobileSidebar(): void {
    this.mobileSidebarOpen.set(false);
  }

  switchTab(tab: AdminSection): void {
    this.activeTab.set(tab);
    this.mobileSidebarOpen.set(false);
    this.errorMessage.set('');
    void this.router.navigate(['/', tab]);
  }

  ngOnInit(): void {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const section = params.get('section');
        if (isAdminSection(section)) {
          this.activeTab.set(section);
          this.fetchAdminData(section);
          this.preloadSidebarAndHeaderData(section);
        }
      });
  }

  private preloadSidebarAndHeaderData(initialSection: AdminSection): void {
    if (this.sidebarPreloaded) return;
    this.sidebarPreloaded = true;

    if (initialSection !== 'profile' && !this.adminProfile()) {
      this.apiService.GET<AdminProfile>('/auth/me')
        .then((response) => {
          this.adminProfile.set(response.data);
          this.profilePhone.set(response.data.phone ?? '');
        })
        .catch(() => {
          // Profile tab handles full error display if visited directly.
        });
    }

    if (initialSection !== 'approvals' && !this.restaurantsLoaded()) {
      this.apiService.GET<any[]>('/admin/restaurants')
        .then((response) => {
          const list = Array.isArray(response.data) ? response.data : [];
          if (initialSection === 'restaurants') {
            this.pendingTotalCount.set(list.filter((r: any) => r.status === 'pending').length);
          } else {
            this.applyRestaurantsData(list);
          }
        })
        .catch(() => {
          // Section visit handles full error display.
        });
    }

    if (initialSection !== 'cuisines' && !this.cuisinesLoaded()) {
      this.apiService.GET<CuisineSummary[]>('/restaurants/cuisines/counts')
        .then((response) => {
          this.cuisines.set(Array.isArray(response.data) ? response.data : []);
          this.cuisinesLoaded.set(true);
        })
        .catch(() => {
          // Cuisines tab handles full error display.
        });
    }
  }

  private applyRestaurantsData(restaurants: any[]): void {
    this.adminRestaurants.set(restaurants as AdminRestaurant[]);
    this.totalAdminRestaurants.set(restaurants.length);
    this.restaurantsLoaded.set(true);

    const pending = restaurants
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
      }));
    this.pendingRequests.set(pending);
    this.pendingTotalCount.set(pending.length);

    this.establishments.set(
      restaurants
        .filter((restaurant: any) => restaurant.status !== 'pending')
        .map((restaurant: any) => ({
          id: restaurant._id,
          establishment: restaurant.name,
          cuisineCity: `${restaurant.cuisine ?? ''} • ${restaurant.location ?? ''}`,
          ownerAccount: restaurant.owner?.name ?? 'Unknown owner',
          status: restaurant.status === 'rejected' ? 'SUSPENDED' : 'APPROVED',
        })),
    );
  }

  loadMoreAdminRestaurants(): void {
    if (this.restaurantsLoading() || this.restaurantsLoadingMore() || !this.adminRestaurantsHasMore()) {
      return;
    }
    const nextPage = this.adminRestaurantsPage() + 1;
    this.restaurantsLoadingMore.set(true);
    this.apiService
      .GET<any>(`/admin/restaurants?page=${nextPage}&limit=${this.adminRestaurantsPageSize}`)
      .then((response) => {
        const payload = response.data;
        const container = payload?.data && !Array.isArray(payload.data) ? payload.data : payload;
        const list: AdminRestaurant[] = Array.isArray(payload)
          ? payload
          : Array.isArray(container?.restaurants)
            ? container.restaurants
            : Array.isArray(payload?.data)
              ? payload.data
              : [];
        const pagination = container?.pagination ?? payload?.pagination;
        this.adminRestaurants.update((existing) => {
          const seen = new Set(existing.map((r) => r._id));
          return [...existing, ...list.filter((r) => !seen.has(r._id))];
        });
        this.adminRestaurantsPage.set(pagination?.currentPage ?? pagination?.page ?? nextPage);
        this.adminRestaurantsHasMore.set(pagination?.hasNextPage ?? pagination?.hasMore ?? false);
        const total = pagination?.totalItems ?? pagination?.total;
        if (typeof total === 'number') {
          this.totalAdminRestaurants.set(total);
        }
      })
      .catch((error) => {
        console.error('Error loading more admin restaurants:', error);
      })
      .finally(() => this.restaurantsLoadingMore.set(false));
  }

  private refreshCuisineCountsSilently(): void {
    this.apiService.GET<CuisineSummary[]>('/restaurants/cuisines/counts')
      .then((response) => {
        this.cuisines.set(Array.isArray(response.data) ? response.data : []);
        this.cuisinesLoaded.set(true);
      })
      .catch(() => {
        // Silent badge refresh.
      });
  }

  profileInitial(): string {
    return this.adminProfile()?.name?.trim().charAt(0).toUpperCase() || 'A';
  }

  private fetchAdminProfile(): void {
    this.profileLoading.set(true);
    this.profileError.set('');
    this.apiService.GET<AdminProfile>('/auth/me')
      .then((response) => {
        this.adminProfile.set(response.data);
        this.profilePhone.set(response.data.phone ?? '');
      })
      .catch((error) => {
        console.error('Error fetching admin profile:', error);
        this.profileError.set(error?.response?.data?.message || 'Unable to load your profile.');
      })
      .finally(() => this.profileLoading.set(false));
  }

  onProfileImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      this.profileError.set('Choose a JPG, PNG, WEBP, or GIF image.');
      input.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.profileError.set('Profile images must be 5 MB or smaller.');
      input.value = '';
      return;
    }

    this.profileError.set('');
    this.profileMessage.set('');
    this.selectedProfileImage = file;
    const reader = new FileReader();
    reader.onload = () => this.profileImagePreview.set(String(reader.result));
    reader.readAsDataURL(file);
  }

  saveProfile(): void {
    if (this.profileSaving() || !this.adminProfile()) return;

    const formData = new FormData();
    formData.append('phone', this.profilePhone());
    if (this.selectedProfileImage) {
      formData.append('profileImage', this.selectedProfileImage);
    }

    this.profileSaving.set(true);
    this.profileError.set('');
    this.profileMessage.set('');
    this.apiService.PUT<AdminProfile>('/auth/me', formData)
      .then((response) => {
        this.adminProfile.set(response.data);
        this.profilePhone.set(response.data.phone ?? '');
        this.profileImagePreview.set('');
        this.selectedProfileImage = null;
        this.profileMessage.set('Profile updated successfully.');
      })
      .catch((error) => {
        console.error('Error updating admin profile:', error);
        this.profileError.set(error?.response?.data?.message || 'Unable to update your profile.');
      })
      .finally(() => this.profileSaving.set(false));
  }

  private fetchAdminData(section: AdminSection): void {
    if (section === 'profile') {
      this.fetchAdminProfile();
      return;
    }

    this.errorMessage.set('');

    if (section === 'approvals') {
      this.approvalsLoading.set(true);
      this.apiService.GET<any[]>('/admin/restaurants')
        .then((response) => {
          const restaurants = Array.isArray(response.data) ? response.data : [];
          this.applyRestaurantsData(restaurants);
        })
        .catch((error) => {
          console.error('Error fetching admin restaurants:', error);
          this.errorMessage.set(error?.response?.data?.message || 'Failed to fetch restaurants');
        })
        .finally(() => this.approvalsLoading.set(false));
      return;
    }

    if (section === 'restaurants') {
      this.restaurantsLoading.set(true);
      this.adminRestaurantsPage.set(1);
      this.adminRestaurantsHasMore.set(false);

      Promise.all([
        this.apiService.GET<any>(`/admin/restaurants?page=1&limit=${this.adminRestaurantsPageSize}`),
        this.apiService.GET<AdminOwner[]>('/admin/owners'),
      ])
        .then(([restaurantsResponse, ownersResponse]) => {
          const payload = restaurantsResponse.data;
          const container = payload?.data && !Array.isArray(payload.data) ? payload.data : payload;
          const list: AdminRestaurant[] = Array.isArray(payload)
            ? payload
            : Array.isArray(container?.restaurants)
              ? container.restaurants
              : Array.isArray(payload?.data)
                ? payload.data
                : [];
          const pagination = container?.pagination ?? payload?.pagination;

          this.adminRestaurants.set(list);
          this.adminRestaurantsPage.set(pagination?.currentPage ?? 1);
          this.adminRestaurantsHasMore.set(pagination?.hasNextPage ?? false);
          this.totalAdminRestaurants.set(pagination?.totalItems ?? list.length);
          this.restaurantsLoaded.set(true);
          this.owners.set(Array.isArray(ownersResponse.data) ? ownersResponse.data : []);
        })
        .catch((error) => {
          console.error('Error fetching admin restaurants:', error);
          this.errorMessage.set(error?.response?.data?.message || 'Failed to fetch restaurants');
        })
        .finally(() => this.restaurantsLoading.set(false));
      return;
    }

    if (section === 'analytics') {
      this.analyticsLoading.set(true);
      this.apiService.GET<any>('/admin/stats')
        .then((response) => {
          const statsData = response.data ?? {};
          this.stats.set({
            activeDiners: statsData.users?.totalUsers ?? 0,
            partners: statsData.users?.totalOwners ?? 0,
            venues: statsData.restaurants?.total ?? 0,
            bookings: statsData.bookings?.total ?? 0,
          });
          this.recentBookings.set(
            (statsData.latestBookings ?? []).map((booking: any) => ({
              refCode: booking._id,
              dinerName: booking.user?.name ?? 'Unknown diner',
              dinerEmail: booking.user?.email ?? '',
              restaurant: booking.restaurant?.name ?? '',
              details: `${this.formatDate(booking.date)} at ${booking.time} • ${booking.guests} ${booking.guests === 1 ? 'Guest' : 'Guests'}`,
              status: booking.status === 'cancelled' ? 'CANCELLED' : 'CONFIRMED',
            })),
          );
        })
        .catch((error) => {
          console.error('Error fetching admin analytics:', error);
          this.errorMessage.set(error?.response?.data?.message || 'Failed to fetch analytics');
        })
        .finally(() => this.analyticsLoading.set(false));
      return;
    }

    this.cuisinesLoading.set(true);
    this.apiService.GET<CuisineSummary[]>('/restaurants/cuisines/counts')
      .then((response) => {
        this.cuisines.set(Array.isArray(response.data) ? response.data : []);
        this.cuisinesLoaded.set(true);
      })
      .catch((error) => {
        console.error('Error fetching restaurant cuisines:', error);
        this.errorMessage.set(error?.response?.data?.message || 'Failed to fetch cuisines');
      })
      .finally(() => this.cuisinesLoading.set(false));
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
    const establishment = this.establishments().find((item) => item.id === id);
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
    this.errorMessage.set('');
    this.apiService.PUT<any>(`/admin/restaurants/${id}/approve`, { status })
      .then(() => {
        this.fetchAdminData(this.activeTab());
        this.refreshCuisineCountsSilently();
      })
      .catch((error) => {
        console.error('Error updating restaurant status:', error);
        this.errorMessage.set(error?.response?.data?.message || 'Failed to update restaurant status');
      })
      .finally(() => this.actionLoading.set(null));
  }

  openCreateRestaurant(): void {
    this.errorMessage.set('');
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
    this.errorMessage.set('');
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
    const owner = this.owners().find((item) => item._id === ownerId);
    this.restaurantForm.update((form) => ({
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
    newFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () =>
        this.galleryPreviews.update((previews) => [...previews, String(reader.result)]);
      reader.readAsDataURL(file);
    });
  }

  removeGalleryPreview(index: number): void {
    const preview = this.galleryPreviews()[index];
    if (preview && preview.startsWith('http')) {
      this.removedGalleryUrls.update((urls) => [...urls, preview]);
    } else {
      const previewIndex = this.galleryPreviews()
        .slice(0, index)
        .filter((item) => !item.startsWith('http')).length;
      this.selectedGallery = this.selectedGallery.filter(
        (_, fileIndex) => fileIndex !== previewIndex,
      );
    }
    this.galleryPreviews.update((previews) =>
      previews.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  saveRestaurant(): void {
    const form = this.restaurantForm();
    if (
      !form.name
      || !form.description
      || !form.cuisine
      || !form.location
      || !form.address
      || !form.chef
      || !form.ownerId
    ) {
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
    this.selectedGallery.forEach((file) => formData.append('galleryImages', file));

    this.actionLoading.set(this.selectedRestaurant()?._id ?? 'create');
    const existing = this.selectedRestaurant();
    const request = existing
      ? this.apiService.PUT<any>(`/admin/restaurants/${existing._id}`, formData)
      : this.apiService.POST<any>('/admin/restaurants', formData);

    request
      .then(() => {
        this.isRestaurantModalOpen.set(false);
        this.selectedRestaurant.set(null);
        this.fetchAdminData(this.activeTab());
        this.refreshCuisineCountsSilently();
      })
      .catch((error) => {
        this.errorMessage.set(error?.response?.data?.message || 'Failed to save restaurant');
      })
      .finally(() => this.actionLoading.set(null));
  }

  deleteRestaurant(restaurant: AdminRestaurant): void {
    if (
      !window.confirm(
        `Delete ${restaurant.name}? Related bookings and reviews will also be deleted.`,
      )
    ) {
      return;
    }
    this.actionLoading.set(restaurant._id);
    this.errorMessage.set('');
    this.apiService.DELETE<any>(`/admin/restaurants/${restaurant._id}`)
      .then(() => {
        if (this.selectedRestaurant()?._id === restaurant._id) {
          this.isRestaurantDetailsOpen.set(false);
        }
        this.fetchAdminData(this.activeTab());
        this.refreshCuisineCountsSilently();
      })
      .catch((error) => {
        this.errorMessage.set(error?.response?.data?.message || 'Failed to delete restaurant');
      })
      .finally(() => this.actionLoading.set(null));
  }

  async onSignOut(): Promise<void> {
    try {
      await this.apiService.POST('/auth/logout', {});
      localStorage.removeItem('accessToken');
      localStorage.removeItem('userRole');
      const clientPortal = environment.portalOrigins.client;
      if (clientPortal) window.location.assign(`${clientPortal}/?signedOut=1`);
    } catch (error: any) {
      console.error('Failed to sign out:', error);
      this.errorMessage.set(
        error?.response?.data?.message || 'Unable to sign out. Please try again.',
      );
    }
  }
}
