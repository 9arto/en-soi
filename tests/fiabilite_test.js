// Tests de la v0.14 : minuit, mémoire pleine, restauration sur un téléphone neuf, tutoiement, listes courtes, rappel, lettre en cours.
// Lancer : node tests/fiabilite_test.js
const path = require('path'), fs = require('fs');
const App = require(path.join(__dirname, 'load.js'))(['js/icons.js', 'js/storage.js', 'js/ui.js', 'js/donnees.js', 'js/voix.js', 'js/accueil.js', 'js/data/affirmations.js', 'js/data/humeur.js', 'js/stats.js', 'js/tabs/journal.js', 'js/tabs/humeur.js', 'js/tabs/mois.js', 'js/tabs/soin.js', 'js/sante.js', 'js/rappel.js', 'js/mots.js', 'js/recul.js', 'js/pots.js', 'js/tabs/moi.js', 'js/tabs/profil.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const db = App.db, LS = App._bac.localStorage;
// Compare le contenu, sans tenir compte de l'ordre des clés.
const tri = (x) => (Array.isArray(x) ? x.map(tri) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, tri(x[k])])) : x);
const txt = () => JSON.stringify(tri(db.data));
db.load(); App.render = () => {};

// 1. La journée dure jusqu'à 4 h
const J = (...a) => App.ui.jourDe(new Date(...a));
ok(J(2026, 11, 22, 23, 57) === '2026-12-22' && J(2026, 11, 23, 0, 3) === '2026-12-22' && J(2026, 11, 23, 3, 59) === '2026-12-22' && J(2026, 11, 23, 4, 0) === '2026-12-23', 'minuit → même jour, 4 h → jour suivant');
ok(J(2027, 0, 1, 1) === '2026-12-31' && J(2028, 2, 1, 2) === '2028-02-29' && J(2027, 2, 28, 3, 30) === '2027-03-27', 'nouvel an, 29 février, changement d\'heure');
const P = { name: 'A', accord: 'f', adresse: 'tu', ton: 'chaleureux', anniv: '01-01' };
ok(/Dernier soir/.test(App.accueil.lead(new Date(2027, 0, 1, 0, 30), null, P)) && /anniversaire/.test(App.accueil.lead(new Date(2027, 0, 1, 9), null, P)), 'phrase d\'accueil : même jour que le journal');

// 3. Mémoire pleine : jamais « gardé » si rien n'est écrit, et rien ne se perd
{
  db.data = db.normalize({ profile: { name: 'A' }, days: { '2026-12-01': { journal: { fun: 'ancien' }, autre: 1 } }, drafts: { '2026-12-01': { fun: 'corrigé' }, '2026-12-02': { fun: 'neuf' } }, lettreBrouillon: { txt: 'Coucou', mois: 6, maj: 1 } });
  db.save(true);
  const avant = txt(), disque = LS.getItem(db.KEY), set = LS.setItem;
  LS.setItem = () => { throw new Error('quota'); };
  ok(db.save(true) === false && db.saveJournal('2026-12-01', { fun: 'corrigé' }) === false && db.saveJournal('2026-12-02', { fun: 'neuf' }) === false && db.saveHumeur('2026-12-03', { niveau: 5 }) === false, 'échec annoncé');
  delete db.data.moodDrafts['2026-12-03'];
  ok(App.mots.ecrire('Coucou', 6) === false, 'lettre : échec annoncé');
  ok(txt() === avant, 'tout est comme avant');
  ok(db.fusion({ profile: { name: 'B' }, days: { '2026-01-01': { journal: { fun: 'x' } } } }) === -2 && txt() === avant, 'restauration refusée sans rien changer');
  LS.setItem = set;
  ok(LS.getItem(db.KEY) === disque, 'téléphone intact');
  ok(db.saveJournal('2026-12-02', { fun: 'neuf' }) === true && !db.data.drafts['2026-12-02'] && db.data.days['2026-12-01'].autre === 1, 'enregistrement normal');
}

// 2. Restauration
const sauvegarde = { profile: { name: 'Lucie', adresse: 'tu', ton: 'motivant', accord: 'm', anniv: '05-14', ambiance: 'lavande', ville: { name: 'V', lat: 1, lon: 2 }, sante: true, inconnu: 7 }, perso: { masques: ['triste'] },
  days: { '2026-10-01': { journal: { fun: 'x', savedAt: 5 }, autre: 9 } }, drafts: { '2026-10-02': { fun: 'en cours' } }, lettreBrouillon: { txt: 'Chère', mois: 12, maj: 3 } };
db.data = db.normalize({ profile: { name: 'Lulu', onboarded: true } });
ok(db.fusion(sauvegarde) === 1, 'une journée');
{ const p = db.data.profile;
  ok(p.name === 'Lulu' && p.adresse === 'tu' && p.ton === 'motivant' && p.accord === 'm' && p.anniv === '05-14' && p.ambiance === 'lavande' && p.ville.lat === 1 && p.sante === true && p.inconnu === 7 && p.onboarded, 'téléphone neuf : tous les réglages reviennent, prénom tapé gardé');
  ok(db.data.perso.masques[0] === 'triste' && db.data.drafts['2026-10-02'].fun === 'en cours' && db.data.lettreBrouillon.txt === 'Chère' && db.data.days['2026-10-01'].autre === 9, 'choix masqués, saisies en cours, champs inconnus'); }
