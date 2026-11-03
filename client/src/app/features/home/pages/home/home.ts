import { ChangeDetectionStrategy, Component, HostListener, input, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';

/* ------------------------------------------------------------------ */
/* SVG ICONS (lucide style, static path data)                          */
/* ------------------------------------------------------------------ */
const ICONS: Record<string, string[]> = {
  search: ['M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16z', 'm21 21-4.3-4.3'],
  mapPin: ['M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z', 'M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  calendar: ['M8 2v4', 'M16 2v4', 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M3 10h18'],
  users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M22 21v-2a4 4 0 0 0-3-3.9', 'M16 3.1a4 4 0 0 1 0 7.8'],
  user: ['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2', 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  x: ['M18 6 6 18', 'm6 6 12 12'],
  logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'm16 17 5-5-5-5', 'M21 12H9'],
  dashboard: ['M3 3h7v9H3z', 'M14 3h7v5h-7z', 'M14 12h7v9h-7z', 'M3 16h7v5H3z'],
  shield: ['M20 13c0 5-3.5 7.5-7.7 8.97a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z'],
  mail: ['M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'm22 7-10 5L2 7'],
  lock: ['M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z', 'M7 11V7a5 5 0 0 1 10 0v4'],
  phone: ['M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z'],
  arrowRight: ['M5 12h14', 'm12 5 7 7-7 7'],
  star: ['M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z'],
  badgeCheck: ['M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z', 'm9 12 2 2 4-4'],
  armchair: ['M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3', 'M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z', 'M5 18v2', 'M19 18v2'],
  globe: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', 'M2 12h20', 'M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z'],
  share: ['M18 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', 'M6 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', 'M18 16a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', 'm8.6 13.5 6.8 4', 'm15.4 6.5-6.8 4'],
  utensils: ['M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2', 'M7 2v20', 'M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7'],
  fish: ['M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6z', 'M18 12v.5', 'M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33'],
  croissant: ['M4.6 13.1 3 17l4 4 3.9-1.6', 'M7 8l9 9', 'M14 4l6 6-3 3-6-6z'],
  building: ['M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z', 'M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2', 'M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2', 'M10 6h4', 'M10 10h4', 'M10 14h4', 'M10 18h4'],
  beef: ['M16.4 13.7A6.5 6.5 0 1 0 6.3 6.6c-1.7 1.7-1.7 4.4 0 6.1l5.2 5.2a4.3 4.3 0 0 0 6.1 0 4.3 4.3 0 0 0-1.2-4.2z'],
  leaf: ['M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z', 'M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12'],
};

/* ------------------------------------------------------------------ */
/* ICON COMPONENT                                                      */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'app-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      [attr.width]="size()"
      [attr.height]="size()"
      [attr.stroke-width]="stroke()"
    >
      @for (d of paths(); track $index) {
        <path [attr.d]="d" />
      }
    </svg>
  `,
  styles: [':host{display:inline-flex}'],
})
export class IconComponent {
  name = input.required<string>();
  size = input<number>(18);
  stroke = input<number>(2);
  paths = computed(() => ICONS[this.name()] ?? []);
}

/* ------------------------------------------------------------------ */
/* RESTAURANT CARD COMPONENT                                           */
/* ------------------------------------------------------------------ */
export interface Restaurant {
  _id: string;
  name: string;
  slug: string;
  description: string;
  cuisine: string;
  priceRange: string;
  rating: number;
  reviewCount: number;
  location: string;
  image: string;
  chef: string;
  tags: string[];
  exclusive: boolean;
}

@Component({
  selector: 'app-restaurant-card',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="group bg-white border border-outline-variant/20 hover:border-secondary transition-all duration-300 cursor-pointer flex flex-col">
      <div class="relative h-56 overflow-hidden bg-surface-container-low">
        <img [src]="restaurant().image" [alt]="restaurant().name" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
        @if (restaurant().exclusive) {
          <span class="absolute top-3 left-3 bg-primary text-white text-[10px] tracking-widest uppercase px-3 py-1">EXCLUSIVE</span>
        }
      </div>
      <div class="p-6 flex flex-col gap-3 flex-1">
        <div class="flex justify-between items-start gap-3">
          <h3 class="font-display text-xl text-primary">{{ restaurant().name }}</h3>
          <span class="flex items-center gap-1 text-sm text-secondary shrink-0">
            <app-icon name="star" [size]="14" />
            {{ restaurant().rating }}
          </span>
        </div>
        <p class="text-[11px] tracking-widest uppercase text-black/55">
          {{ restaurant().cuisine }} · {{ restaurant().priceRange }} · {{ restaurant().location }}
        </p>
        <p class="text-sm text-black/55 leading-relaxed line-clamp-3">{{ restaurant().description }}</p>
        <div class="flex flex-wrap gap-2 mt-auto pt-2">
          @for (tag of restaurant().tags.slice(0, 3); track tag) {
            <span class="text-[10px] border border-outline-variant/40 text-black/55 px-2 py-1">{{ tag }}</span>
          }
        </div>
      </div>
    </article>
  `,
})
export class RestaurantCardComponent {
  restaurant = input.required<Restaurant>();
}

