import { Component, OnInit, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormArray, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { StatsService } from '../services/stats.service';
import { enTetes } from '../config';

interface Designation {
  libelle: string;
  unite: string;
}

interface Tableau {
  section: string;
  titre: string;
  designations: Designation[];
  uniteDefaut: string;
  total: boolean;
  lignes: FormArray<FormGroup>;
}

const URL_ENREGISTREMENT = '/travaux/enregistrer.php';
const CLE_BROUILLON = 'travaux-brouillon';

// Ajoute n jours à une date au format AAAA-MM-JJ
function ajouterJours(iso: string, n: number): string {
  const [a, m, j] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, j + n)).toISOString().slice(0, 10);
}

// Affiche une date AAAA-MM-JJ au format JJ/MM/AAAA
function formaterFr(iso: string): string {
  const [a, m, j] = iso.split('-');
  return `${j}/${m}/${a}`;
}

@Component({
  selector: 'app-formulaire',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule],
  templateUrl: './formulaire.component.html',
  styleUrl: './formulaire.component.scss'
})
export class FormulaireComponent implements OnInit {
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  private stats = inject(StatsService);

  message = '';
  messageType: 'succes' | 'erreur' | '' = '';
  enCours = false;

  // Période de travail, choisie par l'utilisateur
  dateDebut = '';
  dateFin = '';

  labels = [
    { cle: 'numeroOrdre', label: "N° d'ordre", obligatoire: false, numerique: false },
    { cle: 'designation', label: 'Désignation des travaux', obligatoire: true, numerique: false },
    { cle: 'unite', label: 'Unité', obligatoire: true, numerique: false },
    { cle: 'zone', label: "Zones d'intervention (PK, localité)", obligatoire: true, numerique: false },
    { cle: 'd0', label: 'Jour 1', obligatoire: false, numerique: true },
    { cle: 'd1', label: 'Jour 2', obligatoire: false, numerique: true },
    { cle: 'd2', label: 'Jour 3', obligatoire: false, numerique: true },
    { cle: 'd3', label: 'Jour 4', obligatoire: false, numerique: true },
    { cle: 'd4', label: 'Jour 5', obligatoire: false, numerique: true },
    { cle: 'd5', label: 'Jour 6', obligatoire: false, numerique: true },
    { cle: 'd6', label: 'Jour 7', obligatoire: false, numerique: true },
    { cle: 'quantiteRealisee', label: 'Quantités réalisées', obligatoire: true, numerique: true },
    { cle: 'nbreJours', label: 'Nbre Jours de travail', obligatoire: true, numerique: true }
  ];

  private clesDates = ['d0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6'];

  private designationsPrincipales: Designation[] = [
    { libelle: 'Accotements et Talus', unite: 'm²' },
    { libelle: 'Echangeurs et Ronds-point', unite: 'm²' },
    { libelle: 'TPC', unite: 'm²' },
    { libelle: 'Manoeuvre - Autres Espaces ( poste à péage et à pésage)', unite: 'm²' },
    { libelle: 'Autres Espaces', unite: 'm²' }
  ];

  private designationsSecondaires: Designation[] = [
    { libelle: "Abattage d'arbres de Diamètre Supérieur ou égal à 15 cm et autres", unite: 'u' },
    { libelle: 'Désensablement', unite: 'm³' },
    { libelle: "Curage d'ouvrages", unite: 'm³' },
    { libelle: "Enlèvement d'ordures", unite: 'm³' },
    { libelle: 'Destruction de Termitières', unite: 'm³' },
    { libelle: 'Balayage de chaussées, trottoirs et autre espaces', unite: 'm²' },
    { libelle: 'Ramassage de pneus usés', unite: 'u' },
    { libelle: 'Traitement de Nids de Poule', unite: 'm²' },
    { libelle: 'Desherbage', unite: 'm²' }
  ];

  private designationsRessources: Designation[] = [
    { libelle: 'Nombre cumulé de Journalier', unite: 'U' },
    { libelle: 'Nombre cumulé de scieur', unite: 'U' },
    { libelle: 'Nombre cumulé de manœuvre', unite: 'U' },
    { libelle: 'GASOIL', unite: 'L' },
    { libelle: 'SUPER', unite: 'L' },
    { libelle: 'Lubrifiant', unite: 'L' }
  ];

