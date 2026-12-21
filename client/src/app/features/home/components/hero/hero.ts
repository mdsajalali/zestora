import { Component, computed, ElementRef, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../../../shared/services/api-service';
import {
  LucideAngularModule,
  Search,
  MapPin,
  Calendar,
  Users,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Clock,
  Minus,
  Plus,
} from 'lucide-angular';

interface QuickFilter {
  label: string;
  queryParams: Record<string, string>;
}

interface CalendarCell {
  iso: string;
  day: number;
  isCurrentMonth: boolean;
  isPast: boolean;
  isToday: boolean;
}

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class Hero {
  private readonly router = inject(Router);
  private readonly apiService = inject(ApiService);
  private readonly elementRef = inject(ElementRef);

  readonly Search = Search;
  readonly MapPin = MapPin;
  readonly Calendar = Calendar;
  readonly Users = Users;
  readonly ChevronDown = ChevronDown;
  readonly ChevronLeft = ChevronLeft;
  readonly ChevronRight = ChevronRight;
  readonly ArrowRight = ArrowRight;
  readonly Sparkles = Sparkles;
  readonly CheckCircle2 = CheckCircle2;
  readonly ShieldCheck = ShieldCheck;
  readonly Clock = Clock;
  readonly Minus = Minus;
  readonly Plus = Plus;

  readonly weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  readonly guestPresets = [1, 2, 3, 4, 6, 8];
  readonly todayDate = this.formatLocalDate(new Date());

  readonly quickFilters = signal<QuickFilter[]>([]);

  searchQuery = signal<string>('');
  locationQuery = signal<string>('');
  selectedDate = signal<string>(this.todayDate);
  selectedGuests = signal<number>(2);

  isDatePickerOpen = signal<boolean>(false);
  isGuestsPickerOpen = signal<boolean>(false);
  datePickerPlacement = signal<'bottom' | 'top'>('bottom');
  guestsPickerPlacement = signal<'bottom' | 'top'>('bottom');

  constructor() {
    this.fetchPopularCuisines();
  }

  private fetchPopularCuisines(): void {
    this.apiService
      .GET<{ cuisine: string; count: number }[]>('/restaurants/cuisines/counts')
      .then((response) => {
        const items = (response.data ?? [])
          .map((item) => item.cuisine?.trim())
          .filter((name): name is string => !!name)
          .slice(0, 6)
          .map((name) => ({
            label: name,
            queryParams: { cuisine: name.toLowerCase() },
          }));
        this.quickFilters.set(items);
      })
      .catch(() => {
        this.quickFilters.set([]);
      });
  }

  private readonly now = new Date();
  viewYear = signal<number>(this.now.getFullYear());
  viewMonth = signal<number>(this.now.getMonth());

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
    const iso = this.selectedDate();
    if (!iso) return 'Select date';
    const [y, m, d] = iso.split('-').map(Number);
    const parsed = new Date(y, (m || 1) - 1, d || 1);
    if (Number.isNaN(parsed.getTime())) return iso;

    const todayIso = this.todayDate;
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

  readonly guestsLabel = computed(() => {
    const count = this.selectedGuests();
    return `${count} ${count === 1 ? 'Guest' : 'Guests'}`;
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

  @HostListener('document:click')
  onDocumentClick(): void {
    if (this.isDatePickerOpen() || this.isGuestsPickerOpen()) {
      this.closePopovers();
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.closePopovers();
  }

  private formatLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  closePopovers(): void {
    this.isDatePickerOpen.set(false);
    this.isGuestsPickerOpen.set(false);
  }

  toggleDatePicker(event: Event): void {
    event.stopPropagation();
    const next = !this.isDatePickerOpen();
    this.isGuestsPickerOpen.set(false);
    if (next) {
      const trigger = event.currentTarget as HTMLElement | null;
      if (trigger) {
        const rect = trigger.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        this.datePickerPlacement.set(spaceBelow < 400 && spaceAbove > spaceBelow ? 'top' : 'bottom');
      }
      if (this.selectedDate()) {
        const [y, m] = this.selectedDate().split('-').map(Number);
        if (y && m) {
          this.viewYear.set(y);
          this.viewMonth.set(m - 1);
        }
      }
    }
    this.isDatePickerOpen.set(next);
  }

  toggleGuestsPicker(event: Event): void {
    event.stopPropagation();
    const next = !this.isGuestsPickerOpen();
    this.isDatePickerOpen.set(false);
    if (next) {
      const trigger = event.currentTarget as HTMLElement | null;
      if (trigger) {
        const rect = trigger.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        this.guestsPickerPlacement.set(spaceBelow < 320 && spaceAbove > spaceBelow ? 'top' : 'bottom');
      }
    }
    this.isGuestsPickerOpen.set(next);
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
    this.selectedDate.set(cell.iso);
    this.isDatePickerOpen.set(false);
  }

  selectQuickDate(offsetDays: number, event: Event): void {
    event.stopPropagation();
    const target = new Date();
    target.setDate(target.getDate() + offsetDays);
    this.selectedDate.set(this.formatLocalDate(target));
    this.viewYear.set(target.getFullYear());
    this.viewMonth.set(target.getMonth());
    this.isDatePickerOpen.set(false);
  }

  selectWeekend(event: Event): void {
    event.stopPropagation();
    const target = new Date();
    const day = target.getDay();
    const daysUntilSaturday = day === 6 ? 0 : (6 - day + 7) % 7;
    target.setDate(target.getDate() + daysUntilSaturday);
    this.selectedDate.set(this.formatLocalDate(target));
    this.viewYear.set(target.getFullYear());
    this.viewMonth.set(target.getMonth());
    this.isDatePickerOpen.set(false);
  }

  decrementGuests(event: Event): void {
    event.stopPropagation();
    this.selectedGuests.update((n) => Math.max(1, n - 1));
  }

  incrementGuests(event: Event): void {
    event.stopPropagation();
    this.selectedGuests.update((n) => Math.min(12, n + 1));
  }

  selectGuestPreset(count: number, event: Event): void {
    event.stopPropagation();
    this.selectedGuests.set(count);
    this.isGuestsPickerOpen.set(false);
  }

  onFindTable(event: Event): void {
    event.preventDefault();
    this.closePopovers();

    const queryParams: Record<string, string> = {};
    const search = this.searchQuery().trim();
    const location = this.locationQuery().trim();
    const date = this.selectedDate();
    const guests = String(this.selectedGuests());

    if (search) queryParams['search'] = search;
    if (location) queryParams['location'] = location;
    if (date) queryParams['date'] = date;
    if (guests) queryParams['guests'] = guests;

    void this.router.navigate(['/restaurants'], { queryParams });
  }

  onQuickFilter(filter: QuickFilter): void {
    this.closePopovers();
    void this.router.navigate(['/restaurants'], {
      queryParams: filter.queryParams,
    });
  }
}
