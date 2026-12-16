import { HttpHeaders } from '@angular/common/http';

// Clé qui autorise les envois vers PHP. Doit être identique à CLE_API dans wamp-travaux/securite.php
export const CLE_API = '10a5525942a1c06bf1bf881a66244f3476f72c61e3e1d8be';

// En-têtes envoyés avec chaque requête d'écriture (enregistrer, modifier, supprimer)
export function enTetes(): HttpHeaders {
  return new HttpHeaders({ 'X-Cle-Api': CLE_API });
}
