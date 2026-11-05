import { Component } from "@angular/core";
import { Newsletter } from "../../components/newsletter/newsletter";
import { PremiumMembership } from "../../components/premium-membership/premium-membership";
import { TrendingDining } from "../../components/trending-dining/trending-dining";

@Component({
  selector: 'app-home',
  imports: [Newsletter, PremiumMembership, TrendingDining],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home { }