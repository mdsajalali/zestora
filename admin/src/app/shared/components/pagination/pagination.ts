import { Component, computed, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, ChevronLeft, ChevronRight } from 'lucide-angular';

export type PaginationToken = number | 'ellipsis';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    @if (totalPages() > 1) {
      <nav
        aria-label="Pagination"
        class="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-outline-variant/20"
      >
        @if (totalItems() > 0) {
          <p class="text-xs text-on-primary-container">
            Showing
            <span class="font-semibold text-primary">{{ startItem() }}–{{ endItem() }}</span>
            of
            <span class="font-semibold text-primary">{{ totalItems() }}</span>
            <span class="mx-1.5 text-outline-variant">•</span>
            Page <span class="font-semibold text-primary">{{ currentPage() }}</span> of
            <span class="font-semibold text-primary">{{ totalPages() }}</span>
          </p>
        } @else {
          <p class="text-xs text-on-primary-container">
            Page <span class="font-semibold text-primary">{{ currentPage() }}</span> of
            <span class="font-semibold text-primary">{{ totalPages() }}</span>
          </p>
        }

        <div class="flex items-center gap-1.5 flex-wrap justify-center">
          <button
            type="button"
            (click)="goToPage(currentPage() - 1)"
            [disabled]="disabled() || currentPage() <= 1"
            aria-label="Previous page"
            class="inline-flex h-9 items-center gap-1 rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 text-xs font-semibold text-primary hover:border-secondary hover:bg-surface-container-low transition-soft disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <lucide-icon [img]="ChevronLeft" class="w-3.5 h-3.5"></lucide-icon>
            <span class="hidden sm:inline">Prev</span>
          </button>

          @for (token of pageTokens(); track $index) {
            @if (token === 'ellipsis') {
              <span
                class="inline-flex h-9 w-8 items-center justify-center text-xs font-semibold text-on-primary-container select-none"
                aria-hidden="true"
              >
                &hellip;
              </span>
            } @else {
              <button
                type="button"
                (click)="goToPage(token)"
                [disabled]="disabled()"
                [attr.aria-current]="token === currentPage() ? 'page' : null"
                [class.bg-primary]="token === currentPage()"
                [class.text-on-primary]="token === currentPage()"
                [class.border-primary]="token === currentPage()"
                [class.shadow-xs]="token === currentPage()"
                [class.bg-surface-container-lowest]="token !== currentPage()"
                [class.text-primary]="token !== currentPage()"
                [class.border-outline-variant/30]="token !== currentPage()"
                [class.hover:border-secondary]="token !== currentPage()"
                [class.hover:bg-surface-container-low]="token !== currentPage()"
                class="inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2.5 text-xs font-semibold transition-soft disabled:opacity-50 cursor-pointer"
              >
                {{ token }}
              </button>
            }
          }

          <button
            type="button"
            (click)="goToPage(currentPage() + 1)"
            [disabled]="disabled() || currentPage() >= totalPages()"
            aria-label="Next page"
            class="inline-flex h-9 items-center gap-1 rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 text-xs font-semibold text-primary hover:border-secondary hover:bg-surface-container-low transition-soft disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <span class="hidden sm:inline">Next</span>
            <lucide-icon [img]="ChevronRight" class="w-3.5 h-3.5"></lucide-icon>
          </button>
        </div>
      </nav>
    }
  `,
})
export class Pagination {
  readonly currentPage = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly totalItems = input<number>(0);
  readonly pageSize = input<number>(10);
  readonly disabled = input<boolean>(false);

  readonly pageChange = output<number>();

  readonly ChevronLeft = ChevronLeft;
  readonly ChevronRight = ChevronRight;

  readonly startItem = computed(() => {
    const total = this.totalItems();
    if (total === 0) return 0;
    return (this.currentPage() - 1) * this.pageSize() + 1;
  });

  readonly endItem = computed(() => {
    const total = this.totalItems();
    if (total === 0) return 0;
    return Math.min(this.currentPage() * this.pageSize(), total);
  });

  readonly pageTokens = computed<PaginationToken[]>(() => {
    const total = this.totalPages();
    const current = this.currentPage();

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    if (current <= 3) {
      return [1, 2, 3, 4, 'ellipsis', total];
    }

    if (current >= total - 2) {
      return [1, 'ellipsis', total - 3, total - 2, total - 1, total];
    }

    return [1, 'ellipsis', current - 1, current, current + 1, 'ellipsis', total];
  });

  goToPage(page: number): void {
    if (this.disabled()) return;
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) return;
    this.pageChange.emit(page);
  }
}
