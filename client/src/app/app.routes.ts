import { Routes } from '@angular/router';
import { Home } from './features/home/pages/home/home';

export const routes: Routes = [
    {
        path: '',
        component: Home
    },
    {
        path: 'restaurants',
        loadComponent: () => import('./features/restaurants/pages/restaurants/restaurants').then(m => m.Restaurants)
    },
    {
        path: 'restaurants/:id',
        loadComponent: () => import('./features/restaurant-details/pages/restaurant-details/restaurant-details').then(m => m.RestaurantDetails)
    },
    {
        path: 'bookings',
        loadComponent: () => import('./features/bookings/pages/bookings/bookings').then(m => m.Bookings)
    },
    {
        path: 'owner',
        loadComponent: () => import('./features/owner/pages/owner/owner').then(m => m.Owner)
    },
    {
        path: 'admin',
        loadComponent: () => import('./features/admin/pages/admin/admin').then(m => m.Admin)
    },
    {
        path: '**',
        redirectTo: ''
    }
];