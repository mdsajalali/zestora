import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, Star } from 'lucide-angular';
import { Pagination } from '../../../../../../shared/components/pagination/pagination';
import { Owner } from '../owner';

@Component({
  selector: 'app-owner-reviews',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, Pagination],
  templateUrl: './owner-reviews.html',
  styleUrl: './owner-reviews.css',
})
export class OwnerReviews implements OnInit {
  readonly owner = inject(Owner);
  readonly Star = Star;

  ngOnInit(): void {
    this.owner.fetchOwnerReviews();
  }
}
