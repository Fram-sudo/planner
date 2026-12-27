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
  const code = e => { const n = +(/\((-\d+)\)/.exec(e && e.message || '') || [])[1]; return n === -15 ? 'session' : n === -26 ? 'code2' : n === -5 ? 'code2faux' : n === -9 || /invalid credentials/.test(e && e.message) ? 'identifiants' : n === -16 ? 'bloque' : n === -4 || n === -6 ? 'trop' : n === -17 || n === -24 ? 'plein' : n === -13 ? 'confirme' : ''; };
  const traduis = e => Object.assign(e instanceof Error ? e : new Error(String(e)), { code: code(e) });

  async function connecte(email, password, code2) {
    const { Storage } = await mega();
    try {
      const s = new Storage({ email: email.trim(), password, ...(code2 ? { secondFactorCode: code2 } : {}), autoload: false, autologin: false, keepalive: false });
      await delai(s.login(), 90000); const j = s.toJSON();
      return { key: j.key, sid: j.sid, name: j.name, user: j.user }; // le mot de passe n'est gardé nulle part
    } catch (e) { throw traduis(e); }
  }
  function MEGA(session) {
    const DOSSIER = 'Planner'; let ou = null, miens = [];
    // une ouverture par tour : l'état lu est toujours celui du serveur
    const ouvre = async () => { const { Storage } = await mega(), s = Storage.fromJSON({ ...session, options: { keepalive: false } }); await delai(s.reload(true)); if (!s.root) throw new Error('compte illisible'); return s; };
    return {
      async lister() {
        try {
          const s = await ouvre(), d = s.root.children.filter(x => x.directory && x.name === DOSSIER).sort((a, b) => a.nodeId < b.nodeId ? -1 : 1);
          ou = d[0] || await delai(s.root.mkdir(DOSSIER)); const m = new Map(); miens = [];
          for (const f of d.flatMap(x => x.children)) if (!f.directory && f.name && NOM.test(f.name)) { miens.push(f); const a = m.get(f.name); if (!a || (f.timestamp || 0) >= (a.timestamp || 0)) m.set(f.name, f); }
          return [...m.values()].map(f => ({ nom: f.name, sig: f.nodeId, lire: async () => { try { return new Uint8Array(await delai(f.downloadBuffer({}))); } catch (e) { throw traduis(e); } } }));
        } catch (e) { throw traduis(e); }
      },
      async ecrire(nom, octets) { // le nouveau fichier d'abord, l'ancien seulement après
        try {
          const f = await delai(ou.upload({ name: nom, size: octets.length }, octets).complete, 120000);
          for (const v of miens.filter(x => x.name === nom && x.nodeId !== f.nodeId)) await delai(v.delete(true)).catch(e => console.warn('ancienne copie', e));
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

  self.NUAGES = { emballe, deballe, connecte, ouvre: n => n.type === 'mega' ? MEGA(n.session) : n.type === 'dossier' && self.PC ? DOSSIER() : null };
})();
