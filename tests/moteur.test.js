import test from 'node:test';
import assert from 'node:assert/strict';
import '../app/moteur.js';
const { unir, lis, ecris, pareil, canon, compare, range } = globalThis.MOTEUR, P = 'planner/2027/';
// un appareil en miniature, avec les mêmes règles que synchro.js
class App {
  constructor(id) { this.id = id; this.d = new Map(); }
  met(p, v, t) { const o = this.d.get(P + p); this.d.set(P + p, { v, vv: { ...(o?.vv), [this.id]: (o?.vv[this.id] || 0) + 1 }, t, h: range(o ? [...o.h, { v: o.v, vv: o.vv }] : []) }); }
  lit(p) { return this.d.get(P + p)?.v; }
  recoit(x) { const f = lis(ecris(x.id, x.id, x.d)); for (const [p, r] of f.docs) this.d.set(p, unir(this.d.get(p), r)); }
}
const accord = (...l) => { for (let i = 0; i < 3; i++) for (const a of l) for (const b of l) if (a !== b) a.recoit(b); for (const a of l) for (const [p, d] of l[0].d) assert.ok(pareil(a.d.get(p).v, d.v), p + ' ' + canon(a.d.get(p).v) + ' / ' + canon(d.v)); };

test('deux appareils changent des champs différents : tout est gardé', () => {
  const a = new App('a'), b = new App('b'); a.met('items/x', { title: 'Courses', date: '2027-01-05', lieu: '' }, 1); accord(a, b);
  a.met('items/x', { title: 'Courses', date: '2027-01-05', lieu: 'Leclerc' }, 2); b.met('items/x', { title: 'Courses', date: '2027-01-06', lieu: '' }, 3); accord(a, b);
  assert.deepEqual(a.lit('items/x'), { title: 'Courses', date: '2027-01-06', lieu: 'Leclerc' });
});
test('la même note écrite des deux côtés', () => {
  const a = new App('a'), b = new App('b'); a.met('carnet/n', { body: 'Voyage\nJapon\nBudget' }, 1); accord(a, b);
  a.met('carnet/n', { body: 'Voyage\nJapon en avril\nBudget' }, 2); b.met('carnet/n', { body: 'Voyage\nJapon\nBudget 2000' }, 3); accord(a, b);
  assert.equal(a.lit('carnet/n').body, 'Voyage\nJapon en avril\nBudget 2000');
});
test('un appareil resté longtemps hors ligne retrouve la base commune', () => {
  const a = new App('a'), b = new App('b'); a.met('items/x', { title: 'A', lieu: '', note: '' }, 1); accord(a, b);
  for (let i = 0; i < 30; i++) b.met('items/x', { title: 'A', lieu: 'lieu ' + i, note: '' }, 10 + i);
  a.met('items/x', { title: 'A', lieu: '', note: 'écrite hors ligne' }, 5); accord(a, b);
  assert.deepEqual(b.lit('items/x'), { title: 'A', lieu: 'lieu 29', note: 'écrite hors ligne' });
});
test('supprimé ici, laissé tranquille là-bas : supprimé partout', () => { const a = new App('a'), b = new App('b'); a.met('items/x', { title: 'A' }, 1); accord(a, b); a.met('items/x', null, 2); accord(a, b); assert.equal(b.lit('items/x'), null); });
test('supprimé ici, modifié là-bas : gardé', () => { const a = new App('a'), b = new App('b'); a.met('items/x', { title: 'A' }, 1); accord(a, b); a.met('items/x', null, 9); b.met('items/x', { title: 'B' }, 2); accord(a, b); assert.equal(a.lit('items/x').title, 'B'); });
test("un vieux fichier n'efface rien", () => { const a = new App('a'), b = new App('b'); a.met('items/x', { title: 'vieux' }, 1); const f = ecris('a', '', a.d); a.met('items/x', { title: 'neuf' }, 2); for (const [p, r] of lis(f).docs) a.d.set(p, unir(a.d.get(p), r)); assert.equal(a.lit('items/x').title, 'neuf'); });
test('la valeur des objectifs s\'additionne', () => { const a = new App('a'), b = new App('b'); a.met('goals/g', { title: 'Muscu', val: 10 }, 1); accord(a, b); a.met('goals/g', { title: 'Muscu', val: 12 }, 2); b.met('goals/g', { title: 'Muscu', val: 11 }, 3); accord(a, b); assert.equal(a.lit('goals/g').val, 13); });
test('sauvegarde de la première version, ouverte sur deux appareils', () => {
  const f = JSON.stringify({ app: 'planner-2027', v: 1, le: '2026-12-27T10:00:00Z', docs: { 'items/x': { title: 'A', date: '' }, 'prefs/meteo': { ville: 'Pau' } } }), r = lis(f), s = lis(f);
  assert.equal(r.docs.size, 1); assert.equal(compare(r.docs.get(P + 'items/x').vv, s.docs.get(P + 'items/x').vv), 0);
});
test('fichiers étrangers ou abîmés', () => { for (const t of ['', '{', '[]', '{"docs":{}}', '{"app":"autre","docs":{}}']) assert.equal(lis(t), null); const r = lis(JSON.stringify({ app: 'planner', f: 2, docs: { 'planner/2027/items/x': { v: 3, vv: { a: 1 } }, '../x': { v: {}, vv: { a: 1 } }, 'planner/2027/items/y': { v: {}, vv: { a: -1 } }, 'planner/2027/items/z': { v: {}, vv: {} } } })); assert.equal(r.docs.size, 0); });
test('trois appareils au hasard finissent toujours d\'accord', () => {
  let g = 7; const al = n => (g = (g * 48271) % 2147483647) % n;
  for (let essai = 0; essai < 300; essai++) { const l = ['a', 'b', 'c'].map(x => new App(x)); let t = 0;
    for (let i = 0; i < 40; i++) { const a = l[al(3)], p = ['items/x', 'carnet/n', 'goals/g'][al(3)], o = a.lit(p) || {}; t++;
      if (al(3) === 0) { a.recoit(l[al(3)]); continue; }
      a.met(p, al(8) === 0 ? null : p[0] === 'c' ? { body: (o.body || 'un\ndeux\ntrois').split('\n').map((x, n) => n === al(3) ? x + al(9) : x).join('\n') } : p[0] === 'g' ? { ...o, title: 'g', val: (o.val || 0) + 1 } : { ...o, ['f' + al(4)]: al(100) }, al(5) ? t : t - al(10)); }
    accord(...l); }
});
