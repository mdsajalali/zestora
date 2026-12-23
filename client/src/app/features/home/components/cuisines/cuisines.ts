import {
  Component,
  computed,
  ElementRef,
  inject,
  OnDestroy,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../../../shared/services/api-service';
import {
  LucideAngularModule,
  UtensilsCrossed,
  Fish,
  Croissant,
  Building2,
  Beef,
  Leaf,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from 'lucide-angular';
import KeenSlider, { KeenSliderInstance } from 'keen-slider';

export interface CuisineCategory {
  id: string;
  name: string;
  icon: string;
  link: string;
  count: number;
}

@Component({
  selector: 'app-cuisines',
  imports: [CommonModule, RouterLink, LucideAngularModule],
  templateUrl: './cuisines.html',
  styleUrl: './cuisines.css',
})
export class Cuisines implements OnDestroy {
  readonly ArrowRight = ArrowRight;
  readonly UtensilsCrossed = UtensilsCrossed;
  readonly Fish = Fish;
  readonly Croissant = Croissant;
  readonly Building2 = Building2;
  readonly Beef = Beef;
  readonly Leaf = Leaf;
  readonly ChevronLeft = ChevronLeft;
  readonly ChevronRight = ChevronRight;

  readonly cuisines = signal<CuisineCategory[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');
  readonly useCuisineSlider = computed(() => this.cuisines().length > 2);
  readonly cuisineCurrentSlide = signal(0);
  readonly cuisinePageCount = signal(0);
  readonly cuisineActivePage = signal(0);
  readonly showCuisineControls = signal(false);
  readonly cuisinePageDots = computed(() =>
    Array.from({ length: this.cuisinePageCount() }, (_, i) => i),
  );

  private router = inject(Router);
  private apiService = inject(ApiService);
  private elementRef = inject(ElementRef);
  private cuisineSlider?: KeenSliderInstance;
  private rafId1?: number;
  private rafId2?: number;
  private resizeTimer?: ReturnType<typeof setTimeout>;
  private resizeHandler?: () => void;
  private pointerStartX = 0;
  private pointerStartY = 0;

  constructor() {
    this.fetchCuisines();
  }

  retryFetchCuisines(): void {
    this.fetchCuisines();
  }

  private fetchCuisines(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.apiService
      .GET<{ cuisine: string; count: number }[]>('/restaurants/cuisines/counts')
      .then((response) => {
        const categories = (response.data ?? []).map((item, index) => {
          const name = item.cuisine.trim();
          return {
            id: String(index + 1),
            name: name.toUpperCase(),
            icon: this.getCuisineIcon(name),
            link: `/restaurants?cuisine=${encodeURIComponent(name)}`,
            count: item.count,
          };
        });
        this.cuisines.set(categories);
        this.isLoading.set(false);
        this.scheduleSliderInit();
      })
      .catch((error) => {
        console.error('Error fetching cuisine categories:', error);
        this.cuisines.set([]);
        this.errorMessage.set(
          error?.response?.data?.message || 'Unable to load cuisines right now. Please try again.',
        );
        this.isLoading.set(false);
      });
  }

  private getCuisineIcon(cuisine: string): string {
    const normalized = cuisine.toLowerCase();
    if (normalized.includes('sushi') || normalized.includes('japanese') || normalized.includes('seafood')) {
      return 'Fish';
    }
    if (normalized.includes('french') || normalized.includes('bakery')) return 'Croissant';
    if (normalized.includes('rooftop') || normalized.includes('cafe') || normalized.includes('contemporary')) {
      return 'Building2';
    }
    if (normalized.includes('steak') || normalized.includes('bbq') || normalized.includes('turkish')) {
      return 'Beef';
    }
    if (normalized.includes('vegetarian') || normalized.includes('vegan') || normalized.includes('organic')) {
      return 'Leaf';
    }
    return 'UtensilsCrossed';
  }

  private scheduleSliderInit(): void {
    this.destroySlider();

    const cuisineCount = this.cuisines().length;
    if (!this.useCuisineSlider()) {
      this.cuisineCurrentSlide.set(0);
      this.cuisineActivePage.set(0);
      this.cuisinePageCount.set(0);
      this.showCuisineControls.set(false);
      return;
    }

    // Wait two animation frames so Angular renders the @else slider DOM cleanly
    this.rafId1 = requestAnimationFrame(() => {
      this.rafId2 = requestAnimationFrame(() => {
        this.initCuisineSlider(cuisineCount);
      });
    });
  }

  private initCuisineSlider(cuisineCount: number): void {
    const element = this.elementRef.nativeElement.querySelector(
      '.cuisine-slider',
    ) as HTMLElement | null;
    if (!element) return;

    const perView = this.getCuisinePerView();
    const canSlide = cuisineCount > perView;

    this.cuisineSlider = new KeenSlider(element, {
      loop: canSlide,
      drag: canSlide,
      mode: 'snap',
      dragSpeed: 0.7,
      rubberband: false,
      slides: {
        perView: 2,
        spacing: 12,
      },
      breakpoints: {
        '(min-width: 640px)': {
          slides: {
            perView: 3,
            spacing: 16,
          },
        },
        '(min-width: 768px)': {
          slides: {
            perView: 4,
            spacing: 16,
          },
        },
        '(min-width: 1024px)': {
          slides: {
            perView: 5,
            spacing: 20,
          },
        },
      },
      created: (slider) => {
        this.syncSliderState(slider, cuisineCount);
      },
      slideChanged: (slider) => {
        this.syncSliderState(slider, cuisineCount);
      },
    });

    this.updateCuisineControls(cuisineCount);

    this.resizeHandler = () => {
      if (this.resizeTimer) clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => {
        this.cuisineSlider?.update();
        this.updateCuisineControls(cuisineCount);
      }, 120);
    };
    window.addEventListener('resize', this.resizeHandler);
  }

  private getCuisinePerView(): number {
    if (typeof window === 'undefined') return 5;
    if (window.innerWidth >= 1024) return 5;
    if (window.innerWidth >= 768) return 4;
    if (window.innerWidth >= 640) return 3;
    return 2;
  }

  private syncSliderState(slider: KeenSliderInstance, cuisineCount: number): void {
    const rel = slider.track.details?.rel ?? 0;
    this.cuisineCurrentSlide.set(rel);
    const perView = this.getCuisinePerView();
    const totalPages = Math.max(1, Math.ceil(cuisineCount / perView));
    const page = Math.min(totalPages - 1, Math.floor(rel / perView));
    this.cuisineActivePage.set(page);
  }

  private updateCuisineControls(cuisineCount: number): void {
    const perView = this.getCuisinePerView();
    const hasOverflow = cuisineCount > perView;
    this.showCuisineControls.set(hasOverflow);
    if (!hasOverflow) {
      this.cuisinePageCount.set(0);
      this.cuisineActivePage.set(0);
      return;
    }
    const pages = Math.ceil(cuisineCount / perView);
    this.cuisinePageCount.set(pages);
    const rel = this.cuisineCurrentSlide();
    this.cuisineActivePage.set(Math.min(pages - 1, Math.floor(rel / perView)));
  }

  cuisinePrevious(): void {
    this.cuisineSlider?.prev();
  }

  cuisineNext(): void {
    this.cuisineSlider?.next();
  }

  cuisineGoToPage(pageIndex: number): void {
    const perView = this.getCuisinePerView();
    const targetSlide = Math.min(
      Math.max(0, this.cuisines().length - 1),
      pageIndex * perView,
    );
    this.cuisineSlider?.moveToIdx(targetSlide);
  }

  private destroySlider(): void {
    if (this.rafId1) cancelAnimationFrame(this.rafId1);
    if (this.rafId2) cancelAnimationFrame(this.rafId2);
    if (this.resizeTimer) clearTimeout(this.resizeTimer);
    if (this.resizeHandler) window.removeEventListener('resize', this.resizeHandler);
    this.cuisineSlider?.destroy();
    this.cuisineSlider = undefined;
    this.resizeHandler = undefined;
  }

  ngOnDestroy(): void {
    this.destroySlider();
  }

  onCardPointerDown(event: PointerEvent): void {
    this.pointerStartX = event.clientX;
    this.pointerStartY = event.clientY;
  }

  onCuisineClick(cuisine: CuisineCategory, event?: MouseEvent): void {
    if (event && event.detail > 0) {
      const moved = Math.hypot(
        event.clientX - this.pointerStartX,
        event.clientY - this.pointerStartY,
      );
      if (moved > 8) return;
    }
    void this.router.navigate(['/restaurants'], {
      queryParams: { cuisine: cuisine.name.toLowerCase() },
    });
  }
}
