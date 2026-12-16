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
  date_debut: string | null;
  date_fin: string | null;
  archive: string | number;
}

interface GroupeSection {
  code: string;
  nom: string;
  lignes: LigneHistorique[];
}

interface Enregistrement {
  date: string;
  groupes: GroupeSection[];
  nombreLignes: number;
  debut: string | null;
  fin: string | null;
  archive: boolean;
}

interface Confirmation {
  action: 'archiver';
  message: string;
}

const SECTIONS = [
  { code: 'principales', nom: 'Activités principales' },
  { code: 'secondaires', nom: 'Activités secondaires' },
  { code: 'ressources', nom: 'Ressources utilisées' }
];

const URL_LISTE = '/travaux/lister.php';
const URL_ARCHIVER = '/travaux/archiver.php';

// Ajoute n jours à une date au format AAAA-MM-JJ
function ajouterJours(iso: string, n: number): string {
  const [a, m, j] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, j + n)).toISOString().slice(0, 10);
}

// Affiche une date AAAA-MM-JJ au format JJ/MM/AAAA
function formaterFr(iso: string): string {
  const [a, m, j] = iso.split('-');
  return `${j}/${m}/${a}`;
}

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
  readonly JOURS = [0, 1, 2, 3, 4, 5, 6];

  confirmation: Confirmation | null = null;
  private dateAArchiver: string | null = null;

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
      debut: lignesDuMeme[0].date_debut ?? null,
      fin: lignesDuMeme[0].date_fin ?? null,
      archive: lignesDuMeme.every((l) => String(l.archive) === '1'),
      groupes: SECTIONS.map((s) => ({
        code: s.code,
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

  // Texte de la période d'un enregistrement
  periodeTexte(e: Enregistrement): string {
    if (!e.debut || !e.fin) {
      return 'Période non renseignée';
    }
    return `Dans la semaine du ${formaterFr(e.debut)} au ${formaterFr(e.fin)}`;
  }

  // En-tête d'une colonne jour : la date si la période est connue, sinon « Jour n »
  libelleJour(e: Enregistrement, i: number): string {
    if (!e.debut) {
      return `Jour ${i + 1}`;
    }
    const date = ajouterJours(e.debut, i);
    if (e.fin && date > e.fin) {
      return '—';
    }
    return formaterFr(date);
  }

  demanderArchivage(date: string): void {
    this.dateAArchiver = date;
    this.confirmation = {
      action: 'archiver',
      message: 'Voulez-vous vraiment archiver cet enregistrement ?'
    };
  }

  repondre(oui: boolean): void {
    this.confirmation = null;
    if (!oui) {
      this.dateAArchiver = null;
      return;
    }
    if (this.dateAArchiver) {
      this.envoyerArchivage(this.dateAArchiver);
    }
    this.dateAArchiver = null;
  }

  private envoyerArchivage(date: string): void {
    this.erreurAction = '';
    this.http.post(URL_ARCHIVER, { date }, { headers: enTetes(), responseType: 'text' }).subscribe({
      next: () => {
        // Rechargement : l'enregistrement reste visible, marqué Archivé, et ne compte plus dans l'accueil
        this.charger();
        this.statsService.notifier();
      },
      error: (err) => {
        this.erreurAction = 'Archivage non effectué : ' + this.messageErreur(err);
      }
    });
  }

  private messageErreur(err: { status: number; error: unknown }): string {
    try {
      const texte = typeof err.error === 'string' ? err.error : JSON.stringify(err.error);
      const json = JSON.parse(texte);
      if (json?.erreur) {
        return json.erreur;
      }
    } catch {
      // Réponse qui n'est pas du JSON : on affiche le code HTTP
    }
    return `statut ${err.status}`;
  }

  nomSection(section: string): string {
    return SECTIONS.find((s) => s.code === section)?.nom ?? section;
  }
}
