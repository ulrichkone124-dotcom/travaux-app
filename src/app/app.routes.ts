import { Routes } from '@angular/router';
import { StatistiquesComponent } from './statistiques/statistiques.component';
import { FormulaireComponent } from './formulaire/formulaire.component';
import { HistoriqueComponent } from './historique/historique.component';
import { ConnexionComponent } from './connexion/connexion.component';
import { authGuard } from './auth.guard';

export const routes: Routes = [
  { path: 'connexion', component: ConnexionComponent },
  { path: '', component: StatistiquesComponent, canActivate: [authGuard] },
  { path: 'saisie', component: FormulaireComponent, canActivate: [authGuard] },
  { path: 'historique', component: HistoriqueComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];
