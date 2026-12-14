import { Routes } from '@angular/router';
import { StatistiquesComponent } from './statistiques/statistiques.component';
import { FormulaireComponent } from './formulaire/formulaire.component';
import { HistoriqueComponent } from './historique/historique.component';

export const routes: Routes = [
  { path: '', component: StatistiquesComponent },
  { path: 'saisie', component: FormulaireComponent },
  { path: 'historique', component: HistoriqueComponent },
  { path: '**', redirectTo: '' }
];
