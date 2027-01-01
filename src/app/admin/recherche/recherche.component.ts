import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Availability, AvailabilityService } from '../../services/availability.service';

/** Édition de la section « Recherche active » affichée sur la page d'accueil. */
@Component({
  selector: 'app-recherche',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './recherche.component.html',
  // Mêmes panneaux et champs que la page Profil.
  styleUrls: ['../apropos/apropos.component.css', './recherche.component.css'],
})
export class RechercheComponent implements OnInit {
  // Reste null tant que le chargement n'a pas réussi, pour ne jamais écraser le contenu en ligne.
  form: Availability | null = null;
  loading = true;
  saving = false;
  message = '';
  isError = false;

  readonly icons = [
    { value: 'fa-solid fa-calendar-days', label: 'Calendrier' },
    { value: 'fa-solid fa-graduation-cap', label: 'Diplôme' },
    { value: 'fa-solid fa-code', label: 'Code' },
    { value: 'fa-solid fa-location-dot', label: 'Lieu' },
    { value: 'fa-solid fa-certificate', label: 'Certificat' },
    { value: 'fa-solid fa-briefcase', label: 'Travail' },
    { value: 'fa-solid fa-check', label: 'Coche' },
  ];

  constructor(
    private availabilityService: AvailabilityService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.message = '';
    this.availabilityService.getAvailability().subscribe({
      next: (data) => {
        this.form = data ?? {
          badge_text: '',
          headline: '',
          description: '',
          tags: [],
          primary_cta_text: 'Me contacter',
          primary_cta_type: 'contact',
          secondary_cta_text: 'Télécharger mon CV',
          secondary_cta_url: '/uploads/cv-kadmiel-tognon.pdf',
        };
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.loading = false;
        this.show('Impossible de charger la section. Vérifiez que l’API est démarrée, puis réessayez.', true);
      },
    });
  }

  isCustomIcon(icon: string | null | undefined): boolean {
    return !!icon && !this.icons.some((i) => i.value === icon);
  }

  addTag(): void {
    this.form?.tags.push({ text: '', icon: 'fa-solid fa-check' });
  }

  removeTag(index: number): void {
    this.form?.tags.splice(index, 1);
  }

  save(): void {
    if (!this.form || this.saving) return;
    this.saving = true;
    this.message = '';
    const tags = this.form.tags
      .map((t) => ({ text: t.text.trim(), icon: t.icon || 'fa-solid fa-check' }))
      .filter((t) => t.text);

    this.availabilityService.updateAvailability({ ...this.form, tags }).subscribe({
      next: () => {
        if (this.form) this.form.tags = tags;
        this.saving = false;
        this.show('Section enregistrée.', false);
      },
      error: (err) => {
        this.saving = false;
        const detail = err.error?.message || err.error?.errors?.[0]?.msg || 'réessayez plus tard';
        this.show(`Enregistrement impossible : ${detail}.`, true);
      },
    });
  }

  private show(message: string, isError: boolean): void {
    this.message = message;
    this.isError = isError;
    this.cdr.markForCheck(); // application sans zone.js
  }
}
