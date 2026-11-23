import { Routes } from '@angular/router';
import { Home } from './features/home/pages/home/home';
import { routeGuard } from './shared/guards/route-guard';

export const routes: Routes = [
    {
        path: '',
        component: Home,
        title: "Zestora | Premium Restaurant Booking & Fine Dining Club"
    },
    {
        path: 'restaurants',
        loadComponent: () => import('./features/restaurants/pages/restaurants/restaurants').then(m => m.Restaurants),
        title: 'Zestora | Restaurants'
    },
    {
        path: 'restaurant/:slug',
        loadComponent: () => import('./features/restaurant-details/pages/restaurant-details/restaurant-details').then(m => m.RestaurantDetails),
        title: 'Zestora | Restaurant Details'
    },
    {
        path: 'bookings',
        loadComponent: () => import('./features/bookings/pages/bookings/bookings').then(m => m.Bookings),
        canActivate: [routeGuard],
        data: { roles: ['user', 'owner', 'admin'] },
        title: 'Zestora | Bookings'
    },
    {
        path: 'booking/:slug',
        loadComponent: () => import('./features/bookings/pages/booking-confirmation/booking-confirmation').then(m => m.BookingConfirmation),
        canActivate: [routeGuard],
        data: { roles: ['user', 'owner', 'admin'] },
        title: 'Zestora | Confirm Booking'
    },
    {
        path: 'payment-success',
        loadComponent: () => import('./features/bookings/pages/payment-success/payment-success').then(m => m.PaymentSuccess),
        canActivate: [routeGuard],
        data: { roles: ['user', 'owner', 'admin'] },
        title: 'Zestora | Payment Success'
    },
    {
        path: 'payment-cancel',
        loadComponent: () => import('./features/bookings/pages/payment-cancel/payment-cancel').then(m => m.PaymentCancel),
        canActivate: [routeGuard],
        data: { roles: ['user', 'owner', 'admin'] },
        title: 'Zestora | Payment Cancelled'
    },
    {
        path: 'owner',
        loadComponent: () => import('./features/owner/pages/owner/owner').then(m => m.Owner),
        canActivate: [routeGuard],
        data: { roles: ['owner'] },
        title: 'Zestora | Owner Dashboard'
    },
    {
        path: 'admin',
        loadComponent: () => import('./features/admin/pages/admin/admin').then(m => m.Admin),
        canActivate: [routeGuard],
        data: { roles: ['admin'] },
        title: 'Zestora | Admin Dashboard'
    },
    {
        path: 'profile',
        loadComponent: () => import('./features/profile/pages/profile/profile').then(m => m.Profile),
        canActivate: [routeGuard],
        data: { roles: ['user', 'owner', 'admin'] },
        title: 'Zestora | Profile'
    },
    {
        path: '**',
        loadComponent: () => import('./features/not-found/pages/not-found/not-found').then(m => m.NotFound),
        title: 'Zestora | Page Not Found'
    }
];