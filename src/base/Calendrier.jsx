import { useState } from 'react';
import {
  JOURS_COURTS, MOIS, MOIS_COURTS, aujourdhui, couleurLigne, dateDe, intervalle, jourSemaine, premierDuMois, texteCourt, valeursIntervalle, versTexte,
} from './dates.js';

const MAX_PAR_JOUR = 4;

function etiquette(ligne, reglages, iv) {
  const dates = iv.fin > iv.debut ? `${texteCourt(iv.debut)} → ${texteCourt(iv.fin)}` : texteCourt(iv.debut);
  const type = reglages.couleur?.options?.find((o) => o.id === ligne.valeurs[reglages.couleur.id])?.nom;
  return [ligne.titre || 'Sans titre', dates, type].filter(Boolean).join('\n');
}

// Vue mois : une case par jour, les évènements de plusieurs jours apparaissent sur chacun de leurs jours.
// On glisse un évènement vers un autre jour pour le déplacer (sa durée est conservée).
export default function Calendrier({ lignes, reglages, actions }) {
  const auj = aujourdhui();
  const [mois, setMois] = useState(() => { const d = dateDe(auj); return { annee: d.getUTCFullYear(), mois: d.getUTCMonth() }; });
  const [glisse, setGlisse] = useState(null); // { id, saisi } : saisi = jour de la case d'où part le glissement
  const [survol, setSurvol] = useState(null);
  const [ouvert, setOuvert] = useState(null); // jour dont on affiche tous les évènements

  const premier = premierDuMois(mois.annee, mois.mois);
  const dernier = premierDuMois(mois.annee, mois.mois + 1) - 1;
  const debutGrille = premier - jourSemaine(premier);
  const nbSemaines = Math.ceil((dernier - debutGrille + 1) / 7);
  const jours = Array.from({ length: nbSemaines * 7 }, (_, i) => debutGrille + i);

  const evenements = lignes
    .map((l) => ({ ligne: l, iv: intervalle(l, reglages) }))
    .filter((e) => e.iv)
    .sort((a, b) => a.iv.debut - b.iv.debut || (b.iv.fin - b.iv.debut) - (a.iv.fin - a.iv.debut));
  const sansDate = lignes.filter((l) => !intervalle(l, reglages));
  const du = (jour) => evenements.filter((e) => e.iv.debut <= jour && jour <= e.iv.fin);

  const changerMois = (delta) => { setOuvert(null); setMois((m) => { const d = dateDe(premierDuMois(m.annee, m.mois + delta)); return { annee: d.getUTCFullYear(), mois: d.getUTCMonth() }; }); };
  const allerAujourdhui = () => { const d = dateDe(auj); setOuvert(null); setMois({ annee: d.getUTCFullYear(), mois: d.getUTCMonth() }); };

  function deposer(jour) {
    const g = glisse;
    setGlisse(null);
    setSurvol(null);
    if (!g) return;
    const ligne = lignes.find((l) => l.id === g.id);
    if (!ligne) return;
    const iv = intervalle(ligne, reglages);
    if (!iv) { actions.majValeurs(ligne, valeursIntervalle(reglages, jour, jour)); return; }
    const delta = jour - g.saisi;
    if (delta !== 0) actions.majValeurs(ligne, valeursIntervalle(reglages, iv.debut + delta, iv.fin + delta));
  }

  const commencerGlisse = (e, ligne, saisi) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(ligne.id));
    setGlisse({ id: ligne.id, saisi });
  };

  const puce = (e, jour) => {
    const { ligne, iv } = e;
    const rgb = couleurLigne(ligne, reglages.couleur);
    const debut = jour === iv.debut || jourSemaine(jour) === 0;
    const classes = ['cal-evt'];
    if (iv.fin > iv.debut) classes.push('long');
    if (jour > iv.debut) classes.push('suite-avant');
    if (jour > iv.debut && jourSemaine(jour) === 0) classes.push('debut-semaine');
    if (jour < iv.fin) classes.push('suite-apres');
    if (glisse?.id === ligne.id) classes.push('glisse');
    return (
      <div
        key={ligne.id}
        className={classes.join(' ')}
        style={{ '--rgb': rgb }}
        title={etiquette(ligne, reglages, iv)}
        draggable
        onDragStart={(ev) => commencerGlisse(ev, ligne, jour)}
        onDragEnd={() => { setGlisse(null); setSurvol(null); }}
        onClick={(ev) => { ev.stopPropagation(); actions.ouvrir(ligne.id); }}
        onContextMenu={(ev) => { ev.preventDefault(); ev.stopPropagation(); actions.menu(ligne, null); }}
      >
        {debut ? (
          // Le titre déborde sur les jours suivants de la même semaine, jusqu'à la fin de l'évènement
          <span className="cal-evt-texte" style={{ width: `calc(${Math.min(iv.fin, jour + 6 - jourSemaine(jour)) - jour + 1} * (100% + 18px) - 18px)` }}>{ligne.titre || 'Sans titre'}</span>
        ) : ' '}
      </div>
    );
  };

  return (
    <div className="cal">
      <div className="cal-entete">
        <button className="base-outil" onClick={() => changerMois(-1)} title="Mois précédent">‹</button>
        <button className="base-outil" onClick={allerAujourdhui}>Aujourd'hui</button>
        <button className="base-outil" onClick={() => changerMois(1)} title="Mois suivant">›</button>
        <h3 className="cal-titre">{MOIS[mois.mois]} {mois.annee}</h3>
        <span style={{ flex: 1 }} />
        {reglages.couleur && (
          <div className="cal-legende">
            {reglages.couleur.options.map((o) => (
              <span key={o.id} className="cal-legende-item"><span className="cal-point" style={{ '--rgb': couleurLigne({ valeurs: { [reglages.couleur.id]: o.id } }, reglages.couleur) }} />{o.nom}</span>
            ))}
          </div>
        )}
      </div>

      <div className="cal-grille">
        {JOURS_COURTS.map((j) => <div key={j} className="cal-jour-nom">{j}</div>)}
        {jours.map((jour) => {
          const evts = du(jour);
          const horsMois = jour < premier || jour > dernier;
          const visibles = ouvert === jour ? evts : evts.slice(0, MAX_PAR_JOUR);
          return (
            <div
              key={jour}
              className={'cal-case' + (horsMois ? ' hors-mois' : '') + (jour === auj ? ' auj' : '') + (jourSemaine(jour) >= 5 ? ' fds' : '') + (survol === jour ? ' survol' : '') + (ouvert === jour ? ' ouverte' : '')}
              onDragOver={(e) => { if (glisse) { e.preventDefault(); if (survol !== jour) setSurvol(jour); } }}
              onDrop={(e) => { e.preventDefault(); deposer(jour); }}
              onDoubleClick={(e) => { if (!e.target.closest('.cal-evt, button')) actions.creerLigne(valeursIntervalle(reglages, jour, jour)); }}
            >
              <div className="cal-case-haut">
                <span className="cal-num">{dateDe(jour).getUTCDate() === 1 ? `1 ${MOIS_COURTS[dateDe(jour).getUTCMonth()]}` : dateDe(jour).getUTCDate()}</span>
                <button className="cal-ajout" title={`Nouvel évènement le ${versTexte(jour)}`} onClick={() => actions.creerLigne(valeursIntervalle(reglages, jour, jour))}>+</button>
              </div>
              {visibles.map((e) => puce(e, jour))}
              {evts.length > MAX_PAR_JOUR && (
                <button className="cal-plus" onClick={() => setOuvert(ouvert === jour ? null : jour)}>
                  {ouvert === jour ? 'Réduire' : `+ ${evts.length - MAX_PAR_JOUR} autre${evts.length - MAX_PAR_JOUR > 1 ? 's' : ''}`}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {sansDate.length > 0 && (
        <div className="cal-sans-date">
          <span className="aide">Sans date ({sansDate.length}) — glisse-les sur un jour :</span>
          {sansDate.map((l) => (
            <div
              key={l.id}
              className={'cal-evt libre' + (glisse?.id === l.id ? ' glisse' : '')}
              style={{ '--rgb': couleurLigne(l, reglages.couleur) }}
              draggable
              onDragStart={(ev) => commencerGlisse(ev, l, null)}
              onDragEnd={() => { setGlisse(null); setSurvol(null); }}
              onClick={() => actions.ouvrir(l.id)}
              onContextMenu={(ev) => { ev.preventDefault(); actions.menu(l, null); }}
            >
              {l.titre || 'Sans titre'}
            </div>
          ))}
        </div>
      )}
      <p className="aide cal-astuce">Double-clic sur un jour pour créer un évènement. Glisse un évènement pour le déplacer.</p>
    </div>
  );
}
