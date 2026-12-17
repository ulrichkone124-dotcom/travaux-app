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

  // Nom affiché : la partie avant @, avec une majuscule (paul@ageroute.ci -> Paul)
  get nomAffiche(): string {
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
