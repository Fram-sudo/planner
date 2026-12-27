// Le dossier synchronisé : lire et écrire les fichiers du planner, et rien d'autre.
const fs = require('node:fs'), fsp = fs.promises, path = require('node:path');
const NOM = /^planner-[^/\\:*?"<>|\0]{1,120}\.json(\.gz)?$/, bon = n => { if (typeof n !== 'string' || !NOM.test(n)) throw new Error('nom de fichier refusé'); return n; };
module.exports = {
  async lister(d) {
    let l; try { l = await fsp.readdir(d, { withFileTypes: true }); } catch { return null; }
    const o = []; for (const f of l) if (f.isFile() && NOM.test(f.name)) { try { const s = await fsp.stat(path.join(d, f.name)); if (s.size < 2e8) o.push({ nom: f.name, sig: s.mtimeMs + '-' + s.size }); } catch {} }
    return o;
  },
  lire: (d, n) => fsp.readFile(path.join(d, bon(n))),
  async ecrire(d, n, u) { // d'abord à côté, puis d'un coup à sa place : jamais de fichier à moitié écrit
    const f = path.join(d, bon(n)), t = path.join(d, '.' + n + '.tmp'), h = await fsp.open(t, 'w'); try { await h.writeFile(u); await h.sync(); } finally { await h.close(); }
    for (let i = 0; ; i++) try { return await fsp.rename(t, f); } catch (e) { if (i > 4) { await fsp.rm(t, { force: true }); throw e; } await new Promise(r => setTimeout(r, 200 * (i + 1))); } // Windows : le logiciel de synchro tient parfois le fichier
  },
  surveiller(d, f) { try { const w = fs.watch(d, (_, n) => { if (!n || NOM.test(String(n))) f(); }); w.on('error', () => w.close()); return () => w.close(); } catch { return () => {}; } },
};
