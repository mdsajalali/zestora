import { Component, computed, ElementRef, inject, OnDestroy, signal } from '@angular/core';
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
  readonly useCuisineSlider = computed(() => this.cuisines().length > 5);
  cuisineCurrentSlide = signal(0);
  cuisineDots = signal<number[]>([]);
  showCuisineControls = signal(false);

  private router = inject(Router);
  private apiService = inject(ApiService);
  private elementRef = inject(ElementRef);
  private cuisineSlider?: KeenSliderInstance;
  private cuisineInitTimer?: ReturnType<typeof setTimeout>;
  private resizeHandler?: () => void;
  private cuisineDragging = false;

  constructor() {
    this.fetchCuisines();
  }

  private fetchCuisines(): void {
    this.apiService.GET<{ cuisine: string; count: number }[]>('/restaurants/cuisines/counts')
      .then(response => {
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
        this.initCuisineSlider();
      })
      .catch(error => {
        console.error('Error fetching cuisine categories:', error);
        this.cuisines.set([]);
      })
      .finally(() => this.isLoading.set(false));
  }

  private getCuisineIcon(cuisine: string): string {
    const normalized = cuisine.toLowerCase();
    if (normalized.includes('sushi') || normalized.includes('japanese')) return 'Fish';
    if (normalized.includes('french') || normalized.includes('bakery')) return 'Croissant';
    if (normalized.includes('rooftop') || normalized.includes('cafe')) return 'Building2';
    if (normalized.includes('steak') || normalized.includes('bbq')) return 'Beef';
    if (normalized.includes('vegetarian') || normalized.includes('vegan') || normalized.includes('organic')) return 'Leaf';
    return 'UtensilsCrossed';
  }

  private initCuisineSlider(): void {
    if (this.cuisineInitTimer) clearTimeout(this.cuisineInitTimer);
    if (this.resizeHandler) window.removeEventListener('resize', this.resizeHandler);
    this.cuisineSlider?.destroy();
    this.cuisineSlider = undefined;
    this.resizeHandler = undefined;

    const cuisineCount = this.cuisines().length;
    if (cuisineCount <= 5) {
      this.cuisineCurrentSlide.set(0);
      this.showCuisineControls.set(false);
      this.cuisineDots.set([]);
      return;
    }

    this.cuisineInitTimer = setTimeout(() => {
      const element = this.elementRef.nativeElement.querySelector('.cuisine-slider') as HTMLElement | null;
      if (!element) return;

      this.cuisineSlider = new KeenSlider(element, {
        loop: cuisineCount > this.getCuisinePerView(),
        drag: cuisineCount > this.getCuisinePerView(),
        dragSpeed: 0.65,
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
          '(min-width: 1024px)': {
            slides: {
              perView: 5,
              spacing: 16,
            },
          },
        },
        slideChanged: slider => {
          this.cuisineCurrentSlide.set(slider.track.details.rel);
        },
        dragStarted: () => {
          this.cuisineDragging = true;
        },
        dragEnded: () => {
          setTimeout(() => {
            this.cuisineDragging = false;
          }, 120);
        },
      });
      this.updateCuisineControls(cuisineCount);
      this.resizeHandler = () => this.updateCuisineControls(cuisineCount);
      window.addEventListener('resize', this.resizeHandler);
    }, 0);
  }

  private getCuisinePerView(): number {
    if (window.innerWidth >= 1024) return 5;
    if (window.innerWidth >= 640) return 3;
    return 2;
  }

  private updateCuisineControls(cuisineCount: number): void {
    const perView = this.getCuisinePerView();
    const hasOverflow = cuisineCount > 5 && cuisineCount > perView;
    this.showCuisineControls.set(hasOverflow);
    if (!hasOverflow) {
      this.cuisineDots.set([]);
      return;
    }
    const dotCount = Math.max(1, cuisineCount - perView + 1);
    this.cuisineDots.set(Array.from({ length: dotCount }, (_, index) => index));
  }

  cuisinePrevious(): void {
    this.cuisineSlider?.prev();
  }

  cuisineNext(): void {
    this.cuisineSlider?.next();
  }

  cuisineGoTo(index: number): void {
    this.cuisineSlider?.moveToIdx(index);
  }

  ngOnDestroy(): void {
    if (this.cuisineInitTimer) clearTimeout(this.cuisineInitTimer);
    if (this.resizeHandler) window.removeEventListener('resize', this.resizeHandler);
    this.cuisineSlider?.destroy();
  }

  onCuisineClick(cuisine: CuisineCategory): void {
    if (this.cuisineDragging) return;
    this.router.navigate(['/restaurants'], {
      queryParams: { cuisine: cuisine.name.toLowerCase() },
    });
  }


}
