/* Le planner enregistre d'abord sur l'appareil. Si un nuage est relié, il se met d'accord avec les autres appareils quand il y a du réseau.
   moteur.js décide comment fusionner, nuages.js sait où ranger les fichiers, ici on garde les données et on donne le rythme. */
(() => {
  const { pareil, unir, lis, ecris, range, LOCAL } = MOTEUR;
  const EN = () => { try { return (localStorage.getItem('planner27lang') || (navigator.language.startsWith('fr') ? 'fr' : 'en')) === 'en'; } catch { return false; } };
  const T = (fr, en) => EN() ? en : fr, copie = o => o == null ? null : JSON.parse(JSON.stringify(o));

  // ---- base de l'appareil
  const p = r => new Promise((ok, non) => { r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
  let idb = null;
  const ouvre = () => idb ? Promise.resolve(idb) : new Promise((ok, non) => { const r = indexedDB.open('planner-appli', 1); r.onupgradeneeded = () => { r.result.createObjectStore('docs', { keyPath: 'p' }); r.result.createObjectStore('divers'); }; r.onsuccess = () => { idb = r.result; idb.onclose = () => { idb = null; }; idb.onversionchange = () => { idb.close(); idb = null; }; ok(idb); }; r.onerror = () => non(r.error); r.onblocked = () => non(new Error('bloquée')); });
  const ecrit = async (docs, divers = {}) => { const d = await ouvre(), t = d.transaction(['docs', 'divers'], 'readwrite', { durability: 'strict' }); for (const x of docs) t.objectStore('docs').put(x); for (const k in divers) t.objectStore('divers').put(divers[k], k); await new Promise((ok, non) => { t.oncomplete = ok; t.onerror = t.onabort = () => non(t.error || new Error('écriture')); }); };
  const divers = async k => p((await ouvre()).transaction('divers').objectStore('divers').get(k));

  // ---- état en mémoire, abonnements, autres onglets
  // un document : { p, v, vv, t, h, sale, av } ; av = version d'avant les changements pas encore numérotés
  const D = new Map(), abos = [], suivis = [];
  let moi = null, nuage = null, N = null, gen = 0, fait = null, vus = {}, appareils = {}, etat = 'seul', derniere = 0, pb = '', envoiLe = 0;
  const canal = 'BroadcastChannel' in self ? new BroadcastChannel('planner-appli') : null, crie = () => canal && canal.postMessage('maj');
  const snap = c => ({ docs: [...D.values()].filter(d => d.v !== null && d.p.startsWith(c + '/')).map(d => ({ id: d.p.slice(c.length + 1), data: () => d.v })), metadata: { fromCache: false } });
  const previens = l => { const cs = new Set(l.map(x => x.slice(0, x.lastIndexOf('/')))); for (const [c, f] of abos) if (cs.has(c)) f(snap(c)); };
  const attente = () => { let n = 0; if (nuage) for (const d of D.values()) if (d.sale && !LOCAL.test(d.p)) n++; return n; };
  const dit = e => { etat = nuage ? e : 'seul'; for (const f of suivis) f(); };
  const recharge = async () => {
    const l = await p((await ouvre()).transaction('docs').objectStore('docs').getAll()), chg = []; for (const d of l) { const o = D.get(d.p); if (!o || !pareil(o, d)) { D.set(d.p, d); if (!o || !pareil(o.v, d.v)) chg.push(d.p); } }
    moi = await divers('moi') || null; const n = await divers('nuage') || null; if (!pareil(n, nuage)) { nuage = n; N = n && NUAGES.ouvre(n); }
    gen = await divers('gen') || 0; fait = await divers('fait') || null; vus = await divers('vus') || {}; appareils = await divers('appareils') || {}; derniere = await divers('derniere') || 0;
    if (chg.length) previens(chg); dit(etat);
  };
  if (canal) canal.onmessage = e => { if (e.data === 'parti') location.reload(); else tour1(recharge); };

  let file = Promise.resolve(); const tour1 = f => file = file.catch(() => {}).then(f); // tout ce qui touche aux données passe un par un
  const modifie = (x, v) => { const o = D.get(x), av = o ? o.sale ? o.av : { v: o.v, vv: o.vv } : null, d = { p: x, v: copie(v), vv: o ? o.vv : {}, t: Date.now(), h: o ? o.h : [], sale: true, av }; if (d.v === null && !av) d.sale = false; else if (av && pareil(d.v, av.v)) { d.sale = false; d.t = o.t; d.av = null; } return d; };
  const change = (x, v) => tour1(async () => {
    const o = D.get(x), d = modifie(x, v); D.set(x, d);
    try { await ecrit([d]); } catch (e) { o ? D.set(x, o) : D.delete(x); previens([x]); throw Object.assign(new Error('écriture'), { code: /Quota/.test(e && e.name) ? 'quota_exceeded' : 'ecriture' }); }
    previens([x]); crie(); dit(etat); if (!LOCAL.test(x)) bientot(nuage && nuage.type === 'mega' ? 3000 : 1000);
  });
  // beaucoup d'un coup, pour revenir à une sauvegarde
  const changeLot = l => tour1(async () => { const n = l.map(([x, v]) => modifie(x, v)); await ecrit(n); for (const d of n) D.set(d.p, d); previens(n.map(d => d.p)); crie(); dit(etat); bientot(500); });

  // donne un numéro de version aux changements faits ici ; à appeler dans la file
  const numerote = () => { const l = []; for (const d of D.values()) if (d.sale && !LOCAL.test(d.p)) l.push({ p: d.p, v: d.v, vv: { ...d.vv, [moi.id]: (d.vv[moi.id] || 0) + 1 }, t: d.t, h: range(d.av && Object.keys(d.av.vv).length ? [...d.h, d.av] : d.h), sale: false, av: null }); return l; };
  const garde = async (l, plus = {}) => { if (l.length) plus.gen = gen + 1; await ecrit(l, plus); for (const d of l) D.set(d.p, d); if (l.length) gen++; };
  // fait entrer les documents d'un autre appareil ou d'un fichier ; renvoie le nombre de choses qui ont bougé ici
  const accueille = (docs, plus = {}) => tour1(async () => {
    await garde(numerote()); const l = [], chg = []; let neuf = false;
    for (const [x, r] of docs) { const o = D.get(x), a = o && Object.keys(o.vv).length ? { v: o.v, vv: o.vv, t: o.t, h: o.h } : null, m = unir(a, r); if (m === a) continue; if (m !== r) neuf = true; l.push({ p: x, v: m.v, vv: m.vv, t: m.t, h: m.h, sale: false, av: null }); if (!o || !pareil(o.v, m.v)) { if (o || m.v !== null) chg.push(x); } }
    if (neuf || plus.fichier) plus.gen = gen + 1; delete plus.fichier; await ecrit(l, plus); if (plus.gen) gen = plus.gen; for (const d of l) D.set(d.p, d); if (chg.length) previens(chg); if (l.length) crie(); return chg.length;
  });
  const monFichier = () => tour1(async () => { await garde(numerote()); return { texte: ecris(moi.id, moi.nom, D), g: gen }; });

  // ---- synchro
  let mt = 0, cours = null, encore = false, recul = 0;
  const bientot = ms => { clearTimeout(mt); if (nuage) mt = setTimeout(sync, ms); };
  const GRAVE = { session: 'refus', identifiants: 'refus', dossier: 'dossier', plein: 'plein', bloque: 'refus' };
  function sync() {
    if (!nuage) return Promise.resolve(); if (cours) { encore = true; return cours; }
    const f = () => tour().catch(e => { console.warn('synchro', e); pb = navigator.onLine === false ? '' : e && e.detail || ''; dit(GRAVE[e && e.code] || (navigator.onLine === false ? 'horsligne' : 'injoignable')); recul = Math.min(recul ? recul * 2 : 5000, 300000); if (!document.hidden) bientot(recul); });
    return cours = (navigator.locks ? navigator.locks.request('planner-synchro', f) : f()).finally(() => { cours = null; if (encore) { encore = false; bientot(200); } });
  }
  // vrai si le fichier contient déjà tout ce qu'il y a ici
  const complet = docs => { for (const d of D.values()) { if (LOCAL.test(d.p) || !d.sale && !Object.keys(d.vv).length) continue; const r = docs.get(d.p); if (d.sale || !r || !pareil(r.vv, d.vv) || !pareil(r.v, d.v)) return false; } return true; };
  /* Un tour : lire le fichier s'il a changé, fusionner avec ce qu'il y a ici, le réécrire seulement s'il lui manque quelque chose.
     fait = { sig, g } : ce fichier-là contient tout ce qu'il y avait ici au numéro g. */
  const echecs = {}; async function tour(bis) {
    await tour1(recharge); if (!N) throw Object.assign(new Error('nuage inconnu'), { code: 'dossier' }); if (nuage.type === 'mega' && navigator.onLine === false) return dit('horsligne'); dit('encours');
    const n0 = nuage, l = await N.lister(); let un = l.find(f => f.nom === NUAGES.UN), manque = false;
    for (const f of l) { if (f.vieux || vus[f.cle] === f.sig) continue; const essais = f.cle + ' ' + f.sig; let r = null;
      try { const u = await f.lire(); try { r = lis(await NUAGES.deballe(u)); } catch {}
        if (!r) { console.warn('fichier illisible', f.nom); if (nuage.type !== 'mega') throw Object.assign(new Error('illisible'), { detail: f.nom }); } } // dans un dossier, il est peut-être encore en train d'arriver
      catch (e) {
        if (n0 !== nuage) return;
        if (e.code === 'absent') { if (!bis) return tour(true); if (f === un) un = null; continue; } // remplacé entre-temps : on relit la liste
        if ((echecs[essais] = (echecs[essais] || 0) + 1) < 5) throw e; console.warn('fichier abandonné', f.nom, e); // abîmé pour de bon : les appareils ont tout chez eux, on le refait
      }
      if (n0 !== nuage) return; const plus = { vus: vus = { ...vus, [f.cle]: f.sig } };
      if (r) { if (r.id && r.id !== moi.id) plus.appareils = appareils = { ...appareils, [r.id]: { nom: r.nom, le: r.le } }; await accueille(r.docs, plus); }
      if (f === un) { if (r && complet(r.docs)) { if (fait) fait = { sig: f.sig, g: gen }; } else manque = true; } }
    const { texte, g } = await monFichier();
    if (un && fait && fait.sig === un.sig && fait.g === g) { if (N.range && l.length > 1) await N.range(un.sig); }
    else if (manque || !fait || fait.g !== g || Date.now() - envoiLe > 6e5) { // sinon la liste retarde : on ne renvoie pas la même chose en boucle
      const avant = fait && fait.sig; await tour1(() => ecrit([], { fait: null })); const x = await N.ecrire(NUAGES.UN, await NUAGES.emballe(texte), nuage.type === 'mega' ? avant : ''); if (n0 !== nuage) return;
      envoiLe = Date.now(); fait = { sig: x || '', g }; if (x) vus = { ...vus, [x]: x }; }
    vus = Object.fromEntries(Object.entries(vus).filter(([k]) => l.some(f => f.cle === k) || fait && k === fait.sig));
    recul = 0; pb = ''; derniere = Date.now(); await tour1(() => ecrit([], { fait, vus, derniere })); dit('ajour'); if (attente()) bientot(500);
  }
  addEventListener('online', () => { recul = 0; bientot(500); }); addEventListener('offline', () => nuage && nuage.type === 'mega' && dit('horsligne'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (attente()) sync(); } else { recul = 0; bientot(200); } }); addEventListener('focus', () => { if (Date.now() - derniere > 8000) bientot(400); });
  setInterval(() => { if (!document.hidden && etat === 'ajour' && Date.now() - derniere > (nuage.type === 'mega' ? self.INACTIF && INACTIF() > 120000 ? 180000 : 45000 : 15000)) sync(); }, 5000); // personne devant : MEGA toutes les 3 minutes, et dès qu'on revient
  if (self.PC) self.PC.dossier.surveille(() => nuage && nuage.type === 'dossier' && bientot(1200));

  const relie = n => tour1(async () => { nuage = n; N = NUAGES.ouvre(n); vus = {}; appareils = {}; fait = null; derniere = 0; pb = ''; await ecrit([], { nuage: n, vus, appareils, fait, derniere }); crie(); dit('encours'); });
  const delie = async () => { const a = N; clearTimeout(mt); await tour1(async () => { nuage = N = null; await ecrit([], { nuage: null, vus: {}, appareils: {}, fait: null, derniere: 0 }); crie(); dit('seul'); }); if (a) await a.ferme().catch(() => {}); };

  // ---- météo : Open-Meteo, sans compte ni clé
  const W = c => c === 0 ? 'clear' : c === 1 ? 'mostly_clear' : c === 2 ? 'partly_cloudy' : c === 3 ? 'cloudy' : c <= 48 ? 'fog' : c <= 57 ? 'drizzle' : c <= 63 ? 'rain' : c === 65 ? 'heavy_rain' : c <= 67 ? 'sleet' : c <= 77 ? 'snow' : c <= 81 ? 'showers' : c === 82 ? 'heavy_rain' : c <= 86 ? 'snow' : 'thunderstorm';
  // "Pau" donne d'abord Paulista, au Brésil : on veut le bon nom, puis le fuseau horaire de l'appareil, puis la plus grande ville. "Pau, Espagne" marche aussi.
  const plat = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  function choisisVille(l, demande, fuseau) {
    const [nom, ...ou] = demande.split(',').map(plat), la = ou.filter(Boolean), dans = v => [v.country, v.country_code, v.admin1, v.admin2].map(plat);
    const c = l.filter(v => la.every(x => dans(v).includes(x))), pts = v => (plat(v.name) === nom ? 4 : 0) + (v.timezone === fuseau ? 2 : 0) + (/^PPL/.test(v.feature_code || '') ? 1 : 0);
    return c.sort((x, y) => pts(y) - pts(x) || (y.population || 0) - (x.population || 0))[0] || null;
  }
  const fuseau = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } };
  let mc = false; async function meteo(force) {
    if (mc || navigator.onLine === false || document.hidden && !force) return; const P = 'planner/2027/prefs/', M = D.get(P + 'meteo')?.v, ville = D.get(P + 'ciel')?.v?.ville || 'Pau'; if (!force && M && M.geo === 3 && M.demande === ville && Date.now() - Date.parse(M.maj) < 27e5) return; mc = true;
    try { let lat = M?.lat, lon = M?.lon, nomV = M?.ville, cc = M?.cc || '', reg = M?.reg || ''; if (!M || M.demande !== ville || M.geo !== 3 || lat == null) { const g = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=30&language=fr&name=' + encodeURIComponent(ville.split(',')[0].trim()))).json(), c = choisisVille(g.results || [], ville, fuseau()); if (!c) return; lat = c.latitude; lon = c.longitude; cc = c.country_code || ''; reg = [c.admin2, c.admin1].filter(Boolean).join('|'); nomV = c.name + (c.country ? ', ' + c.country : ''); }
      const f = await (await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon + '&current=temperature_2m,weather_code,apparent_temperature,relative_humidity_2m,wind_speed_10m&hourly=weather_code,temperature_2m,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max,precipitation_probability_max&timezone=auto&forecast_days=8')).json(), jours = {}, hier = new Date(Date.now() - 864e5), cle = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      if (M?.demande === ville && M.geo === 3 && M.jours?.[cle(hier)]) jours[cle(hier)] = M.jours[cle(hier)]; f.daily.time.forEach((j, i) => { const h = f.hourly.time.indexOf(j + 'T22:00'); jours[j] = { k: W(f.daily.weather_code[i]), nk: W(f.hourly.weather_code[h < 0 ? 0 : h]), max: Math.round(f.daily.temperature_2m_max[i]), min: Math.round(f.daily.temperature_2m_min[i]), v: Math.round(f.daily.wind_speed_10m_max[i]), p: f.daily.precipitation_probability_max?.[i] ?? null }; });
      const n = new Date(), z = -n.getTimezoneOffset(), pp = x => String(Math.abs(x)).padStart(2, '0'); await change(P + 'meteo', { geo: 3, cc, reg, ville: nomV, demande: ville, lat, lon, maj: cle(n) + 'T' + pp(n.getHours()) + ':' + pp(n.getMinutes()) + ':00' + (z < 0 ? '-' : '+') + pp(Math.floor(Math.abs(z) / 60)) + ':' + pp(z % 60), now: { k: W(f.current.weather_code), t: Math.round(f.current.temperature_2m), r: f.current.apparent_temperature ?? null, h: f.current.relative_humidity_2m ?? null, v: f.current.wind_speed_10m ?? null }, heures: f.hourly.temperature_2m ? f.hourly.time.slice(0, 72).map((d, i) => ({ d, t: Math.round(f.hourly.temperature_2m[i]), k: W(f.hourly.weather_code[i]), p: f.hourly.precipitation_probability?.[i] ?? null })) : [], jours });
    } catch (e) { console.warn('météo', e); } finally { mc = false; } }
  setInterval(meteo, 6e5); addEventListener('online', () => setTimeout(meteo, 3000)); document.addEventListener('visibilitychange', () => setTimeout(meteo, 2500));

  // ---- les fenêtres : premier lancement et connexion à MEGA
  const MSG = { identifiants: ["L'adresse ou le mot de passe n'est pas bon.", 'Wrong email or password.'], code2: ['Ton compte demande un code. Entre celui de ton appli de double authentification.', 'Your account asks for a code. Enter the one from your authenticator app.'], code2faux: ["Ce code n'est pas bon, ou il vient d'expirer.", 'That code is wrong, or it just expired.'], bloque: ['MEGA a bloqué ce compte. Regarde sur mega.nz.', 'MEGA blocked this account. Check on mega.nz.'], trop: ["Trop d'essais. Attends quelques minutes.", 'Too many tries. Wait a few minutes.'], confirme: ["Ce compte n'est pas encore confirmé. Ouvre le mail de MEGA.", 'This account is not confirmed yet. Open the email from MEGA.'] };
  const porte = html => { const m = document.createElement('div'); m.id = 'porte'; m.innerHTML = '<form class="card" novalidate>' + html + '</form>'; document.body.append(m); return m; };
  const fenMega = () => new Promise(fini => {
    const m = porte('<h2>' + T('Relier un compte MEGA', 'Link a MEGA account') + '</h2><p>' + T("Ton planner est rangé dans un dossier \"Planner\" de ce compte. Tous les appareils reliés au même compte restent d'accord entre eux.", 'Your planner is stored in a "Planner" folder of this account. Every device linked to the same account stays in agreement.') + '</p><label>' + T('Adresse mail', 'Email') + '<input id="mE" type="email" autocomplete="username" autocapitalize="off" spellcheck="false"></label><label>' + T('Mot de passe', 'Password') + '<input id="mP" type="password" autocomplete="current-password"></label><label id="mL" hidden>' + T('Code à 6 chiffres', '6-digit code') + '<input id="mC" inputmode="numeric" autocomplete="one-time-code" maxlength="8"></label><p class="dim sm">' + T("Le mot de passe sert à ouvrir la session, il n'est pas gardé. Cette session donne accès à tout le compte : prends plutôt un compte MEGA gratuit, juste pour le planner.", 'The password only opens the session and is not kept. That session can reach the whole account, so a free MEGA account used only for the planner is a better idea.') + '</p><p class="er" role="alert"></p><div class="act"><button class="go">' + T('Relier', 'Link') + '</button><button type="button" class="soft" id="mX">' + T('Annuler', 'Cancel') + '</button></div>');
    const q = s => m.querySelector(s), er = t => q('.er').textContent = t; let occupe = false; q('#mE').focus();
    q('#mX').onclick = () => { if (!occupe) { m.remove(); fini(false); } };
    q('form').onsubmit = async e => {
      e.preventDefault(); if (occupe) return; if (!q('#mE').value.trim() || !q('#mP').value) return er(T("Il manque l'adresse ou le mot de passe.", 'The email or password is missing.')); if (navigator.onLine === false) return er(T('Pas de connexion internet.', 'No internet connection.'));
      occupe = true; m.classList.add('occupe'); er(T('Connexion à MEGA...', 'Connecting to MEGA...'));
      try { const session = await NUAGES.connecte(q('#mE').value, q('#mP').value, q('#mC').value.trim()); await relie({ type: 'mega', compte: q('#mE').value.trim(), session }); m.remove(); fini(true); }
      catch (x) { console.warn('MEGA', x); if (x.code === 'code2' || x.code === 'code2faux') { q('#mL').hidden = false; q('#mC').focus(); q('#mC').select(); } const t = MSG[x.code]; er(t ? T(...t) : T("Je n'arrive pas à joindre MEGA. Réessaie dans un instant.", 'I can\'t reach MEGA. Try again in a moment.')); } occupe = false; m.classList.remove('occupe'); };
  });
  const choisis = () => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = () => ok(i.files[0] || null); i.oncancel = () => ok(null); i.click(); });
  const prendDossier = async () => { const c = await self.PC.dossier.choisir(); if (!c) return false; await relie({ type: 'dossier', chemin: c }); return true; };
  const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, installee = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const nomAppareil = () => self.PC ? self.PC.nom : self.Pont ? self.Pont.nom() : /iPhone/.test(navigator.userAgent) ? 'iPhone' : iOS ? 'iPad' : T('Navigateur', 'Browser');
  const bienvenue = () => new Promise(fini => {
    const m = porte('<h1>Planner</h1><p>' + T("Tout s'enregistre sur cet appareil, avec ou sans internet.", 'Everything is saved on this device, with or without internet.') + '</p>' + (iOS && !installee ? '<p class="note">' + T("Avant de commencer, installe-le : touche Partager, puis \"Sur l'écran d'accueil\", et ouvre-le depuis là. Sinon iOS peut effacer tes données au bout de quelques jours.", 'Install it before you start: tap Share, then "Add to Home Screen", and open it from there. Otherwise iOS may erase your data after a few days.') + '</p>' : '') + '<button class="go" id="bC">' + T('Commencer un planner', 'Start a planner') + '</button><p class="dim sm">' + T("Tu as déjà un planner ailleurs ?", 'Already have a planner somewhere else?') + '</p><button type="button" class="soft" id="bM">' + T('Le retrouver avec MEGA', 'Get it back with MEGA') + '</button>' + (self.PC ? '<button type="button" class="soft" id="bD">' + T('Le retrouver dans un dossier synchronisé', 'Get it back from a synced folder') + '</button>' : '') + '<button type="button" class="soft" id="bF">' + T('Ouvrir un fichier', 'Open a file') + '</button><p class="er" role="alert"></p>');
    const q = s => m.querySelector(s), ok = () => { m.remove(); fini(); };
    q('form').onsubmit = e => { e.preventDefault(); ok(); }; q('#bM').onclick = async () => { m.remove(); if (await fenMega()) ok(); else document.body.append(m); }; if (self.PC) q('#bD').onclick = async () => { if (await prendDossier()) ok(); };
    q('#bF').onclick = async () => { const f = await choisis(); if (!f) return; const r = lis(await f.text()); if (!r) { q('.er').textContent = T('Ce fichier ne vient pas du planner.', 'This file does not come from the planner.'); return; } await accueille(r.docs, { fichier: true }); ok(); };
  });

  self.APPLI = {
    async db() {
      await tour1(recharge);
      if (!moi) { const a = crypto.getRandomValues(new Uint8Array(6)); const id = [...a].map(x => (x % 36).toString(36)).join('') + Date.now().toString(36).slice(-4); moi = { id, nom: nomAppareil() }; await bienvenue(); await tour1(() => ecrit([], { moi })); navigator.storage?.persist?.().catch(() => {}); if (nuage) await Promise.race([sync(), new Promise(r => setTimeout(r, 15000))]); }
      else bientot(50);
      setTimeout(meteo, 1200);
      return { doc: x => ({ set: v => change(x, v), delete: () => change(x, null) }), collection: c => ({ onSnapshot: f => { abos.push([c, f]); setTimeout(() => f(snap(c)), 0); } }) };
    },
    etat: () => ({ e: etat, pb, n: attente(), derniere, type: nuage && nuage.type, ou: nuage && (nuage.compte || nuage.chemin), appareils: Object.values(appareils), nom: moi && moi.nom }),
    lot: changeLot, suis: f => suivis.push(f), sync: () => { recul = 0; return sync(); }, ville: () => setTimeout(() => meteo(true), 300), choisis, lis, choisisVille,
    relieMega: async () => { if (await fenMega()) { sync(); return true; } return false; }, relieDossier: async () => { if (await prendDossier()) { sync(); return true; } return false; }, delie,
    pret: () => file.catch(() => {}), // tout ce qui a été tapé est écrit
    fichier: async () => (await monFichier()).texte, fusionne: r => accueille(r.docs, { fichier: true }).then(n => { bientot(300); return n; }),
    // ce que la fusion changerait, sans rien toucher
    essai: r => { let n = 0; for (const [x, d] of r.docs) { const o = D.get(x), a = o && (o.sale || Object.keys(o.vv).length) ? { v: o.v, vv: o.sale ? { ...o.vv, [moi.id]: (o.vv[moi.id] || 0) + 1 } : o.vv, t: o.t, h: o.av ? [...o.h, o.av] : o.h } : null, m = unir(a, d); if (!pareil(m.v, o ? o.v : null)) n++; } return n; },
  };
  if (!self.PC && !self.Pont && 'serviceWorker' in navigator) { const deja = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(e => console.warn('hors ligne indisponible', e)); let f = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (deja && !f) { f = true; if (document.hidden) location.reload(); } }); }
})();
