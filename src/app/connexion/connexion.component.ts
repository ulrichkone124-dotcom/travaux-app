import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService, DOMAINE } from '../services/auth.service';

@Component({
  selector: 'app-connexion',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './connexion.component.html',
  styleUrl: './connexion.component.scss'
})
export class ConnexionComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly DOMAINE = DOMAINE;

  modeCreation = false;
  nom = '';
  motDePasse = '';
  confirmation = '';
  erreur = '';
  succes = '';
  enCours = false;

  // Identifiant complet : le nom suivi de @ageroute.ci (si l'utilisateur n'a pas écrit une adresse complète)
  identifiantComplet(): string {
    const n = this.nom.trim().toLowerCase();
    return n.includes('@') ? n : n + DOMAINE;
  }

  basculer(): void {
    this.modeCreation = !this.modeCreation;
    this.erreur = '';
    this.succes = '';
    this.motDePasse = '';
    this.confirmation = '';
  }

  valider(): void {
    if (this.modeCreation) {
      this.creerCompte();
    } else {
      this.seConnecter();
    }
  }

  seConnecter(): void {
    if (!this.nom.trim() || !this.motDePasse) {
      this.erreur = 'Saisis ton nom et ton mot de passe.';
      return;
    }
    this.enCours = true;
    this.erreur = '';
    this.succes = '';
    this.auth.connexion(this.identifiantComplet(), this.motDePasse).subscribe({
      next: (ok) => {
        this.enCours = false;
        if (ok) {
          this.router.navigateByUrl('/');
        } else {
          this.erreur = 'Identifiant ou mot de passe incorrect.';
        }
      },
      error: (err) => {
        this.enCours = false;
        if (err.status === 401) {
          this.erreur = 'Identifiant ou mot de passe incorrect.';
        } else {
          this.erreur = err.error?.erreur ?? 'Connexion impossible : le serveur ne répond pas.';
        }
      }
    });
  }

  creerCompte(): void {
    const nom = this.nom.trim().toLowerCase();
    if (!nom) {
      this.erreur = 'Saisis ton nom.';
      return;
    }
    if (nom.includes('@')) {
      this.erreur = 'Écris seulement le nom, sans @ageroute.ci : il est ajouté automatiquement.';
      return;
    }
    if (this.motDePasse.length < 8) {
      this.erreur = 'Le mot de passe doit contenir au moins 8 caractères.';
      return;
    }
    if (this.motDePasse !== this.confirmation) {
      this.erreur = 'Les deux mots de passe ne sont pas identiques.';
      return;
    }
    this.enCours = true;
    this.erreur = '';
    this.auth.creerCompte(nom, this.motDePasse).subscribe({
      next: (identifiant) => {
        this.enCours = false;
        this.succes = `Compte ${identifiant} créé. Tu peux maintenant te connecter.`;
        this.modeCreation = false;
        this.motDePasse = '';
        this.confirmation = '';
      },
      error: (err) => {
        this.enCours = false;
        this.erreur = err.error?.erreur ?? 'Création impossible : le serveur ne répond pas.';
      }
    });
  }
}
