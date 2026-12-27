/* Le moteur de fusion. Aucune dépendance, aucun accès au réseau ni à l'écran : il se teste tout seul (tests/moteur.test.js).

   Chaque appareil écrit UN SEUL fichier, le sien, et lit ceux des autres. Personne n'écrase personne.
   Chaque document porte :
     v   sa valeur (null = supprimé)
     vv  ses versions, { appareil: nombre } : on sait si une version contient l'autre ou si elles ont divergé
     t   l'heure de la dernière modification
     h   ses dernières versions, pour retrouver le point de départ commun quand deux appareils ont divergé */
(() => {
  const canon = o => o && typeof o === 'object' ? Array.isArray(o) ? '[' + o.map(canon) + ']' : '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + canon(o[k])) + '}' : String(JSON.stringify(o));
  const pareil = (a, b) => canon(a) === canon(b), obj = o => !!o && typeof o === 'object' && !Array.isArray(o);

  // ---- fusion à trois : base commune, ici, là-bas
  function texte3(b, i, l) {
    const B = b.split('\n'), I = i.split('\n'), D = l.split('\n');
    const zone = X => { let a = 0; while (a < B.length && a < X.length && B[a] === X[a]) a++; let z = 0; while (z < B.length - a && z < X.length - a && B[B.length - 1 - z] === X[X.length - 1 - z]) z++; return [a, B.length - z, X.slice(a, X.length - z)]; };
    const [a1, z1, t1] = zone(I), [a2, z2, t2] = zone(D);
    if (z1 <= a2 && !(z1 === a2 && a1 === z1 && a2 === z2)) return [...B.slice(0, a1), ...t1, ...B.slice(z1, a2), ...t2, ...B.slice(z2)].join('\n');
    if (z2 <= a1 && !(z2 === a1 && a1 === z1 && a2 === z2)) return [...B.slice(0, a2), ...t2, ...B.slice(z2, a1), ...t1, ...B.slice(z1)].join('\n');
    // même endroit changé des deux côtés : on garde les deux
    const a = Math.min(a1, a2), z = Math.max(z1, z2), li = [...B.slice(a, a1), ...t1, ...B.slice(z1, z)], ld = [...B.slice(a, a2), ...t2, ...B.slice(z2, z)];
    return [...B.slice(0, a), ...ld, ...li.filter(x => !ld.includes(x)), ...B.slice(z)].join('\n');
  }
  function fusion(b, i, l, k) {
    if (pareil(i, l) || pareil(b, l)) return i; if (pareil(b, i)) return l;
    if (i == null) return l; if (l == null) return i;                       // supprimé d'un côté, modifié de l'autre : on garde
    if (obj(i) && obj(l)) { const B = obj(b) ? b : {}, o = {}; for (const x of new Set([...Object.keys(l), ...Object.keys(i)])) { const v = fusion(B[x], i[x], l[x], x); if (v !== undefined) o[x] = v; } return o; }
    if ((k === 'body' || k === 'text') && typeof i === 'string' && typeof l === 'string') return texte3(typeof b === 'string' ? b : '', i, l);
    if (k === 'up' && +i && +l) return Math.max(i, l);
    if (k === 'val' && typeof b === 'number' && typeof i === 'number' && typeof l === 'number') return Math.max(0, l + i - b);
    return i;
  }

  // ---- versions : 0 identiques, 1 a contient b, -1 b contient a, 2 elles ont divergé
  const compare = (a, b) => { let p = false, m = false; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k] || 0, y = b[k] || 0; if (x > y) p = true; if (x < y) m = true; } return p && m ? 2 : p ? 1 : m ? -1 : 0; };
  const joint = (a, b) => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] || 0, b[k]); return o; };
  const somme = vv => Object.values(vv).reduce((a, n) => a + n, 0);

  const range = l => { // historique : sans doublon, du plus vieux au plus récent, 6 versions et 60 Ko maximum
    const m = new Map(); for (const e of l) m.set(canon(e.vv), { v: e.v, vv: e.vv });
    const r = [...m.entries()].sort((a, b) => somme(a[1].vv) - somme(b[1].vv) || (a[0] < b[0] ? -1 : 1)).map(x => x[1]).slice(-6);
    while (r.length > 1 && JSON.stringify(r).length > 60000) r.shift(); return r;
  };

  /* Met d'accord deux versions du même document. Le résultat est le même quel que soit l'appareil qui fait le calcul. */
  function unir(a, b) {
    if (!a) return b; if (!b) return a;
    const c = compare(a.vv, b.vv);
    if (c === 1) return a; if (c === -1) return b;
    if (c === 0) return pareil(a.v, b.v) || canon(a.v) > canon(b.v) ? a : b;
    const [i, l] = a.t > b.t || a.t === b.t && canon(a.v) >= canon(b.v) ? [a, b] : [b, a]; // i : la plus récente
    const dedans = (x, y) => compare(x, y) <= 0, h = [...a.h, ...b.h]; // le point de départ : la version la plus récente que les deux ont connue
    const base = h.filter(e => dedans(e.vv, a.vv) && dedans(e.vv, b.vv)).sort((x, y) => somme(x.vv) - somme(y.vv) || (canon(x) < canon(y) ? -1 : 1)).pop();
    const v = fusion(base ? base.v : null, i.v, l.v);
    return { v: v === undefined ? null : v, vv: joint(a.vv, b.vv), t: Math.max(a.t, b.t), h: range([...h, { v: a.v, vv: a.vv }, { v: b.v, vv: b.vv }]) };
  }

  // ---- fichiers
  const CHEMIN = /^planner\/2027\/(items|goals|habits|log|notes|carnet|prefs)\/[\w-]{1,80}$/, LOCAL = /^planner\/2027\/prefs\/meteo$/; // la météo reste propre à chaque appareil
  const versions = vv => obj(vv) && Object.keys(vv).length > 0 && Object.entries(vv).every(([k, n]) => /^[\w-]{1,40}$/.test(k) && Number.isSafeInteger(n) && n > 0);
  const valeur = v => v === null || obj(v);
  /* Lit un fichier du planner. Renvoie { id, nom, le, docs: Map } ou null si ce n'en est pas un. */
  function lis(texte) {
    let o; try { o = JSON.parse(texte); } catch { return null; }
    if (!obj(o) || !obj(o.docs)) return null; const docs = new Map(), le = typeof o.le === 'string' ? o.le : '';
    if (o.app === 'planner' && o.f === 2) {
      for (const [p, d] of Object.entries(o.docs)) if (CHEMIN.test(p) && !LOCAL.test(p) && obj(d) && valeur(d.v) && versions(d.vv)) docs.set(p, { v: d.v, vv: d.vv, t: +d.t || 0, h: range((Array.isArray(d.h) ? d.h : []).filter(e => obj(e) && valeur(e.v) && versions(e.vv))) });
      return { id: String(o.id || ''), nom: String(o.nom || '').slice(0, 60), le, docs };
    }
    if (o.app === 'planner-2027') { // sauvegarde de la première version : le même fichier donne les mêmes versions sur tous les appareils
      let n = 5381; for (let i = 0; i < texte.length; i++) n = (n * 33 ^ texte.charCodeAt(i)) >>> 0; const vv = { ['f' + n.toString(36)]: 1 }, t = Date.parse(le) || 0;
      for (const [k, v] of Object.entries(o.docs)) { const p = 'planner/2027/' + k; if (CHEMIN.test(p) && !LOCAL.test(p) && obj(v)) docs.set(p, { v, vv, t, h: [] }); }
      return { id: '', nom: '', le, docs, ancien: true };
    }
    return null;
  }
  const ecris = (id, nom, docs) => { const o = {}; for (const [p, d] of docs) if (!LOCAL.test(p) && versions(d.vv)) o[p] = { v: d.v, vv: d.vv, t: d.t, h: d.h }; return JSON.stringify({ app: 'planner', f: 2, id, nom, le: new Date().toISOString(), docs: o }); };

  globalThis.MOTEUR = { canon, pareil, texte3, fusion, compare, joint, range, unir, lis, ecris, LOCAL };
})();
