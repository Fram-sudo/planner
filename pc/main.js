// La fenêtre du planner. L'interface est la même que la web app, servie depuis le logiciel : aucun site n'est chargé.
const { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, session, shell } = require('electron');
const path = require('node:path'), fs = require('node:fs'), os = require('node:os'), { pathToFileURL } = require('node:url'), dossier = require('./dossier'), maj = require('./maj');
const APPLI = app.isPackaged ? path.join(process.resourcesPath, 'appli') : path.join(__dirname, '../app'), ORIGINE = 'app://planner', ESSAI = process.argv.includes('--essai');
if (ESSAI) app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'planner-'))); // la vérification des versions sur GitHub
const REGLAGES = path.join(app.getPath('userData'), 'fenetre.json');
let R = {}; try { R = JSON.parse(fs.readFileSync(REGLAGES, 'utf8')); } catch {} const garde = () => { try { fs.writeFileSync(REGLAGES, JSON.stringify(R)); } catch (e) { console.warn(e); } };
let fen = null, arrete = () => {};

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
if (!app.requestSingleInstanceLock()) app.quit(); else {
  app.on('second-instance', () => { if (fen) { if (fen.isMinimized()) fen.restore(); fen.show(); fen.focus(); } });
  app.whenReady().then(ouvre); app.on('window-all-closed', () => app.quit());
}

const surveille = () => { arrete(); let t = 0; arrete = R.dossier ? dossier.surveiller(R.dossier, () => { clearTimeout(t); t = setTimeout(() => fen && !fen.isDestroyed() && fen.webContents.send('dossier:change'), 400); }) : () => {}; };
const main = (c, f) => ipcMain.handle(c, (e, ...a) => { if (!e.senderFrame || !e.senderFrame.url.startsWith(ORIGINE + '/')) throw new Error('refusé'); return f(...a); });
main('dossier:choisir', async () => { const r = await dialog.showOpenDialog(fen, { properties: ['openDirectory', 'createDirectory'], defaultPath: R.dossier || app.getPath('home') }); if (r.canceled || !r.filePaths[0]) return null; R.dossier = r.filePaths[0]; garde(); surveille(); return R.dossier; });
main('dossier:lister', () => R.dossier ? dossier.lister(R.dossier) : null);
main('dossier:lire', n => dossier.lire(R.dossier, n));
main('dossier:ecrire', (n, u) => dossier.ecrire(R.dossier, n, u));
main('dossier:oublier', () => { delete R.dossier; garde(); surveille(); });

let enMaj = false; // une seule mise à jour à la fois. Ce qui se passe est noté dans mise-a-jour.log
const COFFRE = path.join(app.getPath('userData'), 'mise-a-jour'), note = t => { try { const f = path.join(app.getPath('userData'), 'mise-a-jour.log'); if (fs.existsSync(f) && fs.statSync(f).size > 60000) fs.rmSync(f); fs.appendFileSync(f, new Date().toISOString() + ' ' + app.getVersion() + ' ' + t + '\n'); } catch {} };
const RESEAU = { fetch: (u, o) => net.fetch(u, o), neuve: () => { note('connexion neuve'); session.defaultSession.closeAllConnections().catch(() => {}); } }, dit = e => ({ code: e.code || 'erreur', detail: String(e.message || '').slice(0, 300) });
main('maj:cherche', async () => { try { const r = await maj.cherche(RESEAU); note('vérifie : ' + r.tag_name); return r; } catch (e) { note('vérifie : ' + e.message); return dit(e); } });
main('maj:installe', async () => {
  if (enMaj) return { code: 'encours' }; enMaj = true; let der = '';
  try { await maj.installe({ ...RESEAU, version: app.getVersion(), coffre: COFFRE, suis: (e, v) => { if (e !== der) note(der = e); if (fen && !fen.isDestroyed()) fen.webContents.send('maj', e, v); }, relance: c => { note('redémarre'); if (process.platform === 'linux') maj.rouvre(c || process.execPath); else app.relaunch(c ? { execPath: c, args: [] } : {}); app.exit(0); }, quitte: () => app.quit() }); return null; }
  catch (e) { console.error('mise à jour', e); note(e.code + ' ' + e.message); return dit(e); } finally { enMaj = false; }
});

