import { Component, afterNextRender, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AboutService } from '../../services/about.service';
import { applySavedTheme } from '../../shared/theme';
import { AnalyticsService } from '../../services/analytics.service';

@Component({
  selector: 'app-privacy',
  imports: [AsyncPipe, RouterLink],
  templateUrl: './privacy.component.html',
  styleUrl: './legal.css',
})
export class PrivacyComponent {
  private readonly analytics = inject(AnalyticsService);

  readonly email$ = inject(AboutService).getAbout().pipe(
    map((about) => about?.email || ''),
    catchError(() => of(''))
  );

  openCookiePreferences(): void {
    this.analytics.openPreferences();
  }

  constructor() {
    applySavedTheme();
    // Le routeur garde la position de défilement : on repart du haut de la page.
    afterNextRender(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  }
}
