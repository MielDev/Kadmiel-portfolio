import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AnalyticsService } from '../../../services/analytics.service';

@Component({
  selector: 'app-cookie-consent',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './cookie-consent.component.html',
  styleUrls: ['./cookie-consent.component.css']
})
export class CookieConsentComponent implements OnInit {
  showBanner = false;
  isExpanded = false;

  readonly cookiesList = [
    {
      name: 'analytics_consent',
      description: 'Mémorise votre choix et sa date pendant 6 mois.'
    },
    {
      name: 'analytics_session_id',
      description: 'Numéro aléatoire pour compter les visites, créé seulement si vous acceptez.'
    },
    {
      name: '_ga, _ga_*',
      description: 'Cookies de Google Analytics, déposés seulement si vous acceptez.'
    }
  ];

  constructor(private analyticsService: AnalyticsService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.analyticsService.getConsent$().subscribe(consent => {
      this.showBanner = consent === null;
      this.cdr.markForCheck();
    });
    this.analyticsService.openPreferences$.subscribe(() => {
      this.showBanner = true;
      this.cdr.markForCheck();
    });
  }

  choose(consent: boolean): void {
    this.showBanner = false;
    this.analyticsService.setConsent(consent);
  }
}
