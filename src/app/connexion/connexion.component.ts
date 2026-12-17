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

  identifiant = '';
  motDePasse = '';
  erreur = '';
  enCours = false;

  seConnecter(): void {
    if (!this.identifiant.trim() || !this.motDePasse) {
      this.erreur = 'Saisis ton identifiant et ton mot de passe.';
      return;
    }
    this.enCours = true;
    this.erreur = '';
    this.auth.connexion(this.identifiant.trim(), this.motDePasse).subscribe({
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
}
