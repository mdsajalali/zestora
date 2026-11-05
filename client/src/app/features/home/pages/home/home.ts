import { Component } from "@angular/core";
import { Newsletter } from "../../components/newsletter/newsletter";
import { PremiumMembership } from "../../components/premium-membership/premium-membership";
import { TrendingDining } from "../../components/trending-dining/trending-dining";
import { Cuisines } from "../../components/cuisines/cuisines";

@Component({
  selector: 'app-home',
  imports: [Newsletter, PremiumMembership, TrendingDining, Cuisines],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home { }