/* Les endroits où ranger les fichiers. Chacun sait faire deux choses :
     lister()          -> [{ nom, sig, lire() }]   sig change dès que le fichier change
     ecrire(nom, octets)
   MEGA marche partout. Le dossier (MEGAsync, Google Drive, Syncthing, clé USB...) demande le logiciel PC. */
(() => {
  const NOM = /^planner-.{1,120}\.json(\.gz)?$/;

  // ---- compression
  const flux = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T('gzip'))).arrayBuffer());
  const emballe = async t => { const u = new TextEncoder().encode(t); return self.CompressionStream ? flux(u, CompressionStream) : u; };
  const deballe = async u => new TextDecoder().decode(u[0] === 0x1f && u[1] === 0x8b ? await flux(u, DecompressionStream) : u);

  // ---- MEGA
  let lib = null;
  const mega = () => lib ||= new Promise((ok, non) => { const s = document.createElement('script'); s.src = 'mega.js'; s.onload = () => ok(self.mega); s.onerror = () => { lib = null; s.remove(); non(new Error('mega.js')); }; document.head.append(s); });
  const delai = (p, ms = 45000) => { let t; return Promise.race([p, new Promise((_, non) => { t = setTimeout(() => non(new Error('délai dépassé')), ms); })]).finally(() => clearTimeout(t)); };
  // les codes d'erreur de MEGA qui demandent une action
  // -9 veut dire "mauvais mot de passe" pendant la connexion, et "fichier introuvable" le reste du temps
  const code = (e, entre) => { const n = +(/\((-\d+)\)/.exec(e && e.message || '') || [])[1]; return n === -15 ? 'session' : n === -26 ? 'code2' : n === -5 ? 'code2faux' : /invalid credentials/.test(e && e.message) ? 'identifiants' : n === -9 ? entre ? 'identifiants' : 'absent' : n === -16 ? 'bloque' : n === -4 || n === -6 ? 'trop' : n === -17 || n === -24 ? 'plein' : n === -13 ? 'confirme' : ''; };
  const traduis = (e, entre) => { const m = String(e && e.message || e), n = /\((-\d+)\)/.exec(m); return Object.assign(new Error(m), { code: code(e, entre), detail: n ? 'MEGA ' + n[1] : m.slice(0, 80) }); };

  // l'empreinte que MEGAsync exige pour descendre un fichier sur un PC : quatre CRC32, puis la date. Même calcul que filefingerprint.cpp dans le SDK de MEGA
  const TAB = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? n >>> 1 ^ 0xedb88320 : n >>> 1; return n >>> 0; });
  function empreinte(u, sec = Math.floor(Date.now() / 1000)) {
    const n = u.length, o = new Uint8Array(16), v = new DataView(o.buffer), d = [];
    if (n <= 16) o.set(u);
    else for (let i = 0; i < 4; i++) {
      let c = 0xffffffff; const add = (a, z) => { for (; a < z; a++) c = TAB[(c ^ u[a]) & 255] ^ c >>> 8; };
      if (n <= 8192) add(Math.floor(i * n / 4), Math.floor((i + 1) * n / 4)); else for (let j = 0; j < 32; j++) { const a = Math.floor((n - 64) * (i * 32 + j) / 127); add(a, a + 64); }
      v.setUint32(i * 4, ~c >>> 0);
    }
    for (; sec; sec = Math.floor(sec / 256)) d.push(sec % 256);
    return btoa(String.fromCharCode(...o, d.length, ...d)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  async function connecte(email, password, code2) {
    const { Storage } = await mega();
    try {
      const s = new Storage({ email: email.trim(), password, ...(code2 ? { secondFactorCode: code2 } : {}), autoload: false, autologin: false, keepalive: false });
      await delai(s.login(), 90000); const j = s.toJSON();
      return { key: j.key, sid: j.sid, name: j.name, user: j.user }; // le mot de passe n'est gardé nulle part
    } catch (e) { throw traduis(e, true); }
  }
  // Sur MEGA, chaque envoi a son propre nom : planner-<appareil>-<moment>.json.gz. Deux fichiers du même nom, même une seconde, et MEGAsync en renomme un en (1).
  // Pour le reste du planner, il n'y a toujours qu'un fichier par appareil : le plus récent. Les noms d'avant et les (1) sont lus aussi.
  const VARIANTE = /^planner-([^-.() ]{1,60})(?:-([0-9a-z]+))?(?: ?\(\d+\))?\.json(?: ?\(\d+\))?(?:\.gz)?(?: ?\(\d+\))?$/;
  function MEGA(session) {
    const DOSSIER = 'Planner'; let ou = null, miens = [];
    // une ouverture par tour : l'état lu est toujours celui du serveur
    const ouvre = async () => { const { Storage } = await mega(), s = Storage.fromJSON({ ...session, options: { keepalive: false } }); await delai(s.reload(true)); if (!s.root) throw new Error('compte illisible'); return s; };
    return {
      async lister() {
        try {
          // MEGA dit parfois qu'une session toute neuve n'existe pas : un deuxième essai avant de demander le mot de passe
          const s = await ouvre().catch(async e => { if (code(e) !== 'session') throw e; await new Promise(r => setTimeout(r, 1500)); return ouvre(); });
          const d = s.root.children.filter(x => x.directory && x.name === DOSSIER).sort((a, b) => a.nodeId < b.nodeId ? -1 : 1);
          ou = d[0] || await delai(s.root.mkdir(DOSSIER)); const m = new Map(); miens = [];
          for (const f of d.flatMap(x => x.children)) { const x = !f.directory && f.name && VARIANTE.exec(f.name); if (!x) continue; const o = { f, nom: 'planner-' + x[1] + '.json.gz', t: f.timestamp || 0, n: parseInt(x[2] || '0', 36) }, a = m.get(o.nom); miens.push(o); if (!a || o.t > a.t || o.t === a.t && o.n >= a.n) m.set(o.nom, o); }
          return [...m.values()].map(({ f, nom }) => ({ nom, sig: f.nodeId, lire: async () => { try { return new Uint8Array(await delai(f.downloadBuffer({}))); } catch (e) { throw traduis(e); } } }));
        } catch (e) { throw traduis(e); }
      },
      async ecrire(nom, octets) { // le nouveau fichier d'abord, l'ancien seulement après
        try {
          const f = await delai(ou.upload({ name: nom.replace('.json', '-' + Date.now().toString(36) + '.json'), size: octets.length, attributes: { c: empreinte(octets) } }, octets).complete, 120000);
          for (const v of miens.filter(x => x.nom === nom && x.f.nodeId !== f.nodeId)) await delai(v.f.delete(true)).catch(e => console.warn('ancienne copie', e));
          return f.nodeId;
        } catch (e) { throw traduis(e); }
      },
      async ferme() { try { const { Storage } = await mega(); await delai(Storage.fromJSON({ ...session, options: { keepalive: false } }).close(), 8000); } catch (e) { console.warn('fermeture', e); } },
    };
  }

  // ---- dossier du PC
  const DOSSIER = () => ({
    async lister() { const l = await self.PC.dossier.lister(); if (!l) throw Object.assign(new Error('dossier introuvable'), { code: 'dossier' }); return l.filter(f => NOM.test(f.nom)).map(f => ({ ...f, lire: () => self.PC.dossier.lire(f.nom).then(u => new Uint8Array(u)) })); },
    ecrire: (nom, u) => self.PC.dossier.ecrire(nom, u), ferme: () => self.PC.dossier.oublier(),
  });

  self.NUAGES = { emballe, deballe, empreinte, connecte, ouvre: n => n.type === 'mega' ? MEGA(n.session) : n.type === 'dossier' && self.PC ? DOSSIER() : null };
})();