  tableaux: Tableau[] = [
    {
      section: 'principales',
      titre: 'Activités principales',
      designations: this.designationsPrincipales,
      uniteDefaut: 'm²',
      total: true,
      lignes: this.fb.array<FormGroup>([this.creerLigne(this.designationsPrincipales, 'm²')])
    },
    {
      section: 'secondaires',
      titre: 'Activités secondaires',
      designations: this.designationsSecondaires,
      uniteDefaut: '',
      total: false,
      lignes: this.fb.array<FormGroup>([this.creerLigne(this.designationsSecondaires, '')])
    },
    {
      section: 'ressources',
      titre: 'Ressources utilisées',
      designations: this.designationsRessources,
      uniteDefaut: '',
      total: false,
      lignes: this.fb.array<FormGroup>([this.creerLigne(this.designationsRessources, '')])
    }
  ];

  ngOnInit(): void {
    this.restaurerBrouillon();
    this.tableaux.forEach((t) => t.lignes.valueChanges.subscribe(() => this.sauvegarderBrouillon()));
  }

  // En-tête d'une colonne : la date du jour si la période est choisie, sinon « Jour n »
  libelleColonne(champ: { cle: string; label: string }): string {
    const correspondance = /^d(\d)$/.exec(champ.cle);
    if (!correspondance || !this.dateDebut) {
      return champ.label;
    }
    const index = Number(correspondance[1]);
    const date = ajouterJours(this.dateDebut, index);
    if (this.dateFin && date > this.dateFin) {
      return '—';
    }
    return formaterFr(date);
  }

  // Vérifie la période avant l'envoi : renvoie un message d'erreur, ou null si elle est correcte
  verifierPeriode(): string | null {
    if (!this.dateDebut || !this.dateFin) {
      return 'Choisis la date de début et la date de fin.';
    }
    if (this.dateFin < this.dateDebut) {
      return 'La date de fin doit être après la date de début.';
    }
    const jours = (Date.parse(this.dateFin) - Date.parse(this.dateDebut)) / 86400000;
    if (jours > 6) {
      return 'Une période ne peut pas dépasser 7 jours.';
    }
    return null;
  }

  sauvegarderBrouillon(): void {
    const donnees = {
      dateDebut: this.dateDebut,
      dateFin: this.dateFin,
      tableaux: this.tableaux.map((t) => ({
        section: t.section,
        lignes: t.lignes.getRawValue()
      }))
    };
    localStorage.setItem(CLE_BROUILLON, JSON.stringify(donnees));
  }

  private restaurerBrouillon(): void {
    const brut = localStorage.getItem(CLE_BROUILLON);
    if (!brut) {
      return;
    }
    try {
      const donnees: {
        dateDebut?: string;
        dateFin?: string;
        tableaux?: { section: string; lignes: Record<string, unknown>[] }[];
      } = JSON.parse(brut);

      this.dateDebut = donnees.dateDebut ?? '';
      this.dateFin = donnees.dateFin ?? '';

      for (const t of this.tableaux) {
        const sauve = (donnees.tableaux ?? []).find((d) => d.section === t.section);
        if (!sauve || !sauve.lignes?.length) {
          continue;
        }
        t.lignes.clear();
        for (const valeurs of sauve.lignes) {
          const ligne = this.creerLigne(t.designations, t.uniteDefaut);
          ligne.patchValue(valeurs, { emitEvent: false });
          t.lignes.push(ligne);
        }
      }
    } catch {
      // Brouillon illisible : on repart de zéro
      localStorage.removeItem(CLE_BROUILLON);
    }
  }

  viderBrouillon(): void {
    this.tableaux.forEach((t) => this.reinitialiser(t));
    this.dateDebut = '';
    this.dateFin = '';
    localStorage.removeItem(CLE_BROUILLON);
  }

  private creerLigne(designations: Designation[], uniteDefaut: string): FormGroup {
    const valeursDefaut: Record<string, string> = { unite: uniteDefaut, designation: '' };
    const groupe: FormGroup = this.fb.group({});
    for (const champ of this.labels) {
      const valeur = valeursDefaut[champ.cle] ?? null;
      const validateurs = [
        ...(champ.obligatoire ? [Validators.required] : []),
        ...(champ.numerique ? [Validators.min(0)] : [])
      ];
      groupe.addControl(champ.cle, this.fb.control<string | null>(valeur, validateurs));
    }

    groupe.get('designation')?.valueChanges.subscribe((libelle) => {
      const choix = designations.find((d) => d.libelle === libelle);
      if (choix) {
        groupe.get('unite')?.setValue(choix.unite);
      }
    });

    groupe.valueChanges.subscribe(() => this.mettreAJourQuantite(groupe));
    this.mettreAJourQuantite(groupe);
    return groupe;
  }

