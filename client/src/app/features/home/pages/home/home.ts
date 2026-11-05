import { Component } from "@angular/core";
import { Newsletter } from "../../components/newsletter/newsletter";
import { PremiumMembership } from "../../components/premium-membership/premium-membership";

@Component({
  selector: 'app-home',
  imports: [Newsletter, PremiumMembership],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home { }