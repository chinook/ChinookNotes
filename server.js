// Serveur de ChinookNotes : sert l'interface (dist/) et la base SQLite sur http://localhost:3000
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const db = require('./db');

const PORT = Number(process.env.PORT) || 3000;
const HOTE = '127.0.0.1'; // uniquement cet ordinateur : il n'y a pas de connexion / mot de passe

// Dossier de l'ancienne application de bureau : on garde le même fichier, donc toutes les notes
function dossierDonnees() {
  if (process.env.NOTES_DOSSIER) return process.env.NOTES_DOSSIER;
  if (process.platform === 'win32') return path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'chinooknotes');
  if (process.platform === 'darwin') return path.join(os.homedir(), 'Library', 'Application Support', 'chinooknotes');
  return path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'chinooknotes');
}

// Nom utilisé par l'interface (window.api.xxx) → fonction de db.js
const FONCTIONS = {
  listePages: db.listePages,
  pagesRecentes: db.pagesRecentes,
  rechercher: db.rechercher,
  mettreALaCorbeille: db.mettreALaCorbeille,
  listeCorbeille: db.listeCorbeille,
  restaurerPage: db.restaurerPage,
  viderCorbeille: db.viderCorbeille,
  dupliquerPage: db.dupliquerPage,
  lireReglages: db.tousReglages,
  ecrireReglage: db.ecrireReglage,
  listeEmojis: db.listeEmojis,
  creerEmoji: db.creerEmoji,
  supprimerEmoji: db.supprimerEmoji,
  statsProfil: db.statsProfil,
  lirePage: db.lirePage,
  creerPage: db.creerPage,
  creerBase: db.creerBase,
  modifierPage: db.modifierPage,
  deplacerPage: db.deplacerPage,
  supprimerPage: db.supprimerPage,
  importerPages: db.importerPages,
};

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
};
const DIST = path.join(__dirname, 'dist');

function repondre(res, statut, corps, type = 'application/json') {
  res.writeHead(statut, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(corps);
}

async function appelApi(req, res, nom) {
  const fn = Object.hasOwn(FONCTIONS, nom) ? FONCTIONS[nom] : null;
  if (!fn) return repondre(res, 404, JSON.stringify({ erreur: `Fonction inconnue : ${nom}` }));
  const morceaux = [];
  for await (const m of req) morceaux.push(m);
  try {
    const args = morceaux.length ? JSON.parse(Buffer.concat(morceaux).toString('utf8')) : [];
    const resultat = await fn(...(Array.isArray(args) ? args : []));
    repondre(res, 200, JSON.stringify({ resultat: resultat === undefined ? null : resultat }));
  } catch (err) {
    console.error(`[api] ${nom} :`, err);
    repondre(res, 500, JSON.stringify({ erreur: err.message }));
  }
}

function fichierStatique(res, url) {
  const relatif = decodeURIComponent(url.split('?')[0]).replace(/^\/+/, '') || 'index.html';
  const chemin = path.resolve(DIST, relatif);
  if (chemin !== DIST && !chemin.startsWith(DIST + path.sep)) return repondre(res, 403, 'Interdit', 'text/plain');
  fs.readFile(chemin, (err, contenu) => {
    if (err) {
      // page inconnue : on renvoie l'application
      return fs.readFile(path.join(DIST, 'index.html'), (e2, index) => (e2
        ? repondre(res, 500, 'Interface introuvable : lance « npm run build » d\'abord.', 'text/plain; charset=utf-8')
        : repondre(res, 200, index, TYPES['.html'])));
    }
    const type = TYPES[path.extname(chemin).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': relatif.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' });
    res.end(contenu);
  });
}

const dossier = dossierDonnees();
fs.mkdirSync(dossier, { recursive: true });
db.ouvrirBase(path.join(dossier, 'notes.db'));

http.createServer((req, res) => {
  const m = req.url.match(/^\/api\/(\w+)$/);
  if (m) {
    if (req.method !== 'POST') return repondre(res, 405, JSON.stringify({ erreur: 'POST attendu' }));
    // refuse les requêtes venant d'autres sites ouverts dans le navigateur
    const origine = req.headers.origin;
    if (origine && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origine)) return repondre(res, 403, JSON.stringify({ erreur: 'Origine refusée' }));
    return appelApi(req, res, m[1]);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return repondre(res, 405, 'Méthode non permise', 'text/plain');
  fichierStatique(res, req.url);
}).listen(PORT, HOTE, () => {
  console.log(`ChinookNotes : http://localhost:${PORT}`);
  console.log(`Base de données : ${path.join(dossier, 'notes.db')}`);
});
