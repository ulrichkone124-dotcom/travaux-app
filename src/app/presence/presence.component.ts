import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Personne, PresenceLigne, RhService } from '../services/rh.service';

// Jour de la semaine et date au format JJ/MM
function libelleJour(iso: string): { jour: string; date: string } {
  const d = new Date(iso + 'T12:00:00');
  const jours = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  return {
    jour: jours[d.getDay()],
    date: iso.slice(8, 10) + '/' + iso.slice(5, 7)
  };
}

function ajouterJours(iso: string, n: number): string {
  const [a, m, j] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, j + n)).toISOString().slice(0, 10);
}

@Component({
  selector: 'app-presence',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './presence.component.html',
  styleUrl: '../rh/rh.scss'
})
export class PresenceComponent implements OnInit {
  private rh = inject(RhService);

  debut = '';
  fin = '';
  dates: string[] = [];
  personnel: Personne[] = [];
  // Statut par case : clé "personne|date" → 'present' | 'absent'
  statuts = new Map<string, 'present' | 'absent'>();
  message = '';
  erreur = '';

  ngOnInit(): void {
    const aujourdhui = new Date().toISOString().slice(0, 10);
    this.debut = ajouterJours(aujourdhui, -6);
    this.fin = aujourdhui;
    this.rh.liste<Personne[]>('personnel').subscribe((d) => (this.personnel = d));
    this.changerPeriode();
  }

  // Met à jour les colonnes (7 jours maximum) puis recharge les statuts
  changerPeriode(): void {
    this.erreur = '';
    this.message = '';
    if (!this.debut || !this.fin) {
      return;
    }
    const jours = (Date.parse(this.fin) - Date.parse(this.debut)) / 86400000;
    if (jours < 0) {
      this.erreur = 'La date de fin doit être après la date de début.';
      this.dates = [];
      return;
    }
    if (jours > 6) {
      this.erreur = 'Une fiche de présence ne peut pas dépasser 7 jours.';
      this.dates = [];
      return;
    }
    this.dates = Array.from({ length: jours + 1 }, (_, i) => ajouterJours(this.debut, i));
    this.rh.liste<PresenceLigne[]>('presences', { debut: this.debut, fin: this.fin }).subscribe({
      next: (lignes) => {
        this.statuts.clear();
        for (const l of lignes) {
          this.statuts.set(`${l.personnel_id}|${l.date_presence}`, l.statut);
        }
      },
      error: (err) => (this.erreur = err.error?.erreur ?? 'Chargement impossible.')
    });
  }

  libelle(iso: string) {
    return libelleJour(iso);
  }

  statut(p: Personne, date: string): 'present' | 'absent' | undefined {
    return this.statuts.get(`${p.id}|${date}`);
  }

  // Un clic fait passer la case : vide → présent → absent → vide
  basculer(p: Personne, date: string): void {
    const cle = `${p.id}|${date}`;
    const actuel = this.statuts.get(cle);
    if (!actuel) {
      this.statuts.set(cle, 'present');
    } else if (actuel === 'present') {
      this.statuts.set(cle, 'absent');
    } else {
      this.statuts.delete(cle);
    }
  }

  enregistrer(): void {
    const entries: { personnel_id: number; date: string; statut: string }[] = [];
    for (const p of this.personnel) {
      for (const date of this.dates) {
        entries.push({ personnel_id: p.id, date, statut: this.statut(p, date) ?? 'aucun' });
      }
    }
    this.rh.envoyer('presences_save', { entries }).subscribe({
      next: () => {
        this.message = 'Fiche de présence enregistrée.';
        this.erreur = '';
      },
      error: (err) => (this.erreur = err.error?.erreur ?? 'Enregistrement impossible.')
    });
  }
}
