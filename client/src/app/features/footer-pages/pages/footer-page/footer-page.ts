import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

type FooterPageKey = 'about' | 'partner' | 'terms' | 'privacy' | 'cookies';

@Component({
  selector: 'app-footer-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './footer-page.html',
  styleUrl: './footer-page.css',
})
export class FooterPage {
  private readonly route = inject(ActivatedRoute);
  readonly page = signal<FooterPageKey>('about');

  readonly partners = [
    { name: 'THE RESERVE', mark: 'TR' },
    { name: 'Gourmet Club', mark: 'GC' },
    { name: 'EPICURE', mark: 'E' },
    { name: 'TABLE & GLOBE', mark: 'TG' },
    { name: 'FINE DINING', mark: 'FD' },
    { name: 'SAVOUR', mark: 'S' },
  ];

  constructor() {
    this.route.data.pipe(takeUntilDestroyed()).subscribe(data => {
      const key = data['page'] as FooterPageKey;
      if (key) this.page.set(key);
    });
  }
}
