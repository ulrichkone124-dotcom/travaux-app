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

  modeCreation = false;
  identifiant = '';
  motDePasse = '';
  confirmation = '';
  erreur = '';
  succes = '';
  enCours = false;

  // Quand on quitte le champ avec seulement le nom, on ajoute @ageroute.ci
  completerDomaine(): void {
    const valeur = this.identifiant.trim();
    if (valeur && !valeur.includes('@')) {
      this.identifiant = valeur + DOMAINE;
    }
  }

  // Identifiant complet pour la connexion
  identifiantComplet(): string {
    const valeur = this.identifiant.trim().toLowerCase();
    return valeur.includes('@') ? valeur : valeur + DOMAINE;
  }

  // Nom seul pour la création de compte (le domaine est ajouté par le serveur)
  nomPourCreation(): string {
    return this.identifiant.trim().toLowerCase().replace(/@ageroute\.ci$/, '');
  }

  basculer(): void {
    this.modeCreation = !this.modeCreation;
    this.erreur = '';
    this.succes = '';
    this.motDePasse = '';
    this.confirmation = '';
  }

  valider(): void {
    this.completerDomaine();
    if (this.modeCreation) {
      this.creerCompte();
    } else {
      this.seConnecter();
    }
  }

  seConnecter(): void {
    if (!this.identifiant.trim() || !this.motDePasse) {
      this.erreur = 'Saisis ton identifiant et ton mot de passe.';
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
    const nom = this.nomPourCreation();
    if (!nom) {
      this.erreur = 'Saisis ton nom, par exemple : paul';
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
        this.identifiant = identifiant;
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
