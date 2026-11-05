import { Component } from "@angular/core";
import { Newsletter } from "../../components/newsletter/newsletter";

@Component({
  selector: 'app-home',
  imports: [Newsletter],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home { }