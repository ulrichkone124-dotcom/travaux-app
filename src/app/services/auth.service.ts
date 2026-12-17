import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';

const URL_SESSION = '/travaux/session.php';
const URL_CONNEXION = '/travaux/connexion.php';
const URL_DECONNEXION = '/travaux/deconnexion.php';
const URL_CREER_COMPTE = '/travaux/creer_compte.php';

// Domaine obligatoire pour tous les identifiants
export const DOMAINE = '@ageroute.ci';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);

  connecte = false;
  utilisateur = '';

  // Demande au serveur si la session est ouverte
  verifier(): Observable<boolean> {
    return this.http.get<{ connecte: boolean; utilisateur?: string }>(URL_SESSION).pipe(
      map((r) => {
        this.enregistrer(r.connecte, r.utilisateur);
        return r.connecte;
      }),
      catchError(() => {
        this.enregistrer(false);
        return of(false);
      })
    );
  }

  connexion(identifiant: string, motDePasse: string): Observable<boolean> {
    return this.http
      .post<{ succes: boolean; utilisateur?: string }>(URL_CONNEXION, { identifiant, motDePasse })
      .pipe(
        map((r) => {
          this.enregistrer(r.succes, r.utilisateur);
          return r.succes;
        })
      );
  }

  // Crée un compte : renvoie l'identifiant enregistré
  creerCompte(identifiant: string, motDePasse: string): Observable<string> {
    return this.http
      .post<{ succes: boolean; identifiant: string }>(URL_CREER_COMPTE, { identifiant, motDePasse })
      .pipe(map((r) => r.identifiant));
  }

  deconnexion(): Observable<void> {
    return this.http.post(URL_DECONNEXION, {}).pipe(
      map(() => this.enregistrer(false))
    );
  }

  private enregistrer(connecte: boolean, utilisateur = ''): void {
    this.connecte = connecte;
    this.utilisateur = utilisateur;
  }
}
