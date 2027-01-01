import { Component, afterNextRender, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AboutService } from '../../services/about.service';
import { applySavedTheme } from '../../shared/theme';

@Component({
  selector: 'app-legal-notice',
  imports: [AsyncPipe, RouterLink],
  templateUrl: './legal-notice.component.html',
  styleUrl: './legal.css',
})
export class LegalNoticeComponent {
  // L'adresse de contact vient du profil de l'admin : une seule source à tenir à jour.
  readonly email$ = inject(AboutService).getAbout().pipe(
    map((about) => about?.email || ''),
    catchError(() => of(''))
  );

  constructor() {
    applySavedTheme();
    // Le routeur garde la position de défilement : on repart du haut de la page.
    afterNextRender(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  }
}
