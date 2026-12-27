// Un seul endroit pour le numéro de version : package.json. Ce script le recopie partout,
// et donne une nouvelle empreinte au service worker dès qu'un fichier de l'appli change.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const R = new URL('../', import.meta.url), lit = f => readFileSync(new URL(f, R), 'utf8'), pose = (f, t) => { if (lit(f) !== t) writeFileSync(new URL(f, R), t); };
const v = JSON.parse(lit('package.json')).version;
writeFileSync(new URL('app/version.js', R), `self.PLANNER_VERSION = '${v}';\n`);
pose('pc/package.json', lit('pc/package.json').replace(/"version": "[^"]*"/, `"version": "${v}"`));
const h = createHash('sha256');
for (const f of readdirSync(new URL('app/', R)).sort()) { let t = readFileSync(new URL('app/' + f, R)); if (f === 'sw.js') t = String(t).replace(/VERSION = '[^']*'/, ''); h.update(f).update(t); }
const e = h.digest('hex').slice(0, 12); pose('app/sw.js', lit('app/sw.js').replace(/VERSION = '[^']*'/, `VERSION = '${e}'`));
console.log('version', v, 'empreinte', e);
