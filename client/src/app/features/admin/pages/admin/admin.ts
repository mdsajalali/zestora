import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  LucideAngularModule,
  ShieldCheck,
  CheckCircle2,
  BarChart3,
  Check,
  X,
  Utensils,
  MapPin,
  Users
} from 'lucide-angular';

export interface PendingRequest {
  id: string;
  name: string;
  description: string;
  cuisine: string;
  city: string;
  capacity: string;
  ownerName: string;
  ownerEmail: string;
}

export interface RegisteredEstablishment {
  id: string;
  establishment: string;
  cuisineCity: string;
  ownerAccount: string;
  status: 'APPROVED' | 'SUSPENDED';
}

export interface BookingActivity {
  refCode: string;
  dinerName: string;
  dinerEmail: string;
  restaurant: string;
  details: string;
  status: 'CONFIRMED' | 'CANCELLED';
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class Admin {
  readonly ShieldCheck = ShieldCheck;
  readonly CheckCircle2 = CheckCircle2;
  readonly BarChart3 = BarChart3;
  readonly Check = Check;
  readonly X = X;
  readonly Utensils = Utensils;
  readonly MapPin = MapPin;
  readonly Users = Users;

  activeTab = signal<'approvals' | 'analytics'>('approvals');

  pendingRequests = signal<PendingRequest[]>([
    {
      id: 'p1',
      name: 'Sit sit mollitia a',
      description: 'Ea voluptate veniam',
      cuisine: 'Libero est ullamco v',
      city: 'Harum dolores anim o',
      capacity: '3 seats',
      ownerName: 'OWNERONE',
      ownerEmail: 'OWNERONE@GMAIL.COM'
    }
  ]);

  establishments = signal<RegisteredEstablishment[]>([
    { id: '1', establishment: 'My Restaurant World', cuisineCity: 'My Restaurant • Dhaka', ownerAccount: 'Restaurant', status: 'APPROVED' },
    { id: '2', establishment: 'Aliquid numquam ad u', cuisineCity: 'Ipsam voluptas volup • Corporis dolor totam', ownerAccount: 'One', status: 'APPROVED' },
    { id: '3', establishment: "L'Essence", cuisineCity: 'French • Manhattan, NY', ownerAccount: 'Marc Dubois', status: 'APPROVED' },
    { id: '4', establishment: 'Kuro Omakase', cuisineCity: 'Japanese • Manhattan, NY', ownerAccount: 'Marc Dubois', status: 'APPROVED' },
    { id: '5', establishment: 'Flora Garden', cuisineCity: 'Vegetarian • Manhattan, NY', ownerAccount: 'Marc Dubois', status: 'APPROVED' },
    { id: '6', establishment: 'Ember Grille', cuisineCity: 'Steakhouse • Manhattan, NY', ownerAccount: 'Marc Dubois', status: 'APPROVED' },
    { id: '7', establishment: "L'Artiste", cuisineCity: 'French • Manhattan, NY', ownerAccount: 'Marc Dubois', status: 'APPROVED' },
    { id: '8', establishment: 'Terraza Cielo', cuisineCity: 'Italian • Manhattan, NY', ownerAccount: 'Marc Dubois', status: 'APPROVED' }
  ]);

  recentBookings = signal<BookingActivity[]>([
    { refCode: 'GR-46383BCB', dinerName: 'Marc Dubois', dinerEmail: 'owner@example.com', restaurant: 'Flora Garden', details: '11/5/2026 at 13:00 PM • 2 Guests', status: 'CANCELLED' },
    { refCode: 'GR-9C0E6176', dinerName: 'Marc Dubois', dinerEmail: 'owner@example.com', restaurant: 'Flora Garden', details: '11/5/2026 at 13:00 PM • 2 Guests', status: 'CONFIRMED' },
    { refCode: 'GR-4D2054D1', dinerName: 'regular', dinerEmail: 'regular@gmail.com', restaurant: 'My Restaurant World', details: '11/2/2026 at 19:30 PM • 2 Guests', status: 'CANCELLED' },
    { refCode: 'GR-93076E98', dinerName: 'Sajal', dinerEmail: 'sajal@gmail.com', restaurant: 'Kuro Omakase', details: '11/2/2026 at 20:30 PM • 8 Guests', status: 'CONFIRMED' },
    { refCode: 'GR-65DC679C', dinerName: 'Sajal', dinerEmail: 'sajal@gmail.com', restaurant: 'Ember Grille', details: '11/12/2026 at 18:00 PM • 2 Guests', status: 'CANCELLED' },
    { refCode: 'GR-7B4555DF', dinerName: 'Sajal', dinerEmail: 'sajal@gmail.com', restaurant: 'Ember Grille', details: '11/12/2026 at 18:00 PM • 2 Guests', status: 'CANCELLED' }
  ]);

  pendingCount = computed(() => this.pendingRequests().length);

  switchTab(tab: 'approvals' | 'analytics'): void {
    this.activeTab.set(tab);
  }

  approveRequest(id: string): void {
    const req = this.pendingRequests().find(r => r.id === id);
    if (req) {
      this.pendingRequests.update(list => list.filter(r => r.id !== id));
      this.establishments.update(list => [
        {
          id: Date.now().toString(),
          establishment: req.name,
          cuisineCity: `${req.cuisine.substring(0, 15)} • ${req.city.substring(0, 15)}`,
          ownerAccount: req.ownerName,
          status: 'APPROVED'
        },
        ...list
      ]);
    }
  }

  rejectRequest(id: string): void {
    this.pendingRequests.update(list => list.filter(r => r.id !== id));
  }

  toggleEstablishmentStatus(id: string): void {
    this.establishments.update(list =>
      list.map(est => {
        if (est.id === id) {
          return {
            ...est,
            status: est.status === 'APPROVED' ? 'SUSPENDED' : 'APPROVED'
          };
        }
        return est;
      })
    );
  }

  onSignOut(): void {
    console.log('Admin signed out');
  }
}