"""Refait les images du README avec des données d'exemple. Demande Python, Playwright, Pillow et ffmpeg : python outils/captures.py"""
import datetime as D, functools, http.server, json, pathlib, random, sys, threading, time
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; T = pathlib.Path('/tmp/planner-captures'); T.mkdir(exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=R / 'app')); threading.Thread(target=srv.serve_forever, daemon=True).start(); U = 'http://localhost:%d/' % srv.server_port
def donnees(jour, n, en=False):
    j = D.date.fromisoformat(jour); d = lambda k: (j + D.timedelta(k)).isoformat(); X = lambda fr, e: e if en else fr; r = random.Random(4)
    it = lambda t, k, c, h='', f='', ev=False, l='', done=False: dict(title=t, date=d(k), time=h, fin=f, end='', kind='event' if ev else 'task', cat=c, rep='', until='', note='', lieu=l, al='', done={'x': d(k)} if done else {})
    o = {'items/a': it(X('Dentiste', 'Dentist'), 0, 'perso', '17:30', '18:00', True, 'Pau'), 'items/b': it(X('Point avec l\'équipe', 'Team check-in'), 0, 'taf', '09:30', '10:15', True), 'items/c': it(X('Rendre le dossier de réseau', 'Hand in the network report'), 0, 'cesi', done=True), 'items/d': it(X('Appeler la banque', 'Call the bank'), 0, 'perso', done=True), 'items/e': it(X('Billets de train pour Bordeaux', 'Train tickets to Bordeaux'), 0, 'perso'),
         'items/f': it(X('Muscu, jambes', 'Gym, legs'), 1, 'muscu', '18:30', '20:00', True), 'items/g': it(X('Cours de sécurité', 'Security class'), 2, 'cesi', '09:00', '12:00', True), 'items/h': it(X('Resto avec Maman', 'Dinner with Mum'), 3, 'perso', '20:00', '22:00', True), 'items/i': it(X('Avancer sur l\'appli', 'Work on the app'), 2, 'proj', '14:00', '16:30', True), 'items/k': it(X('Maintenance serveur', 'Server maintenance'), -1, 'taf', '14:00', '15:30', True), 'items/l': it(X('Muscu, dos', 'Gym, back'), -1, 'muscu', '18:30', '20:00', True),
         'habits/h1': dict(title='Muscu' if not en else 'Gym', cat='muscu', n=4, o=1), 'habits/h2': dict(title=X('Réviser', 'Study'), cat='cesi', n=3, o=2), 'habits/h3': dict(title=X('Lire', 'Read'), cat='perso', n=4, o=3),
         'goals/g1': dict(title=X('Séances de muscu', 'Gym sessions'), cat='muscu', max=200, val=n // 2, unit=X('séances', 'sessions'), date=''), 'goals/g2': dict(title=X('Livres lus', 'Books read'), cat='perso', max=12, val=4, unit=X('livres', 'books'), date=''),
         'carnet/n1': dict(body=X('Week-end à Bordeaux\n[x] réserver le train\n[ ] choisir le resto\n[ ] billets du musée\n\n**Budget** : 180 euros', 'Weekend in Bordeaux\n[x] book the train\n[ ] pick a restaurant\n[ ] museum tickets\n\n**Budget**: 180 euros'), at=d(-2), up=2, cat='perso'), 'carnet/n2': dict(body=X('Idées pour l\'appli\n- mode sombre plus doux\n- raccourcis clavier', 'App ideas\n- softer dark mode\n- keyboard shortcuts'), at=d(-5), up=1, cat='proj'), f'notes/g-{jour}': dict(text=X('Le café au soleil avant d\'attaquer.', 'Coffee in the sun before starting.')), 'prefs/prenom': dict(n='Guillaume'), 'prefs/langue': dict(l='en' if en else 'fr')}
    y0 = D.date(j.year, 1, 1); l = [(y0 + D.timedelta(i)).isoformat() for i in range((j - y0).days + 1)]; r.shuffle(l)
    for x in l[:n]: o['log/' + x] = {'h' + str(r.randint(1, 3)): True, 'h' + str(r.randint(1, 3)): True}
    return json.dumps({'app': 'planner-2027', 'v': 1, 'le': jour + 'T06:00:00Z', 'docs': o})
def page(b, w, h, quand, n, ciel=1, en=False, e=2, t=14):
    c = b.new_context(viewport=dict(width=w, height=h), device_scale_factor=e, timezone_id='Europe/Paris', locale='en-GB' if en else 'fr-FR'); j = quand[:10]
    def met(r):
        J = [(D.date.fromisoformat(j) + D.timedelta(i)).isoformat() for i in range(8)]; hs = [x + 'T%02d:00' % k for x in J for k in range(24)]
        r.fulfill(headers={'access-control-allow-origin': '*'}, json={'results': [{'latitude': 43.3, 'longitude': -.37, 'name': 'Pau'}]} if 'geocoding' in r.request.url else {'current': {'temperature_2m': t, 'weather_code': ciel, 'apparent_temperature': t - 1, 'relative_humidity_2m': 60, 'wind_speed_10m': 9}, 'hourly': {'time': hs, 'weather_code': [ciel] * 192, 'temperature_2m': [t] * 192, 'precipitation_probability': [5] * 192}, 'daily': {'time': J, 'weather_code': [ciel] * 8, 'temperature_2m_max': [t + 3] * 8, 'temperature_2m_min': [t - 6] * 8, 'wind_speed_10m_max': [12] * 8, 'precipitation_probability_max': [5] * 8}})
    c.route('**/*open-meteo.com/**', met); g = c.new_page(); g.on('pageerror', lambda x: print('ERREUR', x)); g.clock.install(time=quand); g.goto(U); f = T / 'd.json'; f.write_text(donnees(j, n, en))
    with g.expect_file_chooser() as x: g.click('#bF')
    x.value.set_files(str(f)); g.wait_for_selector('#porte', state='detached')
    for _ in range(12): g.clock.run_for(400); g.wait_for_timeout(120)
    return g
va = lambda g, v: (g.evaluate("v=>[...document.querySelectorAll('[data-v='+v+']')].find(e=>e.offsetParent).click()", v), g.clock.run_for(700), g.wait_for_timeout(500))
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch()
        for en in (False, True):
            s = '-en' if en else ''; g = page(b, 1360, 850, '2027-05-12T20:58:00+02:00', 118, en=en); g.screenshot(path=T / f'pc{s}.png')
            if not en:
                for v in ('semaine', 'notes', 'annee'): va(g, v); g.screenshot(path=T / f'{v}.png')
            g.close(); g = page(b, 390, 844, '2027-05-12T23:10:00+02:00', 118, en=en); g.screenshot(path=T / f'tel{s}.png'); g.close(); print('fait', en)
        for i, (q, n, c, t) in enumerate((('2027-01-14T09:40:00+01:00', 11, 73, 1), ('2027-04-10T12:20:00+02:00', 78, 1, 17), ('2027-07-20T21:15:00+02:00', 160, 0, 26), ('2027-12-20T18:40:00+01:00', 310, 1, 5))):
            g = page(b, 1360, 850, q, n, c, t=t, e=1); g.evaluate("for(const e of document.querySelectorAll('header,#sum'))e.style.visibility='hidden'"); g.locator('#cv').screenshot(path=T / f'arbre{i}.png'); g.close()
        b.close()
