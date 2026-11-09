import { Component, computed, inject, signal } from '@angular/core';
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

export interface TimeSlot {
  time: string;
  isAllSlots?: boolean;
}

export interface Restaurant {
  id: string;
  title: string;
  cuisine: string;
  location: string;
  priceRange: string;
  rating: number;
  image: string;
  badges: string[];
  slots: TimeSlot[];
}

@Component({
  selector: 'app-restaurant-listing',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, RouterLink],
  templateUrl: './restaurants.html',
  styleUrl: './restaurants.css'
})
export class Restaurants {
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly Search = Search;
  readonly MapPin = MapPin;
  readonly SlidersHorizontal = SlidersHorizontal;
  readonly Star = Star;
  readonly X = X;
  readonly ChevronDown = ChevronDown;

  // same six cuisines as the home page
  readonly cuisineOptions = ['Italian', 'Sushi', 'French', 'Rooftop', 'Steakhouse', 'Vegetarian'];

  private readonly sortToParam: Record<string, string> = {
    'Rating (High to Low)': 'rating',
    'Price (Low to High)': 'price'
  };
  private readonly paramToSort: Record<string, string> = {
    rating: 'Rating (High to Low)',
    price: 'Price (Low to High)'
  };

  // what the user is typing / choosing (not applied until UPDATE)
  searchQuery = signal<string>('');
  locationQuery = signal<string>('');
  selectedSort = signal<string>('Default (Newest)');

  // what is actually used for filtering (comes from the URL)
  appliedSearch = signal<string>('');
  appliedLocation = signal<string>('');
  appliedSort = signal<string>('Default (Newest)');

  isFilterOpen = signal<boolean>(false);

  // single cuisine only
  selectedCuisine = signal<string | null>(null);
  selectedPriceRanges = signal<string[]>([]);

  restaurants = signal<Restaurant[]>([
    {
      id: '1',
      title: "L'Essence",
      cuisine: 'FRENCH',
      location: 'Manhattan, NY',
      priceRange: '$$$',
      rating: 4.8,
      image: '/restaurant_1.png',
      badges: ['RECOMMENDED'],
      slots: [
        { time: '20:00' },
        { time: '21:00' },
        { time: '22:00' },
        { time: 'ALL SLOTS', isAllSlots: true }
      ]
    },
    {
      id: '2',
      title: 'Terraza Cielo',
      cuisine: 'ITALIAN',
      location: 'Manhattan, NY',
      priceRange: '$$$',
      rating: 4.8,
      image: '/restaurant_2.jpg',
      badges: ['RECOMMENDED'],
      slots: [
        { time: '20:00' },
        { time: '21:00' },
        { time: 'ALL SLOTS', isAllSlots: true }
      ]
    },
    {
      id: '3',
      title: 'Kuro Omakase',
      cuisine: 'SUSHI', // changed from JAPANESE so it matches the home page card
      location: 'Manhattan, NY',
      priceRange: '$$$',
      rating: 4.8,
      image: '/restaurant_3.jpg',
      badges: ['EXCLUSIVE', 'RECOMMENDED'],
      slots: [
        { time: '20:30' },
        { time: 'ALL SLOTS', isAllSlots: true }
      ]
    },
    {
      id: '4',
      title: 'Flora Garden',
      cuisine: 'VEGETARIAN',
      location: 'Manhattan, NY',
      priceRange: '$$',
      rating: 4.9,
      image: '/restaurant_4.png',
      badges: ['RECOMMENDED'],
      slots: [
        { time: 'ALL SLOTS', isAllSlots: true }
      ]
    },
    {
      id: '5',
      title: 'Terraza Cielo',
      cuisine: 'ITALIAN',
      location: 'Manhattan, NY',
      priceRange: '$$$',
      rating: 4.8,
      image: '/restaurant_5.png',
      badges: ['RECOMMENDED'],
      slots: [
        { time: '20:00' },
        { time: '21:00' },
        { time: 'ALL SLOTS', isAllSlots: true }
      ]
    },
    {
      id: '6',
      title: 'Kuro Omakase',
      cuisine: 'SUSHI', // changed from JAPANESE
      location: 'Manhattan, NY',
      priceRange: '$$$',
      rating: 4.8,
      image: '/restaurant_6.png',
      badges: ['EXCLUSIVE', 'RECOMMENDED'],
      slots: [
        { time: '20:30' },
        { time: 'ALL SLOTS', isAllSlots: true }
      ]
    },
  ]);

  filteredRestaurants = computed(() => {
    const search = this.appliedSearch().toLowerCase();
    const location = this.appliedLocation().toLowerCase();
    const cuisine = this.selectedCuisine()?.toLowerCase() ?? null;
    const prices = this.selectedPriceRanges();
    const sort = this.appliedSort();

    let list = this.restaurants().filter(r => {
      const matchSearch =
        !search ||
        r.title.toLowerCase().includes(search) ||
        r.cuisine.toLowerCase().includes(search);
      const matchLocation = !location || r.location.toLowerCase().includes(location);
      const matchCuisine = !cuisine || r.cuisine.toLowerCase() === cuisine;
      const matchPrice = !prices.length || prices.includes(r.priceRange);
      return matchSearch && matchLocation && matchCuisine && matchPrice;
    });

    if (sort === 'Rating (High to Low)') {
      list = [...list].sort((a, b) => b.rating - a.rating);
    } else if (sort === 'Price (Low to High)') {
      list = [...list].sort((a, b) => a.priceRange.length - b.priceRange.length);
    }

    return list;
  });

  constructor() {
    // URL -> signals (load, refresh, back/forward, every URL change)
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

      const cuisineParam = params.get('cuisine'); // first value only
      this.selectedCuisine.set(
        this.cuisineOptions.find(o => o.toLowerCase() === cuisineParam?.toLowerCase()) ?? null
      );

      this.selectedPriceRanges.set(params.getAll('price'));
    });
  }

  private updateUrl(queryParams: Record<string, string | string[] | null>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge' // keeps date and guests from the hero
    });
  }

  toggleFilterDrawer(): void {
    this.isFilterOpen.update(val => !val);
  }

  // single select: click selects it, click again clears it
  toggleCuisineFilter(cuisine: string): void {
    const next = this.selectedCuisine() === cuisine ? null : cuisine;
    this.updateUrl({ cuisine: next ? next.toLowerCase() : null });
  }

  togglePriceFilter(price: string): void {
    const current = this.selectedPriceRanges();
    const next = current.includes(price)
      ? current.filter(p => p !== price)
      : [...current, price];

    this.updateUrl({ price: next.length ? next : null });
  }

  clearAllFilters(): void {
    this.updateUrl({
      search: null,
      location: null,
      cuisine: null,
      price: null,
      sort: null
    });
  }

  // UPDATE button: search + location + sort go to the URL together
  onUpdateSearch(event: Event): void {
    event.preventDefault();
    this.updateUrl({
      search: this.searchQuery().trim() || null,
      location: this.locationQuery().trim() || null,
      sort: this.sortToParam[this.selectedSort()] ?? null
    });
  }

  onSlotClick(restaurantId: string, slotTime: string): void {
    console.log(`Slot clicked: ${slotTime} for restaurant ${restaurantId}`);
  }
}