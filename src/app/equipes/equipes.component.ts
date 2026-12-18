import { Component, OnInit, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Equipe, Personne, RhService } from '../services/rh.service';

@Component({
  selector: 'app-equipes',
  standalone: true,
  imports: [FormsModule, DecimalPipe],
  templateUrl: './equipes.component.html',
  styleUrl: '../rh/rh.scss'
})
export class EquipesComponent implements OnInit {
  private rh = inject(RhService);

  equipes: Equipe[] = [];
  personnel: Personne[] = [];
  fiche: Partial<Equipe> = {};
  message = '';
  erreur = '';

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.rh.liste<Equipe[]>('equipes').subscribe((d) => (this.equipes = d));
    this.rh.liste<Personne[]>('personnel').subscribe((d) => (this.personnel = d));
  }

  nouvelle(): void {
    this.fiche = { chef_id: null, objectif: 0 };
    this.message = '';
    this.erreur = '';
  }

  modifier(q: Equipe): void {
    this.fiche = { ...q };
    this.message = '';
    this.erreur = '';
  }

  enregistrer(): void {
    this.rh.envoyer('equipe_save', this.fiche).subscribe({
      next: () => {
        this.message = 'Équipe enregistrée.';
        this.erreur = '';
        this.nouvelle();
        this.charger();
      },
      error: (err) => (this.erreur = err.error?.erreur ?? 'Enregistrement impossible.')
    });
  }

  supprimer(q: Equipe): void {
    if (!window.confirm(`Supprimer l'équipe ${q.nom} ?`)) {
      return;
    }
    this.rh.envoyer('equipe_delete', { id: q.id }).subscribe(() => this.charger());
  }
}
