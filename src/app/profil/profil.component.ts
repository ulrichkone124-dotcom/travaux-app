import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-profil',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './profil.component.html',
  styleUrl: '../rh/rh.scss'
})
export class ProfilComponent implements OnInit {
  auth = inject(AuthService);
  private router = inject(Router);

  nom = '';
  erreur = '';
  enCours = false;

  ngOnInit(): void {
    // Le champ affiche le nom actuel, sinon la partie avant @
    this.nom = this.auth.nomAffiche || this.auth.utilisateur.split('@')[0] || '';
  }

  valider(): void {
    const valeur = this.nom.trim();
    if (!valeur) {
      this.erreur = 'Le nom ne peut pas être vide.';
      return;
    }
    this.enCours = true;
    this.auth.modifierNom(valeur).subscribe({
      next: () => {
        this.enCours = false;
        // Retour à l'accueil : le nom du profil est déjà mis à jour
        this.router.navigateByUrl('/');
      },
      error: (err) => {
        this.enCours = false;
        this.erreur = err.error?.erreur ?? 'Modification impossible.';
      }
    });
  }

  annuler(): void {
    this.router.navigateByUrl('/');
  }
}
