import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Emplacement, Personne, RhService } from '../services/rh.service';

@Component({
  selector: 'app-emplacements',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './emplacements.component.html',
  styleUrl: '../rh/rh.scss'
})
export class EmplacementsComponent implements OnInit {
  private rh = inject(RhService);

  emplacements: Emplacement[] = [];
  personnel: Personne[] = [];
  nouveauNom = '';
  erreur = '';

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.rh.liste<Emplacement[]>('emplacements').subscribe((d) => (this.emplacements = d));
    this.rh.liste<Personne[]>('personnel').subscribe((d) => (this.personnel = d));
  }

  // Personnes qui se trouvent dans un emplacement
  pour(id: number | null): Personne[] {
    return this.personnel.filter((p) => p.emplacement_id === id);
  }

  ajouter(): void {
    if (!this.nouveauNom.trim()) {
      return;
    }
    this.rh.envoyer('emplacement_save', { nom: this.nouveauNom }).subscribe({
      next: () => {
        this.nouveauNom = '';
        this.erreur = '';
        this.charger();
      },
      error: (err) => (this.erreur = err.error?.erreur ?? 'Ajout impossible.')
    });
  }

  supprimer(e: Emplacement): void {
    if (!window.confirm(`Supprimer l'emplacement ${e.nom} ?`)) {
      return;
    }
    this.rh.envoyer('emplacement_delete', { id: e.id }).subscribe(() => this.charger());
  }
}
