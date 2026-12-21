import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, CheckCircle2, Utensils, ArrowRight } from 'lucide-angular';

@Component({
  selector: 'app-premium-membership',
  imports: [CommonModule, RouterLink, LucideAngularModule],
  templateUrl: './premium-membership.html',
  styleUrl: './premium-membership.css',
})
export class PremiumMembership {
  readonly CheckCircle2 = CheckCircle2;
  readonly Utensils = Utensils;
  readonly ArrowRight = ArrowRight;
}
