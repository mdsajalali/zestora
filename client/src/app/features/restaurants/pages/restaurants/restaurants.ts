import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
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
  ChevronDown
} from 'lucide-angular';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../../../shared/services/api-service';

export interface Restaurant {
  _id: string;
  slug: string;
  name: string;
  cuisine: string;
  location: string;
  pricePerPerson?: number;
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

  readonly Search = Search;
  readonly MapPin = MapPin;
  readonly SlidersHorizontal = SlidersHorizontal;
  readonly Star = Star;
  readonly X = X;
  readonly ChevronDown = ChevronDown;

  readonly cuisineOptions = signal<string[]>([]);
  readonly isLoading = signal(true);
  readonly priceBounds = signal({ minPrice: 0, maxPrice: 0, count: 0 });
  readonly selectedMinPrice = signal(0);
  readonly selectedMaxPrice = signal(0);
  readonly priceBoundsError = signal('');

  private readonly sortToParam: Record<string, string> = {
    'Rating (High to Low)': 'rating',
    'Price (Low to High)': 'price_low',
    'Price (High to Low)': 'price_high'
  };
  private readonly paramToSort: Record<string, string> = {
    rating: 'Rating (High to Low)',
    price_low: 'Price (Low to High)',
    price_high: 'Price (High to Low)'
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

  private requestId = 0;
  private priceRangeUpdateTimer?: ReturnType<typeof setTimeout>;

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
              minPrice: this.getPriceParam(params.get('minPrice')),
              maxPrice: this.getPriceParam(params.get('maxPrice')),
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

  private fetchPriceBounds(): void {
    this.apiService.GET<{ minPrice: number; maxPrice: number; count: number }>('/restaurants/price-bounds')
      .then(response => {
        const { minPrice, maxPrice, count } = response.data;
        if (
          !Number.isFinite(minPrice) ||
          !Number.isFinite(maxPrice) ||
          !Number.isFinite(count) ||
          minPrice < 0 ||
          maxPrice < minPrice
        ) {
          throw new Error('Invalid restaurant price bounds received');
        }

        this.priceBounds.set({ minPrice, maxPrice, count });
        const params = this.route.snapshot.queryParamMap;
        const minParam = Number(params.get('minPrice'));
        const maxParam = Number(params.get('maxPrice'));
        const min = params.has('minPrice') && Number.isFinite(minParam)
          ? Math.max(minPrice, Math.min(minParam, maxPrice))
          : minPrice;
        const max = params.has('maxPrice') && Number.isFinite(maxParam)
          ? Math.max(minPrice, Math.min(maxParam, maxPrice))
          : maxPrice;
        this.selectedMinPrice.set(Math.min(min, max));
        this.selectedMaxPrice.set(Math.max(min, max));
      })
      .catch(error => {
        console.error('Error fetching restaurant price bounds:', error);
        this.priceBoundsError.set('Price range is currently unavailable.');
      });
  }

  private getPriceParam(value: string | null): number | null {
    if (value === null) return null;
    const price = Number(value);
    return Number.isFinite(price) && price >= 0 ? price : null;
  }

  constructor() {
    this.fetchCuisineOptions();
    this.fetchPriceBounds();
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

      const minPrice = this.getPriceParam(params.get('minPrice'));
      const maxPrice = this.getPriceParam(params.get('maxPrice'));
      const { minPrice: defaultMin, maxPrice: defaultMax } = this.priceBounds();
      const selectedMin = minPrice === null
        ? defaultMin
        : Math.max(defaultMin, Math.min(minPrice, defaultMax));
      const selectedMax = maxPrice === null
        ? defaultMax
        : Math.max(defaultMin, Math.min(maxPrice, defaultMax));
      this.selectedMinPrice.set(Math.min(selectedMin, selectedMax));
      this.selectedMaxPrice.set(Math.max(selectedMin, selectedMax));

      this.fetchRestaurants({
        search,
        location,
        cuisine,
        minPrice,
        maxPrice,
        sort: params.get('sort') ?? ''
      });
    });
  }


  private fetchRestaurants(f: {
    search: string;
    location: string;
    cuisine: string | null;
    minPrice: number | null;
    maxPrice: number | null;
    sort: string;
  }): void {
    const qs = new URLSearchParams();

    if (f.cuisine) qs.append('cuisine', f.cuisine);
    if (f.search) qs.append('search', f.search);
    if (f.location) qs.append('location', f.location);
    if (f.minPrice !== null) qs.append('minPrice', String(f.minPrice));
    if (f.maxPrice !== null) qs.append('maxPrice', String(f.maxPrice));
    if (f.sort && this.paramToSort[f.sort]) qs.append('sort', f.sort);

    const query = qs.toString();
    const url = query ? `/restaurants?${query}` : '/restaurants';

    const currentRequest = ++this.requestId;
    this.isLoading.set(true);

    this.apiService
      .GET<Restaurant[]>(url)
      .then(response => {
        if (currentRequest !== this.requestId) return;
        this.restaurants.set(response.data ?? []);
        this.isLoading.set(false);
      })
      .catch(error => {
        if (currentRequest !== this.requestId) return;
        console.error('Error fetching restaurants:', error);
        this.restaurants.set([]);
        this.isLoading.set(false);
      });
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

  onMinPriceInput(event: Event): void {
    const min = Number((event.target as HTMLInputElement).value);
    if (!Number.isFinite(min)) return;
    this.selectedMinPrice.set(Math.min(
      this.priceBounds().maxPrice,
      Math.max(this.priceBounds().minPrice, Math.min(min, this.selectedMaxPrice())),
    ));
    this.schedulePriceRangeUpdate();
  }

  onMaxPriceInput(event: Event): void {
    const max = Number((event.target as HTMLInputElement).value);
    if (!Number.isFinite(max)) return;
    this.selectedMaxPrice.set(Math.max(
      this.priceBounds().minPrice,
      Math.min(this.priceBounds().maxPrice, Math.max(max, this.selectedMinPrice())),
    ));
    this.schedulePriceRangeUpdate();
  }

  getPricePercentage(price: number): number {
    const { minPrice, maxPrice } = this.priceBounds();
    if (maxPrice <= minPrice) return 0;
    return Math.max(0, Math.min(100, ((price - minPrice) / (maxPrice - minPrice)) * 100));
  }

  private schedulePriceRangeUpdate(): void {
    if (this.priceRangeUpdateTimer) clearTimeout(this.priceRangeUpdateTimer);
    this.priceRangeUpdateTimer = setTimeout(() => {
      this.priceRangeUpdateTimer = undefined;
      this.updatePriceRange();
    }, 300);
  }

  private updatePriceRange(): void {
    const { minPrice, maxPrice } = this.priceBounds();
    const isFullRange =
      this.selectedMinPrice() <= minPrice &&
      this.selectedMaxPrice() >= maxPrice;
    this.updateUrl({
      minPrice: isFullRange ? null : String(this.selectedMinPrice()),
      maxPrice: isFullRange ? null : String(this.selectedMaxPrice()),
      priceRange: null,
    });
  }

  ngOnDestroy(): void {
    if (this.priceRangeUpdateTimer) clearTimeout(this.priceRangeUpdateTimer);
  }

  clearAllFilters(): void {
    this.updateUrl({
      search: null,
      location: null,
      cuisine: null,
      priceRange: null,
      minPrice: null,
      maxPrice: null,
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

  onSlotClick(restaurantId: string, slotTime: string): void {
    console.log(`Slot clicked: ${slotTime} for restaurant ${restaurantId}`);
  }
}