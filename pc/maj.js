// Mise à jour du logiciel, seulement quand on le demande : trouve la version, télécharge, vérifie l'empreinte, installe.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { createHash } = require('node:crypto'), { spawn } = require('node:child_process');
const API = 'https://api.github.com/repos/Fram-sudo/planner/releases/latest', BASE = 'https://github.com/Fram-sudo/planner/releases/download/';
const nums = v => { const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v || ''); return m && m.slice(1).map(Number); };
const plusRecente = (a, b) => { const x = nums(a), y = nums(b); if (!x || !y) return false; const i = [0, 1, 2].find(k => x[k] !== y[k]); return i !== undefined && x[i] > y[i]; };
const genre = (env = process.env, plateforme = process.platform, la = fs.existsSync) => plateforme === 'win32' ? 'windows' : env.APPIMAGE ? 'appimage' : la('/usr/bin/pacman') ? 'pacman' : la('/usr/bin/dpkg') ? 'deb' : '';
const FICHIER = { windows: 'Planner-windows.exe', appimage: 'Planner-linux.AppImage', pacman: 'Planner-linux.pkg.tar.xz', deb: 'Planner-linux.deb' };
const souci = (code, m) => Object.assign(new Error(m || code), { code });

async function telecharge({ fetch, version, genre: g, dossier, suis }) {
  const r = await fetch(API, { headers: { accept: 'application/vnd.github+json' } }); if (!r.ok) throw souci('reseau', 'GitHub ' + r.status);
  const j = await r.json(), a = (j.assets || []).find(x => x.name === FICHIER[g]); if (!plusRecente(j.tag_name, version)) throw souci('ajour');
  const attendu = /^sha256:([0-9a-f]{64})$/.exec(a && a.digest || ''); if (!a || !attendu || !String(a.browser_download_url).startsWith(BASE)) throw souci('fichier', 'pas de fichier pour ' + g);
  const f = path.join(dossier, FICHIER[g]), d = await fetch(a.browser_download_url); if (!d.ok) throw souci('reseau', 'téléchargement ' + d.status);
  const h = createHash('sha256'), s = await fs.promises.open(f, 'w', 0o700); let n = 0, dit = -1;
  try { for await (const m of d.body) { h.update(m); await s.write(m); n += m.length; const p = Math.floor(n / a.size * 100); if (p !== dit) suis('telecharge', dit = p); } await s.sync(); } finally { await s.close(); }
  if (h.digest('hex') !== attendu[1]) { await fs.promises.rm(f, { force: true }); throw souci('empreinte', "le fichier reçu n'est pas le bon"); }
  return f;
}
const lance = (c, a) => new Promise((ok, non) => { let t = ''; const p = spawn(c, a, { stdio: ['ignore', 'pipe', 'pipe'] }); for (const s of [p.stdout, p.stderr]) s.on('data', d => t = (t + d).slice(-1500)); p.on('error', non); p.on('close', n => ok({ n, t })); });

/* suis(etat, valeur) ; relance(chemin) redémarre le logiciel ; quitte() le ferme */
async function installe({ fetch, version, suis, relance, quitte }) {
  const g = genre(); if (!g) throw souci('genre'); const dossier = g === 'appimage' ? path.dirname(process.env.APPIMAGE) : await fs.promises.mkdtemp(path.join(os.tmpdir(), 'planner-maj-'));
  if (g === 'appimage') { // à côté de l'ancienne, puis à sa place d'un coup
    const tmp = await fs.promises.mkdtemp(path.join(dossier, '.planner-')).catch(() => { throw souci('droits'); });
    try { const f = await telecharge({ fetch, version, genre: g, dossier: tmp, suis }); suis('installe'); await fs.promises.chmod(f, 0o755); await fs.promises.rename(f, process.env.APPIMAGE); } finally { await fs.promises.rm(tmp, { recursive: true, force: true }); }
    return relance(process.env.APPIMAGE);
  }
  try {
    const f = await telecharge({ fetch, version, genre: g, dossier, suis }); suis('installe');
    if (g === 'windows') { spawn(f, [], { detached: true, stdio: 'ignore' }).unref(); return quitte(); }
    const { n, t } = await lance('pkexec', g === 'pacman' ? ['pacman', '-U', '--noconfirm', f] : ['apt-get', 'install', '-y', f]); // le système demande le mot de passe dans sa propre fenêtre
    if (n === 126) throw souci('annule'); if (n) throw souci('installation', t.trim().split('\n').slice(-3).join(' ')); return relance();
  } finally { if (g !== 'windows') await fs.promises.rm(dossier, { recursive: true, force: true }); }
}
module.exports = { plusRecente, genre, telecharge, installe };
