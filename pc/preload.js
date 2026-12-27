const { contextBridge, ipcRenderer: r } = require('electron');
const nom = (process.argv.find(a => a.startsWith('--appareil=')) || '').slice(11);
contextBridge.exposeInMainWorld('PC', { nom: decodeURIComponent(nom), maj: { cherche: () => r.invoke('maj:cherche'), installe: () => r.invoke('maj:installe'), suis: f => { r.removeAllListeners('maj'); r.on('maj', (_, e, v) => f(e, v)); } }, dossier: {
  choisir: () => r.invoke('dossier:choisir'), lister: () => r.invoke('dossier:lister'), lire: n => r.invoke('dossier:lire', n), ecrire: (n, u) => r.invoke('dossier:ecrire', n, u), oublier: () => r.invoke('dossier:oublier'),
  surveille: f => { r.on('dossier:change', () => f()); },
} });