db.data = db.normalize({ profile: { name: 'Moi', adresse: 'vous', ambiance: 'peche', anniv: '01-02' }, days: { '2026-10-02': { journal: { fun: 'a' } } } });
db.fusion(sauvegarde);
ok(db.data.profile.adresse === 'vous' && db.data.profile.ambiance === 'peche' && db.data.profile.anniv === '01-02' && db.data.profile.ville.name === 'V' && !db.data.perso.masques.length && !db.data.drafts['2026-10-02'], 'téléphone déjà utilisé : seuls les réglages vides sont complétés');

// 7. Identifiant piégé dans une sauvegarde
{
  const X = '"><img src=x>', days = {}, auj = App.ui.jour();
  for (let i = 1; i < 21; i++) { const d = new Date(auj); d.setDate(d.getDate() - i); days[App.ui.jourDe(d)] = { humeur: { niveau: i % 2 ? 9 : 3, emotions: [X], aspects: i % 2 ? [X] : ['amis'] } }; }
  db.data = db.normalize({ profile: { name: 'A' }, days });
  const today = App.ui.today(), pair = App.voix.dayNum(today) % 2 ? App.ui.jourDe(new Date(auj.getTime() + 864e5)) : today;
  const c = App.soin.bienfaitCard(pair);
  ok(c && !/<img/.test(c), 'suggestion échappée'); ok(!/<img/.test(App.tabs.mois.render() + App.tabs.humeur.render()), 'Mois et Humeur échappés');
}

// 5. Aucun texte figé au « vous » (l'accueil guidé vouvoie avant le choix)
{
  const base = path.join(__dirname, '..', 'app', 'js'), L = [];
  const lire = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? lire(path.join(d, e.name)) : L.push(path.join(d, e.name))));
  lire(base);
  L.filter((f) => /\.js$/.test(f) && !/bienvenue|affirmations|voix\.js/.test(f)).forEach((f) => {
    const s = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*/gm, '').replace(/\{[^{}|]*\|[^{}|]*\}/g, '')
      .replace(/'vous'|vous:|'Vous'|: vous'/g, '');
    (s.match(/(?<![\p{L}])(vous|vos|votre|[\p{L}]{2,}ez)(?![\p{L}])/giu) || []).filter((w) => !/^(chez|assez|nez)$/i.test(w)).forEach((w) => ok(false, 'texte figé au vous dans ' + path.basename(f) + ' : ' + w));
  });
}

// 8. Humeur : listes courtes
{
  const H = App.HUMEUR; db.data = db.normalize({ profile: { name: 'A' } });
  ok(H.rapides('emotions').length === 8 && ['agreable', 'desagreable', 'neutre'].every((f) => H.rapides('emotions').some(([id]) => H.famille(id) === f)), '8 émotions, les 3 familles');
  ok(H.rapides('aspects').length === 8 && H.rapides('aspects')[0][0] === 'famille', '8 sujets courants');
  ok(H.rapides('emotions', ['deborde']).some(([id]) => id === 'deborde') && H.rapides('aspects', ['finances']).length === 9, 'un choix coché reste visible');
  db.data.days['2026-12-01'] = { humeur: db.humeur({ niveau: 5, emotions: ['deborde'], aspects: ['finances'] }) };
  ok(H.rapides('aspects')[0][0] === 'finances' && H.rapides('emotions').some(([id]) => id === 'deborde'), 'les plus utilisés d\'abord');
  db.data.perso.masques = ['finances']; ok(!H.rapides('aspects').some(([id]) => id === 'finances'), 'un choix masqué reste masqué');
  ok(/Écrire mon journal/.test(App.tabs.humeur.versJournal('2026-12-01')), 'humeur → journal');
  db.data.days['2026-12-01'].journal = db.journal({ fun: 'x' }); ok(App.tabs.humeur.versJournal('2026-12-01') === '', 'journal écrit : pas de bouton');
}

// 9. Journal : texte échappé dans les zones qui grandissent
db.data = db.normalize({ profile: { name: 'A' }, drafts: { [App.ui.today()]: { fun: '</textarea><img src=x>' } } });
ok(!/<img/.test(App.tabs.journal.render()) && /&lt;\/textarea&gt;/.test(App.tabs.journal.render()), 'texte échappé');

// 11. Rappel
{
  const s = App.rappel.ics('20:30', '2026-12-25', Date.UTC(2026, 11, 25, 10));
  ok(/DTSTART:20261225T203000\r\n/.test(s) && /RRULE:FREQ=DAILY/.test(s) && /TRIGGER:PT0M/.test(s) && /DTSTAMP:20261225T100000Z/.test(s) && s.split('\r\n').every((l) => l.length <= 75) && !/journal/i.test(s), 'fichier de rappel');
  ok(/T210000/.test(App.rappel.ics('n\'importe quoi', '2026-12-25')), 'heure invalide → 21 h');
}

// 12. Lettre en cours
{
  const M = App.mots; M.garderBrouillon('Bonjour\ntoi', 6); db.load();
  ok(M.brouillon === 'Bonjour\ntoi' && db.data.lettreBrouillon.mois === 6 && /Continuer ma lettre/.test(App.tabs.moi.render()), 'gardée après fermeture');
  const l = M.ecrire(M.brouillon, 6); ok(l && !M.brouillon && !('lettreBrouillon' in db.data) && /Écrire une lettre/.test(App.tabs.moi.render()), 'scellée : plus de brouillon');
  M.garderBrouillon('x', 3); M.garderBrouillon('  ', 3); ok(!('lettreBrouillon' in db.data), 'effacée : plus de brouillon');
}
console.log(fails ? fails + ' échec(s)' : 'fiabilite : tout est bon'); process.exit(fails ? 1 : 0);
