import { Component, computed, ElementRef, HostListener, inject, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../../shared/services/api-service';
import { ToastService } from '../../../../shared/services/toast.service';
import { AuthModal } from '../../../../shared/components/auth-modal/auth-modal';
import { Pagination } from '../../../../shared/components/pagination/pagination';
import {
  LucideAngularModule,
  Star,
  MapPin,
  ChefHat,
  Utensils,
  Clock,
  Users,
  Calendar,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ShieldCheck,
} from 'lucide-angular';
import KeenSlider, { KeenSliderInstance } from 'keen-slider';

export interface Review {
  id: string;
  author: string;
  userId: string;
  date: string;
  rating: number;
  comment: string;
}

export interface IRestaurantDetails {
  id: string;
  slug: string;
  title: string;
  cuisine: string;
  tags: string[];
  rating: number;
  reviewsCount: number;
  priceRange: string;
  heroImage: string;
  chef: string;
  openingHours: string;
  about: string;
  address: string;
  phone: string;
  galleryImages: string[];
  availableTimes: string[];
  totalSeats: number;
  reviews: Review[];
}

interface AvailabilitySlot {
  time: string;
  availableSeats: number;
  isAvailable: boolean;
  isPast?: boolean;
}

interface CalendarCell {
  iso: string;
  day: number;
  isCurrentMonth: boolean;
  isPast: boolean;
  isToday: boolean;
}

@Component({
  selector: 'app-restaurant-details',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, AuthModal, Pagination],
  templateUrl: './restaurant-details.html',
  styleUrl: './restaurant-details.css',
})
export class RestaurantDetails implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly apiService = inject(ApiService);
  private readonly toast = inject(ToastService);
  private readonly elementRef = inject(ElementRef);
  private gallerySlider?: KeenSliderInstance;
  private galleryInitTimer?: ReturnType<typeof setTimeout>;
  private galleryResizeHandler?: () => void;

  readonly Star = Star;
  readonly MapPin = MapPin;
  readonly ChefHat = ChefHat;
  readonly Utensils = Utensils;
  readonly Clock = Clock;
  readonly Users = Users;
  readonly Calendar = Calendar;
  readonly Plus = Plus;
  readonly X = X;
  readonly ChevronLeft = ChevronLeft;
  readonly ChevronRight = ChevronRight;
  readonly ChevronDown = ChevronDown;
  readonly ShieldCheck = ShieldCheck;
  readonly weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  isDatePickerOpen = signal<boolean>(false);
  datePickerPlacement = signal<'bottom' | 'top'>('bottom');
  viewYear = signal<number>(new Date().getFullYear());
  viewMonth = signal<number>(new Date().getMonth());

  readonly monthLabel = computed(() => {
    const date = new Date(this.viewYear(), this.viewMonth(), 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  });

  readonly canGoPrevMonth = computed(() => {
    const today = new Date();
    return (
      this.viewYear() > today.getFullYear()
      || (this.viewYear() === today.getFullYear() && this.viewMonth() > today.getMonth())
    );
  });

  readonly formattedDateLabel = computed(() => {
    const iso = this.reservationDate();
    if (!iso) return 'Select date';
    const [y, m, d] = iso.split('-').map(Number);
    const parsed = new Date(y, (m || 1) - 1, d || 1);
    if (Number.isNaN(parsed.getTime())) return iso;

    const todayIso = this.getTodayDate();
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowIso = this.formatLocalDate(tomorrow);

    const shortDate = parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    if (iso === todayIso) return `Today, ${shortDate}`;
    if (iso === tomorrowIso) return `Tomorrow, ${shortDate}`;
    return parsed.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  });

  readonly calendarCells = computed<CalendarCell[]>(() => {
    const year = this.viewYear();
    const month = this.viewMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTime = today.getTime();
    const cells: CalendarCell[] = [];

    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const date = new Date(year, month - 1, daysInPrevMonth - i);
      cells.push({
        iso: this.formatLocalDate(date),
        day: date.getDate(),
        isCurrentMonth: false,
        isPast: date.getTime() < todayTime,
        isToday: date.getTime() === todayTime,
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      cells.push({
        iso: this.formatLocalDate(date),
        day,
        isCurrentMonth: true,
        isPast: date.getTime() < todayTime,
        isToday: date.getTime() === todayTime,
      });
    }

    const trailing = (7 - (cells.length % 7)) % 7;
    for (let day = 1; day <= trailing; day++) {
      const date = new Date(year, month + 1, day);
      cells.push({
        iso: this.formatLocalDate(date),
        day,
        isCurrentMonth: false,
        isPast: date.getTime() < todayTime,
        isToday: date.getTime() === todayTime,
      });
    }

    return cells;
  });
  galleryCurrentSlide = signal(0);
  galleryDots = signal<number[]>([]);
  showGalleryControls = signal(false);

  partySize = signal<number | string>(2);
  partySizeTouched = signal<boolean>(false);
  bookingSubmitted = signal<boolean>(false);
  reservationDate = signal<string>('');

  readonly partySizeError = computed<string>(() => {
    const raw = this.partySize();
    if (raw === '' || raw === null || raw === undefined) {
      return 'Number of guests is required.';
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 1) {
      return 'Number of guests must be at least 1 (0 is not allowed).';
    }
    const maxSeats = this.getMaximumPartySize();
    if (maxSeats > 0 && parsed > maxSeats) {
      return `Maximum ${maxSeats} ${maxSeats === 1 ? 'guest' : 'guests'} allowed for this slot.`;
    }
    return '';
  });

  readonly isPartySizeValid = computed<boolean>(() => !this.partySizeError());
  readonly dateError = computed<string>(() =>
    !this.reservationDate() ? 'Please select a reservation date.' : '',
  );
  readonly timeError = computed<string>(() =>
    !this.selectedTime() ? 'Please select an available dining time.' : '',
  );
  readonly allSlotsExpiredForDate = computed<boolean>(() => {
    if (this.loadingSlots() || this.slotsError()) return false;
    const slots = this.slotsAvailability();
    return slots.length > 0 && slots.every((slot) => Boolean(slot.isPast));
  });
  readonly openSlotCountForDate = computed<number>(() =>
    this.slotsAvailability().filter((slot) => !slot.isPast && slot.isAvailable).length,
  );
  selectedTime = signal<string>('');
  slotsAvailability = signal<AvailabilitySlot[]>([]);
  loading = signal<boolean>(true);
  loadingSlots = signal<boolean>(false);
  loadingReviews = signal<boolean>(false);
  submittingReview = signal<boolean>(false);
  reviewError = signal<string>('');
  reviewsLoadError = signal<string>('');
  slotsError = signal<string>('');
  currentUserId = signal<string>('');
  checkingReviewEligibility = signal<boolean>(false);
  canLeaveReview = signal<boolean>(false);
  hasCompletedBooking = signal<boolean>(false);
  hasReviewed = signal<boolean>(false);
  reviewEligibilityMessage = signal<string>('');
  readonly reviewPageSize = 5;
  reviewPage = signal<number>(1);
  reviewTotalPages = signal<number>(1);
  reviewTotalCount = signal<number>(0);
  visibleReviewCount = signal<number>(5);
  isEditingReview = signal<boolean>(false);
  errorMessage = signal<string>('');
  reservationMessage = signal<string>('');
  reservationError = signal<string>('');

  isReviewModalOpen = signal<boolean>(false);
  isAuthModalOpen = signal<boolean>(false);
  pendingReservationRedirect = signal<boolean>(false);
  preferredSlot = signal<string>('');
  lightboxImageIndex = signal<number | null>(null);
  private galleryPointerX = 0;
  private galleryPointerY = 0;

  restaurant = signal<IRestaurantDetails | null>(null);

  newReviewAuthor = signal<string>('');
  newReviewRating = signal<number>(5);
  newReviewComment = signal<string>('');

  constructor() {
    const today = new Date();
    const localDate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');
    this.reservationDate.set(localDate);

    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      this.partySize.set(this.parseGuestCount(params.get('guests')));

      const queryDate = params.get('date');
      if (queryDate && /^\d{4}-\d{2}-\d{2}$/.test(queryDate) && queryDate >= this.getTodayDate()) {
        this.reservationDate.set(queryDate);
      }

      const querySlot = params.get('slot')?.trim() ?? '';
      if (querySlot) {
        this.preferredSlot.set(querySlot);
      }
    });

    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const slug = params.get('slug');
      if (slug) this.fetchRestaurant(slug);
    });
    if (localStorage.getItem('accessToken')) {
      this.fetchCurrentUser();
    }
  }

  private fetchRestaurant(slug: string): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.apiService.GET<any>(`/restaurants/${slug}`)
      .then(response => this.applyRestaurant(response.data, slug))
      .catch(async () => {
        // Support existing listing links that may still pass a MongoDB ID.
        try {
          const response = await this.apiService.GET<any[]>('/restaurants');
          const match = (response.data ?? []).find(item =>
            item._id === slug || item.slug === slug
          );
          if (!match) throw new Error('Restaurant not found');
          this.applyRestaurant(match, slug);
        } catch (error: any) {
          console.error('Error fetching restaurant:', error);
          this.errorMessage.set(error?.response?.data?.message || 'Restaurant not found');
        } finally {
          this.loading.set(false);
        }
      });
  }

  private applyRestaurant(source: any, routeSlug: string): void {
    const mapped: IRestaurantDetails = {
      id: source._id ?? source.id,
      slug: source.slug ?? routeSlug,
      title: source.name ?? source.title ?? 'Restaurant',
      cuisine: source.cuisine ?? 'Dining',
      tags: Array.isArray(source.tags) ? source.tags : [],
      rating: Number(source.rating ?? 0),
      reviewsCount: Number(source.reviewCount ?? source.reviewsCount ?? 0),
      priceRange: source.priceRange ?? '$$',
      heroImage: source.image ?? source.heroImage ?? '/restaurant_1.png',
      chef: source.chef ?? 'Executive Chef',
      openingHours: source.openingHours ?? 'Available for reservations',
      about: source.description ?? source.about ?? 'A memorable dining experience.',
      address: source.address ?? source.location ?? '',
      phone: source.phone ?? '',
      galleryImages: Array.isArray(source.galleryImages) ? source.galleryImages : [],
      availableTimes: source.availableSlots ?? [],
      totalSeats: Number(source.totalSeats ?? 20),
      reviews: Array.isArray(source.reviews) ? source.reviews : [],
    };

    this.restaurant.set(mapped);
    this.selectedTime.set(mapped.availableTimes[0] ?? '');
    this.loading.set(false);
    this.initGallerySlider();
    this.fetchReviews();
    this.fetchAvailability();
    if (localStorage.getItem('accessToken')) {
      this.fetchReviewEligibility();
    }
  }

  fetchReviews(page = 1): void {
    const current = this.restaurant();
    if (!current?.slug) return;

    this.loadingReviews.set(true);
    this.reviewsLoadError.set('');
    this.apiService
      .GET<any>(
        `/restaurants/${encodeURIComponent(current.slug)}/reviews?page=${page}&limit=${this.reviewPageSize}`,
      )
      .then(response => {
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

        const reviews = list.map(review => ({
          id: review._id,
          author: review.user?.name ?? 'Guest',
          userId: String(review.user?._id ?? ''),
          date: this.formatReviewDate(review.createdAt),
          rating: Number(review.rating),
          comment: review.comment,
          ownerReply: review.ownerReply?.text
            ? {
                text: review.ownerReply.text,
                date: this.formatReviewDate(review.ownerReply.repliedAt),
              }
            : undefined,
        }));

        const totalReviews = pagination?.totalItems ?? reviews.length;

        this.reviewPage.set(pagination?.currentPage ?? page);
        this.reviewTotalPages.set(pagination?.totalPages ?? 1);
        this.reviewTotalCount.set(totalReviews);

        this.restaurant.update(curr => curr ? {
          ...curr,
          reviews,
          reviewsCount: totalReviews,
          rating: curr.rating || (reviews.length
            ? Math.round(
                (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length) * 10,
              ) / 10
            : 0),
        } : curr);
        this.fetchCurrentUser();
      })
      .catch(error => {
        console.error('Error fetching reviews:', error);
        this.reviewsLoadError.set(
          error?.response?.data?.message || 'Unable to load guest reviews right now.',
        );
      })
      .finally(() => this.loadingReviews.set(false));
  }

  onReviewPageChange(page: number): void {
    this.fetchReviews(page);
  }

  private formatReviewDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? 'Recently'
      : date.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
  }

  fetchAvailability(): void {
    const current = this.restaurant();
    if (!current?.id || !this.reservationDate()) return;

    this.loadingSlots.set(true);
    this.slotsError.set('');
    const tzOffset = new Date().getTimezoneOffset();
    this.apiService
      .GET<AvailabilitySlot[]>(
        `/restaurants/${current.id}/availability?date=${encodeURIComponent(this.reservationDate())}&tzOffset=${encodeURIComponent(String(tzOffset))}`
      )
      .then(response => {
        const slots = response.data ?? [];
        this.slotsAvailability.set(slots);
        const times = slots.map(slot => slot.time);
        this.restaurant.update(curr => curr ? { ...curr, availableTimes: times } : curr);
        const currentSelected = this.selectedTime();
        const preferred = this.preferredSlot();
        if (preferred && times.includes(preferred) && this.isSlotAvailable(preferred)) {
          this.selectedTime.set(preferred);
          this.preferredSlot.set('');
        } else {
          const isCurrentStillAvailable =
            !!currentSelected &&
            times.includes(currentSelected) &&
            this.isSlotAvailable(currentSelected);
          if (!isCurrentStillAvailable) {
            this.selectedTime.set(times.find(time => this.isSlotAvailable(time)) ?? '');
          }
        }
      })
      .catch(error => {
        console.error('Error fetching availability:', error);
        this.slotsAvailability.set([]);
        this.slotsError.set(
          error?.response?.data?.message || 'Unable to load live seat availability. Please try again.',
        );
      })
      .finally(() => this.loadingSlots.set(false));
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    if (this.isDatePickerOpen()) {
      this.isDatePickerOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.lightboxImageIndex() !== null) {
      this.closeGalleryLightbox();
      return;
    }
    if (this.isDatePickerOpen()) {
      this.isDatePickerOpen.set(false);
    }
  }

  @HostListener('document:keydown.arrowleft', ['$event'])
  onArrowLeft(event: Event): void {
    if (this.lightboxImageIndex() !== null) {
      this.lightboxPrev(event);
    }
  }

  @HostListener('document:keydown.arrowright', ['$event'])
  onArrowRight(event: Event): void {
    if (this.lightboxImageIndex() !== null) {
      this.lightboxNext(event);
    }
  }

  onGalleryPointerDown(event: PointerEvent): void {
    this.galleryPointerX = event.clientX;
    this.galleryPointerY = event.clientY;
  }

  openGalleryLightbox(index: number, event?: MouseEvent): void {
    if (event && event.detail > 0) {
      const moved = Math.hypot(
        event.clientX - this.galleryPointerX,
        event.clientY - this.galleryPointerY,
      );
      if (moved > 8) return;
    }
    this.lightboxImageIndex.set(index);
  }

  closeGalleryLightbox(): void {
    this.lightboxImageIndex.set(null);
  }

  lightboxPrev(event: Event): void {
    event.stopPropagation();
    const images = this.restaurant()?.galleryImages ?? [];
    const current = this.lightboxImageIndex();
    if (!images.length || current === null) return;
    this.lightboxImageIndex.set((current - 1 + images.length) % images.length);
  }

  lightboxNext(event: Event): void {
    event.stopPropagation();
    const images = this.restaurant()?.galleryImages ?? [];
    const current = this.lightboxImageIndex();
    if (!images.length || current === null) return;
    this.lightboxImageIndex.set((current + 1) % images.length);
  }

  private formatLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  toggleDatePicker(event: Event): void {
    event.stopPropagation();
    const next = !this.isDatePickerOpen();
    if (next) {
      const trigger = event.currentTarget as HTMLElement | null;
      if (trigger) {
        const rect = trigger.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        this.datePickerPlacement.set(spaceBelow < 400 && spaceAbove > spaceBelow ? 'top' : 'bottom');
      }
      if (this.reservationDate()) {
        const [y, m] = this.reservationDate().split('-').map(Number);
        if (y && m) {
          this.viewYear.set(y);
          this.viewMonth.set(m - 1);
        }
      }
    }
    this.isDatePickerOpen.set(next);
  }

  prevMonth(event: Event): void {
    event.stopPropagation();
    if (!this.canGoPrevMonth()) return;
    if (this.viewMonth() === 0) {
      this.viewMonth.set(11);
      this.viewYear.update((y) => y - 1);
    } else {
      this.viewMonth.update((m) => m - 1);
    }
  }

  nextMonth(event: Event): void {
    event.stopPropagation();
    if (this.viewMonth() === 11) {
      this.viewMonth.set(0);
      this.viewYear.update((y) => y + 1);
    } else {
      this.viewMonth.update((m) => m + 1);
    }
  }

  selectDateCell(cell: CalendarCell, event: Event): void {
    event.stopPropagation();
    if (cell.isPast) return;
    this.isDatePickerOpen.set(false);
    this.onReservationDateChange(cell.iso);
  }

  selectQuickDate(offsetDays: number, event: Event): void {
    event.stopPropagation();
    const target = new Date();
    target.setDate(target.getDate() + offsetDays);
    this.viewYear.set(target.getFullYear());
    this.viewMonth.set(target.getMonth());
    this.isDatePickerOpen.set(false);
    this.onReservationDateChange(this.formatLocalDate(target));
  }

  selectWeekend(event: Event): void {
    event.stopPropagation();
    const target = new Date();
    const day = target.getDay();
    const daysUntilSaturday = day === 6 ? 0 : (6 - day + 7) % 7;
    target.setDate(target.getDate() + daysUntilSaturday);
    this.viewYear.set(target.getFullYear());
    this.viewMonth.set(target.getMonth());
    this.isDatePickerOpen.set(false);
    this.onReservationDateChange(this.formatLocalDate(target));
  }

  onReservationDateChange(date: string): void {
    this.reservationDate.set(date);
    this.fetchAvailability();
  }

  onAuthenticated(): void {
    this.isAuthModalOpen.set(false);
    this.fetchCurrentUser();
    this.fetchReviewEligibility();

    if (this.pendingReservationRedirect()) {
      this.pendingReservationRedirect.set(false);
      this.navigateToBookingConfirmation();
    }
  }

  isSignedIn(): boolean {
    return typeof localStorage !== 'undefined' && !!localStorage.getItem('accessToken');
  }

  private fetchReviewEligibility(): void {
    const current = this.restaurant();
    if (!current?.slug || !this.isSignedIn()) {
      this.canLeaveReview.set(false);
      this.hasCompletedBooking.set(false);
      this.hasReviewed.set(false);
      this.reviewEligibilityMessage.set('');
      return;
    }

    this.checkingReviewEligibility.set(true);
    this.apiService
      .GET<{
        canReview: boolean;
        hasCompletedBooking: boolean;
        hasReviewed: boolean;
        reason?: string | null;
      }>(`/restaurants/${encodeURIComponent(current.slug)}/reviews/eligibility`)
      .then(response => {
        const data = response.data;
        this.canLeaveReview.set(Boolean(data?.canReview));
        this.hasCompletedBooking.set(Boolean(data?.hasCompletedBooking));
        this.hasReviewed.set(Boolean(data?.hasReviewed));
        this.reviewEligibilityMessage.set(data?.reason ?? '');
      })
      .catch(error => {
        console.error('Error checking review eligibility:', error);
        this.canLeaveReview.set(false);
      })
      .finally(() => this.checkingReviewEligibility.set(false));
  }

  getVisibleReviews(reviews: Review[]): Review[] {
    return reviews.slice(0, this.visibleReviewCount());
  }

  showMoreReviews(): void {
    this.visibleReviewCount.update(count => count + 5);
  }

  showLessReviews(): void {
    this.visibleReviewCount.set(5);
  }

  isOwnReview(review: Review): boolean {
    return !!this.currentUserId() && review.userId === this.currentUserId();
  }

  openEditReview(review: Review): void {
    this.isEditingReview.set(true);
    this.newReviewRating.set(review.rating);
    this.newReviewComment.set(review.comment);
    this.reviewError.set('');
    this.isReviewModalOpen.set(true);
  }

  isSlotPast(time: string): boolean {
    const slot = this.slotsAvailability().find(item => item.time === time);
    if (slot?.isPast !== undefined) return slot.isPast;

    const iso = this.reservationDate();
    if (!iso) return false;
    const [y, m, d] = iso.split('-').map(Number);
    const [hours, minutes] = String(time).trim().split(':').map(Number);
    if (!y || !m || !d || !Number.isFinite(hours) || !Number.isFinite(minutes)) return false;

    const slotLocalMs = new Date(y, m - 1, d, hours, minutes, 0, 0).getTime();
    return Date.now() > slotLocalMs - 30 * 60_000;
  }

  isSlotAvailable(time: string): boolean {
    if (this.isSlotPast(time)) return false;
    const slot = this.slotsAvailability().find(item => item.time === time);
    if (!slot) return false;
    const guests = this.getPartySizeNumber();
    if (guests < 1) return slot.isAvailable;
    return slot.isAvailable && guests <= slot.availableSeats;
  }

  getAvailableSeats(time: string): number | null {
    const slot = this.slotsAvailability().find(item => item.time === time);
    return slot ? slot.availableSeats : null;
  }

  isSlotSoldOut(time: string): boolean {
    if (this.isSlotPast(time)) return false;
    const slot = this.slotsAvailability().find(item => item.time === time);
    return !!slot && slot.availableSeats <= 0;
  }

  getPartySizeNumber(): number {
    const raw = this.partySize();
    if (raw === '' || raw === null || raw === undefined) return 0;
    const partySize = Number(raw);
    return Number.isInteger(partySize) && partySize > 0 ? partySize : 0;
  }

  private parseGuestCount(value: string | null): number {
    if (value === null) return 2;
    const guests = Number(value);
    return Number.isSafeInteger(guests) && guests > 0 ? guests : 2;
  }

  getTodayDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  selectTime(time: string): void {
    if (!this.isSlotAvailable(time)) return;
    this.selectedTime.set(time);
    this.reservationError.set('');
  }

  onPartySizeChange(value: number | string | null): void {
    this.partySizeTouched.set(true);
    this.partySize.set(value ?? '');
    this.reservationError.set('');

    const parsed = this.getPartySizeNumber();
    if (parsed < 1) return;

    const current = this.selectedTime();
    if (current && !this.isSlotAvailable(current)) {
      const available = this.getAvailableSeats(current);
      if (available !== null && parsed > available) {
        this.reservationError.set(
          `Only ${available} ${available === 1 ? 'seat' : 'seats'} are available for this time.`,
        );
      }
      this.selectedTime.set('');
    }
  }

  getMaximumPartySize(): number {
    const current = this.selectedTime();
    const selectedSlot = this.slotsAvailability().find(slot => slot.time === current);
    if (selectedSlot) return selectedSlot.availableSeats;
    return this.restaurant()?.totalSeats ?? 20;
  }

  private initGallerySlider(): void {
    if (this.galleryInitTimer) clearTimeout(this.galleryInitTimer);
    if (this.galleryResizeHandler) {
      window.removeEventListener('resize', this.galleryResizeHandler);
    }
    this.galleryInitTimer = setTimeout(() => {
      const element = this.elementRef.nativeElement.querySelector('.restaurant-gallery-slider') as HTMLElement | null;
      if (!element) return;

      this.gallerySlider?.destroy();
      const imageCount = this.restaurant()?.galleryImages.length ?? 0;
      this.gallerySlider = new KeenSlider(element, {
        loop: imageCount > this.getGalleryPerView(),
        slides: {
          perView: 1,
          spacing: 12,
        },
        breakpoints: {
          '(min-width: 640px)': {
            slides: {
              perView: 2,
              spacing: 14,
            },
          },
          '(min-width: 1024px)': {
            slides: {
              perView: 3,
              spacing: 14,
            },
          },
        },
        slideChanged: slider => {
          this.galleryCurrentSlide.set(slider.track.details.rel);
        },
      });
      const slideCount = this.gallerySlider.track.details.slides.length;
      this.updateGalleryControls(slideCount);
      this.galleryResizeHandler = () => this.updateGalleryControls(slideCount);
      window.addEventListener('resize', this.galleryResizeHandler);
    }, 0);
  }

  private getGalleryPerView(): number {
    if (window.innerWidth >= 1024) return 3;
    if (window.innerWidth >= 640) return 2;
    return 1;
  }

  private updateGalleryControls(slideCount: number): void {
    const perView = this.getGalleryPerView();
    const hasSliderOverflow = slideCount > perView;
    this.showGalleryControls.set(hasSliderOverflow);
    if (!hasSliderOverflow) {
      this.galleryDots.set([]);
      return;
    }
    const dotCount = Math.max(1, slideCount - perView + 1);
    this.galleryDots.set(Array.from({ length: dotCount }, (_, index) => index));
  }

  galleryPrevious(): void {
    this.gallerySlider?.prev();
  }

  galleryNext(): void {
    this.gallerySlider?.next();
  }

  galleryGoTo(index: number): void {
    this.gallerySlider?.moveToIdx(index);
  }

  ngOnDestroy(): void {
    if (this.galleryInitTimer) clearTimeout(this.galleryInitTimer);
    if (this.galleryResizeHandler) {
      window.removeEventListener('resize', this.galleryResizeHandler);
    }
    this.gallerySlider?.destroy();
  }

  setRating(rating: number): void {
    this.newReviewRating.set(rating);
  }

  toggleReviewModal(): void {
    if (!this.isSignedIn()) {
      this.pendingReservationRedirect.set(false);
      this.isAuthModalOpen.set(true);
      return;
    }
    this.reviewError.set('');
    if (!this.isReviewModalOpen()) {
      const ownReview = this.restaurant()?.reviews.find(
        review => this.isOwnReview(review),
      );
      if (ownReview) {
        this.openEditReview(ownReview);
      } else {
        if (!this.canLeaveReview()) {
          this.reviewEligibilityMessage.set(
            'Only verified diners with a completed booking at this restaurant can leave a review.',
          );
          return;
        }
        this.isEditingReview.set(false);
        this.newReviewRating.set(5);
        this.newReviewComment.set('');
        this.isReviewModalOpen.set(true);
      }
    } else {
      this.isReviewModalOpen.set(false);
      this.isEditingReview.set(false);
    }
    this.fetchCurrentUser();
  }

  private fetchCurrentUser(): void {
    this.apiService.GET<any>('/auth/me')
      .then(response => {
        const user = response.data?.data ?? response.data;
        if (user?.name) this.newReviewAuthor.set(user.name);
        if (user?._id) {
          const userId = String(user._id);
          this.currentUserId.set(userId);
          const ownReview = this.restaurant()?.reviews.find(review => review.userId === userId);
          this.isEditingReview.set(!!ownReview);
        }
      })
      .catch(error => console.error('Error fetching review author:', error));
  }

  addReview(): void {
    const comment = this.newReviewComment().trim();
    const current = this.restaurant();
    if (!current) return;
    if (comment.length < 2) {
      this.reviewError.set('Please write at least 2 characters.');
      this.toast.warning('Please write at least 2 characters for your review.', 'Check this');
      return;
    }

    this.submittingReview.set(true);
    this.reviewError.set('');
    const wasEditing = this.isEditingReview();
    const endpoint = `/restaurants/${encodeURIComponent(current.slug)}/reviews`;
    const request = wasEditing
      ? this.apiService.PUT<any>(endpoint, {
          rating: this.newReviewRating(),
          comment,
        })
      : this.apiService.POST<any>(endpoint, {
          rating: this.newReviewRating(),
          comment,
        });

    request.then(() => {
      this.newReviewComment.set('');
      this.newReviewRating.set(5);
      this.isReviewModalOpen.set(false);
      this.isEditingReview.set(false);
      this.toast.success(
        wasEditing ? 'Your review has been updated.' : 'Thank you for sharing your experience!',
        wasEditing ? 'Review updated' : 'Review submitted',
      );
      this.fetchReviews();
      this.fetchReviewEligibility();
    }).catch(error => {
      const message = error?.response?.data?.message || 'Unable to submit review.';
      this.reviewError.set(message);
      this.toast.error(message, 'Review failed');
    }).finally(() => this.submittingReview.set(false));
  }

  onLoginToReserve(event: Event): void {
    event.preventDefault();
    this.bookingSubmitted.set(true);
    this.partySizeTouched.set(true);

    const current = this.restaurant();
    if (!current) return;

    if (this.partySizeError()) {
      this.reservationError.set(this.partySizeError());
      return;
    }

    if (!this.reservationDate()) {
      this.reservationError.set('Please select a reservation date.');
      return;
    }

    if (!this.selectedTime()) {
      this.reservationError.set('Please select an available dining time.');
      return;
    }

    const availabilitySlot = this.slotsAvailability().find(item => item.time === this.selectedTime());
    const partySize = this.getPartySizeNumber();
    if (partySize < 1) {
      this.reservationError.set('Number of guests must be at least 1.');
      return;
    }
    if (availabilitySlot && partySize > availabilitySlot.availableSeats) {
      this.reservationError.set(
        `Only ${availabilitySlot.availableSeats} ${availabilitySlot.availableSeats === 1 ? 'seat' : 'seats'} are available for this time.`,
      );
      return;
    }

    const token = localStorage.getItem('accessToken');
    if (!token) {
      this.pendingReservationRedirect.set(true);
      this.isAuthModalOpen.set(true);
      return;
    }

    this.navigateToBookingConfirmation();
  }

  private navigateToBookingConfirmation(): void {
    const current = this.restaurant();
    const partySize = this.getPartySizeNumber();
    if (!current || partySize < 1 || !this.selectedTime() || !this.reservationDate()) {
      return;
    }

    const encodedSlot = encodeURIComponent(this.selectedTime());
    const date = encodeURIComponent(this.reservationDate());

    this.router.navigateByUrl(
      `/booking/${encodeURIComponent(current.slug)}?slot=${encodedSlot}&date=${date}&guests=${partySize}`
    );
  }
}
