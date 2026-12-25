// Tests de la v0.12 : pots (bonheurs, fun facts), onglet Pour moi, réglages en liste. Lancer : node tests/moi_test.js
const path = require('path');
const App = require(path.join(__dirname, 'load.js'))(['js/icons.js', 'js/storage.js', 'js/ui.js', 'js/donnees.js', 'js/historique.js', 'js/voix.js', 'js/accueil.js', 'js/data/affirmations.js', 'js/data/humeur.js', 'js/stats.js', 'js/tabs/journal.js', 'js/tabs/humeur.js', 'js/tabs/mois.js', 'js/tabs/soin.js', 'js/sante.js', 'js/rappel.js', 'js/mots.js', 'js/recul.js', 'js/pots.js', 'js/tabs/moi.js', 'js/tabs/profil.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const propre = (h) => !/[{}[\]|]|NaN|undefined/.test(h.replace(/<[^>]*>/g, ''));
const P = App.pots;
App.db.load(); App.render = () => {};
// theme.js touche la page (document) : remplacé ici par ses libellés.
App.VERSION = 'test'; // défini dans app.js, non chargé ici
App.texte = { LABELS: { normal: 'Normal', grand: 'Grand', tresgrand: 'Très grand' } }; App.theme = { LABELS: { auto: 'Auto', dark: 'Sombre', light: 'Clair' }, get: () => 'auto' };
App.ambiance = { LABELS: { rose: 'Rose', peche: 'Pêche', lavande: 'Lavande' }, apply() {} };

// Pots vides
ok(P.items('fun').length === 0 && P.items('bonheurs').length === 0 && P.tirer('fun') === null, 'pots vides');
ok(/Encore vide/.test(P.tuiles()) && propre(App.tabs.moi.render()), 'Pour moi sans aucune donnée');

// Anciennes journées : les fun facts déjà écrits sont dans le pot, le journal n'est pas modifié
App.db.data = App.db.normalize({ days: {
  '2026-11-03': { journal: { victoires: ['Un'], fun: ' Une mouette ' } }, '2026-11-04': { journal: { fun: '   ' } },
  '2026-11-05': { humeur: { niveau: 5 } }, '2026-11-06': { journal: { gratitude: ['Deux', 'Trois'], fun: '<b>Le chat</b>' } } } });
const avant = JSON.stringify(App.db.data);
const F = P.items('fun');
ok(F.length === 2 && F[0].txt === 'Une mouette' && F[0].iso === '2026-11-03', 'fun facts anciens retrouvés, vides ignorés');
ok(P.items('bonheurs').length === 3, 'bonheurs : victoires + gratitudes');
for (let i = 0; i < 20; i++) { const a = P.tirer('fun'), b = P.tirer('fun'); ok(a.txt !== b.txt, 'jamais deux fois le même papier de suite'); }
ok(!/<b>Le chat/.test(P.papier(F[1])) && /&lt;b&gt;Le chat/.test(P.papier(F[1])), 'papier échappé');

// Remplissage : croissant, borné
ok(P.remplissage(0) === 0 && P.remplissage(1) === 1 && P.remplissage(1e6) === 12, 'remplissage borné');
ok((P.dessin('fun', 3).match(/class="pi"/g) || []).length === 3, '3 papiers dessinés');

// Un nouveau papier tombe une seule fois
P.tuiles();
ok(!/tombe/.test(P.tuiles()), 'rien de nouveau : rien ne tombe');
App.db.data.days['2026-11-07'] = { journal: App.db.journal({ fun: 'Nouveau' }) };
ok(/tombe/.test(P.tuiles()) && !/tombe/.test(P.tuiles()), 'nouveau fun fact : tombe une fois');
delete App.db.data.days['2026-11-07'];
ok(JSON.stringify(App.db.data) === avant, 'les pots ne modifient aucune donnée');

// Pour moi et réglages : textes propres dans toutes les voix, prénom échappé
for (const adresse of ['vous', 'tu']) for (const accord of ['f', 'm', 'n']) {
  Object.assign(App.db.data.profile, { adresse, accord, name: '<img src=x>', anniv: '03-12', ville: { name: '<i>V</i>', lat: 1, lon: 1 } });
  ok(propre(App.tabs.moi.render()), 'Pour moi ' + adresse + '/' + accord);
  for (const page of [null, ...Object.keys(App.tabs.profil.PAGES)]) { App.tabs.profil.page = page; const h = App.tabs.profil.html(); ok(propre(h) && !/<img src=x>|<i>V/.test(h), 'réglages ' + page + ' ' + adresse + '/' + accord); }
}
App.tabs.profil.page = null;
ok(/12 mars/.test(App.tabs.profil.html()) && /Aucune/.test(App.tabs.profil.html()), 'la liste montre les valeurs actuelles');

// Invitation à écrire : 1er janvier et anniversaire, le jour même seulement
{
  const garde = { data: App.db.data, today: App.ui.today }, M = App.mots, jour = (d) => { App.ui.today = () => d; };
  App.db.data = App.db.normalize({ profile: { name: 'A', anniv: '05-14' } });
  const avantI = JSON.stringify(App.db.data);
  const vu = (d) => { jour(d); return M.invite(d); };
  ok(vu('2027-01-01') === 'an' && vu('2027-05-14') === 'anniv' && vu('2027-01-02') === null && vu('2026-12-31') === null, 'invitation aux bons jours');
  jour('2027-05-15'); ok(M.inviteCard('2027-05-14') === '', 'pas sur un jour passé');
  App.db.data.profile.anniv = '01-01'; ok(vu('2027-01-01') === 'anniv', 'anniversaire le 1er janvier : une seule carte');
  App.db.data.profile.anniv = '02-29'; ok(vu('2027-02-28') === 'anniv' && vu('2028-02-28') === null && vu('2028-02-29') === 'anniv', '29 février');
  App.db.data.profile.anniv = ''; ok(vu('2027-05-14') === null && vu('2027-01-01') === 'an', 'sans anniversaire');
  for (const adresse of ['vous', 'tu']) for (const accord of ['f', 'm', 'n']) for (const anniv of ['', '01-01']) {
    Object.assign(App.db.data.profile, { adresse, accord, anniv }); ok(propre(M.inviteCard('2027-01-01')) && /data-arg="an"/.test(M.inviteCard('2027-01-01')), 'carte ' + adresse + '/' + accord);
  }
  App.db.data = JSON.parse(avantI);
  ok(/Premier jour/.test(App.tabs.journal.cartes('2027-01-01')), 'carte dans le Journal');
  App.actions['mots.inviteNon'](); ok(M.invite('2027-01-01') === null && vu('2028-01-01') === 'an', 'refus : pour ce jour seulement');
  ok(JSON.stringify(App.db.data) === avantI, 'l\'invitation ne modifie aucune donnée');
  App.db.data.lettres.push({ id: 'l1', txt: 'x', ecrit: new Date('2028-01-01T10:00:00').getTime(), ouvre: '2029-01-01', lue: 0, maj: 1 });
  ok(M.invite('2028-01-01') === null, 'lettre écrite ce jour-là : plus d\'invitation');
  ok(M.dateCourte('2028-02-01') === '1er février' && M.dateCourte('2030-01-01') === '1er janvier 2030' && !/1er/.test(M.dateCourte('2028-02-21')), '1er du mois');
  App.db.data = garde.data; App.ui.today = garde.today;
}

// Lettres : état en une ligne
const auj = App.ui.today(), M = App.mots;
ok(/Un mot pour plus tard/.test(M.etat(auj)), 'aucune lettre');
const l = M.ecrire('Bonjour', 3); ok(/^1 scellée/.test(M.etat(auj)), 'une scellée');
ok(!/Bonjour/.test(App.tabs.moi.render()), 'le contenu scellé n\'apparaît pas');
l.ouvre = '2026-01-01'; ok(/1 lettre est arrivée/.test(M.etat(auj)) && /mots.lire/.test(App.tabs.moi.render()), 'arrivée : à ouvrir dans Pour moi');
M.lire(l.id); ok(/1 lettre à relire/.test(M.etat(auj)), 'lue : à relire');

console.log(fails ? fails + ' échec(s)' : 'moi : tout est bon');
process.exitCode = fails ? 1 : 0;
