import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';

export const routes: Routes = [
  // Home Routes
  {
    path: '',
    loadComponent: () =>
      import('./layout/public-layout/public-layout.component').then((m) => m.PublicLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./home/portfolio/portfolio.component').then((m) => m.PortfolioComponent),
      },
      { path: 'home', redirectTo: '', pathMatch: 'full' },
      {
        path: 'dossier-numerique-cs-sno',
        loadComponent: () =>
          import('./home/digital-folder/digital-folder.component').then((m) => m.DigitalFolderComponent),
      },
      {
        path: 'mentions-legales',
        title: 'Mentions légales | Kadmiel Tognon',
        loadComponent: () => import('./home/legal/legal-notice.component').then((m) => m.LegalNoticeComponent),
      },
      {
        path: 'confidentialite',
        title: 'Politique de confidentialité | Kadmiel Tognon',
        loadComponent: () => import('./home/legal/privacy.component').then((m) => m.PrivacyComponent),
      },
      {
        path: 'admin/login',
        loadComponent: () => import('./admin/auth/login/login.component').then((m) => m.LoginComponent),
      },
    ],
  },

  // Admin Routes
  {
    path: 'admin',
    loadComponent: () =>
      import('./layout/admin-layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    canActivate: [AuthGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./admin/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'projets',
        loadComponent: () => import('./admin/projets/projets.component').then((m) => m.ProjetsComponent),
      },
      {
        path: 'competences',
        loadComponent: () => import('./admin/competences/competences.component').then((m) => m.CompetencesComponent),
      },
      {
        path: 'niveaux-tech',
        loadComponent: () => import('./admin/niveaux-tech/niveaux-tech').then((m) => m.NiveauxTech),
      },
      {
        path: 'apropos',
        loadComponent: () => import('./admin/apropos/apropos.component').then((m) => m.AproposComponent),
      },
      {
        path: 'experiences',
        loadComponent: () => import('./admin/experiences/experiences.component').then((m) => m.ExperiencesComponent),
      },
      {
        path: 'messages',
        loadComponent: () => import('./admin/messages/messages.component').then((m) => m.MessagesComponent),
      },
      {
        path: 'recherche',
        loadComponent: () => import('./admin/recherche/recherche.component').then((m) => m.RechercheComponent),
      },
      {
        path: 'analytics',
        loadComponent: () => import('./admin/analytics/analytics.component').then((m) => m.AnalyticsComponent),
      },
      {
        path: 'parametres',
        loadComponent: () => import('./admin/parametres/parametres.component').then((m) => m.ParametresComponent),
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },

  // Fallback
  { path: '**', redirectTo: '' },
];
