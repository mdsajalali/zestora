import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import {
  LucideAngularModule,
  UtensilsCrossed,
  Fish,
  Croissant,
  Building2,
  Beef,
  Leaf,
  ArrowRight
} from 'lucide-angular';

export interface CuisineCategory {
  id: string;
  name: string;
  icon: string;
  link: string;
}

@Component({
  selector: 'app-cuisines',
  imports: [CommonModule, RouterLink, LucideAngularModule],
  templateUrl: './cuisines.html',
  styleUrl: './cuisines.css',
})
export class Cuisines {
  readonly ArrowRight = ArrowRight;
  readonly UtensilsCrossed = UtensilsCrossed;
  readonly Fish = Fish;
  readonly Croissant = Croissant;
  readonly Building2 = Building2;
  readonly Beef = Beef;
  readonly Leaf = Leaf;

  readonly cuisines = signal<CuisineCategory[]>([
    { id: '1', name: 'ITALIAN', icon: 'UtensilsCrossed', link: '/cuisine/italian' },
    { id: '2', name: 'SUSHI', icon: 'Fish', link: '/cuisine/sushi' },
    { id: '3', name: 'FRENCH', icon: 'Croissant', link: '/cuisine/french' },
    { id: '4', name: 'ROOFTOP', icon: 'Building2', link: '/cuisine/rooftop' },
    { id: '5', name: 'STEAKHOUSE', icon: 'Beef', link: '/cuisine/steakhouse' },
    { id: '6', name: 'VEGETARIAN', icon: 'Leaf', link: '/cuisine/vegetarian' }
  ]);

  private router = inject(Router);

  onCuisineClick(cuisine: CuisineCategory): void {
    this.router.navigate(['/restaurants'], {
      queryParams: { cuisine: cuisine.name.toLowerCase() },
    });
  }


}
