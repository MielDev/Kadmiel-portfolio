export interface Project {
  id: number;
  title: string;
  description: string;
  image: string;
  github_url: string;
  demo_url: string;
  tags: string[];
  created_at?: string;
  updated_at?: string;
  // Champs optionnels pour la compatibilité UI si nécessaire
  status?: 'live' | 'pause' | 'archive';
  year?: string;
  views?: number;
  featured?: boolean | number;
  // Étude de cas, affichée pour les projets phares
  context?: string | null;
  my_role?: string | null;
  outcome?: string | null;
  cat?: string;
  icon?: string;
  bg?: string;
}
