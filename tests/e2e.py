"""Deux appareils, un faux MEGA, des coupures de réseau. Demande Python et Playwright.
   python tests/e2e.py          (les captures vont dans /tmp/planner-e2e)"""
import json, os, pathlib, subprocess, sys, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; S = pathlib.Path('/tmp/planner-e2e'); S.mkdir(exist_ok=True)
site = tempfile.mkdtemp(); os.symlink(R / 'app', site + '/planner')  # comme sur GitHub Pages : dans un sous-dossier
P = [subprocess.Popen([sys.executable, '-m', 'http.server', '8177', '-d', site], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL),
     subprocess.Popen(['node', str(R / 'tests/faux-mega.mjs')], env={**os.environ, 'PORT': '8041', 'CODE2': '1', 'DEFI': '1'}, stdout=subprocess.DEVNULL)]
U, FM = 'http://localhost:8177/planner/', 'http://127.0.0.1:8041'; rates = []
def ok(nom, vrai, plus=''):
    print('ok ' if vrai else 'RATÉ', nom, plus)
    if not vrai: rates.append(nom)
def faux(r):  # les vraies adresses de MEGA, donc la vraie politique de sécurité de la page
    q = r.request; u = FM + '/' + q.url.split('/', 3)[3]
    try:
        with urllib.request.urlopen(urllib.request.Request(u, data=q.post_data_buffer if q.method == 'POST' else None, method=q.method, headers={k: v for k, v in q.headers.items() if k in ('content-type', 'x-hashcash')})) as x: r.fulfill(status=x.status, headers=dict(x.headers), body=x.read())
    except urllib.error.HTTPError as x: r.fulfill(status=x.code, headers=dict(x.headers), body=x.read())
PAU = [{'name': 'Paulista', 'country': 'Brésil', 'country_code': 'BR', 'admin1': 'Pernambouc', 'latitude': -7.94083, 'longitude': -34.87306, 'timezone': 'America/Recife', 'population': 342167, 'feature_code': 'PPL'},
       {'name': 'Pau', 'country': 'France', 'country_code': 'FR', 'admin1': 'Nouvelle-Aquitaine', 'latitude': 43.31117, 'longitude': -0.35583, 'timezone': 'Europe/Paris', 'population': 82697, 'feature_code': 'PPLA2'},
       {'name': 'Pau', 'country': 'Espagne', 'country_code': 'ES', 'admin1': 'Catalogne', 'latitude': 42.31607, 'longitude': 3.11621, 'timezone': 'Europe/Madrid', 'population': 446, 'feature_code': 'PPLA3'},
       {'name': 'Pau', 'country': 'Philippines', 'country_code': 'PH', 'admin1': 'Luçon centrale', 'latitude': 15.0279, 'longitude': 120.7243, 'timezone': 'Asia/Manila', 'population': 2428, 'feature_code': 'PPL'}]  # la vraie réponse, Brésil en premier
