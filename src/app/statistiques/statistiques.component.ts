import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DecimalPipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { StatsService } from '../services/stats.service';

interface ActiviteStat {
  designation: string;
  surface: number;
  jours: number;
}

interface CarburantStat {
  designation: string;
  total: number;
}

interface DernierEnregistrement {
  section: string;
  designation: string;
  unite: string;
  quantite_realisee: string | null;
  nbre_jours: number | null;
  date_creation: string;
}

interface Statistiques {
  surfaceM2: number;
  carburantL: number;
  joursTotal: number;
  parActivite: ActiviteStat[];
  parCarburant: CarburantStat[];
  derniers: DernierEnregistrement[];
}

interface BarreActivite extends ActiviteStat {
  hauteurSurface: number;
  hauteurJours: number;
}

interface Segment {
  designation: string;
  surface: number;
  longueur: number;
  decalage: number;
  couleur: string;
  pourcentage: number;
}

const URL_STATISTIQUES = '/travaux/statistiques.php';
const COULEURS = ['#0a2540', '#f57c00', '#3b6ea5', '#ffb74d', '#8fa9c4'];
const CIRC = 2 * Math.PI * 40;

@Component({
  selector: 'app-statistiques',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './statistiques.component.html',
  styleUrl: './statistiques.component.scss'
})
export class StatistiquesComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private statsService = inject(StatsService);
  private abonnement?: Subscription;

  readonly CIRC = CIRC;

  stats: Statistiques | null = null;
  erreur = '';
  chargement = true;

  ngOnInit(): void {
    this.charger();
    this.abonnement = this.statsService.miseAJour$.subscribe(() => this.charger());
  }

  ngOnDestroy(): void {
    this.abonnement?.unsubscribe();
  }

  charger(): void {
    this.chargement = true;
    this.erreur = '';
    this.http.get<Statistiques>(URL_STATISTIQUES).subscribe({
      next: (s) => {
        this.stats = s;
        this.chargement = false;
      },
      error: (err) => {
        this.erreur = err.error?.erreur ?? `statut ${err.status}`;
        this.chargement = false;
      }
    });
  }

  pourcent(valeur: number, max: number): number {
    return max > 0 ? (valeur / max) * 100 : 0;
  }

  get maxSurface(): number {
    return Math.max(0, ...(this.stats?.parActivite.map((a) => a.surface) ?? []));
  }

  get maxJours(): number {
    return Math.max(0, ...(this.stats?.parActivite.map((a) => a.jours) ?? []));
  }

  get maxCarburant(): number {
    return Math.max(0, ...(this.stats?.parCarburant.map((c) => c.total) ?? []));
  }

  get totalSurface(): number {
    return this.stats?.parActivite.reduce((somme, a) => somme + a.surface, 0) ?? 0;
  }

  get barres(): BarreActivite[] {
    return (this.stats?.parActivite ?? []).map((a) => ({
      ...a,
      hauteurSurface: this.pourcent(a.surface, this.maxSurface),
      hauteurJours: this.pourcent(a.jours, this.maxJours)
    }));
  }

  get segments(): Segment[] {
    const actives = (this.stats?.parActivite ?? []).filter((a) => a.surface > 0);
    const total = actives.reduce((somme, a) => somme + a.surface, 0);
    let decalage = 0;

    return actives.map((a, i) => {
      const part = total > 0 ? a.surface / total : 0;
      const longueur = part * CIRC;
      const segment: Segment = {
        designation: a.designation,
        surface: a.surface,
        longueur,
        decalage,
        couleur: COULEURS[i % COULEURS.length],
        pourcentage: part * 100
      };
      decalage += longueur;
      return segment;
    });
  }

  get dernierDate(): string | null {
    return this.stats?.derniers[0]?.date_creation ?? null;
  }

  formaterDate(date: string): string {
    return new Date(date.replace(' ', 'T')).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  nomSection(section: string): string {
    const noms: Record<string, string> = {
      principales: 'Principales',
      secondaires: 'Secondaires',
      ressources: 'Ressources'
    };
    return noms[section] ?? section;
  }
}
