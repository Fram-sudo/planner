/* Les endroits où ranger les fichiers. Chacun sait faire deux choses :
     lister()          -> [{ nom, cle, sig, lire() }]   sig change dès que le fichier change
     ecrire(nom, octets)
   Tout le planner tient dans un seul fichier, planner.json.gz, que tous les appareils lisent et mettent à jour.
   MEGA marche partout. Le dossier (MEGAsync, Google Drive, Syncthing, clé USB...) demande le logiciel PC. */
(() => {
  const UN = 'planner.json.gz', NOM = /^planner.{0,120}\.json(\.gz)?$/;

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
  const code = (e, entre) => { const n = +(/\((-\d+)\)/.exec(e && e.message || '') || [])[1]; return n === -15 ? 'session' : n === -26 ? 'code2' : n === -5 ? 'code2faux' : /invalid credentials/.test(e && e.message) ? 'identifiants' : n === -9 || /returned a 404/.test(e && e.message) ? entre ? 'identifiants' : 'absent' : n === -16 ? 'bloque' : n === -4 || n === -6 ? 'trop' : n === -17 || n === -24 ? 'plein' : n === -13 ? 'confirme' : ''; };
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
  // Les fichiers rangés par le planner : le fichier unique, ses doublons (1), et ceux des versions d'avant, un par appareil. Tout ce qui n'est pas planner.json.gz est lu puis effacé.
  const VARIANTE = /^planner(?:-([0-9a-z]{8,14})(?:-([0-9a-z]{6,10}))?)?(?: ?\(\d+\))?\.json(?: ?\(\d+\))?\.gz(?: ?\(\d+\))?$/;
  function MEGA(session) {
    const DOSSIER = 'Planner'; let ou = null, miens = [];
    // MEGA donne une photo du compte qui peut dater, avec un repère (sn). Il faut ensuite demander tout ce qui a changé depuis ce repère, sinon on ne voit ni les fichiers récents ni ceux qui ont été effacés.
    const ouvre = async () => {
      const { Storage } = await mega(), s = Storage.fromJSON({ ...session, options: { keepalive: false } }), N = new Map(); let sn = '';
      const demande = s.api.request; s.api.request = function (j, suite, ...x) { return demande.call(this, j, j.a === 'f' ? (e, rep) => { if (!e) { sn = rep.sn; for (const n of rep.f) N.set(n.h, n); } suite(e, rep); } : suite, ...x); };
      try { await delai(s.reload(true)); } finally { delete s.api.request; }
      if (!s.root) throw new Error('compte illisible');
      const fin = Date.now() + 60000; for (let rate = 0; sn;) {
        const rep = await delai(s.api.fetch(s.api.gateway + 'sc?' + new URLSearchParams({ sn, ssl: 1, sid: session.sid }), { method: 'POST' }).then(x => { if (!x.ok) throw new Error('MEGA ' + x.status); return x.json(); })), n = Array.isArray(rep) ? rep[0] : rep;
        if (typeof n === 'number') { if (n === -3 && rate++ < 4) { await new Promise(ok => setTimeout(ok, 1000 * rate)); continue; } throw new Error('changements (' + n + ')'); }
        for (const a of n.a || []) {
          if (a.a === 't') for (const x of a.t && a.t.f || []) N.set(x.h, x);
          else if (a.a === 'd') N.delete(a.n);
          else if (a.a === 'u' && N.has(a.n)) N.set(a.n, { ...N.get(a.n), ...(a.at ? { a: a.at } : {}), ...(a.ts ? { ts: a.ts } : {}) });
        }
        if (n.w || !n.sn || n.sn === sn) break; if (Date.now() > fin) throw new Error('trop de changements à rattraper'); sn = n.sn;
      }
      const lis = x => { delete s.files[x.h]; return s._importFile(x); }, sous = (p, t) => [...N.values()].filter(x => x.t === t && x.p === p);
      const dossiers = sous(s.root.nodeId, 1).map(lis).filter(x => x.name === DOSSIER).sort((a, b) => a.nodeId < b.nodeId ? -1 : 1);
      return { s, dossiers, fichiers: dossiers.flatMap(d => sous(d.nodeId, 0).map(lis)) };
    };
    return {
      async lister() {
        try {
          // MEGA dit parfois qu'une session toute neuve n'existe pas : un deuxième essai avant de demander le mot de passe
          const { s, dossiers: d, fichiers } = await ouvre().catch(async e => { if (code(e) !== 'session') throw e; await new Promise(r => setTimeout(r, 1500)); return ouvre(); });
          ou = d[0] || await delai(s.root.mkdir(DOSSIER)); const der = new Map(); miens = [];
          for (const f of fichiers) { const x = f.name && VARIANTE.exec(f.name); if (!x) continue; const o = { f, id: f.name === UN ? UN : x[1] || f.nodeId, t: f.timestamp || 0, n: parseInt(x[2] || '0', 36) }, a = der.get(o.id); miens.push(o); if (!a || o.t > a.t || o.t === a.t && o.n >= a.n) der.set(o.id, o); }
          // plusieurs copies du même appareil : la dernière contient déjà les autres
          return miens.map(o => ({ nom: o.id === UN && der.get(UN) === o ? UN : o.f.name + ' ' + o.f.nodeId, cle: o.f.nodeId, sig: o.f.nodeId, vieux: o.id !== UN && der.get(o.id) !== o, lire: async () => { try { return new Uint8Array(await delai(o.f.downloadBuffer({}))); } catch (e) { throw traduis(e); } } }));
        } catch (e) { throw traduis(e); }
      },
      // ne laisse que ce fichier-là
      async range(garde) { for (const v of miens) if (v.f.nodeId !== garde) await delai(v.f.delete(true)).catch(e => console.warn('ancienne copie', e)); },
      // MEGA ne modifie pas un fichier sur place. Le contenu monte d'abord ; au moment de lui donner son nom, l'ancien laisse la place. Jamais deux fichiers du même nom, sinon MEGAsync en renomme un en (1).
      // Si ça coupe entre les deux, rien n'est perdu : chaque appareil a tout le planner chez lui et le renvoie.
      async ecrire(nom, octets, ancien) {
        const api = ou.api, demande = api.request, vieux = new Set([...miens.map(x => x.f.nodeId), ...(ancien ? [ancien] : [])]);
        api.request = function (j, suite, ...x) {
          if (j.a !== 'p') return demande.call(this, j, suite, ...x); delete api.request;
          (async () => { for (const n of vieux) await delai(demande.call(this, { a: 'd', n })).catch(() => {}); })().then(() => demande.call(this, j, suite, ...x)); // une erreur ici : il était déjà parti
        };
        try { return (await delai(ou.upload({ name: nom, size: octets.length, attributes: { c: empreinte(octets) } }, octets).complete, 120000)).nodeId; }
        catch (e) { throw traduis(e); } finally { delete api.request; }
      },
      async ferme() { try { const { Storage } = await mega(); await delai(Storage.fromJSON({ ...session, options: { keepalive: false } }).close(), 8000); } catch (e) { console.warn('fermeture', e); } },
    };
  }

  // ---- dossier du PC
  const DOSSIER = () => ({
    async lister() { const l = await self.PC.dossier.lister(); if (!l) throw Object.assign(new Error('dossier introuvable'), { code: 'dossier' }); return l.filter(f => NOM.test(f.nom)).map(f => ({ ...f, cle: f.nom, lire: () => self.PC.dossier.lire(f.nom).then(u => new Uint8Array(u)) })); },
    ecrire: (nom, u) => self.PC.dossier.ecrire(nom, u), ferme: () => self.PC.dossier.oublier(),
  });

  self.NUAGES = { UN, emballe, deballe, empreinte, connecte, ouvre: n => n.type === 'mega' ? MEGA(n.session) : n.type === 'dossier' && self.PC ? DOSSIER() : null };
})();
