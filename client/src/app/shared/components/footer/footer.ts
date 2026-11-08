import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule, ConciergeBell, Globe, Share2, Mail } from 'lucide-angular';

@Component({
  selector: 'app-footer',
  imports: [CommonModule, RouterLink, LucideAngularModule],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
})
export class Footer {
  readonly ConciergeBell = ConciergeBell;
  readonly Globe = Globe;
  readonly Share2 = Share2;
  readonly Mail = Mail;

  currentYear: number = new Date().getFullYear();
}
