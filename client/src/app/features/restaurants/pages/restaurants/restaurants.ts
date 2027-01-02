import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  LucideAngularModule,
  Search,
  MapPin,
  SlidersHorizontal,
  Star,
  X,
  ChevronDown,
  Clock,
  Calendar,
} from 'lucide-angular';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../../../shared/services/api-service';
import {
  getTomorrowIsoDate,
  isTodaySlotExpired,
} from '../../../../shared/utils/slot-time';

export interface Restaurant {
  _id: string;
  slug: string;
  name: string;
  cuisine: string;
  location: string;
  priceRange: string;
  rating: number;
  image: string;
  tags: string[];
  availableSlots: string[];
}

@Component({
  selector: 'app-restaurant-listing',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, RouterLink],
  templateUrl: './restaurants.html',
  styleUrl: './restaurants.css'
})
export class Restaurants implements OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private apiService = inject(ApiService);
  private observer?: IntersectionObserver;

  @ViewChild('scrollSentinel')
  set scrollSentinel(el: ElementRef<HTMLElement> | undefined) {
    this.observer?.disconnect();
    if (!el || typeof IntersectionObserver === 'undefined') return;
    this.observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          this.loadMoreRestaurants();
        }
      },
      { rootMargin: '220px' },
    );
    this.observer.observe(el.nativeElement);
  }

  readonly Search = Search;
  readonly MapPin = MapPin;
  readonly SlidersHorizontal = SlidersHorizontal;
  readonly Star = Star;
  readonly X = X;
  readonly ChevronDown = ChevronDown;
  readonly Clock = Clock;
  readonly Calendar = Calendar;

  readonly cuisineOptions = signal<string[]>([]);
  readonly isLoading = signal(true);
  readonly isLoadingMore = signal(false);
  readonly errorMessage = signal('');
  readonly pageSize = 12;
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalRestaurants = signal(0);
  readonly hasMore = signal(false);

  private activeFilters: {
    search: string;
    location: string;
    cuisine: string | null;
    priceRanges: string[];
    sort: string;
  } = {
    search: '',
    location: '',
    cuisine: null,
    priceRanges: [],
    sort: '',
  };

  private readonly sortToParam: Record<string, string> = {
    'Rating (High to Low)': 'rating',
    'Price (Low to High)': 'price_low',
    'Price (High to Low)': 'price_high',
    'Most Available Slots': 'availability'
  };
  private readonly paramToSort: Record<string, string> = {
    rating: 'Rating (High to Low)',
    price_low: 'Price (Low to High)',
    price_high: 'Price (High to Low)',
    availability: 'Most Available Slots'
  };

  restaurants = signal<Restaurant[]>([]);

  searchQuery = signal<string>('');
  locationQuery = signal<string>('');
  selectedSort = signal<string>('Default (Newest)');

  appliedSearch = signal<string>('');
  appliedLocation = signal<string>('');
  appliedSort = signal<string>('Default (Newest)');

  isFilterOpen = signal<boolean>(false);

  selectedCuisine = signal<string | null>(null);
  selectedPriceRanges = signal<string[]>([]);
  selectedGuestCount = signal<number | null>(null);
  readonly guestQueryParams = computed(() => ({ guests: this.selectedGuestCount() }));

  isSlotExpiredToday(slot: string): boolean {
    return isTodaySlotExpired(slot);
  }

  areAllSlotsExpiredToday(slots: string[] | undefined): boolean {
    if (!slots || slots.length === 0) return false;
    return slots.every((slot) => isTodaySlotExpired(slot));
  }

  getActiveSlotCountToday(slots: string[] | undefined): number {
    if (!slots || slots.length === 0) return 0;
    return slots.filter((slot) => !isTodaySlotExpired(slot)).length;
  }

  getCardDisplaySlots(slots: string[] | undefined): string[] {
    if (!slots || slots.length === 0) return [];
    const active = slots.filter((slot) => !isTodaySlotExpired(slot));
    const expired = slots.filter((slot) => isTodaySlotExpired(slot));
    const ordered = [...active, ...expired];
    return ordered.length <= 4 ? ordered : ordered.slice(0, 3);
  }

  tomorrowQueryParams(): Record<string, string | number | null> {
    return {
      date: getTomorrowIsoDate(),
      ...(this.selectedGuestCount() ? { guests: this.selectedGuestCount() } : {}),
    };
  }

  slotQueryParams(slot: string): Record<string, string | number | null> {
    return {
      slot,
      ...(this.selectedGuestCount() ? { guests: this.selectedGuestCount() } : {}),
    };
  }

  private requestId = 0;

  filteredRestaurants = computed(() => this.restaurants());

  private fetchCuisineOptions(): void {
    this.apiService.GET<{ cuisine: string; count: number }[]>('/restaurants/cuisines/counts')
      .then(response => {
        const options = (response.data ?? [])
          .map(item => item.cuisine.trim())
          .filter((cuisine, index, cuisines) =>
            !!cuisine && cuisines.findIndex(item => item.toLowerCase() === cuisine.toLowerCase()) === index
          );
        this.cuisineOptions.set(options);

        const selected = this.route.snapshot.queryParamMap.get('cuisine');
        if (selected) {
          const match = options.find(option => option.toLowerCase() === selected.toLowerCase());
          this.selectedCuisine.set(match ?? null);
          if (match) {
            const params = this.route.snapshot.queryParamMap;
            this.fetchRestaurants({
              search: params.get('search') ?? '',
              location: params.get('location') ?? '',
              cuisine: match,
              priceRanges: params.getAll('priceRange'),
              sort: params.get('sort') ?? '',
            });
          }
        }
      })
      .catch(error => {
        console.error('Error fetching cuisine options:', error);
        this.cuisineOptions.set([]);
      });
  }

  constructor() {
    this.fetchCuisineOptions();
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const search = params.get('search') ?? '';
      const location = params.get('location') ?? '';
      const sort = this.paramToSort[params.get('sort') ?? ''] ?? 'Default (Newest)';

      this.searchQuery.set(search);
      this.locationQuery.set(location);
      this.selectedSort.set(sort);

      this.appliedSearch.set(search);
      this.appliedLocation.set(location);
      this.appliedSort.set(sort);

      const cuisineParam = params.get('cuisine');
      const cuisine =
        this.cuisineOptions().find(o => o.toLowerCase() === cuisineParam?.toLowerCase()) ?? null;
      this.selectedCuisine.set(cuisine);

      const priceRanges = params.getAll('priceRange');
      this.selectedPriceRanges.set(priceRanges);
      this.selectedGuestCount.set(this.parseGuestCount(params.get('guests')));

      this.fetchRestaurants({
        search,
        location,
        cuisine,
        priceRanges,
        sort: params.get('sort') ?? ''
      });
    });
  }

  private parseGuestCount(value: string | null): number | null {
    if (value === null) return null;
    const guests = Number(value);
    return Number.isSafeInteger(guests) && guests > 0 ? guests : null;
  }


  private fetchRestaurants(
    f: {
      search: string;
      location: string;
      cuisine: string | null;
      priceRanges: string[];
      sort: string;
    },
    page = 1,
    append = false,
  ): void {
    this.activeFilters = { ...f, priceRanges: [...f.priceRanges] };

    const qs = new URLSearchParams();

    if (f.cuisine) qs.append('cuisine', f.cuisine);
    if (f.search) qs.append('search', f.search);
    if (f.location) qs.append('location', f.location);
    if (f.sort && this.paramToSort[f.sort]) qs.append('sort', f.sort);
    f.priceRanges.forEach(p => qs.append('priceRange', p));
    qs.append('page', String(page));
    qs.append('limit', String(this.pageSize));

    const url = `/restaurants?${qs.toString()}`;
    const currentRequest = append ? this.requestId : ++this.requestId;

    if (append) {
      this.isLoadingMore.set(true);
    } else {
      this.isLoading.set(true);
      this.errorMessage.set('');
      this.currentPage.set(1);
      this.hasMore.set(false);
    }

    this.apiService
      .GET<any>(url)
      .then(response => {
        if (currentRequest !== this.requestId) return;
        const payload = response.data;
        const container = payload?.data && !Array.isArray(payload.data) ? payload.data : payload;
        const items: Restaurant[] = Array.isArray(payload)
          ? payload
          : Array.isArray(container?.restaurants)
            ? container.restaurants
            : Array.isArray(payload?.data)
              ? payload.data
              : [];
        const pagination = container?.pagination ?? payload?.pagination;

        if (append) {
          this.restaurants.update((existing) => {
            const seen = new Set(existing.map((r) => r._id));
            return [...existing, ...items.filter((r) => !seen.has(r._id))];
          });
        } else {
          this.restaurants.set(items);
        }

        this.currentPage.set(pagination?.currentPage ?? pagination?.page ?? page);
        this.totalPages.set(pagination?.totalPages ?? 1);
        this.totalRestaurants.set(
          pagination?.totalItems ?? pagination?.total ?? this.restaurants().length,
        );
        this.hasMore.set(pagination?.hasNextPage ?? pagination?.hasMore ?? false);
      })
      .catch(error => {
        if (currentRequest !== this.requestId) return;
        console.error('Error fetching restaurants:', error);
        this.errorMessage.set(
          error?.response?.data?.message || 'Unable to load restaurants right now. Please try again.',
        );
        if (!append) {
          this.restaurants.set([]);
          this.totalRestaurants.set(0);
          this.hasMore.set(false);
        }
      })
      .finally(() => {
        if (currentRequest !== this.requestId) return;
        this.isLoading.set(false);
        this.isLoadingMore.set(false);
      });
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (this.isLoading() || this.isLoadingMore() || !this.hasMore()) return;
    const scrollBottom = window.innerHeight + window.scrollY;
    const docHeight = document.documentElement.scrollHeight;
    if (docHeight - scrollBottom <= 320) {
      this.loadMoreRestaurants();
    }
  }

  loadMoreRestaurants(): void {
    if (this.isLoading() || this.isLoadingMore() || !this.hasMore()) return;
    this.fetchRestaurants(this.activeFilters, this.currentPage() + 1, true);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  private updateUrl(queryParams: Record<string, string | string[] | null>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge'
    });
  }

  toggleFilterDrawer(): void {
    this.isFilterOpen.update(val => !val);
  }

  toggleCuisineFilter(cuisine: string): void {
    const next = this.selectedCuisine() === cuisine ? null : cuisine;
    this.updateUrl({ cuisine: next });
  }

  onPriceRangeChange(priceRange: string): void {
    this.updateUrl({ priceRange: priceRange || null });
  }

  clearAllFilters(): void {
    this.updateUrl({
      search: null,
      location: null,
      cuisine: null,
      priceRange: null,
      sort: null
    });
  }

  onUpdateSearch(event: Event): void {
    event.preventDefault();
    this.updateUrl({
      search: this.searchQuery().trim() || null,
      location: this.locationQuery().trim() || null,
      sort: this.sortToParam[this.selectedSort()] ?? null
    });
  }

  onSortChange(label: string): void {
    this.selectedSort.set(label);
    this.updateUrl({ sort: this.sortToParam[label] ?? null });
  }

  retryFetchRestaurants(): void {
    this.fetchRestaurants(this.activeFilters, 1, false);
  }

  onSlotClick(restaurantId: string, slotTime: string): void {
    console.log(`Slot clicked: ${slotTime} for restaurant ${restaurantId}`);
  }
}