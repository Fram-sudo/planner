import test from 'node:test';
import assert from 'node:assert/strict';
import '../app/phrases.js';
const { lis } = globalThis.PHRASES;
// un jeudi, à 9h41
const o = { t: '2027-05-20', h: '09:41', min: '2000-01-01', max: '2099-12-31', cats: { cesi: { n: 'CESI' }, taf: { n: 'Alternance' }, proj: { n: 'Projets perso' }, muscu: { n: 'Muscu' }, perso: { n: 'Perso' }, apres: { n: 'Après le Master' } }, types: [['task', 'Tâche', 'task'], ['event', 'Rdv', 'event'], ['anniv', 'Anniversaire', 'event'], ['ty1', 'Astreinte', 'event']] };
const v = (p, x, plus) => { const r = lis(p, { ...o, ...plus }); for (const k in x) assert.deepEqual(r[k], x[k], p + ' : ' + k + ' = ' + JSON.stringify(r[k])) };

test('ce qui se fait, et ce qui se passe à une heure', () => {
  v('Dentiste mardi 14h30', { kind: 'event', title: 'Dentiste', date: '2027-05-25', time: '14:30' });
  v('Dentiste mardi', { kind: 'event', title: 'Dentiste', time: undefined });
  v('Appeler le dentiste mardi', { kind: 'task', title: 'Appeler le dentiste' });
  v('Prendre rdv chez le dentiste', { kind: 'task', title: 'Prendre rdv chez le dentiste' });
  v('Appeler Tom à 14h', { kind: 'task', title: 'Appeler Tom', time: '14:00' });
  v('Dîner avec Tom ce soir', { kind: 'event', title: 'Dîner avec Tom', date: '2027-05-20', time: '19:00' });
  v('Réviser réseau 14h-16h', { kind: 'event', time: '14:00', fin: '16:00', cat: 'cesi' });
  v('Rendre le dossier avant vendredi', { kind: 'task', title: 'Rendre le dossier', date: '2027-05-21' });
  v('Courses samedi 10h', { kind: 'task', time: '10:00' }); v('Papier peint à choisir', { kind: 'task', title: 'Papier peint à choisir' }); v('Pain', { kind: 'task', title: 'Pain', hit: false });
  v("Rappelle-moi d'appeler Maman demain matin", { kind: 'task', title: 'Appeler Maman', date: '2027-05-21', time: '09:00' });
  v('Astreinte samedi', { kind: 'ty1', date: '2027-05-22' }); v('Tâche : dentiste', { kind: 'task', title: 'Dentiste' });
});
test('habitudes, objectifs, notes, anniversaires', () => {
  v('Méditer tous les jours', { kind: 'habit', title: 'Méditer', n: 7 }); v('Lire 3 fois par semaine', { kind: 'habit', title: 'Lire', n: 3 }); v('Muscu 4x/semaine', { kind: 'habit', n: 4, cat: 'muscu' });
  v('Lire 12 livres cette année', { kind: 'goal', title: 'Lire 12 livres', max: 12, unit: 'livres', gd: '2027-12-31' }); v('Voyage en 2027', { kind: 'event', title: 'Voyage en 2027' }); v('Payer 3 factures avant le 15 juin', { kind: 'task', date: '2027-06-15' });
  v('Note : le code est 4521', { kind: 'note', note: 'Le code est 4521' }); v('Note de frais à envoyer', { kind: 'task' }); v('https://exemple.fr/a', { kind: 'note', note: 'https://exemple.fr/a' });
  v('Anniversaire de Léa le 12 mars', { kind: 'anniv', rep: 'year', date: '2028-03-12' }); v('Anniv Tom 03/09/1998', { kind: 'anniv', date: '2027-09-03' }); v('Soirée anniversaire Léa samedi 20h', { kind: 'event', time: '20:00' }); v("Acheter un cadeau pour l'anniversaire de Léa", { kind: 'task' });
});
test('la note après deux-points', () => {
  v('Courses : lait, pâtes, œufs', { kind: 'task', title: 'Courses', note: '[ ] Lait\n[ ] Pâtes\n[ ] Œufs' });
  v('Réunion demain 14h : penser au badge', { kind: 'event', title: 'Réunion', time: '14:00', note: 'Penser au badge' });
  v('Dentiste mardi 14:30', { title: 'Dentiste', time: '14:30', note: undefined }); v('Regarder https://exemple.fr/x', { title: 'Regarder https://exemple.fr/x', note: undefined });
});
test('dates, plages et répétitions', () => {
  v('Vacances du 12 au 25 juillet', { date: '2027-07-12', end: '2027-07-25' }); v('Vacances du 28 juillet au 3 août à Bamako', { date: '2027-07-28', end: '2027-08-03', lieu: 'Bamako', title: 'Vacances' });
  v('Ski du 28 décembre au 3 janvier', { date: '2027-12-28', end: '2028-01-03' }); v('Réunion lundi en huit 10h', { date: '2027-05-31' }); v('Examen le 15', { date: '2027-06-15' }); v('Dossier fin du mois', { date: '2027-05-31' });
  v('Dentiste dans 2 semaines à 9h', { date: '2027-06-03', time: '09:00' }); v('Entretien jeudi 10h pendant 1h30', { fin: '11:30', date: '2027-05-27' }); v('Concert le 31 février', { date: undefined });
  v('Muscu tous les lundis et jeudis 18h-19h30', { kind: 'event', rep: 'week', date: '2027-05-24', aussi: ['2027-05-20'], fin: '19:30' }); v("Muscu tous les lundis 18h jusqu'au 30 juin", { until: '2027-06-30' });
  v('Payer le loyer le 5 de chaque mois', { kind: 'task', rep: 'month', date: '2027-06-05', title: 'Payer le loyer' }); v('Prendre le médicament tous les jours à 8h', { kind: 'task', rep: 'j1', time: '08:00' }); v('Faire le ménage une semaine sur deux', { rep: 'week2' });
});
test('en anglais', () => {
  v('Buy milk tomorrow', { kind: 'task', title: 'Buy milk', date: '2027-05-21' }); v('Meeting Friday 3pm to 4pm', { kind: 'event', time: '15:00', fin: '16:00' }); v('Read 3 times a week', { kind: 'habit', n: 3 }); v('Remind me to call Mum tomorrow', { kind: 'task', title: 'Call Mum' }); v('Pay rent on the 5th of every month', { rep: 'month', title: 'Pay rent' }); v('Read 20 books this year', { kind: 'goal', max: 20 });
});
test('ce qu\'on choisit ou ce qu\'on lui a appris passe avant', () => {
  v('Dentiste mardi 14h30', { kind: 'task', time: '14:30' }, { force: 'task' }); v('Pressing demain', { kind: 'event', cat: 'taf' }, { connu: () => ({ ty: 'event', cat: 'taf' }) }); v('Pain', { kind: 'note', note: 'Pain' }, { force: 'note' });
});
test('une heure limite', () => {
  v("Rendre le rapport jusqu'à 23h", { kind: 'task', title: 'Rendre le rapport', time: '23:00', jq: true }); v("Rapport jusqu’à 23h30", { kind: 'task', title: 'Rapport', time: '23:30', jq: true }); v("Dossier CAF jusqu'à demain 18h", { kind: 'task', title: 'Dossier CAF', date: '2027-05-21', time: '18:00', jq: true });
  v('Appeler la banque avant midi', { kind: 'task', title: 'Appeler la banque', time: '12:00', jq: true }); v("Poster la lettre d'ici 17h", { kind: 'task', time: '17:00', jq: true }); v("Sortir le linge d'ici 30 min", { kind: 'task', time: '10:11', jq: true, title: 'Sortir le linge' }); v("Inscription jusqu'à minuit", { kind: 'task', title: 'Inscription', time: '23:59', jq: true });
  v("Inscription CSNA jusqu'à vendredi 23h", { kind: 'task', date: '2027-05-21', time: '23:00', jq: true }); v("Payer la facture jusqu'au 15 juin", { kind: 'task', date: '2027-06-15', title: 'Payer la facture' }); v('Rendre le dossier pour lundi 18h', { kind: 'task', jq: true, date: '2027-05-24' }); v('Finish the report by 6pm', { kind: 'task', title: 'Finish the report', time: '18:00', jq: true });
  v("Cours 14h jusqu'à 18h", { kind: 'event', time: '14:00', fin: '18:00', jq: undefined }); v('Entretien 14h pour 2h', { kind: 'event', time: '14:00', fin: '16:00', jq: undefined }); v('Resto pour 20h', { kind: 'event', time: '20:00', jq: undefined }); v('Appeler Tom à 14h', { jq: undefined }); v("Vacances jusqu'au 5 juin", { kind: 'event', date: '2027-05-20', end: '2027-06-05' }); v("Muscu tous les lundis 18h jusqu'au 30 juin", { kind: 'event', until: '2027-06-30', jq: undefined });
});