/* ------------------------------------------------------------------ */
/* ROOT APP COMPONENT                                                  */
/* ------------------------------------------------------------------ */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [IconComponent, RestaurantCardComponent, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  /* ---------- Static data ---------- */
  readonly membershipImg = '/membership_section_img.png';

  readonly cuisines = [
    { name: 'Italian', icon: 'utensils', label: 'ITALIAN' },
    { name: 'Japanese', icon: 'fish', label: 'SUSHI' },
    { name: 'French', icon: 'croissant', label: 'FRENCH' },
    { name: 'Rooftop', icon: 'building', label: 'ROOFTOP' },
    { name: 'Steakhouse', icon: 'beef', label: 'STEAKHOUSE' },
    { name: 'Vegetarian', icon: 'leaf', label: 'VEGETARIAN' },
  ];

  readonly guestOptions = [1, 2, 4, 6, 8];

  readonly trending: Restaurant[] = [
    {
      _id: '6a32a3c50e88c825d8873f7d',
      name: "L'Essence",
      slug: 'l-essence',
      description:
        'An intimate, Parisian-inspired fine dining chamber wrapped in dark velvet and soft golden candle glow. L\'Essence specializes in meticulous plating of haute gastronomy.',
      cuisine: 'French',
      priceRange: '$$$$',
      rating: 4.9,
      reviewCount: 88,
      location: 'Manhattan, NY',
      image: '/restaurant_5.png',
      chef: 'Jean-Luc Picard',
      tags: ['Romantic', 'Velvet Booths', 'Candlelit', 'Haute Cuisine'],
      exclusive: false,
    },
    {
      _id: '6a32a3c50e88c825d8873f7a',
      name: 'Terraza Cielo',
      slug: 'terraza-cielo',
      description:
        'A sun-drenched rooftop oasis celebrating Italian and Mediterranean lifestyles, with panoramic skyline views, hand-crafted pastas and coastal seafood.',
      cuisine: 'Italian',
      priceRange: '$$$',
      rating: 4.7,
      reviewCount: 205,
      location: 'Manhattan, NY',
      image: '/restaurant_3.jpg',
      chef: 'Elena Rossi',
      tags: ['Rooftop', 'Skyline Views', 'Handmade Pasta', 'Craft Cocktails'],
      exclusive: false,
    },
    {
      _id: '6a32a3c50e88c825d8873f79',
      name: 'Kuro Omakase',
      slug: 'kuro-omakase',
      description:
        'An atmospheric, moody sanctuary of premium Japanese gastronomy. Seated at a polished basalt-stone counter, guests experience a deeply focused sushi omakase.',
      cuisine: 'Japanese',
      priceRange: '$$$$',
      rating: 4.8,
      reviewCount: 92,
      location: 'Manhattan, NY',
      image: '/restaurant_2.jpg',
      chef: 'Kenji Sato',
      tags: ['Omakase', 'Basalt Counter', 'Japanese', 'Zen Atmosphere'],
      exclusive: true,
    },
  ];

  readonly footerSections = [
    { title: 'COMPANY', links: ['About Us', 'Partner with Us', 'Careers'] },
    { title: 'LEGAL', links: ['Terms of Service', 'Privacy Policy', 'Cookies'] },
  ];
  readonly socialIcons = ['globe', 'share', 'mail'];
  readonly bottomLinks = ['Terms', 'Privacy'];

  readonly dummyUser = {
    name: 'Alex Mercer',
    email: 'alex@example.com',
    role: 'owner' as 'user' | 'owner' | 'admin',
  };

  /* ---------- Navbar state ---------- */
  readonly scrolled = signal(false);
  readonly mobileMenuOpen = signal(false);
  readonly dropdownOpen = signal(false);
  readonly user = signal<{ name: string; email: string; role: string } | null>(null);

  // Static "page" (this demo is one page, so Discover is always active)
  readonly onHome = true;
  readonly lightNav = computed(() => this.scrolled() || !this.onHome);

  /* ---------- Auth modal state ---------- */
  readonly authOpen = signal(false);
  readonly isLoginTab = signal(true);
  readonly formLoading = signal(false);
  readonly name = signal('');
  readonly email = signal('');
  readonly password = signal('');
  readonly phone = signal('');
  readonly isOwner = signal(false);

  /* ---------- Hero search state ---------- */
  readonly searchQuery = signal('');
  readonly location = signal('');
  readonly date = signal('');
  readonly guests = signal('2');

  /* ---------- Newsletter ---------- */
  readonly subscribed = signal(false);
  readonly toast = signal<string | null>(null);

  @HostListener('window:scroll')
  onScroll(): void {
    this.scrolled.set(window.scrollY > 30);
  }

  /* ---------- Helpers ---------- */
  value(e: Event): string {
    return (e.target as HTMLInputElement | HTMLSelectElement).value;
  }

  showToast(msg: string): void {
    this.toast.set(msg);
    setTimeout(() => this.toast.set(null), 3000);
  }

  /* ---------- Navbar actions ---------- */
  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  toggleDropdown(): void {
    this.dropdownOpen.update((v) => !v);
  }

  openAuth(loginTab = true): void {
    this.isLoginTab.set(loginTab);
    this.authOpen.set(true);
    this.mobileMenuOpen.set(false);
  }

  handleDashboardClick(): void {
    this.dropdownOpen.set(false);
    this.mobileMenuOpen.set(false);
    if (!this.user()) {
      this.openAuth(true);
    } else {
      this.showToast('Navigate to /dashboard');
    }
  }

  logout(): void {
    this.user.set(null);
    this.dropdownOpen.set(false);
    this.mobileMenuOpen.set(false);
  }

  /* ---------- Auth actions ---------- */
  closeAuth(): void {
    this.name.set('');
    this.email.set('');
    this.password.set('');
    this.phone.set('');
    this.isOwner.set(false);
    this.authOpen.set(false);
  }

  submitAuth(e: Event): void {
    e.preventDefault();
    this.formLoading.set(true);
    // Static demo: fake request
    setTimeout(() => {
      this.user.set({
        name: this.isLoginTab() ? this.dummyUser.name : this.name() || this.dummyUser.name,
        email: this.email() || this.dummyUser.email,
        role: this.isLoginTab() ? this.dummyUser.role : this.isOwner() ? 'owner' : 'user',
      });
      this.formLoading.set(false);
      this.closeAuth();
    }, 600);
  }

  /* ---------- Hero / cuisine ---------- */
  submitSearch(e: Event): void {
    e.preventDefault();
    const params = new URLSearchParams();
    if (this.searchQuery()) params.append('search', this.searchQuery());
    if (this.location()) params.append('location', this.location());
    if (this.date()) params.append('date', this.date());
    if (this.guests()) params.append('guests', this.guests());
    this.showToast('Navigate to /search?' + params.toString());
  }

  cuisineClick(name: string): void {
    this.showToast('Navigate to /search?cuisine=' + name);
  }

  /* ---------- Newsletter ---------- */
  subscribe(e: Event): void {
    e.preventDefault();
    this.subscribed.set(true);
    this.showToast('Thank you for joining the Culinary Inner Circle!');
  }
}