import { useEffect, useRef, useState } from 'react';
import logo from '../build/icon.png';

const MENUS = [
  {
    nom: 'Édition',
    entrees: [
      { label: 'Couper', action: 'couper' },
      { label: 'Copier', action: 'copier' },
      { label: 'Coller', action: 'coller' },
      { label: 'Tout sélectionner', action: 'tout-selectionner' },
    ],
  },
  {
    nom: 'Affichage',
    entrees: [
      { label: 'Recharger', action: 'recharger' },
      { label: 'Plein écran', action: 'plein-ecran' },
    ],
  },
];

// Barre du haut : menus, puis le calendrier et le Gantt de l'équipe
export default function BarreTitre({ vueActive, onVue }) {
  const [ouvert, setOuvert] = useState(null);
  const racine = useRef(null);

  useEffect(() => {
    if (ouvert === null) return undefined;
    const ferme = (e) => { if (!racine.current?.contains(e.target)) setOuvert(null); };
    const echap = (e) => { if (e.key === 'Escape') setOuvert(null); };
    window.addEventListener('mousedown', ferme);
    window.addEventListener('keydown', echap);
    return () => { window.removeEventListener('mousedown', ferme); window.removeEventListener('keydown', echap); };
  }, [ouvert]);

  function lancer(action) {
    setOuvert(null);
    window.api.actionFenetre(action);
  }

  return (
    <div className="barre-titre" ref={racine}>
      <img className="barre-titre-logo" src={logo} alt="ChinookNotes" draggable="false" />
      <nav className="barre-menus">
        {MENUS.map((m) => (
          <div key={m.nom} className="barre-menu">
            <button
              className={ouvert === m.nom ? 'actif' : ''}
              onClick={() => setOuvert(ouvert === m.nom ? null : m.nom)}
              onMouseEnter={() => { if (ouvert !== null) setOuvert(m.nom); }}
            >{m.nom}</button>
            {ouvert === m.nom && (
              <div className="barre-menu-liste">
                {m.entrees.map((e) => (
                  <button key={e.action} onClick={() => lancer(e.action)}>{e.label}</button>
                ))}
              </div>
            )}
          </div>
        ))}
        {[['calendrier', '📅 Calendrier'], ['gantt', '📊 Gantt']].map(([vue, nom]) => (
          <div key={vue} className="barre-menu">
            <button
              className={vueActive === vue ? 'actif' : ''}
              onClick={() => { setOuvert(null); onVue(vue); }}
              title={vue === 'calendrier' ? "Ouvrir le calendrier de l'équipe" : "Ouvrir l'échéancier (Gantt) de l'équipe"}
            >{nom}</button>
          </div>
        ))}
      </nav>
    </div>
  );
}
