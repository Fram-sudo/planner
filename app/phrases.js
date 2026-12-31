/* Comprend une phrase écrite comme on parle, en français ou en anglais : ce que c'est (tâche, rdv, anniversaire, habitude, objectif, note),
   quand, à quelle heure, où, combien de fois, et ce qu'il y a à noter dessus. Pas d'accès à la page : tout arrive par les options, donc ça se teste seul.
   lis(texte, { t: aujourd'hui, h: heure, cats: { clé: { n: nom, i: icône } }, types: [[clé, nom]], connu: phrase => { ty, cat } | null, min, max }) */
(() => {
  const num = d => Date.parse(d + 'T00:00:00Z') / 864e5, str = n => new Date(n * 864e5).toISOString().slice(0, 10), plus = (d, n) => str(num(d) + n), p2 = n => String(n).padStart(2, '0'), dow = d => (num(d) + 3) % 7;
  // sans accents ni majuscules, et toujours de la même longueur que le texte de départ
  const flat = t => { const l = [...t]; return l.map(c => { const f = c === '’' ? "'" : (c.normalize('NFD')[0] || c).toLowerCase(); return f.length === c.length ? f : c }).join('') };
  const JN = 'lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|monday|tuesday|wednesday|thursday|friday|saturday|sunday', MN = 'janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre|january|february|march|april|may|june|july|august|september|october|november|december';
  const jn = j => JN.split('|').indexOf(j) % 7, mn = m => MN.split('|').indexOf(m) % 12 + 1, N = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, one: 1, two: 2, three: 3, four: 4, five: 5, seven: 7, once: 1, twice: 2 }, nb = x => N[x] || +x, NB = '\\d{1,3}|' + Object.keys(N).join('|');
  const vraie = d => !isNaN(num(d)) && str(num(d)) === d, finMois = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate(), moisPlus = (d, n) => { const m = +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1 + n, ym = Math.floor(m / 12) + '-' + p2(m % 12 + 1); return ym + '-' + p2(Math.min(+d.slice(8), finMois(ym))) };

  // un verbe à l'infinitif en tête, c'est presque toujours une chose à faire... sauf ceux qui sont des rendez-vous (voir, dîner, partir)
  const VT = /^(?:re)?(?:rendre|prendre|faire|lire|ecrire|mettre|vendre|repondre|inscrire|s'inscrire|suivre|apprendre|construire|remettre|refaire|descendre|traduire|reduire|coudre|tondre|peindre|plier|trier|finir|choisir|remplir|sortir|ouvrir|reflechir|fournir|vieillir|definir|etablir|nourrir|obtenir|prevenir|revoir|recevoir|prevoir|savoir|call|buy|send|write|finish|pay|clean|email|read|fix|return|submit|prepare|order|pick up|renew|check|update|review|wash|water|print|do|make|get|find|ask|tell|learn|take|bring|cancel|install|tidy|sort|reply|sign|register|move|sell|cook|walk|feed|practice|practise)(?=\s|$)/;
  const NOMS = /^(?:diner|dejeuner|souper|gouter|atelier|papier|courrier|escalier|dossier|dernier|premier|plombier|infirmier|hiver|panier|cahier|calendrier|loyer|foyer|cancer|metier|quartier|janvier|fevrier|policier|menuisier|jardinier|banquier|conseiller|evier|soulier|clavier|chantier|dentier|hier|amer|cher|fer|mer|ver|hamster|poster|master|cluster|poker|soccer|summer|dinner|supper|computer|server|router|newsletter|letter|paper|number|offer|order|water|laser|leader|manager|trailer|container|docker|webinaire)(?=\s|$)/;
  const VR = /^(?:voir|diner|dejeuner|souper|bruncher|manger|boire|aller|rejoindre|retrouver|visiter|jouer|partir|assister|rencontrer|feter|accompagner|passer chez|meet|see|visit|go to|have (?:lunch|dinner|breakfast|coffee|drinks))(?=\s|$)/;
  const verbe = s => !NOMS.test(s) && !VR.test(s) && (VT.test(s) || /^(?:s'|se |me |m')?[a-z]{2,}er(?=\s|$)/.test(s));
  // des mots qui sont des rendez-vous, même sans heure
  const RDV = /\b(?:rdv|rendez-vous|reunion|dentiste|medecin|docteur|kine|osteo(?:pathe)?|coiffeur|coiffeuse|ophtalmo|dermato|gyneco|veto|veterinaire|psy|orthodontiste|notaire|concert|cine|cinema|resto|restaurant|diner|dejeuner|brunch|apero|mariage|bapteme|enterrement|soiree|fete|vacances|week-?end|vol|partiels?|examens?|exam|soutenance|oral|entretien|visite|formation|seminaire|conference|spectacle|theatre|match|tournoi|voyage|festival|salon|expo(?:sition)?|cours|appointment|meeting|dentist|doctor|haircut|movie|lunch|dinner|wedding|party|holidays?|flight|interview|trip|match|class|webinaire|anniversaire|birthday|conge|conges|ferie|stage|rentree|demenagement)\b/;
  // et des mots qui sont des choses à faire, même s'il y a "stage" ou "réunion" derrière
  const TAC = /^(?:rapport|dossier|devoirs?|factures?|impots|courses|menage|lessive|vaisselle|memoire|mail|courrier|colis|compte rendu|liste)(?=\s|$)/;
  const DOM = { muscu: /\b(?:muscu|salle|gym|workout|upper|lower|seance|jambes|pecs|cardio|squat|natation|piscine|running|footing|courir|velo|foot|yoga|sport)\b/, cesi: /\b(?:cesi|cours|class|exam|examens?|study|partiels?|soutenance|oral|csna|reviser|revisions?|devoirs?|rapport|memoire|homework)\b/, taf: /\b(?:creanet|grop|work|clients?|boulot|taf|jc|reunion|meeting|collegues?|serveurs?|ticket|astreinte)\b/, proj: /\b(?:fonte|mazhi|github|projet|project|vault|appli|app|repo|bug|release)\b/, apres: /\b(?:cdi|entretien|cv|candidature|recruteur|interview)\b/ };

  function lis(txt, o) {
    const r = { title: '' }, t = o.t, cut = []; let lo = flat(txt), forc = '';
    const eat = (re, f) => { const m = re.exec(lo); if (!m || f && f(m) === false) return false; cut.push([m.index, m.index + m[0].length]); lo = lo.slice(0, m.index) + ' '.repeat(m[0].length) + lo.slice(m.index + m[0].length); return true };
    const E = '(?=$|[\\s,.;:!?)])', B = '(?:^|[\\s,(])', R = (s, e = E) => new RegExp(B + s + e), LIM = "(?:(?:(avant|pour|d'ici(?: a)?|jusqu'au|jusqu'a|by|before|until|till|due(?: on)?|for)\\s+)?(?:le\\s+|la\\s+|on\\s+|the\\s+)?)", lim = x => { if (x) { r.lim = true; r.jus = /^(jusqu|until|till)/.test(x) } };
    const nxt = j => { const d = (jn(j) - dow(t) + 7) % 7; return plus(t, d || 7) };
    // jour + mois, l'année devinée : la prochaine fois que ça tombe
    const dat = (j, m, y) => { j = p2(j); m = p2(m); if (y && y.length === 2) y = '20' + y; if (y) { const d = y + '-' + m + '-' + j; return vraie(d) ? d : '' } for (let a = +t.slice(0, 4), n = 0; n < 5; n++, a++) { const d = a + '-' + m + '-' + j; if (d >= t && vraie(d)) return d } return '' };

    // ce qu'on annonce soi-même : "note : ...", "rdv : ...", "rappelle-moi de..."
    eat(/^\s*(taches?|a faire|todo|task|rdv|rendez-vous|event|notes?|idees?|ideas?|memo|habitudes?|habit|objectifs?|goal|but)\s*:\s*/, m => { const k = m[1]; forc = /^(tache|a faire|todo|task)/.test(k) ? 'task' : /^(rdv|rend|event)/.test(k) ? 'event' : /^(note|ide|memo)/.test(k) ? 'note' : /^hab/.test(k) ? 'habit' : 'goal' });
    if (!forc && /^\s*(?:https?:\/\/|www\.)/.test(lo)) forc = 'note';
    if (!forc) eat(/^\s*(?:noter que|a noter|note que|note to self:?)\s+/, () => { forc = 'note' });
    let dem = false; if (!forc) eat(/^\s*(?:rappelle[- ]moi (?:de |d'|que )?|il faut (?:que je |qu'on )?|faut (?:que je )?|je dois |j'dois |on doit |penser a |pense a |pense-bete |ne pas oublier (?:de |d')?|n'oublie pas (?:de |d')?|remind me (?:to |about )?|i (?:need|have) to |i must |don't forget (?:to )?|remember to )/, () => { dem = true });
    if (o.force) forc = o.force;
    if (forc === 'note') { r.kind = 'note'; r.hit = true; r.title = r.note = maj1(ouvre(cut, txt).trim()); return finit(r, o, flat(txt)) }
    const verb = dem || verbe(lo.trim());

    eat(R('#([a-z0-9-]{2,30})'), m => { for (const c in o.cats) if (flat(o.cats[c].n).replace(/[^a-z0-9]/g, '').startsWith(m[1].replace(/[^a-z0-9]/g, ''))) { r.cat = c; r.tag = true; return } return false });
    eat(R('(?:sans date|un jour|un de ces jours|plus tard|quand j\'ai le temps|someday|no date)'), () => { r.sans = true });
    eat(R('(?:avec un )?(?:rappel(?:le-moi)?|remind me|reminder|previens-moi)\\s+(\\d{1,3})\\s?(min(?:utes?)?|h(?:eures?|ours?)?|j(?:ours?)?|days?)(?:\\s+(?:avant|before))?'), m => { r.al = String(m[1] * (m[2][0] === 'm' ? 1 : m[2][0] === 'h' ? 60 : 1440)) });
    // d'abord les objectifs à l'échelle de l'année : sinon "d'ici la fin" se ferait manger comme une date
    let an = ''; eat(R("(?:(?:cette annee|dans l'annee|this year)|(?:d'ici|avant|pour|by)\\s+(?:la\\s+|the\\s+)?(?:fin|end)\\s+(?:de\\s+l'annee|(?:de\\s+)?(20\\d\\d)|of\\s+the\\s+year|of\\s+(20\\d\\d))|(?:en|in)\\s+(20\\d\\d))"), m => { an = m[1] || m[2] || m[3] || t.slice(0, 4) });

    // l'heure
    eat(R('(?:(?:pendant\\s+)?toute la journee|(?:la\\s+)?journee entiere|all[ -]day)'), () => { r.jour = true });
    const ap = (h, n, x) => p2(h % 12 + (x === 'pm' ? 12 : 0)) + ':' + (n || '00'), H = '([01]?\\d|2[0-3])', MI = '([0-5]\\d)', fin = f => { if (f > r.time) r.fin = f };
    if (!r.jour) {
      // une heure limite : "jusqu'à 23h", "avant midi", "d'ici 18h", "by 6pm". Mais "14h jusqu'à 18h" reste une plage, et "14h pour 2h" une durée
      eat(R("d'ici\\s+(\\d{1,3})\\s?(min(?:utes?)?|h(?:eures?)?)"), m => { const h = m[2][0] === 'h'; if (h && +m[1] > 4) return false; const z = +o.h.slice(0, 2) * 60 + +o.h.slice(3) + m[1] * (h ? 60 : 1), q = z % 1440; r.time = p2(Math.floor(q / 60)) + ':' + p2(q % 60); r.date = plus(t, Math.floor(z / 1440)); r.jq = true });
      if (!r.time) eat(R("(jusqu'a|avant|d'ici|pour|by|before|until|till|for)(?=\\s+(?:([01]?\\d|2[0-3])\\s?(?:h|:[0-5]\\d|am|pm)|(?:midi|minuit|noon|midnight)(?=\\s|$)))", ''), m => { const av = lo.slice(0, m.index), H0 = /(?:\d\s?h(?:eures?)?\s?(?:[0-5]\d)?|:\d\d|\d\s?[ap]m|midi|noon)\s*$/; if (H0.test(av)) return false; if (/^(pour|for)$/.test(m[1]) && (!verb || m[2] && +m[2] < 5 && !/^\s*\d+\s?pm/.test(lo.slice(m.index + m[0].length)) || /\d\s?h|\d:\d\d/.test(av))) return false; r.jq = true });
      if (r.jq && !r.time) eat(R('(?:minuit|midnight)'), () => { r.time = '23:59' });
      eat(R('(?:(?:at|from|between)\\s+)?(1[0-2]|0?[1-9])(?::([0-5]\\d))?\\s?(am|pm)(?:\\s?(?:-|to|until|and)\\s?(1[0-2]|0?[1-9])(?::([0-5]\\d))?\\s?(am|pm))?'), m => { r.time = ap(m[1], m[2], m[3]); if (m[4]) fin(ap(m[4], m[5], m[6])) });
      if (!r.time) eat(R('(?:(?:de|entre|from|between)\\s+)?' + H + '\\s?-\\s?' + H + '\\s?h' + MI + '?'), m => { r.time = p2(m[1]) + ':00'; fin(p2(m[2]) + ':' + (m[3] || '00')); if (!r.fin) { r.time = ''; return false } });
      if (!r.time) eat(R("(?:(?:de|a|vers|entre|des|at|from|between|around)\\s+)?" + H + "\\s?(?:h(?:eures?)?|:)\\s?" + MI + "?(?:(?:\\s?-\\s?" + H + "(?:\\s?[h:]\\s?" + MI + "?)?)|\\s?(?:a|et|to|until|and|jusqu'a)\\s?" + H + "\\s?(?:h(?:eures?)?|:)\\s?" + MI + "?)?"), m => { r.time = p2(m[1]) + ':' + (m[2] || '00'); const a = m[3] ?? m[5]; if (a) fin(p2(a) + ':' + (m[4] || m[6] || '00')) });
      if (!r.time) eat(R('(?:a |ce |de |vers |at )?(?:midi|noon)(?:\\s+(et demie?|et quart))?'), m => { r.time = '12:' + (!m[1] ? '00' : m[1].includes('dem') ? '30' : '15') });
      if (!r.time) eat(R("(?:dans|in)\\s+(\\d{1,3})\\s?(min(?:utes?)?|h(?:eures?|ours?)?)"), m => { const z = +o.h.slice(0, 2) * 60 + +o.h.slice(3) + m[1] * (m[2][0] === 'm' ? 1 : 60), q = z % 1440; r.time = p2(Math.floor(q / 60)) + ':' + p2(q % 60); r.date = plus(t, Math.floor(z / 1440)) });
      const dur = m => { let n = m[1] !== undefined ? m[1] * 60 + +(m[2] || 0) : +m[3]; const z = +r.time.slice(0, 2) * 60 + +r.time.slice(3) + n; if (n > 0 && z < 1440) r.fin = p2(Math.floor(z / 60)) + ':' + p2(z % 60); else return false };
      if (r.time && !r.fin) eat(R('(?:pendant|pour|duree|durant|for|\\()\\s*(?:(\\d{1,2})\\s?h(?:eures?|ours?)?\\s?([0-5]\\d)?|(\\d{1,3})\\s?min(?:utes?)?)\\)?'), dur);
    }

    // ce qui revient
    const MOM = { matin: '09:00', morning: '09:00', 'apres-midi': '14:00', aprem: '14:00', afternoon: '14:00', soir: '19:00', evening: '19:00', night: '20:00' }, mom = x => { if (x && !r.time && !r.jour) r.time = MOM[x] }, MO = '(matin|apres-midi|aprem|soir|morning|afternoon|evening|night)';
    const moment = () => { if (cut.length) { const z = cut[cut.length - 1][1], s = lo.slice(z), m = new RegExp('^\\s+(?:en\\s+(?:fin de\\s+)?|dans l\')?' + MO + E).exec(s); if (m && s.trim()) { cut.push([z, z + m[0].length]); lo = lo.slice(0, z) + ' '.repeat(m[0].length) + lo.slice(z + m[0].length); mom(m[1]) } } };
    eat(R('(' + NB + '|x\\s?[1-7])\\s?(?:x|fois|times?)?\\s*(?:par|/|per|a|chaque)\\s?(?:semaine|sem|week)'), m => { const n = nb(m[1].replace(/x\s?/, '')); if (!(n > 0 && n < 8) || !/x|fois|time|once|twice/.test(m[0])) return false; r.n = n; forc = forc || 'habit' });
    if (!r.n) {
      eat(R("(?:tous les|toutes les|chaque|every|each)\\s+(" + JN + ")s?(?:\\s+(?:et|and|,)\\s*(?:les\\s+)?(" + JN + ")s?)?"), m => { const d = x => jn(x) === dow(t) ? t : nxt(x); r.rep = 'week'; r.date = d(m[1]); if (m[2] && m[2] !== m[1]) r.aussi = [d(m[2])] }) && moment();
      if (!r.rep) eat(R("(?:tous les jours|chaque jour|quotidien(?:nement)?|every\\s?day|daily|each day)"), () => { r.rep = 'j1' });
      if (!r.rep) eat(R('(?:tous les |chaque |every )' + MO + 's?'), m => { r.rep = 'j1'; mom(m[1]) });
      if (!r.rep) eat(R("(?:une semaine sur deux|toutes les (?:2|deux) semaines|tous les (?:15|quinze) jours|every (?:other|2|two|second) weeks?)"), () => { r.rep = 'week2' });
      if (!r.rep) eat(R('(?:un jour sur deux|every other day)'), () => { r.rep = 'j2' });
      if (!r.rep) eat(R('(?:tous les|toutes les|every)\\s+(' + NB + ')\\s+(jours?|semaines?|mois|ans|annees|days?|weeks?|months?|years?)'), m => { const u = /^j|^d/.test(m[2]) ? 'j' : /^s|^w/.test(m[2]) ? 's' : /^m/.test(m[2]) ? 'm' : 'a', n = nb(m[1]); if (!n) return false; r.rep = n === 1 ? { j: 'j1', s: 'week', m: 'month', a: 'year' }[u] : u + n });
      if (!r.rep) eat(R("(?:tous les\\s+|(?:le\\s+)|(?:on\\s+)?the\\s+)(\\d{1,2})(?:er|st|nd|rd|th)?\\s+(?:du mois|de chaque mois|of (?:each|every) month)"), m => { const j = +m[1]; if (j < 1 || j > 31) return false; r.rep = 'month'; let ym = t.slice(0, 7); for (let n = 0; n < 12; n++) { const d = ym + '-' + p2(j); if (vraie(d) && d >= t) { r.date = d; break } ym = moisPlus(ym + '-01', 1).slice(0, 7) } });
      if (!r.rep) eat(R('(?:toutes les semaines|chaque semaine|every week|weekly|hebdo(?:madaire)?)'), () => { r.rep = 'week' });
      if (!r.rep) eat(R('(?:tous les mois|chaque mois|every month|monthly)'), () => { r.rep = 'month' });
      if (!r.rep) eat(R('(?:tous les ans|chaque annee|toutes les annees|every year|yearly|annually)'), () => { r.rep = 'year' });
    }

    // le jour. D'abord "jusqu'au ..." pour une série, puis les plages, puis une date seule
    const J1 = '(?:(?:' + JN + ')\\s+)?(\\d{1,2})(?:er|st|nd|rd|th)?', AN = '(?:\\s+(20\\d\\d))?';
    if (r.rep) { eat(R("(?:jusqu'au|jusqu'a|until|till)\\s+" + J1 + '\\s+(' + MN + ')' + AN), m => { r.until = dat(m[1], mn(m[2]), m[3]); if (!r.until) return false }); if (!r.until) eat(R("(?:jusqu'a|until|till)\\s+(?:la\\s+)?(?:fin\\s+|end of\\s+)?(" + MN + ')'), m => { const d = dat(1, mn(m[1])) , ym = (d || t).slice(0, 7); r.until = ym + '-' + p2(finMois(ym)) }) }
    const plage = (a, z) => { if (!a || !z) return false; if (z < a) z = (+z.slice(0, 4) + 1) + z.slice(4); if (!vraie(z)) return false; r.date = a; if (z > a) r.end = z };
    if (!r.date) eat(R('(?:du|from)\\s+' + J1 + '(?:\\s+(' + MN + '))?\\s+(?:au|to|until)\\s+' + J1 + '\\s+(' + MN + ')' + AN), m => { const z = dat(m[3], mn(m[4]), m[5]); if (!z) return false; let a = m[2] ? dat(m[1], mn(m[2]), m[5]) : z.slice(0, 8) + p2(m[1]); if (a > z) a = (+a.slice(0, 4) - 1) + a.slice(4); return vraie(a) ? plage(a, z) : false });
    if (!r.date) eat(R('(?:du\\s+)?(\\d{1,2})\\s?-\\s?(\\d{1,2})\\s+(' + MN + ')' + AN), m => { const z = dat(m[2], mn(m[3]), m[4]); return z && +m[1] < +m[2] ? plage(z.slice(0, 8) + p2(m[1]), z) : false });
    if (!r.date) eat(R('(' + MN + ')\\s+(\\d{1,2})\\s?(?:-|to)\\s?(\\d{1,2})'), m => { const z = dat(m[3], mn(m[1])); return z && +m[2] < +m[3] ? plage(z.slice(0, 8) + p2(m[2]), z) : false });
    if (!r.date) eat(R('(?:du|de|from)\\s+(' + JN + ')\\s+(?:au|a|to)\\s+(' + JN + ')'), m => { const a = nxt(m[1]); return plage(a, plus(a, (jn(m[2]) - jn(m[1]) + 7) % 7)) });
    if (!r.date) eat(R(LIM + '(' + MN + ')\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d\\d))?'), m => { const d = dat(m[3], mn(m[2]), m[4]); if (!d) return false; r.date = d; lim(m[1]) });
    if (!r.date) eat(R(LIM + J1 + '\\s+(' + MN + ')' + AN), m => { const d = dat(m[2], mn(m[3]), m[4]); if (!d) return false; r.date = d; lim(m[1]) });
    if (!r.date) eat(R(LIM + J1 + '/(\\d{1,2})(?:/((?:19|20)?\\d\\d))?'), m => { const y = m[4], d = dat(m[2], m[3], y); if (!d || +m[3] > 12) return false; r.date = d; lim(m[1]) });
    const ACC = "(avant|pour|d'ici|jusqu'au|jusqu'a|des|by|before|until|till|for|due)";
    if (!r.date) eat(R('(?:' + ACC + "\\s+)?(apres-demain|aujourd'hui|demain|ce soir|ce matin|cet apres-midi|cet aprem|this (?:morning|afternoon|evening)|today|tomorrow|tonight)"), m => { r.date = plus(t, { 'apres-demain': 2, demain: 1, tomorrow: 1 }[m[2]] || 0); if (m[1] !== 'des') lim(m[1]); mom(m[2] === 'tonight' ? 'night' : (/(matin|apres-midi|aprem|soir|morning|afternoon|evening)$/.exec(/^apres/.test(m[2]) ? '' : m[2]) || [])[1]) }) && moment();
    if (!r.date) eat(R('(?:dans|in)\\s+(' + NB + ')\\s+(jours?|semaines?|mois|ans?|days?|weeks?|months?|years?)'), m => { const n = nb(m[1]), u = m[2]; r.date = /^j|^d/.test(u) ? plus(t, n) : /^s|^w/.test(u) ? plus(t, 7 * n) : moisPlus(t, /^m/.test(u) ? n : 12 * n) });
    if (!r.date) eat(R("(?:" + ACC + "\\s+)?(?:le\\s+|on\\s+|next\\s+|this\\s+|ce\\s+)?(" + JN + ')(?:\\s+(prochain|en huit|en quinze|(?:de )?la semaine prochaine|next week))?'), m => { r.date = nxt(m[2]); if (/huit|semaine|next week/.test(m[3] || '')) { const l = plus(t, 7 - dow(t)); r.date = /huit/.test(m[3]) ? plus(r.date, 7) : plus(l, jn(m[2])) } if (/quinze/.test(m[3] || '')) r.date = plus(r.date, 14); if (m[1] !== 'des') lim(m[1]) }) && moment();
    if (!r.date) eat(R('(?:' + ACC + '\\s+)?(?:ce |le |this |the )week-?end' + '(\\s+prochain)?'), m => { const s = dow(t) > 5 ? t : plus(t, 5 - dow(t)); r.date = plus(s, m[2] ? 7 : 0); if (dow(r.date) === 5) r.we = plus(r.date, 1); lim(m[1]) });
    if (!r.date) eat(R('(?:(?:' + ACC + '|a|vers)\\s+)?(?:la\\s+)?(?:semaine prochaine|next week)'), m => { r.date = plus(t, 7 - dow(t)); lim(m[1]) });
    if (!r.date) eat(R('(?:(?:' + ACC + '|a)\\s+)?(?:la\\s+|the\\s+)?(?:fin (?:du|de) mois|end of (?:the )?month)'), m => { r.date = t.slice(0, 8) + p2(finMois(t)); lim(m[1]) });
    if (!r.date) eat(R('(?:' + ACC + '\\s+)?(?:le\\s+)?(?:mois prochain|next month)'), m => { r.date = moisPlus(t, 1).slice(0, 8) + '01'; lim(m[1]) });
    if (!r.date) eat(R("(?:(?:(avant|pour|d'ici)\\s+)?le|(jusqu'au))\\s+(\\d{1,2})(?:er)?(?!\\s+(?:" + MN + '))'), m => { m[1] = m[1] || m[2]; const j = +m[3]; if (j < 1 || j > 31) return false; let ym = t.slice(0, 7); for (let n = 0; n < 12; n++) { const d = ym + '-' + p2(j); if (vraie(d) && d >= t) { r.date = d; lim(m[1]); return } ym = moisPlus(ym + '-01', 1).slice(0, 7) } return false });
    if (r.rep && !r.date && r.rep !== 'j1' && !r.rep.startsWith('j')) r.date = r.rep === 'week2' || r.rep[0] === 's' || r.rep === 'week' ? undefined : r.date;
    if (r.date && r.date < o.min) r.date = dat(r.date.slice(8), r.date.slice(5, 7));
    for (const k of ['date', 'end', 'until', 'we']) if (r[k] && o.min) r[k] = r[k] < o.min ? o.min : r[k] > o.max ? o.max : r[k];

    // le titre, et ce qui est écrit après deux-points : une note, ou une liste à cocher
    let reste = ouvre(cut, txt); const co = /^(.{2,}?)\s*:(?!\/\/)\s*(.*)$/s.exec(reste.trim());
    if (co && !/https?$/i.test(co[1])) { reste = co[1]; const n = propre(co[2], false); if (n) { const l = n.split(/\s*[,;\n]\s*|\s+(?:et|and)\s+(?=[^\s]+(?:\s[^\s]+)?$)/).filter(Boolean); r.note = l.length > 2 || l.length === 2 && /\b(courses?|liste|acheter|prendre|valise|sac|ingredients?|shopping|groceries|buy|pack|list)\b/.test(flat(reste)) ? l.map(x => '[ ] ' + x[0].toUpperCase() + x.slice(1)).join('\n') : n[0].toUpperCase() + n.slice(1) } }
    const mots = flat(reste).trim(), all = flat(txt), anniv = /\b(?:birthday|anniv|anniversaires?)\b/.test(all) && !r.time && !verb, q = /\b(\d{1,5})\s+([a-zà-ÿ'-]{3,})/i.exec(reste);
    // ce que c'est
    const jusq = r.jus && !r.time && !verb && !TAC.test(mots) && RDV.test(mots) && r.date > t;
    const connu = o.connu && o.connu(propre(reste, true)) || {};
    const perso = (o.types || []).find(([k, n]) => !['task', 'event', 'anniv'].includes(k) && n.length > 2 && new RegExp('(?:^|[^a-z0-9])' + flat(n).replace(/[^a-z0-9 ]/g, '.') + 's?(?:$|[^a-z0-9])').test(mots));
    let k = forc; const sur = !!(forc || dem);
    if (!k && an && (q || verb) && !r.date) k = 'goal';
    if (!k && r.jq && !r.fin) k = 'task';
    if (!k && jusq) { k = 'event'; r.end = r.date; r.date = t }
    if (!k && r.rep === 'j1' && !r.time) k = 'habit';
    if (!k && anniv && !r.lim) k = 'anniv';
    if (!k && perso) k = perso[0];
    if (!k && connu.ty && !dem) k = connu.ty;
    if (!k) k = dem || r.lim ? (r.fin ? 'event' : 'task') : r.time ? ((verb || TAC.test(mots)) && !r.fin ? 'task' : 'event') : r.jour || r.end ? 'event' : verb ? 'task' : !TAC.test(mots) && RDV.test(mots) ? 'event' : VR.test(mots) && r.date ? 'event' : 'task';
    if (!sur && k === 'task' && !r.date && !r.time && !r.rep && !verb && (txt.length > 110 || /\n/.test(txt.trim()))) k = 'note';
    r.kind = k; if (r.lim && r.time) r.jq = true; if (!r.time || r.fin || k === 'event' || k === 'anniv') delete r.jq;
    if (k === 'note') { r.title = r.note = maj1(txt.trim()); r.hit = true; delete r.date; delete r.time; delete r.fin; return finit(r, o, all) }
    if (k === 'habit') { r.n = r.n || (r.rep === 'j1' ? 7 : r.rep === 'week' ? 1 : r.rep === 'j2' ? 4 : 3); r.title = propre(reste, true); r.hit = true; delete r.rep; delete r.date; return finit(r, o, all) }
    if (k === 'goal') { r.max = q ? Math.max(1, +q[1]) : 1; r.unit = q && q[1] > 1 ? q[2].slice(0, 20) : ''; r.gd = r.date || (an ? an + '-12-31' : ''); r.title = propre(reste, true); r.hit = true; delete r.date; return finit(r, o, all) }
    if (an) reste = txt.length ? ouvre(cut.filter(([a, z]) => !/ann|year|20\d\d/.test(flat(txt.slice(a, z)))), txt).split(/\s:\s/)[0] : reste; // "Voyage en 2027" : l'année reste dans le titre
    // un lieu : "@Pau", ou "à Bordeaux" à la fin d'un rdv
    const ev = k === 'event' || k !== 'task' && k !== 'anniv' && (o.types.find(x => x[0] === k) || [])[2] === 'event';
    reste = reste.replace(/(^|\s)@([^\s@,]+(?:\s[A-ZÀ-Ý][^\s@,]*)*)/, (m, a, x) => { if (/\./.test(x)) return m; r.lieu = x; return a });
    if (ev && !r.lieu && !/\b(appel|message|mail|call|diner a|invitation|cadeau|merci)\b/.test(mots)) reste = reste.replace(/\s(?:à|a|in|at)\s+([A-ZÀ-Ý][^\s,]*(?:[\s-][A-ZÀ-Ý][^\s,]*)*)\s*$/, (m, x) => { if (/^[A-ZÀ-Ý]{1,2}$/.test(x)) return m; r.lieu = x; return '' });
    if (r.we && k === 'event' && !r.time) r.end = r.we; delete r.we;
    if (k === 'anniv') { r.rep = r.rep || 'year'; if (r.date && r.date < t) r.date = dat(r.date.slice(8), r.date.slice(5, 7)) }
    if (r.sans && !r.date) r.date = '';
    r.title = propre(reste, true) || propre(txt, true); r.hit = cut.length > 0 || k !== 'task' || !!r.note; if (connu.cat && !r.cat) { r.cat = connu.cat; r.hit = true }
    return finit(r, o, all) }

  const maj1 = s => s && !/^https?:/i.test(s) ? s[0].toUpperCase() + s.slice(1) : s;
  // le texte sans ce qui a été compris
  function ouvre(cut, txt) { let s = txt; for (const [a, z] of [...cut].sort((x, y) => y[0] - x[0])) s = s.slice(0, a) + ' ' + s.slice(z); return s }
  function propre(s, maj) { s = s.replace(/\s+/g, ' ').replace(/\(\s*\)/g, '').replace(/\s+([,.])/g, '$1').replace(/^[\s,;.:-]+|[\s,;:-]+$/g, ''); const c = s.replace(/\s+(?:à|le|la|les|de|du|des|pour|avant|vers|dès|at|on|by|for|from|the)$/i, ''); if (c.length > 1) s = c; s = s.replace(/^[\s,;.:-]+|[\s,;:-]+$/g, ''); return maj && s ? s[0].toUpperCase() + s.slice(1) : s }
  function finit(r, o, all) { const C = o.cats || {};
    if (!r.cat) { // le nom d'un domaine d'abord, puis les mots de ceux de départ
      for (const c in C) { const w = flat(C[c].n).split(/[^a-z0-9]+/).filter(x => x.length > 3 && !['apres', 'after', 'projets', 'perso', 'personal'].includes(x)); if (w.some(x => new RegExp('\\b' + x + '\\b').test(all))) { r.cat = c; break } }
      if (!r.cat) for (const c in DOM) if (C[c] && DOM[c].test(all)) { r.cat = c; break } }
    r.title = r.title.split('\n')[0]; if (r.title.length > 160) r.title = r.title.slice(0, 159).replace(/\s+\S*$/, '') + '…';
    for (const k of ['lim', 'jus', 'sans', 'tag']) delete r[k]; r.cat = r.cat || ''; return r }

  globalThis.PHRASES = { lis, flat, verbe };
})();
