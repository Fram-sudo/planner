// Mise à jour du logiciel, seulement quand on le demande : trouve la version, télécharge, vérifie l'empreinte, installe.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { createHash } = require('node:crypto'), { spawn } = require('node:child_process');
const API = 'https://api.github.com/repos/Fram-sudo/planner/releases/latest', BASE = 'https://github.com/Fram-sudo/planner/releases/download/', FICHE = 'https://github.com/Fram-sudo/planner/releases/latest/download/version.json';
const nums = v => { const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v || ''); return m && m.slice(1).map(Number); };
const plusRecente = (a, b) => { const x = nums(a), y = nums(b); if (!x || !y) return false; const i = [0, 1, 2].find(k => x[k] !== y[k]); return i !== undefined && x[i] > y[i]; };
const genre = (env = process.env, plateforme = process.platform, la = fs.existsSync) => plateforme === 'win32' ? 'windows' : env.APPIMAGE ? 'appimage' : la('/usr/bin/pacman') ? 'pacman' : la('/usr/bin/dpkg') ? 'deb' : '';
const FICHIER = { windows: 'Planner-windows.exe', appimage: 'Planner-linux.AppImage', pacman: 'Planner-linux.pkg.tar.xz', deb: 'Planner-linux.deb' };
const souci = (code, m) => Object.assign(new Error(m || code), { code });

const dors = ms => new Promise(r => setTimeout(r, ms));

// une demande qui ne répond pas est coupée, puis refaite sur une connexion neuve
async function demande(fetch, u, o = {}, ms = 15000) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, { cache: 'no-store', ...o, signal: c.signal }); if (!r.ok) throw souci('reseau', 'GitHub ' + r.status); return await r.json(); } finally { clearTimeout(t); } }
// l'API de GitHub est limitée par adresse internet (une box partagée suffit à l'épuiser) : on a la même fiche à côté des logiciels
async function fiche({ fetch, neuve = () => {}, pause = 1500 }) {
  let der; for (let k = 0; k < 2; k++) for (const u of [API, FICHE]) { try { const j = await demande(fetch, u, u === API ? { headers: { accept: 'application/vnd.github+json' } } : {}); if (nums(j.tag_name)) return j; } catch (e) { der = e; } if (u === FICHE) { neuve(); await dors(pause); } }
  throw souci('reseau', 'vérification : ' + (der && der.message));
}
const cherche = async o => { const j = await fiche(o); return { tag_name: j.tag_name, body: String(j.body || '') }; };
const empreinte = f => new Promise((ok, non) => { const h = createHash('sha256'); fs.createReadStream(f).on('data', d => h.update(d)).on('error', non).on('end', () => ok(h.digest('hex'))); });

async function telecharge({ fetch, version, genre: g, dossier, suis, neuve = () => {}, fige = 20000, pause = 1500 }) {
  const j = await fiche({ fetch, neuve, pause }), a = (j.assets || []).find(x => x.name === FICHIER[g]); if (!plusRecente(j.tag_name, version)) throw souci('ajour');
  const attendu = /^sha256:([0-9a-f]{64})$/.exec(a && a.digest || ''); if (!a || !attendu || !String(a.browser_download_url).startsWith(BASE)) throw souci('fichier', 'pas de fichier pour ' + g);
  const f = path.join(dossier, FICHIER[g]);
  if (fs.existsSync(f) && await empreinte(f).catch(() => '') === attendu[1]) { suis('telecharge', 100); return f; } // déjà là, d'un essai précédent
  const s = await fs.promises.open(f, 'w', 0o700); let h = createHash('sha256'), n = 0, dit = -1, der = null;
  try {
    for (let k = 0; k < 5; k++) { // coupé ou figé : on reprend là où on en était
      if (k) { neuve(); await dors(pause * k); } const c = new AbortController(); let t; const vit = () => { clearTimeout(t); t = setTimeout(() => c.abort(), fige); }; vit();
      try {
        const d = await fetch(a.browser_download_url, { cache: 'no-store', signal: c.signal, ...(n ? { headers: { range: 'bytes=' + n + '-' } } : {}) }); if (!d.ok) throw souci('reseau', 'téléchargement ' + d.status);
        if (n && d.status !== 206) { n = 0; h = createHash('sha256'); await s.truncate(0); }
        const l = d.body.getReader(); try { for (;;) { const { done, value: m } = await Promise.race([l.read(), new Promise((_, non) => c.signal.addEventListener('abort', () => non(souci('reseau', 'plus rien ne vient')), { once: true }))]); if (done) break; vit(); await s.write(m, 0, m.length, n); h.update(m); n += m.length; const p = Math.min(100, Math.floor(n / a.size * 100)); if (p !== dit) suis('telecharge', dit = p); } } finally { l.cancel().catch(() => {}); }
        if (a.size && n < a.size) throw souci('reseau', 'coupé à ' + n); der = null; break;
      } catch (e) { der = e; } finally { clearTimeout(t); }
    }
    if (der) throw souci('reseau', der.message); await s.sync();
  } finally { await s.close(); }
  if (h.digest('hex') !== attendu[1]) { await fs.promises.rm(f, { force: true }); throw souci('empreinte', "le fichier reçu n'est pas le bon"); }
  return f;
}
const lance = (c, a) => new Promise((ok, non) => { let t = ''; const p = spawn(c, a, { stdio: ['ignore', 'pipe', 'pipe'] }); for (const s of [p.stdout, p.stderr]) s.on('data', d => t = (t + d).slice(-1500)); p.on('error', non); p.on('close', n => ok({ n, t })); });
// sous Linux, un petit script attend que l'ancien logiciel soit fermé, puis ouvre le nouveau
const rouvre = (chemin, pid = process.pid) => spawn('/bin/sh', ['-c', 'i=0; while kill -0 "$1" 2>/dev/null && [ $i -lt 150 ]; do sleep 0.2; i=$((i+1)); done; exec "$2"', 'sh', String(pid), chemin], { detached: true, stdio: 'ignore', cwd: os.homedir() }).unref();

