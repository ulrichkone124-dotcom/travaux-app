import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';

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
  afficherMotDePasse = false;
  erreur = '';
  succes = '';
  enCours = false;

  // ----- Règles de l'identifiant -----
  get identifiantNormalise(): string {
    return this.identifiant.trim().toLowerCase();
  }
  get regleDomaine(): boolean {
    return /@ageroute\.ci$/.test(this.identifiantNormalise);
  }
  get regleNomIdentifiant(): boolean {
    return /^[a-z0-9._-]{2,40}@ageroute\.ci$/.test(this.identifiantNormalise);
  }

  // ----- Règles du mot de passe -----
  get regleLongueur(): boolean {
    return this.motDePasse.length >= 8;
  }
  get regleMajuscule(): boolean {
    return /[A-Z]/.test(this.motDePasse);
  }
  get regleMinuscule(): boolean {
    return /[a-z]/.test(this.motDePasse);
  }
  get regleChiffre(): boolean {
    return /\d/.test(this.motDePasse);
  }
  get regleConfirmation(): boolean {
    return this.confirmation.length > 0 && this.confirmation === this.motDePasse;
  }

  // Création possible seulement quand toutes les règles sont respectées
  get formulaireCreationValide(): boolean {
    return this.regleNomIdentifiant && this.regleLongueur && this.regleMajuscule
      && this.regleMinuscule && this.regleChiffre && this.regleConfirmation;
  }

  get libelleBouton(): string {
    if (this.enCours) {
      return this.modeCreation ? 'Création en cours' : 'Connexion en cours';
    }
    return this.modeCreation ? 'Créer mon compte' : 'Se connecter';
  }

  choisirMode(creation: boolean): void {
    this.modeCreation = creation;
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
    if (!this.identifiantNormalise || !this.motDePasse) {
      this.erreur = 'Saisis ton identifiant et ton mot de passe.';
      return;
    }
    this.enCours = true;
    this.erreur = '';
    this.succes = '';
    this.auth.connexion(this.identifiantNormalise, this.motDePasse).subscribe({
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
    if (!this.formulaireCreationValide) {
      this.erreur = 'Respecte toutes les règles indiquées avant de créer le compte.';
      return;
    }
    this.enCours = true;
    this.erreur = '';
    this.auth.creerCompte(this.identifiantNormalise, this.motDePasse).subscribe({
      next: (identifiant) => {
        this.enCours = false;
        this.succes = `Compte ${identifiant} créé. Connecte-toi maintenant.`;
        this.identifiant = identifiant;
        this.choisirMode(false);
      },
      error: (err) => {
        this.enCours = false;
        this.erreur = err.error?.erreur ?? 'Création impossible : le serveur ne répond pas.';
      }
    });
  }
}
