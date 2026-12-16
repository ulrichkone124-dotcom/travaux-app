import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { StatsService } from '../services/stats.service';
import { enTetes } from '../config';

interface LigneHistorique {
  id: number;
  section: string;
  numero_ordre: number;
  designation: string;
  unite: string;
  zone: string;
  jour1: string | null;
  jour2: string | null;
  jour3: string | null;
  jour4: string | null;
  jour5: string | null;
  jour6: string | null;
  jour7: string | null;
  quantite_realisee: string | null;
  nbre_jours: number | null;
  date_creation: string;
}

interface GroupeSection {
  nom: string;
  lignes: LigneHistorique[];
}

interface Enregistrement {
  date: string;
  groupes: GroupeSection[];
  nombreLignes: number;
}

// Valeurs modifiables d'une ligne dans la fenêtre de modification
interface Edition {
  zone: string;
  jours: (number | null)[];
  nbre_jours: number | null;
}

const SECTIONS = [
  { code: 'principales', nom: 'Activités principales' },
  { code: 'secondaires', nom: 'Activités secondaires' },
  { code: 'ressources', nom: 'Ressources utilisées' }
];

const URL_LISTE = '/travaux/lister.php';
const URL_MODIFIER = '/travaux/modifier.php';
const URL_SUPPRIMER = '/travaux/supprimer.php';

@Component({
  selector: 'app-historique',
  standalone: true,
  imports: [DecimalPipe, FormsModule],
  templateUrl: './historique.component.html',
  styleUrl: './historique.component.scss'
})
export class HistoriqueComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private statsService = inject(StatsService);
  private abonnement?: Subscription;

  private lignes: LigneHistorique[] = [];
  erreur = '';
  erreurAction = '';
  chargement = true;

  saisie = '';
  termeRecherche = '';

  nombre = 5;
  debut = 1;
  ordre: 'recents' | 'anciens' = 'recents';
  readonly RACCOURCIS = [5, 10, 20];

  // Fenêtre de modification
  ligneEnEdition: LigneHistorique | null = null;
  edition: Edition = { zone: '', jours: [], nbre_jours: null };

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
    this.http.get<LigneHistorique[]>(URL_LISTE).subscribe({
      next: (donnees) => {
        this.lignes = donnees;
        this.chargement = false;
        this.normaliser();
      },
      error: (err) => {
        this.erreur = err.error?.erreur ?? `statut ${err.status}`;
        this.chargement = false;
      }
    });
  }

  get enRecherche(): boolean {
    return this.termeRecherche !== '';
  }

  rechercher(): void {
    this.termeRecherche = this.saisie.trim();
    this.debut = 1;
  }

  reinitialiserRecherche(): void {
    this.saisie = '';
    this.termeRecherche = '';
    this.debut = 1;
    this.normaliser();
  }

  private simplifier(texte: string): string {
    return texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  private get lignesAffichables(): LigneHistorique[] {
    if (!this.enRecherche) {
      return this.lignes;
    }
    const cherche = this.simplifier(this.termeRecherche);
    return this.lignes.filter((l) => this.simplifier(l.designation).includes(cherche));
  }

  get enregistrements(): Enregistrement[] {
    const parDate = new Map<string, LigneHistorique[]>();
    for (const ligne of this.lignesAffichables) {
      const liste = parDate.get(ligne.date_creation) ?? [];
      liste.push(ligne);
      parDate.set(ligne.date_creation, liste);
    }

    const liste: Enregistrement[] = [...parDate.entries()].map(([date, lignesDuMeme]) => ({
      date,
      nombreLignes: lignesDuMeme.length,
      groupes: SECTIONS.map((s) => ({
        nom: s.nom,
        lignes: lignesDuMeme
          .filter((l) => l.section === s.code)
          .sort((a, b) => a.id - b.id)
      })).filter((g) => g.lignes.length > 0)
    }));

    return this.ordre === 'anciens' ? liste.reverse() : liste;
  }

  get total(): number {
    return this.enregistrements.length;
  }

  get fin(): number {
    return Math.min(this.debut + this.nombre - 1, this.total);
  }

  get affiches(): Enregistrement[] {
    if (this.enRecherche) {
      return this.enregistrements;
    }
    return this.enregistrements.slice(this.debut - 1, this.fin);
  }

  get peutAvancer(): boolean {
    return this.debut + this.nombre <= this.total;
  }

  normaliser(): void {
    this.nombre = Math.min(50, Math.max(1, Math.floor(Number(this.nombre)) || 5));
    this.debut = Math.min(Math.max(1, this.total), Math.max(1, Math.floor(Number(this.debut)) || 1));
  }

  choisirNombre(n: number): void {
    this.nombre = n;
    this.debut = 1;
    this.normaliser();
  }

  precedent(): void {
    this.debut = Math.max(1, this.debut - this.nombre);
  }

  suivant(): void {
    if (this.peutAvancer) {
      this.debut += this.nombre;
    }
  }

  changerOrdre(valeur: string): void {
    this.ordre = valeur === 'anciens' ? 'anciens' : 'recents';
    this.debut = 1;
    this.normaliser();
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

  // Ouvre la fenêtre de modification avec les valeurs actuelles de la ligne
  ouvrirModification(ligne: LigneHistorique): void {
    this.erreurAction = '';
    this.ligneEnEdition = ligne;
    this.edition = {
      zone: ligne.zone,
      jours: [ligne.jour1, ligne.jour2, ligne.jour3, ligne.jour4, ligne.jour5, ligne.jour6, ligne.jour7]
        .map((v) => (v === null ? null : Number(v))),
      nbre_jours: ligne.nbre_jours
    };
  }

  fermerModification(): void {
    this.ligneEnEdition = null;
  }

  enregistrerModification(): void {
    if (!this.ligneEnEdition) {
      return;
    }
    const corps: Record<string, unknown> = {
      id: this.ligneEnEdition.id,
      zone: this.edition.zone,
      nbre_jours: this.edition.nbre_jours
    };
    this.edition.jours.forEach((v, i) => (corps['jour' + (i + 1)] = v));

    this.http.post(URL_MODIFIER, corps, { headers: enTetes() }).subscribe({
      next: () => {
        this.fermerModification();
        this.statsService.notifier();
      },
      error: (err) => {
        this.erreurAction = 'Modification non effectuée : ' + (err.error?.erreur ?? `statut ${err.status}`);
      }
    });
  }

  // Supprime un enregistrement complet (toutes ses lignes), après confirmation
  supprimerEnregistrement(date: string): void {
    if (!window.confirm('Supprimer cet enregistrement complet ? Cette action est définitive.')) {
      return;
    }
    this.erreurAction = '';
    this.http.post(URL_SUPPRIMER, { date }, { headers: enTetes() }).subscribe({
      next: () => this.statsService.notifier(),
      error: (err) => {
        this.erreurAction = 'Suppression non effectuée : ' + (err.error?.erreur ?? `statut ${err.status}`);
      }
    });
  }

  nomSection(section: string): string {
    return SECTIONS.find((s) => s.code === section)?.nom ?? section;
  }
}