/* suis(etat, valeur) ; relance(chemin) redémarre le logiciel ; quitte() le ferme ; coffre : où garder le fichier entre deux essais */
// un logiciel relancé par une ancienne version du planner n'a plus le droit de demander le mot de passe (NoNewPrivs), et ses enfants non plus
const bride = () => { try { return /^NoNewPrivs:\s*1/m.test(fs.readFileSync('/proc/self/status', 'utf8')); } catch { return false; } };
async function installe({ fetch, version, suis, relance, quitte, neuve, coffre, verrou = '/var/lib/pacman/db.lck', patience = 60, pause }) {
  const g = genre(); if (!g) throw souci('genre'); if ((g === 'pacman' || g === 'deb') && bride()) throw souci('relance');
  if (g === 'appimage') { // à côté de l'ancienne, puis à sa place d'un coup
    const dossier = path.dirname(process.env.APPIMAGE), tmp = await fs.promises.mkdtemp(path.join(dossier, '.planner-')).catch(() => { throw souci('droits'); });
    try { const f = await telecharge({ fetch, version, genre: g, dossier: tmp, suis, neuve, pause }); suis('installe'); await fs.promises.chmod(f, 0o755); await fs.promises.rename(f, process.env.APPIMAGE); } finally { await fs.promises.rm(tmp, { recursive: true, force: true }); }
    return relance(process.env.APPIMAGE);
  }
  const dossier = coffre || await fs.promises.mkdtemp(path.join(os.tmpdir(), 'planner-maj-')); await fs.promises.mkdir(dossier, { recursive: true, mode: 0o700 });
  const f = await telecharge({ fetch, version, genre: g, dossier, suis, neuve, pause }); // gardé si l'installation rate : le prochain essai part direct
  if (g === 'windows') { suis('installe'); spawn(f, [], { detached: true, stdio: 'ignore' }).unref(); return quitte(); }
  if (g === 'pacman') for (let k = 0; fs.existsSync(verrou); k++) { if (!k) suis('attend'); if (k >= patience) throw souci('occupe', verrou); await dors(1000); }
  suis('installe'); const { n, t } = await lance('pkexec', g === 'pacman' ? ['pacman', '-U', '--noconfirm', f] : ['apt-get', 'install', '-y', f]); // le système demande le mot de passe dans sa propre fenêtre
  if (n === 126 || n === 127 && /not authorized|dismissed/i.test(t)) throw souci('annule', t.trim()); if (n && /db\.lck|lock database|verrouiller|dpkg\/lock/i.test(t)) throw souci('occupe', t.trim().split('\n').slice(-2).join(' '));
  if (/setuid root/.test(t)) throw souci('relance', t.trim());
  if (n) throw souci('installation', t.trim().split('\n').slice(-3).join(' ')); await fs.promises.rm(dossier, { recursive: true, force: true }); return relance();
}
module.exports = { plusRecente, genre, cherche, telecharge, installe, rouvre };
