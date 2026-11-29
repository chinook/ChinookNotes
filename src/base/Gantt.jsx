import { useLayoutEffect, useRef, useState } from 'react';
import {
  JOURS_COURTS, MOIS, aujourdhui, couleurLigne, dateDe, intervalle, jourSemaine, premierDuMois, texteCourt, valeursIntervalle,
} from './dates.js';

export const ECHELLES = [
  { id: 'jour', nom: 'Jours', px: 34, duree: 1 },
  { id: 'semaine', nom: 'Semaines', px: 14, duree: 7 },
  { id: 'mois', nom: 'Mois', px: 5, duree: 14 },
];

const LARGEUR_NOM = 230;

// Mois (numéro de jour du 1er) qui couvrent [de, a]
function moisEntre(de, a) {
  const res = [];
  let d = dateDe(de);
  let p = premierDuMois(d.getUTCFullYear(), d.getUTCMonth());
  while (p <= a) {
    d = dateDe(p);
    const suivant = premierDuMois(d.getUTCFullYear(), d.getUTCMonth() + 1);
    res.push({ debut: p, fin: suivant - 1, nom: `${MOIS[d.getUTCMonth()]} ${d.getUTCFullYear()}` });
    p = suivant;
  }
  return res;
}

// Diagramme de Gantt : une ligne par tâche, une barre du début à la fin.
// On glisse la barre pour la déplacer, ses bords pour changer le début ou la fin ;
// une tâche sans date se planifie d'un clic sur sa piste.
export default function Gantt({ lignes, reglages, actions, echelle: idEchelle, onEchelle, trie }) {
  const echelle = ECHELLES.find((e) => e.id === idEchelle) ?? ECHELLES[0];
  const px = echelle.px;
  const auj = aujourdhui();
  const zone = useRef(null);
  const [drag, setDrag] = useState(null); // { id, mode, x0, debut, fin, d }
  const [fantome, setFantome] = useState(null); // { id, jour } : aperçu de la planification d'une tâche sans date

  const taches = lignes.map((l) => ({ ligne: l, iv: intervalle(l, reglages) }));
  if (!trie) taches.sort((a, b) => (a.iv ? 0 : 1) - (b.iv ? 0 : 1) || (a.iv && b.iv ? a.iv.debut - b.iv.debut || a.iv.fin - b.iv.fin : 0));

  // Étendue : toutes les tâches et aujourd'hui, avec de la marge, arrondie aux mois entiers
  const bornes = taches.filter((t) => t.iv).flatMap((t) => [t.iv.debut, t.iv.fin]);
  const marge = echelle.duree * 3;
  const deDate = dateDe(Math.min(auj, ...bornes) - marge);
  const origine = premierDuMois(deDate.getUTCFullYear(), deDate.getUTCMonth());
  const aDate = dateDe(Math.max(auj, ...bornes) + marge * 2);
  const finPlage = premierDuMois(aDate.getUTCFullYear(), aDate.getUTCMonth() + 1) - 1;
  const nbJours = finPlage - origine + 1;
  const largeur = nbJours * px;
  const mois = moisEntre(origine, finPlage);
  const x = (jour) => (jour - origine) * px;

  // À l'ouverture et au changement d'échelle : aujourd'hui vers la gauche de la zone visible
  useLayoutEffect(() => {
    if (zone.current) zone.current.scrollLeft = Math.max(0, x(auj) - echelle.duree * px * 2);
  }, [echelle.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function apercu(t) {
    if (!drag || drag.id !== t.ligne.id) return t.iv;
    const { mode, debut, fin, d } = drag;
    if (mode === 'debut') return { debut: Math.min(debut + d, fin), fin };
    if (mode === 'fin') return { debut, fin: Math.max(fin + d, debut) };
    return { debut: debut + d, fin: fin + d };
  }

  function saisir(e, t, mode) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ id: t.ligne.id, mode, x0: e.clientX, debut: t.iv.debut, fin: t.iv.fin, d: 0, bouge: false });
  }

  function bouger(e) {
    if (!drag) return;
    const dx = e.clientX - drag.x0;
    const d = Math.round(dx / px);
    if (d !== drag.d || (!drag.bouge && Math.abs(dx) > 3)) setDrag({ ...drag, d, bouge: drag.bouge || Math.abs(dx) > 3 });
  }

  function lacher(t) {
    if (!drag) return;
    const fini = apercu(t);
    const { bouge, d } = drag;
    setDrag(null);
    if (!bouge) { actions.ouvrir(t.ligne.id); return; }
    if (d !== 0) actions.majValeurs(t.ligne, valeursIntervalle(reglages, fini.debut, fini.fin));
  }

  const jourSous = (e) => origine + Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left) / px);

  const planifier = (t, jour) => actions.majValeurs(t.ligne, valeursIntervalle(reglages, jour, jour + echelle.duree - 1));

  // Graduations du bas de l'en-tête
  const graduations = [];
  if (echelle.id === 'jour') {
    for (let j = origine; j <= finPlage; j++) graduations.push({ jour: j, texte: dateDe(j).getUTCDate(), sous: JOURS_COURTS[jourSemaine(j)][0].toUpperCase(), largeur: px });
  } else if (echelle.id === 'semaine') {
    for (let j = origine + ((7 - jourSemaine(origine)) % 7); j <= finPlage; j += 7) graduations.push({ jour: j, texte: texteCourt(j), largeur: 7 * px });
  }

  // Fond : fins de semaine (vue jours), séparations des mois, aujourd'hui
  const fond = [];
  if (echelle.id === 'jour') {
    for (let j = origine; j <= finPlage; j++) if (jourSemaine(j) >= 5) fond.push(<div key={`f${j}`} className="gantt-fds" style={{ left: x(j), width: px }} />);
  } else if (echelle.id === 'semaine') {
    for (const g of graduations) fond.push(<div key={`s${g.jour}`} className="gantt-trait leger" style={{ left: x(g.jour) }} />);
  }
  for (const m of mois) fond.push(<div key={`m${m.debut}`} className="gantt-trait" style={{ left: x(m.debut) }} />);

  return (
    <div className="gantt-bloc">
      <div className="cal-entete">
        <div className="base-vues">
          {ECHELLES.map((e) => (
            <button key={e.id} className={'base-vue' + (e.id === echelle.id ? ' actif' : '')} onClick={() => onEchelle(e.id)}>{e.nom}</button>
          ))}
        </div>
        <button className="base-outil" onClick={() => zone.current?.scrollTo({ left: Math.max(0, x(auj) - echelle.duree * px * 2), behavior: 'smooth' })}>Aujourd'hui</button>
        <span style={{ flex: 1 }} />
        {reglages.couleur && (
          <div className="cal-legende">
            {reglages.couleur.options.map((o) => (
              <span key={o.id} className="cal-legende-item"><span className="cal-point" style={{ '--rgb': couleurLigne({ valeurs: { [reglages.couleur.id]: o.id } }, reglages.couleur) }} />{o.nom}</span>
            ))}
          </div>
        )}
      </div>

      <div className="gantt" ref={zone}>
        <div className="gantt-contenu" style={{ width: LARGEUR_NOM + largeur, '--nom': `${LARGEUR_NOM}px` }}>
          <div className="gantt-tete">
            <div className="gantt-nom gantt-coin">{reglages.debut ? 'Tâche' : ''}</div>
            <div className="gantt-echelle" style={{ width: largeur }}>
              <div className="gantt-mois">
                {mois.map((m) => <div key={m.debut} style={{ left: x(m.debut), width: (m.fin - m.debut + 1) * px }}><span>{echelle.id === 'mois' ? m.nom.replace(/ \d+$/, '') : m.nom}</span></div>)}
              </div>
              {graduations.length > 0 && (
                <div className="gantt-graduations">
                  {graduations.map((g) => (
                    <div key={g.jour} className={g.jour === auj ? 'auj' : ''} style={{ left: x(g.jour), width: g.largeur }}>
                      {g.sous && <small>{g.sous}</small>}{g.texte}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="gantt-corps">
            <div className="gantt-fond" style={{ width: largeur }}>
              {fond}
              <div className="gantt-auj" style={{ left: x(auj) + px / 2 }} title="Aujourd'hui" />
            </div>

            {taches.map((t) => {
              const iv = apercu(t);
              const rgb = couleurLigne(t.ligne, reglages.couleur);
              const enCours = drag?.id === t.ligne.id;
              return (
                <div key={t.ligne.id} className={'gantt-ligne' + (t.ligne.masquee ? ' masquee' : '')}>
                  <div
                    className="gantt-nom"
                    onClick={() => actions.ouvrir(t.ligne.id)}
                    onContextMenu={(e) => { e.preventDefault(); actions.menu(t.ligne, null); }}
                    title={t.ligne.titre || 'Sans titre'}
                  >
                    <span className="cal-point" style={{ '--rgb': rgb }} />
                    <span className="gantt-nom-texte">{t.ligne.titre || 'Sans titre'}</span>
                    {iv && <span className="gantt-nom-dates">{iv.fin > iv.debut ? `${iv.fin - iv.debut + 1} j` : texteCourt(iv.debut)}</span>}
                  </div>
                  <div
                    className={'gantt-piste' + (iv ? '' : ' a-planifier')}
                    style={{ width: largeur }}
                    onMouseMove={iv ? undefined : (e) => { const j = jourSous(e); if (fantome?.jour !== j || fantome?.id !== t.ligne.id) setFantome({ id: t.ligne.id, jour: j }); }}
                    onMouseLeave={iv ? undefined : () => setFantome(null)}
                    onClick={iv ? undefined : (e) => { setFantome(null); planifier(t, jourSous(e)); }}
                    onContextMenu={(e) => { e.preventDefault(); actions.menu(t.ligne, null); }}
                  >
                    {iv && (
                      <div
                        className={'gantt-barre' + (iv.fin === iv.debut && echelle.id !== 'jour' ? ' jalon' : '') + (enCours ? ' saisie' : '')}
                        style={{ left: x(iv.debut), width: (iv.fin - iv.debut + 1) * px, '--rgb': rgb }}
                        title={`${t.ligne.titre || 'Sans titre'}\n${iv.fin > iv.debut ? `${texteCourt(iv.debut)} → ${texteCourt(iv.fin)} (${iv.fin - iv.debut + 1} jours)` : texteCourt(iv.debut)}`}
                        onPointerDown={(e) => saisir(e, t, 'deplacer')}
                        onPointerMove={bouger}
                        onPointerUp={() => lacher(t)}
                        onPointerCancel={() => setDrag(null)}
                      >
                        {reglages.fin && <span className="gantt-poignee debut" onPointerDown={(e) => saisir(e, t, 'debut')} />}
                        {reglages.fin && <span className="gantt-poignee fin" onPointerDown={(e) => saisir(e, t, 'fin')} />}
                        <span className="gantt-barre-texte">{enCours ? `${texteCourt(iv.debut)} → ${texteCourt(iv.fin)}` : (t.ligne.titre || 'Sans titre')}</span>
                      </div>
                    )}
                    {!iv && fantome?.id === t.ligne.id && (
                      <div className="gantt-barre fantome" style={{ left: x(fantome.jour), width: echelle.duree * px, '--rgb': rgb }}>
                        <span className="gantt-barre-texte">Planifier au {texteCourt(fantome.jour)}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            <div className="gantt-ligne">
              <button
                className="gantt-nom gantt-ajout"
                onClick={() => actions.creerLigne(valeursIntervalle(reglages, auj, auj + echelle.duree * (echelle.id === 'jour' ? 3 : 1) - 1))}
              >
                + Nouvelle tâche
              </button>
              <div className="gantt-piste" style={{ width: largeur }} />
            </div>
          </div>
        </div>
      </div>
      <p className="aide cal-astuce">Glisse une barre pour la déplacer, ses bords pour changer le début ou la fin. Une tâche sans date se planifie d'un clic sur sa ligne.</p>
    </div>
  );
}
