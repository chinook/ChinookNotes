// Dates des vues Calendrier et Gantt.
// Les dates sont rangées en texte « AAAA-MM-JJ » ; pour calculer, on les change en numéro de jour (jours depuis 1970, en UTC),
// ce qui évite tout décalage de fuseau horaire ou d'heure d'été.

import { COULEURS, optionsDe } from './types.js';

const MS_JOUR = 86400000;

export function versJour(texte) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(texte || '');
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / MS_JOUR : null;
}

export const versTexte = (jour) => new Date(jour * MS_JOUR).toISOString().slice(0, 10);

export const aujourdhui = () => versJour(new Date().toLocaleDateString('fr-CA'));

export const dateDe = (jour) => new Date(jour * MS_JOUR);

// 0 = lundi … 6 = dimanche
export const jourSemaine = (jour) => (dateDe(jour).getUTCDay() + 6) % 7;

export const premierDuMois = (annee, mois) => Date.UTC(annee, mois, 1) / MS_JOUR;

export const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const JOURS_COURTS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];

export const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export function texteCourt(jour) {
  const d = dateDe(jour);
  return `${d.getUTCDate()} ${MOIS_COURTS[d.getUTCMonth()]}`;
}

// Réglages des vues datées (partagés par Calendrier et Gantt) : schema.dates = { debut, fin, couleur }.
// Une colonne absente ou supprimée retombe sur un choix par défaut ; '' veut dire « aucune » (choisi exprès).
export function reglagesDates(schema) {
  const cfg = schema.dates || {};
  const colsDate = schema.colonnes.filter((c) => c.type === 'date');
  const colsSelect = schema.colonnes.filter((c) => c.type === 'select');
  const trouver = (liste, id) => liste.find((c) => c.id === id) ?? null;
  const debut = trouver(colsDate, cfg.debut) ?? colsDate[0] ?? null;
  const fin = cfg.fin === '' ? null : (trouver(colsDate, cfg.fin) ?? colsDate.find((c) => c !== debut) ?? null);
  const couleur = cfg.couleur === '' ? null : (trouver(colsSelect, cfg.couleur) ?? colsSelect[0] ?? null);
  return { colsDate, colsSelect, debut, fin: fin === debut ? null : fin, couleur };
}

// Début et fin (numéros de jour) d'une ligne ; une fin absente ou avant le début = un seul jour.
// Sans début mais avec une fin, la ligne est un jalon posé sur la fin.
export function intervalle(ligne, { debut, fin }) {
  const d = debut ? versJour(ligne.valeurs[debut.id]) : null;
  const f = fin ? versJour(ligne.valeurs[fin.id]) : null;
  if (d === null && f === null) return null;
  if (d === null) return { debut: f, fin: f };
  return { debut: d, fin: f !== null && f >= d ? f : d };
}

// Nouvelles valeurs après un déplacement ou un redimensionnement
export function valeursIntervalle(reglages, debut, fin) {
  const v = {};
  if (reglages.debut) v[reglages.debut.id] = versTexte(debut);
  if (reglages.fin) v[reglages.fin.id] = fin > debut ? versTexte(fin) : null;
  return v;
}

export function couleurLigne(ligne, colCouleur) {
  const opt = colCouleur ? optionsDe(colCouleur).find((o) => o.id === ligne.valeurs[colCouleur.id]) : null;
  return COULEURS.find((c) => c.id === opt?.couleur)?.rgb ?? '124, 148, 184';
}
