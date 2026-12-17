import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './services/auth.service';

// Bloque les pages tant que la personne n'est pas connectée
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.verifier().pipe(
    map((ok) => (ok ? true : router.createUrlTree(['/connexion'])))
  );
};
