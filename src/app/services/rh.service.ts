import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

const URL_RH = '/travaux/rh.php';

export interface Personne {
  id: number;
  code: string;
  nom: string;
  prenoms: string;
  categorie: 'Chauffeur' | 'Manoeuvre';
  emplacement_id: number | null;
  equipe_id: number | null;
  emplacement: string | null;
  equipe: string | null;
}

export interface Emplacement {
  id: number;
  nom: string;
}

export interface Equipe {
  id: number;
  nom: string;
  chef_id: number | null;
  chef: string | null;
  zone: string;
  objectif: number;
  realise: number;
  pourcentage: number;
}

export interface PresenceLigne {
  personnel_id: number;
  date_presence: string;
  statut: 'present' | 'absent';
}

@Injectable({ providedIn: 'root' })
export class RhService {
  private http = inject(HttpClient);

  // Lecture : ?action=... (avec paramètres éventuels)
  liste<T>(action: string, params: Record<string, string> = {}): Observable<T> {
    return this.http.get<T>(URL_RH, { params: { action, ...params } });
  }

  // Écriture : ?action=... avec les données dans le corps
  envoyer<T>(action: string, corps: unknown): Observable<T> {
    return this.http.post<T>(`${URL_RH}?action=${action}`, corps);
  }
}
