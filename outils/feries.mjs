// Fabrique app/feries.js : les jours fériés de tous les pays, pour marcher hors ligne.
// Source : date-holidays (données sous CC BY-SA 4.0). À relancer pour les mettre à jour : npm i --no-save date-holidays && node outils/feries.mjs
import { writeFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const H = createRequire(process.env.DATE_HOLIDAYS || import.meta.url)('date-holidays'), A = 2020, Z = 2050, noms = [], idx = new Map();
const LUNE = /\d+ (Muharram|Safar|Rabi|Jumada|Rajab|Shaban|Ramadan|Shawwal|Dhu)/i;
const nom = (fr, en) => { const k = fr + '|' + en; if (!idx.has(k)) { idx.set(k, noms.length); noms.push(fr === en ? [fr] : [fr, en]); } return idx.get(k); };
const pq = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, k = c % 4, l = (32 + 2 * e + 2 * (c >> 2) - h - k) % 7, m = Math.floor((a + 11 * h + 19 * l) / 433), n = h + l - 7 * m + 90, mo = Math.floor(n / 25); return Date.UTC(y, mo - 1, (n + 33 * mo - 71) % 32); };
/* code d'un jour : "0714" fixe ; "e39" 39 jours après Pâques ; sinon deux caractères par année de 2020 à 2050 (rang du jour en base 36), "--" si absent.
   Un "~" devant : fête qui suit la lune, la date peut bouger d'un jour. */
function lieu(p, r) {
  const h = r ? new H(p, r) : new H(p), m = new Map(); const lit = (y, l) => { h.setLanguages([l, 'en']); return h.getHolidays(y) || []; };
  for (let y = A; y <= Z; y++) { const f = lit(y, 'fr'), e = lit(y, 'en'); f.forEach((x, i) => { if (x.type !== 'public') return; const n = nom(x.name.trim(), (e[i] && e[i].rule === x.rule ? e[i].name : x.name).trim()); let k = n, q = m.get(k); while (q && q.d[y]) { k += '+'; q = m.get(k); } if (!q) m.set(k, q = { n, d: {}, l: false }); q.d[y] = x.date.slice(0, 10); if (LUNE.test(x.rule || '')) q.l = true; }); }
  const o = []; for (const { n, d, l } of m.values()) {
    const ys = Object.keys(d).map(Number), tous = ys.length === Z - A + 1, md = new Set(Object.values(d).map(x => x.slice(5))), ec = new Set(ys.map(y => Math.round((Date.parse(d[y]) - pq(y)) / 864e5)));
    let c; if (tous && md.size === 1) c = [...md][0].replace('-', ''); else if (tous && ec.size === 1) c = 'e' + [...ec][0]; else { c = ''; for (let y = A; y <= Z; y++) c += d[y] ? (Math.round((Date.parse(d[y]) - Date.UTC(y, 0, 1)) / 864e5) + 1).toString(36).padStart(2, '0') : '--'; } o.push([n, (l ? '~' : '') + c]); }
  return o;
}
const C = {}, base = new H(); for (const p of Object.keys(base.getCountries('en')).sort()) {
  const h = lieu(p), st = new H(p).getStates(p, 'fr') || {}; if (!h.length) continue; const s = new Set(h.map(String)), R = {};
  for (const r of Object.keys(st)) { const l = lieu(p, r), t = new Set(l.map(String)), plus = l.filter(x => !s.has(String(x))), moins = h.map((x, i) => t.has(String(x)) ? -1 : i).filter(i => i >= 0); R[r] = [st[r].replace(/^Département (et région d'outre-mer |et collectivité unique |)/, ''), plus, moins]; }
  C[p] = Object.keys(R).length ? [h, R] : [h];
}
const t = '// Jours fériés du monde, fabriqué par outils/feries.mjs. Données : date-holidays, CC BY-SA 4.0 (https://github.com/commenthol/date-holidays), tirées de Wikipédia.\nself.FERIES=' + JSON.stringify({ a: A, z: Z, n: noms, c: C }) + ';\n';
writeFileSync(new URL('../app/feries.js', import.meta.url), t); console.log(Object.keys(C).length, 'pays,', noms.length, 'noms,', Math.round(t.length / 1024), 'Ko');
