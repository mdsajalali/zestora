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
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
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
  Mail,
  Send,
  Search,
  Clock,
} from 'lucide-angular';
import { ApiService } from '../../../../../shared/services/api-service';
import { ToastService } from '../../../../../shared/services/toast.service';
import { Pagination } from '../../../../../shared/components/pagination/pagination';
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
  status: 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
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

export interface NewsletterSubscriber {
  _id: string;
  email: string;
  status: 'active' | 'unsubscribed';
  subscribedAt: string;
  createdAt?: string;
}

export interface NewsletterCampaign {
  _id: string;
  subject: string;
  message: string;
  target: 'all' | 'selected';
  recipients: string[];
  failedRecipients: string[];
  sentCount: number;
  failedCount: number;
  totalRecipients: number;
  sentBy?: { _id: string; name: string; email: string };
  sentAt: string;
}

type AdminSection = 'approvals' | 'restaurants' | 'analytics' | 'cuisines' | 'newsletter' | 'profile';

const isAdminSection = (value: string | null): value is AdminSection =>
  value === 'approvals'
  || value === 'restaurants'
  || value === 'analytics'
  || value === 'cuisines'
  || value === 'newsletter'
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
  imports: [CommonModule, FormsModule, LucideAngularModule, Pagination],
  templateUrl: './admin.html',
  styleUrl: './admin.css',
})
export class Admin implements OnInit, OnDestroy {
  private readonly apiService = inject(ApiService);
  private readonly toast = inject(ToastService);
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
  readonly Mail = Mail;
  readonly Send = Send;
  readonly Search = Search;
  readonly Clock = Clock;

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
  newsletterLoaded = signal(false);
  newsletterLoading = signal(true);
  newsletterSubscribers = signal<NewsletterSubscriber[]>([]);
  newsletterPage = signal(1);
  newsletterTotalPages = signal(1);
  newsletterTotalItems = signal(0);
  readonly newsletterPageSize = 10;
  newsletterSearch = signal('');
  selectedSubscriberIds = signal<string[]>([]);
  newsletterSendTarget = signal<'all' | 'selected'>('all');
  newsletterSubject = signal('');
  newsletterMessage = signal('');
  newsletterSending = signal(false);
  newsletterFeedback = signal('');
  newsletterError = signal('');
  newsletterCampaigns = signal<NewsletterCampaign[]>([]);
  campaignsLoading = signal(true);
  campaignsPage = signal(1);
  campaignsTotalPages = signal(1);
  campaignsTotalItems = signal(0);
  readonly campaignsPageSize = 5;
  lastSentAt = signal<string | null>(null);
  selectedCampaign = signal<NewsletterCampaign | null>(null);
  newsletterSubTab = signal<'compose' | 'history'>('compose');
  private sidebarPreloaded = false;

  readonly selectedSubscriberCount = computed(() => this.selectedSubscriberIds().length);
  readonly allVisibleSubscribersSelected = computed(() => {
    const visible = this.newsletterSubscribers();
    if (visible.length === 0) return false;
    const selected = new Set(this.selectedSubscriberIds());
    return visible.every((item) => selected.has(item._id));
  });

  pendingRequests = signal<PendingRequest[]>([]);
  establishments = signal<RegisteredEstablishment[]>([]);
  establishmentSearchInput = signal('');
  establishmentSearch = signal('');
  establishmentStatusFilter = signal<'ALL' | 'APPROVED' | 'SUSPENDED'>('ALL');
  establishmentsPage = signal(1);
  readonly establishmentsPageSize = 10;

  private readonly establishmentSearch$ = new Subject<string>();
  private readonly newsletterSearch$ = new Subject<string>();
  private readonly bookingsSearch$ = new Subject<string>();
  private readonly adminRestaurantsSearch$ = new Subject<string>();

  adminRestaurantsSearch = signal('');
  adminRestaurantsStatusFilter = signal<'all' | 'approved' | 'pending' | 'rejected'>('all');
  filteredAdminRestaurantsTotal = signal(0);

  bookingsLoading = signal(true);
  bookingsPage = signal(1);
  bookingsTotalPages = signal(1);
  bookingsTotalItems = signal(0);
  readonly bookingsPageSize = 10;
  bookingsSearch = signal('');
  bookingsStatusFilter = signal<'all' | 'confirmed' | 'completed' | 'cancelled'>('all');

