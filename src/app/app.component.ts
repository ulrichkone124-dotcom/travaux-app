import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  auth = inject(AuthService);
  private router = inject(Router);

  // Nom choisi par l'utilisateur, sinon la partie avant @ avec une majuscule
  get nomAffiche(): string {
    if (this.auth.nomAffiche) {
      return this.auth.nomAffiche;
    }
    const nom = this.auth.utilisateur.split('@')[0] ?? '';
    return nom ? nom.charAt(0).toUpperCase() + nom.slice(1) : '';
  }




  deconnecter(): void {
    this.auth.deconnexion().subscribe({
      next: () => this.router.navigateByUrl('/connexion'),
      error: () => this.router.navigateByUrl('/connexion')
    });
  }
}