function ouvre() {
  protocol.handle('app', q => {
    const u = new URL(q.url), f = path.normalize(path.join(APPLI, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)));
    return u.host === 'planner' && f.startsWith(APPLI + path.sep) ? net.fetch(pathToFileURL(f).toString()) : new Response('', { status: 404 });
  });
  session.defaultSession.setPermissionRequestHandler((_, p, ok) => ok(p === 'persistent-storage' || p === 'clipboard-sanitized-write'));
  Menu.setApplicationMenu(process.platform === 'darwin' ? undefined : null);
  fen = new BrowserWindow({ width: 1320, height: 860, ...R.taille, minWidth: 380, minHeight: 560, title: 'Planner', backgroundColor: '#0b080a', show: false, icon: app.isPackaged ? path.join(process.resourcesPath, 'icone.png') : path.join(__dirname, 'icones/icone.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: true, additionalArguments: ['--appareil=' + encodeURIComponent(os.hostname())] } });
  if (R.grand) fen.maximize(); fen.once('ready-to-show', () => fen.show());
  fen.on('close', () => { R.grand = fen.isMaximized(); R.taille = fen.getNormalBounds(); garde(); });
  // les liens s'ouvrent dans le navigateur, jamais dans la fenêtre
  const dehors = u => { if (/^https?:\/\//.test(u)) shell.openExternal(u); };
  fen.webContents.setWindowOpenHandler(({ url }) => { dehors(url); return { action: 'deny' }; });
  fen.webContents.on('will-navigate', (e, u) => { if (!u.startsWith(ORIGINE + '/')) { e.preventDefault(); dehors(u); } });
  fen.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && (k.key === 'F11' || k.key === 'F5')) { if (k.key === 'F11') fen.setFullScreen(!fen.isFullScreen()); else fen.webContents.reload(); e.preventDefault(); } });
  if (R.version !== app.getVersion()) { fs.rmSync(COFFRE, { recursive: true, force: true }); R.version = app.getVersion(); garde(); } // le fichier de la mise à jour précédente
  surveille(); fen.loadURL(ORIGINE + '/');
  if (ESSAI) essai();
}

// node . --essai : ouvre le planner pour de vrai, ajoute une tâche, recharge, vérifie qu'elle est là, prend une photo
async function essai() {
  const fin = (c, t) => { console.log(t); app.exit(c); }, js = c => fen.webContents.executeJavaScript(c), dors = ms => new Promise(r => setTimeout(r, ms)); setTimeout(() => fin(1, 'ESSAI RATÉ : trop long'), process.env.ESSAI_MAJ ? 240000 : 90000);
  try {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'planner-dossier-')); R.dossier = d; surveille();
    const attends = async c => { for (let i = 0; i < 120; i++) { if (await js(c).catch(() => false)) return; await dors(250); } throw new Error('attendu : ' + c); };
    await attends("!!document.querySelector('#bC')"); await js("document.querySelector('#bC').click()"); await attends("!!document.querySelector('#q')&&document.querySelector('#info').hidden");
    await js("(()=>{const q=document.querySelector('#q');q.value='Essai du logiciel';q.form.requestSubmit()})()"); await dors(1500);
    await js("PC.dossier.ecrire('planner-essai.json',new TextEncoder().encode('{}'))"); if ((await js('PC.dossier.lister()')).length !== 1) throw new Error('dossier');
    await js("PC.dossier.ecrire('../dehors.json',new Uint8Array(1)).then(()=>{throw 1},()=>1)");
    fen.webContents.reload(); await dors(500); await attends("document.querySelector('#m')?.innerText.includes('Essai du logiciel')"); await dors(3000);
    // la vérification et un vrai téléchargement, avec le réseau d'Electron
    if (process.env.ESSAI_MAJ) { const r = await js('PC.maj.cherche()'); if (!r.tag_name) throw new Error('vérification : ' + JSON.stringify(r)); const d2 = fs.mkdtempSync(path.join(os.tmpdir(), 'planner-tele-')), t0 = Date.now(), f = await maj.telecharge({ ...RESEAU, version: '0.0.1', genre: maj.genre(), dossier: d2, suis() {} }); console.log('TELECHARGEMENT OK', r.tag_name, fs.statSync(f).size, (Date.now() - t0) + ' ms'); fs.rmSync(d2, { recursive: true }); }
    fs.writeFileSync(process.env.PHOTO || 'essai.png', (await fen.webContents.capturePage()).toPNG()); fin(0, 'ESSAI OK');
  } catch (e) { fin(1, 'ESSAI RATÉ : ' + (e && e.message || e)); }
}
