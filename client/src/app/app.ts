import { Component } from '@angular/core';
import { Home } from './features/home/pages/home/home';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [Home],
  templateUrl: './app.html', 
})
export class App {}
