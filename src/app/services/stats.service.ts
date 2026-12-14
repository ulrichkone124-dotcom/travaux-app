import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class StatsService {
  // Émet un signal à chaque enregistrement réussi
  readonly miseAJour$ = new Subject<void>();

  notifier(): void {
    this.miseAJour$.next();
  }
}
