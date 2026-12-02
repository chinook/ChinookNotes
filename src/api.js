// window.api : les données passent par le serveur local (server.js) ; les menus contextuels,
// l'import d'un dossier et les exports utilisent ce qu'offre le navigateur.
import { zipSync, strToU8 } from 'fflate';

async function appeler(nom, args) {
  while (args.length && args[args.length - 1] === undefined) args.pop();
  const rep = await fetch(`/api/${nom}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const donnees = await rep.json().catch(() => ({ erreur: `Réponse invalide du serveur (${rep.status})` }));
  if (!rep.ok || donnees.erreur) throw new Error(donnees.erreur || `Erreur ${rep.status}`);
  return donnees.resultat;
}

const FONCTIONS_SERVEUR = [
  'listePages', 'pagesRecentes', 'rechercher',
  'mettreALaCorbeille', 'listeCorbeille', 'restaurerPage', 'viderCorbeille', 'dupliquerPage',
  'lireReglages', 'ecrireReglage', 'listeEmojis', 'creerEmoji', 'supprimerEmoji', 'statsProfil',
  'lirePage', 'creerPage', 'creerBase', 'modifierPage', 'deplacerPage', 'supprimerPage',
  'importerPages',
];

// ---------- Menu contextuel

// Dernière position du pointeur : le menu s'ouvre là où on a cliqué
let pointeur = { x: 0, y: 0 };
const noterPointeur = (e) => { pointeur = { x: e.clientX, y: e.clientY }; };
window.addEventListener('pointerdown', noterPointeur, true);
window.addEventListener('contextmenu', noterPointeur, true);

// Les « rôles » (copier, coller…) agissent sur la zone de saisie qui a le focus
async function executerRole(role, cible) {
  cible?.focus?.();
  const touche = (key, shiftKey = false) => cible?.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey: true, shiftKey, bubbles: true, cancelable: true }));
  if (role === 'undo') touche('z');
  else if (role === 'redo') touche('z', true);
  else if (role === 'cut') document.execCommand('cut');
  else if (role === 'copy') document.execCommand('copy');
  else if (role === 'selectAll') document.execCommand('selectAll');
  else if (role === 'paste' || role === 'pasteAndMatchStyle') {
    try {
      const dt = new DataTransfer();
      if (role === 'paste' && navigator.clipboard.read) {
        for (const item of await navigator.clipboard.read()) {
          for (const type of item.types) {
            if (type === 'text/html' || type === 'text/plain') dt.setData(type, await (await item.getType(type)).text());
          }
        }
      }
      if (!dt.types.length) dt.setData('text/plain', await navigator.clipboard.readText());
      const evenement = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
      if (cible?.dispatchEvent(evenement) !== false) document.execCommand('insertText', false, dt.getData('text/plain'));
    } catch {
      alert('Le navigateur bloque la lecture du presse-papiers : utilise Ctrl + V.');
    }
  }
}

let menuOuvert = null;

function menuContextuel(modele) {
  menuOuvert?.(null);
  const cible = document.activeElement;
  return new Promise((resolve) => {
    const calques = [];
    const fermer = (valeur) => {
      calques.forEach((c) => c.remove());
      window.removeEventListener('pointerdown', dehors, true);
      window.removeEventListener('keydown', clavier, true);
      window.removeEventListener('blur', annuler);
      window.removeEventListener('resize', annuler);
      menuOuvert = null;
      resolve(valeur);
    };
    const annuler = () => fermer(null);
    const dehors = (e) => { if (!calques.some((c) => c.contains(e.target))) fermer(null); };
    const clavier = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer(null); } };

    // niveau : 0 pour le menu principal, 1+ pour les sous-menus
    const afficher = (entrees, x, y, niveau, ancre) => {
      calques.slice(niveau).forEach((c) => c.remove());
      calques.length = niveau;
      const liste = document.createElement('div');
      liste.className = 'menu-web';
      liste.addEventListener('mousedown', (e) => e.preventDefault()); // garde le focus et la sélection dans l'éditeur
      liste.addEventListener('contextmenu', (e) => e.preventDefault());
      for (const e of entrees) {
        if (e.type === 'separator') {
          liste.appendChild(Object.assign(document.createElement('div'), { className: 'menu-web-separateur' }));
          continue;
        }
        const bouton = document.createElement('button');
        bouton.type = 'button';
        bouton.disabled = e.enabled === false;
        bouton.innerHTML = '<span class="menu-web-coche"></span><span class="menu-web-label"></span><span class="menu-web-fleche"></span>';
        bouton.querySelector('.menu-web-coche').textContent = e.type === 'checkbox' && e.checked ? '✓' : '';
        bouton.querySelector('.menu-web-label').textContent = e.label;
        if (e.submenu) {
          bouton.querySelector('.menu-web-fleche').textContent = '›';
          const ouvrirSous = () => {
            const r = bouton.getBoundingClientRect();
            afficher(e.submenu, r.right - 2, r.top - 4, niveau + 1, r);
          };
          bouton.addEventListener('mouseenter', ouvrirSous);
          bouton.addEventListener('click', ouvrirSous);
        } else {
          bouton.addEventListener('mouseenter', () => { calques.slice(niveau + 1).forEach((c) => c.remove()); calques.length = niveau + 1; });
          bouton.addEventListener('click', () => {
            if (e.role) { fermer(null); executerRole(e.role, cible); } else fermer(e.id ?? null);
          });
        }
        liste.appendChild(bouton);
      }
      document.body.appendChild(liste);
      calques.push(liste);
      // reste dans la fenêtre
      const { width, height } = liste.getBoundingClientRect();
      let gauche = x;
      let haut = y;
      if (gauche + width > window.innerWidth - 4) gauche = ancre ? ancre.left - width + 2 : window.innerWidth - width - 4;
      if (haut + height > window.innerHeight - 4) haut = Math.max(4, window.innerHeight - height - 4);
      liste.style.left = `${Math.max(4, gauche)}px`;
      liste.style.top = `${haut}px`;
    };

    afficher(modele, pointeur.x, pointeur.y, 0, null);
    window.addEventListener('pointerdown', dehors, true);
    window.addEventListener('keydown', clavier, true);
    window.addEventListener('blur', annuler);
    window.addEventListener('resize', annuler);
    menuOuvert = fermer;
  });
}

// ---------- Import : choix d'un dossier dans le navigateur

const EXT_IMAGES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };

const lireDataUrl = (fichier, type) => new Promise((ok, erreur) => {
  const lecteur = new FileReader();
  lecteur.onload = () => ok(String(lecteur.result).replace(/^data:[^;]*;/, `data:${type};`));
  lecteur.onerror = () => erreur(lecteur.error);
  lecteur.readAsDataURL(fichier);
});

function lireDossierImport() {
  return new Promise((resolve) => {
    const champ = document.createElement('input');
    champ.type = 'file';
    champ.webkitdirectory = true;
    champ.multiple = true;
    champ.addEventListener('cancel', () => resolve(null));
    champ.addEventListener('change', async () => {
      const fichiers = [];
      const tables = [];
      const images = [];
      for (const f of champ.files) {
        // « Dossier/sous/page.md » → « sous/page.md »
        const chemin = (f.webkitRelativePath || f.name).split('/').slice(1).join('/') || f.name;
        const ext = (f.name.match(/\.[^.]+$/)?.[0] ?? '').toLowerCase();
        if (ext === '.md') fichiers.push({ nom: f.name, chemin, texte: (await f.text()).replace(/^﻿/, '') });
        else if (ext === '.csv') tables.push({ nom: f.name, chemin, texte: await f.text() });
        else if (EXT_IMAGES[ext]) images.push({ nom: f.name, dataUrl: await lireDataUrl(f, EXT_IMAGES[ext]) });
      }
      fichiers.sort((a, b) => a.nom.localeCompare(b.nom));
      resolve(champ.files.length ? { fichiers, tables, images } : null);
    });
    champ.click();
  });
}

// ---------- Export : téléchargements du navigateur (un fichier, ou un .zip pour un dossier)

const DOSSIER_TELECHARGEMENTS = 'Téléchargements';

function telecharger(nom, donnees, type) {
  const url = URL.createObjectURL(new Blob([donnees], { type }));
  const lien = Object.assign(document.createElement('a'), { href: url, download: nom });
  document.body.appendChild(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const octetsBase64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function choisirDestination({ mode, nom }) {
  if (mode === 'dossier') return { dossier: DOSSIER_TELECHARGEMENTS };
  return { chemin: `${DOSSIER_TELECHARGEMENTS}/${nom}`, dossier: DOSSIER_TELECHARGEMENTS, nom };
}

async function ecrireFichiers(racine, fichiers) {
  if (fichiers.length === 1 && fichiers[0].texte !== undefined && !fichiers[0].chemin.includes('/')) {
    const f = fichiers[0];
    const type = f.chemin.endsWith('.html') ? 'text/html' : f.chemin.endsWith('.csv') ? 'text/csv' : 'text/plain';
    // BOM : Excel lit alors les accents correctement dans les CSV
    telecharger(f.chemin, (f.chemin.endsWith('.csv') ? '﻿' : '') + f.texte, `${type};charset=utf-8`);
    return 1;
  }
  // Plusieurs fichiers (ou un fichier et ses images) : une archive .zip
  const dossier = racine.replace(/^.*\//, '');
  const nomZip = (dossier && dossier !== DOSSIER_TELECHARGEMENTS ? dossier : fichiers[0].chemin.replace(/\.[^.]+$/, '')) || 'export';
  const contenu = {};
  for (const f of fichiers) contenu[f.chemin] = f.base64 !== undefined ? octetsBase64(f.base64) : strToU8(f.texte);
  telecharger(`${nomZip}.zip`, zipSync(contenu), 'application/zip');
  return fichiers.length;
}

// PDF : la boîte d'impression du navigateur (choisir « Enregistrer au format PDF »)
function exporterPdf(html) {
  return new Promise((resolve) => {
    const cadre = document.createElement('iframe');
    cadre.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    cadre.srcdoc = html;
    cadre.onload = () => {
      setTimeout(() => {
        const fenetre = cadre.contentWindow;
        fenetre.addEventListener('afterprint', () => { setTimeout(() => cadre.remove(), 1000); resolve(); });
        fenetre.focus();
        fenetre.print();
        // certains navigateurs n'envoient pas « afterprint »
        setTimeout(resolve, 500);
      }, 300);
    };
    document.body.appendChild(cadre);
  });
}

// ---------- Fenêtre

function actionFenetre(action) {
  if (action === 'recharger') window.location.reload();
  else if (action === 'plein-ecran') {
    if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.();
  } else if (action === 'couper') document.execCommand('cut');
  else if (action === 'copier') document.execCommand('copy');
  else if (action === 'coller') executerRole('paste', document.activeElement);
  else if (action === 'tout-selectionner') document.execCommand('selectAll');
}

window.api = { menuContextuel, lireDossierImport, choisirDestination, ecrireFichiers, exporterPdf, actionFenetre };
for (const nom of FONCTIONS_SERVEUR) window.api[nom] = (...args) => appeler(nom, args);
