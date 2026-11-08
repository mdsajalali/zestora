import { Component } from "@angular/core";
import { Newsletter } from "../../components/newsletter/newsletter";
import { PremiumMembership } from "../../components/premium-membership/premium-membership";
import { TrendingDining } from "../../components/trending-dining/trending-dining";
import { Cuisines } from "../../components/cuisines/cuisines";
import { Hero } from "../../components/hero/hero";

@Component({
  selector: 'app-home',
  imports: [Newsletter, PremiumMembership, TrendingDining, Cuisines, Hero],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home { }