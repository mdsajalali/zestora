import {
  Component,
  DestroyRef,
  HostListener,
  signal,
  computed,
  inject,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import {
  LucideAngularModule,
  Calendar,
  Settings,
  Star,
  LogOut,
  User,
  Menu,
  X,
  Store,
} from 'lucide-angular';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { ApiService } from '../../../../../shared/services/api-service';
import { ToastService } from '../../../../../shared/services/toast.service';
import { environment } from '../../../../../../environments/environment';

export interface Reservation {
  id: string;
  refCode: string;
  dinerName: string;
  dinerEmail: string;
  dinerPhone: string;
  partySize: string;
  time: string;
  date: string;
  occasion: string;
  specialRequests: string;
  status: 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
}

export interface OwnerReview {
  id: string;
  reviewerName: string;
  rating: number;
  comment: string;
  date: string;
}

interface GalleryItem {
  preview: string;
  file?: File;
  existingUrl?: string;
}

export interface OwnerAccount {
  name: string;
  email: string;
  phone?: string;
  profileImage?: string;
}

type OwnerTab = 'bookings' | 'profile' | 'restaurant-profile' | 'reviews';

@Component({
  selector: 'app-owner',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, RouterOutlet],
  templateUrl: './owner.html',
  styleUrl: './owner.css',
})
export class Owner implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly clientPortalUrl = environment.portalOrigins.client;

  readonly Calendar = Calendar;
  readonly Settings = Settings;
  readonly Star = Star;
  readonly LogOut = LogOut;
  readonly User = User;
  readonly Menu = Menu;
  readonly X = X;
  readonly Store = Store;

  activeTab = signal<OwnerTab>('bookings');
  mobileSidebarOpen = signal(false);
  loading = signal<boolean>(true);
  ownerAccount = signal<OwnerAccount | null>(null);
  ownerRestaurant = signal<any>(null);
  selectedImage: File | null = null;
  removeCoverImage = signal<boolean>(false);
  selectedGalleryImages: File[] = [];
  galleryPreviews = signal<string[]>([]);
  galleryItems = signal<GalleryItem[]>([]);
  removedGalleryUrls = signal<string[]>([]);
  openingStart = signal<string>('09:00');
  openingEnd = signal<string>('21:00');
  tagInput = signal<string>('');
  customSlotInput = signal<string>('');
  saving = signal<boolean>(false);
  saveMessage = signal<string>('');
  saveError = signal<string>('');
  loadingBookings = signal<boolean>(false);
  updatingBookingId = signal<string | null>(null);
  bookingsError = signal<string>('');
  bookingsLoaded = signal(false);
  reviews = signal<OwnerReview[]>([]);
  loadingReviews = signal<boolean>(false);
  reviewsError = signal<string>('');
  reviewsLoaded = signal(false);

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
    openingHours: 'Available for reservations',
    phone: '',
  });

  timeSlots = signal<string[]>([
    '12:00', '13:00', '14:00', '17:00', '17:30',
    '18:00', '18:30', '19:00', '19:30', '20:00',
    '20:30', '21:00', '21:30',
  ]);

  selectedSlots = signal<string[]>([]);

  reservations = signal<Reservation[]>([]);

  readonly bookingsPageSize = 8;
  bookingsPage = signal<number>(1);
  bookingsTotalPages = signal<number>(1);
  bookingsTotal = signal<number>(0);
  bookingsSidebarTotal = signal<number>(0);
  confirmedBookingsCount = signal<number>(0);
  bookingsSummary = signal({
    todayCount: 0,
    confirmedCount: 0,
    completedCount: 0,
    averageRating: 0,
    totalReviews: 0,
  });
  bookingsSearch = signal<string>('');
  bookingsStatusFilter = signal<'all' | 'confirmed' | 'completed' | 'cancelled'>('all');
  bookingsDateFilter = signal<'all' | 'today' | 'upcoming' | 'past'>('all');

  readonly reviewsPageSize = 6;
  reviewsPage = signal<number>(1);
  reviewsTotalPages = signal<number>(1);
  reviewsTotal = signal<number>(0);
  reviewsSidebarTotal = signal<number>(0);
  reviewsSearch = signal<string>('');
  reviewsRatingFilter = signal<number | 'all'>('all');

  private readonly bookingsSearch$ = new Subject<string>();
  private readonly reviewsSearch$ = new Subject<string>();

  bookingsCount = computed(() =>
    this.bookingsLoaded()
      ? this.bookingsSidebarTotal()
      : this.reservations().length,
  );

  reviewsSidebarCount = computed(() =>
    this.reviewsLoaded()
      ? this.reviewsSidebarTotal()
      : this.reviews().length,
  );

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.mobileSidebarOpen()) {
      this.mobileSidebarOpen.set(false);
    }
  }

  toggleMobileSidebar(): void {
    this.mobileSidebarOpen.update((open) => !open);
  }

  closeMobileSidebar(): void {
    this.mobileSidebarOpen.set(false);
  }

  ngOnInit(): void {
    this.bookingsSearch$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.bookingsSearch.set(value);
        if (this.ownerRestaurant()?.status === 'approved') {
          this.fetchOwnerBookings(1, true);
        }
      });

    this.reviewsSearch$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.reviewsSearch.set(value);
        if (this.ownerRestaurant()?.status === 'approved') {
          this.fetchOwnerReviews(1, true);
        }
      });

    this.syncActiveTabFromUrl(this.router.url);

    this.router.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        if (event instanceof NavigationEnd) {
          this.syncActiveTabFromUrl(event.urlAfterRedirects);
          this.mobileSidebarOpen.set(false);
        }
      });

    if (this.activeTab() !== 'profile') {
      this.fetchOwnerAccount();
    }
    this.fetchOwnerData();
  }

  private syncActiveTabFromUrl(url: string): void {
    const currentSection = url.split(/[?#]/, 1)[0].split('/').pop();
    if (
      currentSection === 'bookings'
      || currentSection === 'reviews'
      || currentSection === 'profile'
      || currentSection === 'restaurant-profile'
    ) {
      this.activeTab.set(currentSection);
    }
  }

  private fetchOwnerAccount(): void {
    this.apiService.GET<OwnerAccount>('/auth/me')
      .then((response) => this.ownerAccount.set(response.data))
      .catch((error) => console.error('Error fetching owner account:', error));
  }

  profileInitial(): string {
    return this.ownerAccount()?.name?.trim().charAt(0).toUpperCase() || 'O';
  }

  goToProfile(): void {
    this.switchTab('profile');
  }

  private fetchOwnerData(): void {
    this.loading.set(true);
    this.reservations.set([]);
    this.bookingsError.set('');
    this.loadingBookings.set(false);
    this.apiService.GET<any>('/owner/restaurant')
      .then((response) => {
        const restaurant = response.data;
        this.ownerRestaurant.set(restaurant);
        if (!restaurant) {
          this.bookingsLoaded.set(false);
          this.reviewsLoaded.set(false);
          if (this.activeTab() !== 'profile') this.switchTab('restaurant-profile');
          return;
        }
        if (
          restaurant.status !== 'approved'
          && restaurant.status !== 'pending'
          && this.activeTab() !== 'profile'
        ) {
          this.switchTab('restaurant-profile');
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
          coverImage: restaurant.image || '',
          openingHours: restaurant.openingHours ?? 'Available for reservations',
          phone: restaurant.phone ?? '',
        });
        const savedSlots = Array.isArray(restaurant.availableSlots)
          ? restaurant.availableSlots.map((slot: string) => String(slot).trim()).filter(Boolean)
          : [];
        if (savedSlots.length) {
          this.timeSlots.set([...new Set([...this.timeSlots(), ...savedSlots])].sort());
        }
        this.selectedSlots.set(savedSlots);
        const existingGallery = Array.isArray(restaurant.galleryImages)
          ? restaurant.galleryImages
          : [];
        this.galleryItems.set(
          existingGallery.map((url: string) => ({
            preview: url,
            existingUrl: url,
          })),
        );
        this.galleryPreviews.set(existingGallery);
        this.selectedGalleryImages = [];
        this.removedGalleryUrls.set([]);
        this.setOpeningHours(restaurant.openingHours);

        if (restaurant.status === 'approved') {
          this.fetchOwnerBookings();
          this.fetchOwnerReviews();
        } else {
          this.bookingsLoaded.set(false);
          this.reviewsLoaded.set(false);
        }
      })
      .catch((error) => {
        console.error('Error fetching owner restaurant:', error);
        this.saveError.set(error?.response?.data?.message || 'Failed to load owner data');
        this.loadingBookings.set(false);
      })
      .finally(() => this.loading.set(false));
  }

  fetchOwnerBookings(page = this.bookingsPage(), force = false): void {
    if (this.ownerRestaurant()?.status !== 'approved') return;
    if (this.loadingBookings() && !force) return;

    const search = this.bookingsSearch().trim();
    const status = this.bookingsStatusFilter();
    const dateFilter = this.bookingsDateFilter();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(this.bookingsPageSize),
    });
    if (search) params.set('search', search);
    if (status !== 'all') params.set('status', status);
    if (dateFilter !== 'all') params.set('dateFilter', dateFilter);

    this.loadingBookings.set(true);
    this.bookingsError.set('');
    this.apiService
      .GET<any>(`/owner/bookings?${params.toString()}`)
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

        const mapped: Reservation[] = list.map((booking: any) => ({
          id: booking._id,
          refCode: booking.bookingId || booking._id,
          dinerName: booking.guestName || booking.user?.name || 'Guest',
          dinerEmail: booking.guestEmail || booking.user?.email || '',
          dinerPhone: booking.guestPhone || booking.user?.phone || '',
          partySize: `${booking.guests} ${booking.guests === 1 ? 'Guest' : 'Guests'}`,
          time: this.formatTimeRange(booking.time),
          date: this.formatDate(booking.date),
          occasion: booking.occasion || '',
          specialRequests: booking.specialRequests || '',
          status:
            booking.status === 'cancelled'
              ? 'CANCELLED'
              : booking.status === 'completed'
                ? 'COMPLETED'
                : 'CONFIRMED',
        }));

        const total = pagination?.totalItems ?? mapped.length;
        this.reservations.set(mapped);
        this.bookingsPage.set(pagination?.currentPage ?? page);
        this.bookingsTotalPages.set(pagination?.totalPages ?? 1);
        this.bookingsTotal.set(total);
        if (container?.summary) {
          this.bookingsSummary.set({
            todayCount: Number(container.summary.todayCount ?? 0),
            confirmedCount: Number(container.summary.confirmedCount ?? 0),
            completedCount: Number(container.summary.completedCount ?? 0),
            averageRating: Number(container.summary.averageRating ?? 0),
            totalReviews: Number(container.summary.totalReviews ?? 0),
          });
        }
        if (!search && status === 'all' && dateFilter === 'all') {
          this.bookingsSidebarTotal.set(total);
        }
        this.bookingsLoaded.set(true);
      })
      .catch((error) => {
        console.error('Error fetching owner bookings:', error);
        this.bookingsError.set(
          error?.response?.data?.message || 'Could not load reservations. Please try again.',
        );
      })
      .finally(() => this.loadingBookings.set(false));
  }

  onBookingsSearchChange(value: string): void {
    this.bookingsSearch.set(value);
    this.bookingsSearch$.next(value);
  }

  setBookingsStatusFilter(status: 'all' | 'confirmed' | 'completed' | 'cancelled'): void {
    this.bookingsStatusFilter.set(status);
    this.fetchOwnerBookings(1, true);
  }

  setBookingsDateFilter(dateFilter: 'all' | 'today' | 'upcoming' | 'past'): void {
    this.bookingsDateFilter.set(dateFilter);
    this.fetchOwnerBookings(1, true);
  }

  clearBookingsFilters(): void {
    this.bookingsSearch.set('');
    this.bookingsSearch$.next('');
    this.bookingsStatusFilter.set('all');
    this.bookingsDateFilter.set('all');
    this.fetchOwnerBookings(1, true);
  }

  onBookingsPageChange(page: number): void {
    this.fetchOwnerBookings(page, true);
  }

  fetchOwnerReviews(page = this.reviewsPage(), force = false): void {
    if (this.ownerRestaurant()?.status !== 'approved') return;
    if (this.loadingReviews() && !force) return;

    const search = this.reviewsSearch().trim();
    const rating = this.reviewsRatingFilter();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(this.reviewsPageSize),
    });
    if (search) params.set('search', search);
    if (rating !== 'all') params.set('rating', String(rating));

    this.loadingReviews.set(true);
    this.reviewsError.set('');
    this.apiService
      .GET<any>(`/owner/reviews?${params.toString()}`)
      .then((response) => {
        const payload = response.data;
        const container = payload?.data && !Array.isArray(payload.data) ? payload.data : payload;
        const list: any[] = Array.isArray(payload)
          ? payload
          : Array.isArray(container?.reviews)
            ? container.reviews
            : Array.isArray(payload?.data)
              ? payload.data
              : [];
        const pagination = container?.pagination ?? payload?.pagination;

        const total = pagination?.totalItems ?? pagination?.total ?? list.length;
        this.reviews.set(
          list.map((review) => ({
            id: review._id,
            reviewerName: review.user?.name ?? 'Guest',
            rating: Number(review.rating),
            comment: review.comment,
            date: this.formatDate(review.createdAt),
          })),
        );
        this.reviewsPage.set(pagination?.currentPage ?? pagination?.page ?? page);
        this.reviewsTotalPages.set(pagination?.totalPages ?? 1);
        this.reviewsTotal.set(total);
        if (!search && rating === 'all') {
          this.reviewsSidebarTotal.set(total);
        }
        this.reviewsLoaded.set(true);
      })
      .catch((error) => {
        console.error('Error fetching owner reviews:', error);
        this.reviewsError.set(
          error?.response?.data?.message || 'Unable to load guest reviews right now.',
        );
      })
      .finally(() => this.loadingReviews.set(false));
  }

  onReviewsSearchChange(value: string): void {
    this.reviewsSearch.set(value);
    this.reviewsSearch$.next(value);
  }

  setReviewsRatingFilter(rating: number | 'all'): void {
    this.reviewsRatingFilter.set(rating);
    this.fetchOwnerReviews(1, true);
  }

  clearReviewsFilters(): void {
    this.reviewsSearch.set('');
    this.reviewsSearch$.next('');
    this.reviewsRatingFilter.set('all');
    this.fetchOwnerReviews(1, true);
  }

  onReviewsPageChange(page: number): void {
    this.fetchOwnerReviews(page, true);
  }

  private formatTimeRange(value: string): string {
    if (!value) return '';
    const trimmed = value.trim();
    const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
    if (!match) return trimmed;
    const startHour = Number(match[1]);
    const minutes = match[2];
    if (Number.isNaN(startHour) || startHour < 0 || startHour > 23) return trimmed;
    const endHour = (startHour + 1) % 24;
    const startStr = `${String(startHour).padStart(2, '0')}:${minutes}`;
    const endStr = `${String(endHour).padStart(2, '0')}:${minutes}`;
    return `${startStr} to ${endStr}`;
  }

  private formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
  }

  private setOpeningHours(value: string): void {
    const match = String(value ?? '').match(
      /(\d{1,2}:\d{2})\s*(AM|PM)?\s*[-–]\s*(\d{1,2}:\d{2})\s*(AM|PM)?/i,
    );
    if (!match) return;
    const to24Hour = (time: string, period?: string): string => {
      let [hours, minutes] = time.split(':').map(Number);
      if (period) {
        const normalized = period.toUpperCase();
        if (normalized === 'PM' && hours !== 12) hours += 12;
        if (normalized === 'AM' && hours === 12) hours = 0;
      }
      return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    };
    this.openingStart.set(to24Hour(match[1], match[2]));
    this.openingEnd.set(to24Hour(match[3], match[4]));
  }

  switchTab(tab: OwnerTab): void {
    this.activeTab.set(tab);
    this.mobileSidebarOpen.set(false);
    void this.router.navigate([tab], { relativeTo: this.route });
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
      const message = error?.response?.data?.message || 'Unable to sign out. Please try again.';
      this.saveError.set(message);
      this.toast.error(message, 'Sign out failed');
    }
  }

  isActiveTab(tab: OwnerTab): boolean {
    return this.router.url.split(/[?#]/, 1)[0].endsWith(`/${tab}`);
  }

  toggleSlot(slot: string): void {
    const current = this.selectedSlots();
    if (current.includes(slot)) {
      this.selectedSlots.set(current.filter((s) => s !== slot));
    } else {
      this.selectedSlots.set([...current, slot]);
    }
  }

  getTags(): string[] {
    return this.restaurantInfo().tags
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag, index, tags) => !!tag && tags.indexOf(tag) === index);
  }

  addTag(): void {
    const tag = this.tagInput().trim();
    if (!tag) return;
    const tags = this.getTags();
    if (!tags.some((existing) => existing.toLowerCase() === tag.toLowerCase())) {
      this.restaurantInfo.update((info) => ({
        ...info,
        tags: [...tags, tag].join(', '),
      }));
    }
    this.tagInput.set('');
  }

  removeTag(tagToRemove: string): void {
    this.restaurantInfo.update((info) => ({
      ...info,
      tags: this.getTags().filter((tag) => tag !== tagToRemove).join(', '),
    }));
  }

  addCustomSlot(): void {
    const slot = this.customSlotInput().trim();
    if (!slot) return;
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(slot)) {
      const message = 'Enter a valid 24-hour slot, for example 22:30.';
      this.saveError.set(message);
      this.toast.warning(message, 'Check this');
      return;
    }
    if (!this.timeSlots().includes(slot)) {
      this.timeSlots.set([...this.timeSlots(), slot].sort());
    }
    this.selectedSlots.set([...new Set([...this.selectedSlots(), slot])].sort());
    this.customSlotInput.set('');
    this.saveError.set('');
  }

  removeCustomSlot(slot: string): void {
    this.timeSlots.set(this.timeSlots().filter((item) => item !== slot));
    this.selectedSlots.set(this.selectedSlots().filter((item) => item !== slot));
  }

  updateReservationStatus(id: string, status: 'COMPLETED' | 'CANCELLED'): void {
    if (this.updatingBookingId()) return;
    const apiStatus = status.toLowerCase();
    this.updatingBookingId.set(id);
    this.bookingsError.set('');
    this.apiService.PUT<any>(`/owner/bookings/${id}/status`, { status: apiStatus })
      .then(() => {
        if (this.bookingsStatusFilter() !== 'all') {
          this.fetchOwnerBookings(this.bookingsPage(), true);
        } else {
          this.reservations.update((list) =>
            list.map((res) => (res.id === id ? { ...res, status } : res)),
          );
        }
        this.confirmedBookingsCount.update((count) => Math.max(0, count - 1));
        this.bookingsSummary.update((summary) => ({
          ...summary,
          confirmedCount: Math.max(0, summary.confirmedCount - 1),
          completedCount:
            status === 'COMPLETED' ? summary.completedCount + 1 : summary.completedCount,
        }));
        this.toast.success(
          status === 'COMPLETED'
            ? 'Reservation marked as completed.'
            : 'Reservation has been cancelled.',
          status === 'COMPLETED' ? 'Booking completed' : 'Booking cancelled',
        );
      })
      .catch((error) => {
        console.error('Error updating booking status:', error);
        const message =
          error?.response?.data?.message || 'Failed to update reservation status. Please try again.';
        this.bookingsError.set(message);
        this.toast.error(message, 'Update failed');
      })
      .finally(() => this.updatingBookingId.set(null));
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
    const openingHours = this.openingStart() && this.openingEnd()
      ? `${this.openingStart()} - ${this.openingEnd()}`
      : info.openingHours;
    formData.append('openingHours', openingHours);
    formData.append('phone', info.phone);
    if (this.removeCoverImage()) formData.append('removeCover', 'true');
    if (this.removedGalleryUrls().length) {
      formData.append('removeGallery', JSON.stringify(this.removedGalleryUrls()));
    }
    if (this.selectedImage) formData.append('image', this.selectedImage);
    for (const galleryImage of this.selectedGalleryImages) {
      formData.append('galleryImages', galleryImage);
    }

    this.saving.set(true);
    this.saveMessage.set('');
    this.saveError.set('');

    const request = this.ownerRestaurant()
      ? this.apiService.PUT<any>('/owner/restaurant', formData)
      : this.apiService.POST<any>('/owner/restaurant', formData);

    request
      .then((response) => {
        this.ownerRestaurant.set(response.data);
        const message =
          this.ownerRestaurant().status === 'pending'
            ? 'Registration submitted for approval.'
            : 'Your restaurant changes have been saved.';
        this.saveMessage.set(message);
        this.toast.success(message, 'Saved successfully');
        this.fetchOwnerData();
      })
      .catch((error) => {
        console.error('Error saving owner restaurant:', error);
        const message = error?.response?.data?.message || 'Failed to save restaurant profile';
        this.saveError.set(message);
        this.toast.error(message, 'Save failed');
      })
      .finally(() => this.saving.set(false));
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.selectedImage = file;
    this.removeCoverImage.set(false);
    const reader = new FileReader();
    reader.onload = () => {
      this.restaurantInfo.update((info) => ({
        ...info,
        coverImage: String(reader.result),
      }));
    };
    reader.readAsDataURL(file);
  }

  removeCover(): void {
    this.selectedImage = null;
    this.removeCoverImage.set(true);
    this.restaurantInfo.update((info) => ({
      ...info,
      coverImage: '',
    }));
  }

  onGalleryImagesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    const available = 8 - this.galleryItems().length;
    const newFiles = files.slice(0, Math.max(0, available));
    this.selectedGalleryImages = [...this.selectedGalleryImages, ...newFiles].slice(0, 8);
    for (const file of files) {
      const reader = new FileReader();
      reader.onload = () => {
        if (!newFiles.includes(file)) return;
        const preview = String(reader.result);
        this.galleryItems.update((items) => [...items, { preview, file }]);
        this.galleryPreviews.set(this.galleryItems().map((item) => item.preview));
      };
      reader.readAsDataURL(file);
    }
  }

  removeGalleryItem(index: number): void {
    const item = this.galleryItems()[index];
    if (!item) return;
    if (item.existingUrl) {
      this.removedGalleryUrls.update((urls) => [...urls, item.existingUrl as string]);
    } else if (item.file) {
      this.selectedGalleryImages = this.selectedGalleryImages.filter((file) => file !== item.file);
    }
    this.galleryItems.update((items) => items.filter((_, itemIndex) => itemIndex !== index));
    this.galleryPreviews.set(this.galleryItems().map((current) => current.preview));
  }
}
