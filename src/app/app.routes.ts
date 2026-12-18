import { Routes } from '@angular/router';
import { StatistiquesComponent } from './statistiques/statistiques.component';
import { FormulaireComponent } from './formulaire/formulaire.component';
import { HistoriqueComponent } from './historique/historique.component';
import { ConnexionComponent } from './connexion/connexion.component';
import { PersonnelComponent } from './personnel/personnel.component';
import { PresenceComponent } from './presence/presence.component';
import { CategoriesComponent } from './categories/categories.component';
import { EquipesComponent } from './equipes/equipes.component';
import { EmplacementsComponent } from './emplacements/emplacements.component';
import { ProfilComponent } from './profil/profil.component';
import { authGuard } from './auth.guard';

export const routes: Routes = [
  { path: 'connexion', component: ConnexionComponent },
  { path: '', component: StatistiquesComponent, canActivate: [authGuard] },
  { path: 'saisie', component: FormulaireComponent, canActivate: [authGuard] },
  { path: 'historique', component: HistoriqueComponent, canActivate: [authGuard] },
  { path: 'personnel', component: PersonnelComponent, canActivate: [authGuard] },
  { path: 'presence', component: PresenceComponent, canActivate: [authGuard] },
  { path: 'categories', component: CategoriesComponent, canActivate: [authGuard] },
  { path: 'equipes', component: EquipesComponent, canActivate: [authGuard] },
  { path: 'emplacements', component: EmplacementsComponent, canActivate: [authGuard] },
  { path: 'profil', component: ProfilComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];