def meteo(r):
    if 'geocoding' in r.request.url: return r.fulfill(json={'results': PAU}, headers={'access-control-allow-origin': '*'})
    h = [time.strftime('%Y-%m-%dT%H:00', time.localtime(time.time() // 86400 * 86400 + i * 3600)) for i in range(72)]; j = [h[0][:10], h[25][:10]]
    r.fulfill(json={'current': {'temperature_2m': 6.6, 'weather_code': 1, 'apparent_temperature': 3.8, 'relative_humidity_2m': 86, 'wind_speed_10m': 12.4}, 'hourly': {'time': h, 'weather_code': [1] * 72, 'temperature_2m': [4] * 72, 'precipitation_probability': [0] * 72}, 'daily': {'time': j, 'weather_code': [1, 2], 'temperature_2m_max': [11, 12], 'temperature_2m_min': [4, 5], 'wind_speed_10m_max': [20, 10], 'precipitation_probability_max': [65, 20]}}, headers={'access-control-allow-origin': '*'})
stat = lambda: json.load(urllib.request.urlopen(FM + '/stat'))
va = lambda g, v: (g.evaluate("v=>[...document.querySelectorAll('[data-v='+v+']')].find(e=>e.offsetParent).click()", v), g.wait_for_timeout(200))
def calme(g, n=60):
    for _ in range(n):
        if g.evaluate("(()=>{const e=APPLI.etat();return e.e==='ajour'&&!e.n})()"): return
        g.wait_for_timeout(250)
    print('   pas calme', g.evaluate('JSON.stringify(APPLI.etat())'))
def libre(g):  # la fenêtre MEGA a fini de travailler
    g.wait_for_timeout(200)
    for _ in range(300):
        if not g.locator('#porte.occupe').count(): return
        g.wait_for_timeout(200)
def synchro(*l):
    for _ in range(2):
        for g in l: g.evaluate('APPLI.sync()'); calme(g)
def note(g, a, b):
    va(g, 'notes')
    if g.locator('.nl button:has-text("Voyage")').count(): g.click('.nl button:has-text("Voyage")')
    g.click('[data-x=write] >> nth=0'); g.fill('#ed', g.input_value('#ed').replace(a, b)); g.wait_for_timeout(1000); g.click('[data-x=read]')
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def app(w, h, **k):
            c = b.new_context(viewport=dict(width=w, height=h), timezone_id='Europe/Paris', locale='fr-FR', accept_downloads=True, **k); c.route('**/*open-meteo.com/**', meteo); c.route('**/*.mega.co.nz/**', faux); g = c.new_page()
            g.on('pageerror', lambda e: rates.append(str(e)) or print('ERREUR', e)); g.on('console', lambda m: m.type == 'error' and not any(x in m.text for x in ('ERR_INTERNET', '402', '404')) and (rates.append(m.text) or print('CONSOLE', m.text[:300]))); return c, g
        def relie(g):
            g.fill('#mE', 'essai@planner.test'); g.fill('#mP', 'faux'); g.click('#porte .go'); libre(g); mauvais = g.inner_text('.er')
            g.fill('#mP', 'motdepasse'); g.click('#porte .go'); g.wait_for_selector('#mL:not([hidden])', timeout=60000); libre(g); g.screenshot(path=S / 'mega.png'); g.fill('#mC', '123456'); g.click('#porte .go'); g.wait_for_selector('#porte', state='detached', timeout=60000); return mauvais
        # le PC commence seul, sans compte
        time.sleep(1); pc, d = app(1440, 860); d.goto(U); d.wait_for_selector('#porte'); d.wait_for_timeout(500); d.screenshot(path=S / 'bienvenue.png'); d.click('#bC'); d.wait_for_selector('#info', state='hidden')
        def oui(g):
            for _ in range(2): g.wait_for_timeout(420); g.click('#xo')
        page = lambda g, n: (g.click('#rm [data-n=%s]' % n), g.wait_for_timeout(200))
        for q in ('Dentiste mardi 14h30', 'Courses', 'Réviser demain 18h'): d.fill('#q', q); d.press('#q', 'Enter')
        d.wait_for_timeout(1500); ok('seul sur le PC', 'Sur cet appareil' in d.inner_text('#syn') and stat()['demandes'] == 0); ok('météo', '7' in d.inner_text('#amb'), d.inner_text('#amb'))
        ch = lambda q, z: d.evaluate("([l,q,z])=>{const v=APPLI.choisisVille(l,q,z);return v&&v.country}", [PAU, q, z]); ok('la bonne ville', [ch('Pau', 'Europe/Paris'), ch('pau, espagne', 'Europe/Paris'), ch('Paulista', 'Europe/Paris'), ch('Pau, Japon', 'Europe/Paris')] == ['France', 'Espagne', 'Brésil', None])
        d.click('#reg2'); d.wait_for_timeout(300); d.screenshot(path=S / 'reglages-seul.png'); ok('pays affiché', 'Pau, France' in d.inner_text('#rm')); page(d, 'sync'); d.click('[data-x=lien][data-n=mega]'); d.wait_for_selector('#mE'); ok('mauvais mot de passe refusé', "n'est pas bon" in relie(d)); d.wait_for_timeout(500); d.click('#dA [data-x=close]'); calme(d); ok('PC relié', d.inner_text('#syn') == 'À jour', d.inner_text('#syn'))
        ok('mot de passe pas gardé', 'motdepasse' not in d.evaluate("new Promise(r=>{const q=indexedDB.open('planner-appli');q.onsuccess=()=>{const g=q.result.transaction('divers').objectStore('divers').getAll();g.onsuccess=()=>r(JSON.stringify(g.result))}})"))
        # le téléphone arrive avec MEGA dès le premier écran
        mo, m = app(390, 844, has_touch=True); m.goto(U); m.wait_for_selector('#porte'); m.wait_for_timeout(300); m.screenshot(path=S / 'bienvenue-tel.png'); m.click('#bM'); relie(m); m.wait_for_selector('#info', state='hidden'); m.wait_for_timeout(300); ok('tel voit Courses', m.locator('.it:has-text("Courses")').count() == 1)
        m.evaluate('navigator.serviceWorker.ready.then(()=>1)'); m.wait_for_timeout(1000)
        # au repos : aucun envoi en trop
        synchro(d, m); a = stat(); synchro(d, m); z = stat(); ok('au repos, rien ne part', a['ecritures'] == z['ecritures'] and a['lectures'] == z['lectures'], str(z)); ok('un seul fichier pour les deux', z['noeuds'] == 2, str(z['noeuds']))
        # ce que laissaient les versions d'avant : un fichier par appareil, avec des doublons (1), et sans l'empreinte que MEGAsync exige
        nuage = lambda g, f: g.evaluate("""async f => { const n = await new Promise(r => { const q = indexedDB.open('planner-appli'); q.onsuccess = () => { const g = q.result.transaction('divers').objectStore('divers').get('nuage'); g.onsuccess = () => r(g.result); } });
          const s = mega.Storage.fromJSON({ ...n.session, options: { keepalive: false } }); await s.reload(true); const l = Object.values(s.files).filter(x => !x.directory); if (f) { await new Promise(r => setTimeout(r, 1200)); for (const x of [...l]) { const u = await x.downloadBuffer({}), v = 'planner-2g05vsnfzf'; for (const k of ['.json.gz', '.json(1).gz', '-my67ehmi.json.gz', '-my67ei5y.json.gz']) await x.parent.upload({ name: v + k, size: u.length }, k.includes('ei5y') ? new Uint8Array(u.length) : u.slice()).complete; await x.parent.upload({ name: 'planner-2026-12-27.json', size: u.length }, u.slice()).complete; } return; } return Promise.all(l.map(async x => { const u = new Uint8Array(await x.downloadBuffer({})); return [x.name, x.attributes.c || '', self.NUAGES.empreinte ? NUAGES.empreinte(u).slice(0, 21) : '?']; })); }""", f)
        vu = nuage; nuage = lambda g, f: (urllib.request.urlopen(FM + '/photo'), vu(g, f))[1]
        etat = lambda g: g.evaluate('APPLI.etat().e'); noms = lambda: sorted(x[0] for x in nuage(d, False))
        nuage(d, True); synchro(d, m); ok('un seul fichier, et la sauvegarde faite à la main reste', noms() == ['planner-2026-12-27.json', 'planner.json.gz'], str(noms())); a = stat(); synchro(d, m); ok('et rien ne repart en boucle', stat()['ecritures'] == a['ecritures'] and stat()['noeuds'] == 3, str(stat()))
        for k in range(3):
            for g, q in ((d, 'Deux A%d' % k), (m, 'Deux B%d' % k)): g.fill('#q', q); g.press('#q', 'Enter')
            for g in (d, m): g.evaluate('void APPLI.sync()')
            d.wait_for_timeout(700)
        d.wait_for_timeout(1500); synchro(d, m); synchro(d, m); ok('les deux écrivent en même temps : rien de perdu', all(g.locator('.it:has-text("Deux %s%d")' % (c, k)).count() == 1 for g in (d, m) for c in 'AB' for k in range(3)) and noms() == ['planner-2026-12-27.json', 'planner.json.gz'], str(noms()))
        ok('le fichier a son empreinte', all(c and c.startswith(e) for n, c, e in nuage(d, False) if n == 'planner.json.gz'), str(nuage(d, False)))
        d.fill('#q', 'Pain'); d.press('#q', 'Enter'); d.wait_for_timeout(300); d.evaluate('APPLI.sync()'); calme(d); urllib.request.urlopen(FM + '/perdu'); m.evaluate('APPLI.sync()'); m.wait_for_timeout(2500); a = stat()['ecritures']
        for _ in range(3): m.evaluate('APPLI.sync()'); m.wait_for_timeout(1200)
        ok('un fichier introuvable ne demande pas de se reconnecter', etat(m) == 'ajour', etat(m) + ' ' + str(m.evaluate('APPLI.etat().pb'))); ok("et l'appareil ne renvoie pas le sien en boucle", stat()['ecritures'] == a, '%s puis %s' % (a, stat()['ecritures']))
        d.fill('#q', 'Lait'); d.press('#q', 'Enter'); d.wait_for_timeout(300); synchro(d, m); m.wait_for_timeout(300); ok('puis tout se retrouve', m.locator('.it:has-text("Pain")').count() == 1 and m.locator('.it:has-text("Lait")').count() == 1)
        # le tel perd le réseau, redémarre, travaille ; pendant ce temps le PC touche aux mêmes choses
        mo.set_offline(True); m.reload(); m.wait_for_timeout(1500); ok('tel relancé hors ligne', m.locator('.it:has-text("Courses")').count() == 1 and m.evaluate("document.fonts.check('500 16px Rubik')"))
        m.click('.it:has-text("Courses") .ck'); m.fill('#q', 'Kiné jeudi 9h'); m.press('#q', 'Enter'); va(m, 'notes'); m.click('[data-x=newn]'); m.type('#ed', 'Voyage\nJapon\nBudget'); m.wait_for_timeout(1100); m.reload(); m.wait_for_timeout(1200); m.click('#reg'); m.wait_for_timeout(200); page(m, 'sync'); ok('changements en attente', 'en attente' in m.inner_text('#se'), m.inner_text('#se')); m.click('#dA [data-x=close]')
        d.click('.it:has-text("Courses") .t'); d.fill('#iL', 'Leclerc'); d.click('#fI .go'); d.wait_for_timeout(300); calme(d); mo.set_offline(False); m.wait_for_timeout(1000); calme(m); synchro(d, m); va(m, 'jour')
        for nom, g in (('PC', d), ('tel', m)): r = g.locator('.it:has-text("Courses")'); ok(nom + ' : coché et lieu gardé', r.locator('.ck').get_attribute('aria-pressed') == 'true' and 'Leclerc' in r.inner_text())
        # la même note modifiée des deux côtés, hors ligne tous les deux
        pc.set_offline(True); mo.set_offline(True); note(d, 'Japon', 'Japon en avril'); note(m, 'Budget', 'Budget 2000'); pc.set_offline(False); mo.set_offline(False); d.wait_for_timeout(800); m.wait_for_timeout(800); synchro(d, m); d.wait_for_timeout(400); m.wait_for_timeout(400)
        ok('note fusionnée partout', d.inner_text('.rd') == m.inner_text('.rd') and 'avril' in d.inner_text('.rd') and '2000' in d.inner_text('.rd'), repr(d.inner_text('.rd')))
        # glisser le doigt sur la semaine
        va(m, 'jour'); s = m.context.new_cdp_session(m); b0 = m.locator('.strip').bounding_box(); avant = m.inner_text('.strip'); X, Y = b0['x'], b0['y'] + b0['height'] / 2
        def glisse(a, z):
            s.send('Input.dispatchTouchEvent', dict(type='touchStart', touchPoints=[dict(x=X + a, y=Y)]))
            for i in range(1, 7): s.send('Input.dispatchTouchEvent', dict(type='touchMove', touchPoints=[dict(x=X + a + (z - a) * i / 6, y=Y)]))
            s.send('Input.dispatchTouchEvent', dict(type='touchEnd', touchPoints=[])); m.wait_for_timeout(300)
        glisse(300, 80); apres = m.inner_text('.strip'); glisse(80, 300); ok('glisser change de semaine', avant != apres and m.inner_text('.strip') == avant); m.locator('.strip button:not(.ar) >> nth=2').tap(); m.wait_for_timeout(200); ok('toucher un jour', m.locator('.strip button:not(.ar) >> nth=2').get_attribute('aria-current') == 'date'); va(m, 'jour')
        # suppression, deuxième onglet
        va(d, 'jour'); d.click('.it:has-text("Courses") .t'); d.click('#iDel'); oui(d); d.wait_for_timeout(300); synchro(d, m); va(m, 'jour'); ok('supprimé partout', m.locator('.it:has-text("Courses")').count() == 0)
        d2 = pc.new_page(); d2.goto(U); d2.wait_for_selector('#info', state='hidden'); d2.fill('#q', 'Depuis onglet 2'); d2.press('#q', 'Enter'); [d2.wait_for_timeout(200) for _ in range(40) if d.locator('.it:has-text("onglet 2")').count() == 0]; ok('deux onglets', d.locator('.it:has-text("onglet 2")').count() == 1); d2.close(); d.bring_to_front(); calme(d)
        # fichier : exporter du PC, l'ouvrir sur un troisième appareil sans compte, y travailler, le ramener
        d.click('#reg2'); d.wait_for_timeout(300); d.screenshot(path=S / 'reglages.png')
        page(d, 'fichier')
        with d.expect_download() as x: d.click('[data-x=sauve]')
        x.value.save_as('/tmp/planner-a.json'); ok('export', x.value.suggested_filename.startswith('planner-') and json.load(open('/tmp/planner-a.json'))['f'] == 2, x.value.suggested_filename)
        co, t = app(800, 900); t.goto(U)
        with t.expect_file_chooser() as f: t.click('#bF')
        f.value.set_files('/tmp/planner-a.json'); t.wait_for_selector('#porte', state='detached'); t.wait_for_timeout(500); ok('ouvert ailleurs', t.locator('.it:has-text("onglet 2")').count() == 1)
        t.fill('#q', 'Ajouté sur le troisième'); t.press('#q', 'Enter'); t.click('.it:has-text("onglet 2") .ck'); t.wait_for_timeout(400); t.click('#reg:visible, #reg2:visible'); page(t, 'fichier')
        with t.expect_download() as x: t.click('[data-x=sauve]')
        x.value.save_as('/tmp/planner-b.json'); d.fill('#q', 'Ajouté entre temps'); d.press('#q', 'Enter'); d.wait_for_timeout(300)
        def importe(g, f, b):
            g.evaluate("document.querySelector('#reg2').offsetParent?document.querySelector('#reg2').click():document.querySelector('#reg').click()")
            page(g, 'fichier')
            with g.expect_file_chooser() as x: g.click('[data-x=charge]')
            x.value.set_files(f); g.wait_for_timeout(400); txt = g.inner_text('#rs') if g.locator('#rs').is_visible() else ''; g.screenshot(path=S / 'import.png')
            if b: g.click('[data-x=%s]' % b); oui(g) if b == 'reprend' else None; g.wait_for_selector('#dA', state='hidden')
            else: g.click('#dA [data-x=close]')
            g.wait_for_timeout(300); return txt
        txt = importe(d, '/tmp/planner-b.json', 'fusionne'); ok('fusion d\'un fichier', d.locator('.it:has-text("troisième")').count() == 1 and d.locator('.it:has-text("entre temps")').count() == 1 and d.locator('.it:has-text("onglet 2") .ck').get_attribute('aria-pressed') == 'true', txt.split('\n')[0])
        txt = importe(d, '/tmp/planner-b.json', None); ok('deux fois le même : rien', 'déjà ici' in txt); synchro(d, m); ok('arrivé sur le tel', m.locator('.it:has-text("troisième")').count() == 1)
        importe(d, '/tmp/planner-a.json', 'reprend'); d.wait_for_timeout(300); ok('revenir à un fichier', d.locator('.it:has-text("troisième")').count() == 0 and d.locator('.it:has-text("onglet 2") .ck').get_attribute('aria-pressed') == 'false'); d.click('#undo'); d.locator('.it:has-text("troisième")').first.wait_for(timeout=15000); ok('annuler', d.locator('.it:has-text("troisième")').count() == 1)
        # ancienne sauvegarde, celle de la première version
        json.dump({'app': 'planner-2027', 'v': 1, 'le': '2026-12-27T10:00:00Z', 'docs': {f'items/z{i}': dict(title=f'Tâche {i}', date='2027-02-%02d' % (i % 28 + 1), time='', kind='task', cat='perso', end='', fin='', rep='', until='', note='', lieu='', al='') for i in range(400)}}, open('/tmp/planner-v1.json', 'w'))
        importe(d, '/tmp/planner-v1.json', 'fusionne'); synchro(d, m); n = m.evaluate("new Promise(r=>{const q=indexedDB.open('planner-appli');q.onsuccess=()=>{const g=q.result.transaction('docs').objectStore('docs').count();g.onsuccess=()=>r(g.result)}})"); ok('400 tâches de l\'ancien format sur le tel', n > 400, str(n))
        # session expirée, puis arrêt
        urllib.request.urlopen(FM + '/expire'); d.evaluate('APPLI.sync()'); d.wait_for_function("APPLI.etat().e==='refus'", timeout=30000); d.wait_for_timeout(300); ok('session expirée signalée', 'reconnecter' in d.inner_text('#syn'), d.inner_text('#syn'))
        m.click('#reg'); m.wait_for_timeout(200); page(m, 'sync'); m.click('[data-x=delie]'); oui(m); m.wait_for_timeout(800); ok('synchro arrêtée, données gardées', 'Sur cet appareil' in m.inner_text('#se')); m.screenshot(path=S / 'reglages-tel.png')
        # vue Année : chaque mois s'ouvre, même si la page se redessine pendant le clic
        annee = lambda: (va(d, 'annee'), d.click('#next'), d.wait_for_timeout(350)); ouverts = 0
        for k in range(12):
            annee(); c = d.locator('.year .mini').nth(k); c.scroll_into_view_if_needed(); z = c.bounding_box(); d.mouse.move(z['x'] + z['width'] / 2, z['y'] + z['height'] / 2); d.mouse.down()
            if k % 2: d.evaluate("k=>APPLI.lot([['planner/2027/items/essai',{title:'E'+k,date:'2027-04-0'+(k%9+1),time:'',kind:'event',cat:'perso',end:'',fin:'',until:'',note:'',lieu:'',al:'',rep:''}]])", k); d.wait_for_timeout(120)
            d.mouse.up(); d.wait_for_timeout(200); ouverts += d.locator('.mon').count()
        ok('les douze mois s\'ouvrent', ouverts == 12, str(ouverts))
        # anglais
        m.evaluate("localStorage.setItem('planner27lang','en')"); en, e = app(390, 844); e.add_init_script("localStorage.setItem('planner27lang','en')"); e.goto(U); e.wait_for_selector('#porte'); ok('anglais', 'Start a planner' in e.inner_text('#porte')); e.click('#bC'); e.wait_for_selector('#q'); e.click('#reg'); e.wait_for_timeout(300); print(e.inner_text('#rm')[:400]); e.screenshot(path=S / 'en.png')
        b.close()
finally:
    for x in P: x.terminate()
print('\nTout est bon' if not rates else '\n%d souci(s) : %s' % (len(rates), rates)); sys.exit(bool(rates))