  readonly filteredEstablishments = computed(() => {
    const query = this.establishmentSearch().trim().toLowerCase();
    const status = this.establishmentStatusFilter();
    return this.establishments().filter((est) => {
      if (status !== 'ALL' && est.status !== status) return false;
      if (!query) return true;
      return (
        est.establishment.toLowerCase().includes(query)
        || est.cuisineCity.toLowerCase().includes(query)
        || est.ownerAccount.toLowerCase().includes(query)
      );
    });
  });

  readonly establishmentsTotalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredEstablishments().length / this.establishmentsPageSize)),
  );

  readonly paginatedEstablishments = computed(() => {
    const list = this.filteredEstablishments();
    const totalPages = this.establishmentsTotalPages();
    const safePage = Math.min(this.establishmentsPage(), totalPages);
    const start = (safePage - 1) * this.establishmentsPageSize;
    return list.slice(start, start + this.establishmentsPageSize);
  });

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
    featured: false,
    exclusive: false,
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
    if (this.selectedCampaign()) {
      this.selectedCampaign.set(null);
    } else if (this.isRestaurantModalOpen()) {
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
    this.establishmentSearch$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.establishmentSearch.set(value);
        this.establishmentsPage.set(1);
      });

    this.newsletterSearch$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.newsletterSearch.set(value);
        if (this.activeTab() === 'newsletter') {
          this.fetchNewsletterSubscribers(1);
        }
      });

    this.bookingsSearch$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.bookingsSearch.set(value);
        if (this.activeTab() === 'analytics') {
          this.fetchAdminBookings(1);
        }
      });

    this.adminRestaurantsSearch$
      .pipe(debounceTime(350), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        this.adminRestaurantsSearch.set(value);
        if (this.activeTab() === 'restaurants') {
          this.fetchAdminRestaurantsList(1, false);
        }
      });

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

    if (initialSection !== 'newsletter' && !this.newsletterLoaded()) {
      this.apiService.GET<any>('/admin/newsletter?page=1&limit=1')
        .then((response) => {
          const total = response.data?.data?.pagination?.totalItems ?? 0;
          this.newsletterTotalItems.set(total);
          this.newsletterLoaded.set(true);
        })
        .catch(() => {
          // Newsletter tab handles full error display.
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
    this.fetchAdminRestaurantsList(this.adminRestaurantsPage() + 1, true);
  }

  private fetchAdminRestaurantsList(page = 1, append = false): void {
    if (append) {
      this.restaurantsLoadingMore.set(true);
    } else {
      this.restaurantsLoading.set(true);
      this.adminRestaurantsPage.set(1);
      this.adminRestaurantsHasMore.set(false);
    }

    const params = new URLSearchParams({
      page: String(page),
      limit: String(this.adminRestaurantsPageSize),
    });
    const search = this.adminRestaurantsSearch().trim();
    const status = this.adminRestaurantsStatusFilter();
    if (search) params.set('search', search);
    if (status !== 'all') params.set('status', status);

    this.apiService
      .GET<any>(`/admin/restaurants?${params.toString()}`)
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

        if (append) {
          this.adminRestaurants.update((existing) => {
            const seen = new Set(existing.map((r) => r._id));
            return [...existing, ...list.filter((r) => !seen.has(r._id))];
          });
        } else {
          this.adminRestaurants.set(list);
        }

        this.adminRestaurantsPage.set(pagination?.currentPage ?? pagination?.page ?? page);
        this.adminRestaurantsHasMore.set(pagination?.hasNextPage ?? pagination?.hasMore ?? false);
        const total = pagination?.totalItems ?? pagination?.total ?? list.length;
        this.filteredAdminRestaurantsTotal.set(total);
        if (!search && status === 'all') {
          this.totalAdminRestaurants.set(total);
        }
        this.restaurantsLoaded.set(true);
      })
      .catch((error) => {
        console.error('Error fetching admin restaurants:', error);
        this.errorMessage.set(error?.response?.data?.message || 'Failed to fetch restaurants');
      })
      .finally(() => {
        if (append) {
          this.restaurantsLoadingMore.set(false);
        } else {
          this.restaurantsLoading.set(false);
        }
      });
  }

  onAdminRestaurantsSearchChange(value: string): void {
    this.adminRestaurantsSearch.set(value);
    this.adminRestaurantsSearch$.next(value);
  }

  setAdminRestaurantsStatusFilter(status: 'all' | 'approved' | 'pending' | 'rejected'): void {
    this.adminRestaurantsStatusFilter.set(status);
    this.fetchAdminRestaurantsList(1, false);
  }

  clearAdminRestaurantsFilters(): void {
    this.adminRestaurantsSearch.set('');
    this.adminRestaurantsSearch$.next('');
    this.adminRestaurantsStatusFilter.set('all');
    this.fetchAdminRestaurantsList(1, false);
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

  private refreshPendingCountSilently(): void {
    this.apiService.GET<any>('/admin/restaurants?status=pending&page=1&limit=1')
      .then((response) => {
        const total = response.data?.data?.pagination?.totalItems;
        if (typeof total === 'number') {
          this.pendingTotalCount.set(total);
        }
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
        this.toast.success('Your changes have been saved.', 'Saved successfully');
      })
      .catch((error) => {
        console.error('Error updating admin profile:', error);
        const message = error?.response?.data?.message || 'Unable to update your profile.';
        this.profileError.set(message);
        this.toast.error(message, 'Update failed');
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
      this.fetchAdminRestaurantsList(1, false);
      if (this.owners().length === 0) {
        this.apiService.GET<AdminOwner[]>('/admin/owners')
          .then((ownersResponse) => {
            this.owners.set(Array.isArray(ownersResponse.data) ? ownersResponse.data : []);
          })
          .catch(() => {
            // Owners can be re-fetched when opening modal.
          });
      }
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
        })
        .catch((error) => {
          console.error('Error fetching admin analytics:', error);
          this.errorMessage.set(error?.response?.data?.message || 'Failed to fetch analytics');
        })
        .finally(() => this.analyticsLoading.set(false));

      this.fetchAdminBookings(1);
      return;
    }

    if (section === 'newsletter') {
      this.fetchNewsletterSubscribers(this.newsletterPage());
      this.fetchNewsletterCampaigns(1);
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

  onEstablishmentSearchChange(value: string): void {
    this.establishmentSearchInput.set(value);
    if (!value.trim()) {
      this.establishmentSearch.set('');
      this.establishmentsPage.set(1);
    }
    this.establishmentSearch$.next(value);
  }

  setEstablishmentStatusFilter(status: 'ALL' | 'APPROVED' | 'SUSPENDED'): void {
    this.establishmentStatusFilter.set(status);
    this.establishmentsPage.set(1);
  }

  clearEstablishmentFilters(): void {
    this.establishmentSearchInput.set('');
    this.establishmentSearch.set('');
    this.establishmentSearch$.next('');
    this.establishmentStatusFilter.set('ALL');
    this.establishmentsPage.set(1);
  }

  onEstablishmentsPageChange(page: number): void {
    this.establishmentsPage.set(page);
  }

  fetchAdminBookings(page = 1): void {
    this.bookingsLoading.set(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: String(this.bookingsPageSize),
    });
    const search = this.bookingsSearch().trim();
    const status = this.bookingsStatusFilter();
    if (search) params.set('search', search);
    if (status !== 'all') params.set('status', status);

    this.apiService
      .GET<any>(`/admin/bookings?${params.toString()}`)
      .then((response) => {
        const container = response.data?.data ?? response.data;
        const list = Array.isArray(container?.bookings) ? container.bookings : [];
        const pagination = container?.pagination;

        this.recentBookings.set(
          list.map((booking: any) => ({
            refCode: booking.bookingId || booking._id,
            dinerName: booking.guestName || booking.user?.name || 'Unknown diner',
            dinerEmail: booking.guestEmail || booking.user?.email || '',
            restaurant: booking.restaurant?.name ?? '',
            details: `${this.formatDate(booking.date)} at ${booking.time} • ${booking.guests} ${booking.guests === 1 ? 'Guest' : 'Guests'}`,
            status:
              booking.status === 'cancelled'
                ? 'CANCELLED'
                : booking.status === 'completed'
                  ? 'COMPLETED'
                  : 'CONFIRMED',
          })),
        );
        this.bookingsPage.set(pagination?.currentPage ?? page);
        this.bookingsTotalPages.set(pagination?.totalPages ?? 1);
        this.bookingsTotalItems.set(pagination?.totalItems ?? list.length);
      })
      .catch((error) => {
        console.error('Error fetching admin bookings:', error);
        this.errorMessage.set(error?.response?.data?.message || 'Failed to fetch bookings');
      })
      .finally(() => this.bookingsLoading.set(false));
  }

  onBookingsSearchChange(value: string): void {
    this.bookingsSearch.set(value);
    this.bookingsSearch$.next(value);
  }

  setBookingsStatusFilter(status: 'all' | 'confirmed' | 'completed' | 'cancelled'): void {
    this.bookingsStatusFilter.set(status);
    this.fetchAdminBookings(1);
  }

  clearBookingsFilters(): void {
    this.bookingsSearch.set('');
    this.bookingsSearch$.next('');
    this.bookingsStatusFilter.set('all');
    this.fetchAdminBookings(1);
  }

  onBookingsPageChange(page: number): void {
    this.fetchAdminBookings(page);
  }

  private updateRestaurantStatus(
    id: string,
    status: 'approved' | 'rejected',
  ): void {
    this.actionLoading.set(id);
    this.errorMessage.set('');
    this.apiService.PUT<any>(`/admin/restaurants/${id}/approve`, { status })
      .then(() => {
        this.toast.success(
          status === 'approved'
            ? 'The restaurant is now approved and live.'
            : 'The restaurant status has been set to suspended.',
          status === 'approved' ? 'Restaurant approved' : 'Restaurant suspended',
        );
        this.fetchAdminData(this.activeTab());
        this.refreshCuisineCountsSilently();
      })
      .catch((error) => {
        console.error('Error updating restaurant status:', error);
        const message = error?.response?.data?.message || 'Failed to update restaurant status';
        this.errorMessage.set(message);
        this.toast.error(message, 'Update failed');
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
      status: 'approved',
      featured: false,
      exclusive: false,
      ownerId: '',
      ownerName: '',
      ownerEmail: '',
      ownerPhone: '',
    });
    if (this.owners().length === 0) {
      this.apiService.GET<AdminOwner[]>('/admin/owners')
        .then((res) => this.owners.set(Array.isArray(res.data) ? res.data : []))
        .catch(() => {});
    }
    this.isRestaurantModalOpen.set(true);
  }

  openEditRestaurant(restaurant: AdminRestaurant): void {
    this.errorMessage.set('');
    this.isRestaurantDetailsOpen.set(false);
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
      featured: Boolean(restaurant.featured),
      exclusive: Boolean(restaurant.exclusive),
      ownerId: restaurant.owner?._id ?? '',
      ownerName: restaurant.owner?.name ?? '',
      ownerEmail: restaurant.owner?.email ?? '',
      ownerPhone: restaurant.owner?.phone ?? '',
    });
    if (this.owners().length === 0) {
      this.apiService.GET<AdminOwner[]>('/admin/owners')
        .then((res) => this.owners.set(Array.isArray(res.data) ? res.data : []))
        .catch(() => {});
    }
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
    if (preview && !preview.startsWith('data:')) {
      this.removedGalleryUrls.update((urls) => [...urls, preview]);
    } else {
      const previewIndex = this.galleryPreviews()
        .slice(0, index)
        .filter((item) => item.startsWith('data:')).length;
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
      const message = 'Please complete all required restaurant and owner fields.';
      this.errorMessage.set(message);
      this.toast.warning(message, 'Check this');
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
        this.toast.success(
          existing ? 'Restaurant changes have been saved.' : 'New restaurant has been created.',
          existing ? 'Saved successfully' : 'Restaurant created',
        );
        this.fetchAdminData(this.activeTab());
        this.refreshCuisineCountsSilently();
        this.refreshPendingCountSilently();
      })
      .catch((error) => {
        const message = error?.response?.data?.message || 'Failed to save restaurant';
        this.errorMessage.set(message);
        this.toast.error(message, 'Save failed');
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
        this.toast.success(`${restaurant.name} has been deleted.`, 'Restaurant deleted');
        this.fetchAdminData(this.activeTab());
        this.refreshCuisineCountsSilently();
        this.refreshPendingCountSilently();
      })
      .catch((error) => {
        const message = error?.response?.data?.message || 'Failed to delete restaurant';
        this.errorMessage.set(message);
        this.toast.error(message, 'Delete failed');
      })
      .finally(() => this.actionLoading.set(null));
  }

  fetchNewsletterSubscribers(page = 1): void {
    this.newsletterLoading.set(true);
    this.newsletterError.set('');
    const search = this.newsletterSearch().trim();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(this.newsletterPageSize),
    });
    if (search) params.set('search', search);

    this.apiService
      .GET<any>(`/admin/newsletter?${params.toString()}`)
      .then((response) => {
        const container = response.data?.data ?? response.data;
        const list: NewsletterSubscriber[] = Array.isArray(container?.subscribers)
          ? container.subscribers
          : [];
        const pagination = container?.pagination;

        this.newsletterSubscribers.set(list);
        this.newsletterPage.set(pagination?.currentPage ?? page);
        this.newsletterTotalPages.set(pagination?.totalPages ?? 1);
        if (!search && typeof pagination?.totalItems === 'number') {
          this.newsletterTotalItems.set(pagination.totalItems);
        } else if (!this.newsletterLoaded() && typeof pagination?.totalItems === 'number') {
          this.newsletterTotalItems.set(pagination.totalItems);
        }
        this.newsletterLoaded.set(true);
      })
      .catch((error) => {
        console.error('Error fetching newsletter subscribers:', error);
        this.newsletterError.set(
          error?.response?.data?.message || 'Failed to load newsletter subscribers.',
        );
      })
      .finally(() => this.newsletterLoading.set(false));
  }

  onNewsletterSearchChange(value: string): void {
    this.newsletterSearch.set(value);
    this.newsletterSearch$.next(value);
  }

  onNewsletterSearchSubmit(event: Event): void {
    event.preventDefault();
    this.fetchNewsletterSubscribers(1);
  }

  clearNewsletterSearch(): void {
    this.newsletterSearch.set('');
    this.newsletterSearch$.next('');
    this.fetchNewsletterSubscribers(1);
  }

  onNewsletterPageChange(page: number): void {
    this.fetchNewsletterSubscribers(page);
  }

  isSubscriberSelected(id: string): boolean {
    return this.selectedSubscriberIds().includes(id);
  }

  toggleSubscriberSelection(id: string): void {
    this.selectedSubscriberIds.update((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
    if (this.selectedSubscriberIds().length > 0 && this.newsletterSendTarget() === 'all') {
      this.newsletterSendTarget.set('selected');
    } else if (this.selectedSubscriberIds().length === 0) {
      this.newsletterSendTarget.set('all');
    }
  }

  toggleSelectAllVisibleSubscribers(): void {
    const visibleIds = this.newsletterSubscribers().map((item) => item._id);
    if (visibleIds.length === 0) return;

    if (this.allVisibleSubscribersSelected()) {
      const visibleSet = new Set(visibleIds);
      this.selectedSubscriberIds.update((current) =>
        current.filter((id) => !visibleSet.has(id)),
      );
      if (this.selectedSubscriberIds().length === 0) {
        this.newsletterSendTarget.set('all');
      }
    } else {
      this.selectedSubscriberIds.update((current) =>
        Array.from(new Set([...current, ...visibleIds])),
      );
      this.newsletterSendTarget.set('selected');
    }
  }

  clearSubscriberSelection(): void {
    this.selectedSubscriberIds.set([]);
    this.newsletterSendTarget.set('all');
  }

  deleteSubscriber(subscriber: NewsletterSubscriber): void {
    if (!window.confirm(`Remove ${subscriber.email} from the Culinary Inner Circle?`)) {
      return;
    }
    this.actionLoading.set(subscriber._id);
    this.newsletterError.set('');
    this.newsletterFeedback.set('');

    this.apiService
      .DELETE<any>(`/admin/newsletter/${subscriber._id}`)
      .then(() => {
        this.selectedSubscriberIds.update((ids) => ids.filter((id) => id !== subscriber._id));
        if (this.selectedSubscriberIds().length === 0) {
          this.newsletterSendTarget.set('all');
        }
        this.newsletterTotalItems.update((count) => Math.max(0, count - 1));
        const nextPage =
          this.newsletterSubscribers().length === 1 && this.newsletterPage() > 1
            ? this.newsletterPage() - 1
            : this.newsletterPage();
        this.fetchNewsletterSubscribers(nextPage);
        this.toast.success(`${subscriber.email} was removed.`, 'Subscriber removed');
      })
      .catch((error) => {
        const message = error?.response?.data?.message || 'Failed to remove subscriber.';
        this.newsletterError.set(message);
        this.toast.error(message, 'Remove failed');
      })
      .finally(() => this.actionLoading.set(null));
  }

  sendNewsletterCampaign(event: Event): void {
    event.preventDefault();
    if (this.newsletterSending()) return;

    const subject = this.newsletterSubject().trim();
    const message = this.newsletterMessage().trim();
    const sendToAll = this.newsletterSendTarget() === 'all';
    const recipientIds = this.selectedSubscriberIds();

    if (!subject) {
      this.newsletterError.set('Please enter an email subject.');
      this.newsletterFeedback.set('');
      this.toast.warning('Please enter an email subject.', 'Check this');
      return;
    }
    if (!message) {
      this.newsletterError.set('Please write your newsletter message.');
      this.newsletterFeedback.set('');
      this.toast.warning('Please write your newsletter message.', 'Check this');
      return;
    }
    if (!sendToAll && recipientIds.length === 0) {
      this.newsletterError.set('Select at least one subscriber or choose All Subscribers.');
      this.newsletterFeedback.set('');
      this.toast.warning('Select at least one subscriber or choose All Subscribers.', 'Check this');
      return;
    }
    if (sendToAll && this.newsletterTotalItems() === 0) {
      this.newsletterError.set('There are no subscribers to email yet.');
      this.newsletterFeedback.set('');
      this.toast.warning('There are no subscribers to email yet.', 'Check this');
      return;
    }

    this.newsletterSending.set(true);
    this.newsletterError.set('');
    this.newsletterFeedback.set('');

    this.apiService
      .POST<any>('/admin/newsletter/send', {
        subject,
        message,
        sendToAll,
        recipientIds: sendToAll ? [] : recipientIds,
      })
      .then((response) => {
        const message = response.data?.message || 'Newsletter sent successfully.';
        this.newsletterFeedback.set(message);
        this.toast.success(message, 'Newsletter sent');
        this.newsletterSubject.set('');
        this.newsletterMessage.set('');
        const sentAt = response.data?.data?.campaign?.sentAt;
        if (sentAt) {
          this.lastSentAt.set(sentAt);
        }
        this.fetchNewsletterCampaigns(1);
      })
      .catch((error) => {
        const message = error?.response?.data?.message || 'Failed to send newsletter emails.';
        this.newsletterError.set(message);
        this.toast.error(message, 'Send failed');
      })
      .finally(() => this.newsletterSending.set(false));
  }

  fetchNewsletterCampaigns(page = 1): void {
    this.campaignsLoading.set(true);
    this.apiService
      .GET<any>(`/admin/newsletter/campaigns?page=${page}&limit=${this.campaignsPageSize}`)
      .then((response) => {
        const container = response.data?.data ?? response.data;
        const list: NewsletterCampaign[] = Array.isArray(container?.campaigns)
          ? container.campaigns
          : [];
        const pagination = container?.pagination;

        this.newsletterCampaigns.set(list);
        this.campaignsPage.set(pagination?.currentPage ?? page);
        this.campaignsTotalPages.set(pagination?.totalPages ?? 1);
        this.campaignsTotalItems.set(pagination?.totalItems ?? list.length);
        if (page === 1) {
          this.lastSentAt.set(list[0]?.sentAt ?? null);
        }
      })
      .catch((error) => {
        console.error('Error fetching newsletter campaigns:', error);
      })
      .finally(() => this.campaignsLoading.set(false));
  }

  onCampaignsPageChange(page: number): void {
    this.fetchNewsletterCampaigns(page);
  }

  openCampaignDetails(campaign: NewsletterCampaign): void {
    this.selectedCampaign.set(campaign);
  }

  closeCampaignDetails(): void {
    this.selectedCampaign.set(null);
  }

  switchNewsletterSubTab(tab: 'compose' | 'history'): void {
    this.newsletterSubTab.set(tab);
    if (tab === 'history') {
      this.fetchNewsletterCampaigns(this.campaignsPage());
    }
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
