import { Component, OnInit, inject } from '@angular/core';
import { Personne, RhService } from '../services/rh.service';

@Component({
  selector: 'app-categories',
  standalone: true,
  templateUrl: './categories.component.html',
  styleUrl: '../rh/rh.scss'
})
export class CategoriesComponent implements OnInit {
  private rh = inject(RhService);

  readonly CATEGORIES: ('Chauffeur' | 'Manoeuvre')[] = ['Chauffeur', 'Manoeuvre'];
  personnel: Personne[] = [];

  ngOnInit(): void {
    this.rh.liste<Personne[]>('personnel').subscribe((d) => (this.personnel = d));
  }

  // Personnes d'une catégorie donnée
  pour(categorie: string): Personne[] {
    return this.personnel.filter((p) => p.categorie === categorie);
  }
}
