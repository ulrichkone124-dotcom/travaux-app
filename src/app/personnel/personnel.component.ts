import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Emplacement, Equipe, Personne, RhService } from '../services/rh.service';

@Component({
  selector: 'app-personnel',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './personnel.component.html',
  styleUrl: '../rh/rh.scss'
})
export class PersonnelComponent implements OnInit {
  private rh = inject(RhService);

  personnel: Personne[] = [];
  emplacements: Emplacement[] = [];
  equipes: Equipe[] = [];
  categories = ['Chauffeur', 'Manoeuvre'];

  // Fiche en cours d'édition (vide = nouvelle personne)
  fiche: Partial<Personne> = {};
  message = '';
  erreur = '';

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.rh.liste<Personne[]>('personnel').subscribe((d) => (this.personnel = d));
    this.rh.liste<Emplacement[]>('emplacements').subscribe((d) => (this.emplacements = d));
    this.rh.liste<Equipe[]>('equipes').subscribe((d) => (this.equipes = d));
  }

  nouvelle(): void {
    this.fiche = { categorie: 'Manoeuvre', emplacement_id: null, equipe_id: null };
    this.message = '';
    this.erreur = '';
  }

  modifier(p: Personne): void {
    this.fiche = { ...p };
    this.message = '';
    this.erreur = '';
  }

  enregistrer(): void {
    this.rh.envoyer('personnel_save', this.fiche).subscribe({
      next: () => {
        this.message = 'Fiche enregistrée.';
        this.erreur = '';
        this.nouvelle();
        this.charger();
      },
      error: (err) => (this.erreur = err.error?.erreur ?? 'Enregistrement impossible.')
    });
  }

  supprimer(p: Personne): void {
    if (!window.confirm(`Supprimer ${p.nom} ${p.prenoms} ?`)) {
      return;
    }
    this.rh.envoyer('personnel_delete', { id: p.id }).subscribe(() => this.charger());
  }
}
