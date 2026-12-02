import { nouvelId, option } from './types.js';

// Bases de l'équipe ouvertes depuis la barre du haut : schema() renvoie un schéma neuf (identifiants uniques)
const col = (nom, type, options) => ({ id: nouvelId(), nom, type, ...(options ? { options } : {}) });

export const BASES_EQUIPE = {
  calendrier: {
    cle: 'pageCalendrier', // réglage qui retient la page de cette base
    titre: 'Calendrier de l\'équipe',
    icone: '📅',
    schema: () => {
      const debut = col('Date', 'date');
      const fin = col('Fin', 'date');
      const type = col('Type', 'select', [
        option('Réunion', 'bleu'), option('Fabrication', 'orange'), option('Évènement lucratif', 'vert'),
        option('Compétition', 'rouge'), option('Essai', 'violet'), option('Autre', 'gris'),
      ]);
      return {
        colonnes: [type, debut, fin, col('Lieu', 'texte'), col('Responsable', 'texte')],
        vue: 'calendrier', groupe: null, tris: [{ id: nouvelId(), col: debut.id, sens: 1 }],
        dates: { debut: debut.id, fin: fin.id, couleur: type.id },
      };
    },
  },
  gantt: {
    cle: 'pageGantt',
    titre: 'Échéancier',
    icone: '📊',
    schema: () => {
      const debut = col('Début', 'date');
      const fin = col('Fin', 'date');
      const equipe = col('Équipe', 'select', [
        option('Mécanique', 'orange'), option('Électrique', 'jaune'), option('Logiciel', 'bleu'),
        option('Aérodynamique', 'violet'), option('Administration', 'gris'),
      ]);
      return {
        colonnes: [
          col('Statut', 'select', [option('À faire', 'gris'), option('En cours', 'bleu'), option('Terminé', 'vert'), option('Bloqué', 'rouge')]),
          equipe, debut, fin, col('Responsable', 'texte'),
        ],
        vue: 'gantt', groupe: null, tris: [], echelle: 'semaine',
        dates: { debut: debut.id, fin: fin.id, couleur: equipe.id },
      };
    },
  },
};
