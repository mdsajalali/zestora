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
        path: '**',
        redirectTo: ''
    }
];