  private mettreAJourQuantite(ligne: FormGroup): void {
    const total = this.clesDates.reduce(
      (somme, cle) => somme + Number(ligne.get(cle)?.value ?? 0),
      0
    );
    ligne.get('quantiteRealisee')?.setValue(total, { emitEvent: false });
  }

  totaux(t: Tableau): Record<string, number> {
    const resultat: Record<string, number> = {};
    for (const champ of this.labels) {
      if (champ.numerique) {
        resultat[champ.cle] = t.lignes.controls.reduce(
          (somme, ligne) => somme + Number(ligne.get(champ.cle)?.value ?? 0),
          0
        );
      }
    }
    return resultat;
  }

  ajouterLigne(t: Tableau): void {
    t.lignes.push(this.creerLigne(t.designations, t.uniteDefaut));
  }

  supprimerLigne(t: Tableau, index: number): void {
    if (t.lignes.length > 1) {
      t.lignes.removeAt(index);
    }
  }

  supprimerDerniereLigne(t: Tableau): void {
    if (t.lignes.length > 1) {
      t.lignes.removeAt(t.lignes.length - 1);
    }
  }

  private reinitialiser(t: Tableau): void {
    t.lignes.clear();
    t.lignes.push(this.creerLigne(t.designations, t.uniteDefaut));
  }

  verifierCaractere(event: KeyboardEvent): void {
    if (event.key.length > 1 || event.ctrlKey || event.metaKey) {
      return;
    }
    if (!/^[\p{L}\p{N} \-]$/u.test(event.key)) {
      event.preventDefault();
    }
  }

  enregistrer(): void {
    this.message = '';
    this.messageType = '';

    const erreurPeriode = this.verifierPeriode();
    if (erreurPeriode) {
      this.messageType = 'erreur';
      this.message = erreurPeriode;
      return;
    }

    const erreurs: string[] = [];
    const tableauxAEnvoyer = this.tableaux.map((t) => {
      const lignesRemplies: FormGroup[] = [];
      t.lignes.controls.forEach((ligne, index) => {
        if (!ligne.get('designation')?.value) {
          return;
        }
        if (ligne.invalid) {
          ligne.markAllAsTouched();
          const manquants = this.labels
            .filter((c) => c.obligatoire && ligne.get(c.cle)?.invalid)
            .map((c) => c.label);
          erreurs.push(`${t.titre}, ligne ${index + 1} : ${manquants.join(', ')}`);
        }
        lignesRemplies.push(ligne);
      });
      return { section: t.section, lignes: lignesRemplies.map((l) => l.value) };
    });

    if (erreurs.length > 0) {
      this.messageType = 'erreur';
      this.message = 'Champs obligatoires manquants : ' + erreurs.join(' | ');
      return;
    }

    const nombreLignes = tableauxAEnvoyer.reduce((somme, t) => somme + t.lignes.length, 0);
    if (nombreLignes === 0) {
      this.messageType = 'erreur';
      this.message = 'Aucune ligne à enregistrer : choisis une désignation dans au moins une ligne.';
      return;
    }

    this.enCours = true;
    this.message = 'Envoi en cours...';

    this.http
      .post<{ succes?: boolean; lignesEnregistrees?: number; erreur?: string }>(
        URL_ENREGISTREMENT,
        { dateDebut: this.dateDebut, dateFin: this.dateFin, tableaux: tableauxAEnvoyer },
        { headers: enTetes() }
      )
      .subscribe({
        next: () => {
          this.enCours = false;
          this.messageType = 'succes';
          this.message = 'Enregistrement réussi';
          // Formulaire vidé, période effacée, puis brouillon supprimé (dans cet ordre)
          this.tableaux.forEach((t) => this.reinitialiser(t));
          this.dateDebut = '';
          this.dateFin = '';
          localStorage.removeItem(CLE_BROUILLON);
          this.stats.notifier();
        },
        error: (err) => {
          this.enCours = false;
          this.messageType = 'erreur';
          const detail = err.error?.erreur ?? `statut ${err.status}`;
          this.message = `Enregistrement non effectué : ${detail}`;
        }
      });
  }
}
