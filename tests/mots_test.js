// Tests du lot 7 : affirmations favorites, affirmations personnelles, lettres à soi-même, restauration. Lancer : node tests/mots_test.js
const path = require('path');
const App = require(path.join(__dirname, 'load.js'))(['js/icons.js', 'js/storage.js', 'js/ui.js', 'js/donnees.js', 'js/voix.js', 'js/accueil.js', 'js/data/affirmations.js', 'js/data/humeur.js', 'js/stats.js', 'js/tabs/journal.js', 'js/tabs/humeur.js', 'js/tabs/mois.js', 'js/tabs/soin.js', 'js/sante.js', 'js/mots.js', 'js/recul.js', 'js/pots.js', 'js/tabs/moi.js', 'js/tabs/profil.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const M = App.mots;
App.db.load();
App.render = () => {};

// Anciennes données (v0.8.0) : rien ne bouge, champs ajoutés vides
const vieux = { profile: { name: 'Lucie', accord: 'f' }, days: { '2026-12-01': { journal: { victoires: ['a', '', ''] }, humeur: { niveau: 6 } } }, perso: { emotions: [{ id: 'pab', label: 'Fière', famille: 'agreable' }], aspects: [], masques: [] }, schemaVersion: 1 };
const n = App.db.normalize(JSON.parse(JSON.stringify(vieux)));
ok(n.days['2026-12-01'].journal.victoires[0] === 'a' && n.days['2026-12-01'].humeur.niveau === 6 && n.perso.emotions.length === 1, 'anciennes données intactes');
ok(Array.isArray(n.perso.affirmations) && !n.perso.affirmations.length && Array.isArray(n.perso.favoris) && Array.isArray(n.lettres), 'nouveaux champs ajoutés vides');
ok(App.db.normalize({ lettres: [{ id: 'x', txt: 'a', ouvre: '2027-01-01' }, { id: 'lab', txt: '', ouvre: '2027-01-01' }, { id: 'lcd', txt: 'ok', ouvre: 'demain' }] }).lettres.length === 0, 'lettres invalides écartées');

// Rotation : sans affirmation perso, toujours celles de l'appli
App.db.data = App.db.normalize(JSON.parse(JSON.stringify(vieux)));
const jours = Array.from({ length: 30 }, (_, i) => '2026-11-' + String(i + 1).padStart(2, '0'));
ok(jours.every((d) => !M.duJour(d).perso), 'sans affirmation perso : celles de l\'appli');
const a1 = M.ajouter('  Je suis capable.  '), a2 = M.ajouter('Je mérite le repos.');
ok(a1.txt === 'Je suis capable.' && !M.ajouter('   '), 'ajout (espaces retirés), vide refusé');
const persos = jours.filter((d) => M.duJour(d).perso);
ok(persos.length === 10, 'un jour sur trois : ' + persos.length + '/30');
ok(new Set(persos.map((d) => M.duJour(d).txt)).size === 2, 'les deux affirmations perso alternent');
ok(M.duJour(persos[0]).cle === M.duJour(persos[0]).cle, 'stable pour un même jour');

// Favorites : application (accord appliqué) et perso
App.db.data.profile.accord = 'f';
const appli = jours.find((d) => !M.duJour(d).perso), A = M.duJour(appli);
ok(M.basculer(A.cle) === true && M.estFavori(A.cle), 'ajout aux favorites');
ok(M.favoris()[0].txt === App.voix.t(A.cle), 'texte de la favorite');
App.db.data.profile.accord = 'm';
ok(M.favoris()[0].txt === App.voix.t(A.cle), 'favorite suit l\'accord choisi');
ok(M.basculer(A.cle) === false && !M.estFavori(A.cle) && M.favoris().length === 0, 'retrait des favorites');
M.basculer(A.cle); M.basculer(a1.id);
ok(M.favoris().length === 2, 'favorite perso');
ok(M.modifier(a1.id, 'Je suis tellement capable.') && M.favoris().some((f) => f.txt === 'Je suis tellement capable.'), 'modifier suit dans les favorites');
ok(!M.modifier(a1.id, '  '), 'modification vide refusée');
M.supprimer(a1.id);
ok(M.perso().length === 1 && M.favoris().length === 1 && !M.estFavori(a1.id), 'supprimée : disparaît des favorites aussi');
ok(App.db.data.perso.affirmations.find((x) => x.id === a1.id).sup === true, 'suppression gardée comme marque');

// Carte du mémo : cœur + échappement
App.db.data.days = { [appli]: { journal: App.db.journal({ victoires: ['<b>x</b>', '', ''] }) } };
const html = App.tabs.journal.memo(appli, App.db.data.days[appli].journal);
ok(/data-act="mots.fav"/.test(html) && /aff-fav on/.test(html), 'cœur affiché, plein si favorite');
App.db.data.perso.affirmations.push({ id: 'ahack', txt: '<img src=x onerror=1>', maj: 1 });
const jp = jours.find((d) => M.duJour(d).txt.startsWith('<img'));
ok(jp && !/<img src=x/.test(App.tabs.journal.memo(jp, App.db.journal({}))), 'affirmation perso échappée');
ok(/Votre affirmation/.test(App.tabs.journal.memo(jp, App.db.journal({}))), 'titre « Votre affirmation »');

// Lettres
ok(M.dateOuverture(1, '2026-01-31') === '2026-02-28' && M.dateOuverture(12, '2026-12-07') === '2027-12-07' && M.dateOuverture(3, '2026-11-30') === '2027-02-28', 'date d\'ouverture');
ok(!M.ecrire('  ', 3) && !M.ecrire('Bonjour', 2), 'lettre vide ou délai inconnu refusés');
const L = M.ecrire('Chère moi,\ntu as tenu bon.', 3);
ok(L && L.ouvre === M.dateOuverture(3) && !L.lue, 'lettre scellée');
ok(M.lire(L.id) === null && !M.arrivees().length, 'scellée : impossible à lire avant la date');
L.ouvre = '2026-01-01';
const auj = App.ui.today();
ok(M.arrivees().length === 1 && /mots.lire/.test(M.arriveeCard(auj)), 'arrivée : carte dans le Journal');
ok(M.arriveeCard('2020-01-01') === '', 'pas de carte sur un autre jour');
ok(M.lire(L.id).txt.includes('tenu bon') && L.lue > 0 && !M.arrivees().length, 'lue : la carte disparaît');
M.ecrire('Deuxième', 12);
ok(/^1 scellée, à ouvrir le /.test(M.etat(auj)), 'état des lettres : ' + M.etat(auj));

// Restauration : fusion sans perte, suppressions respectées, lettre lue reste lue
const avant = JSON.parse(App.db.exportJSON());
App.db.data = App.db.normalize(JSON.parse(JSON.stringify(vieux)));
const local = M.ajouter('Écrite sur ce téléphone');
ok(App.db.fusion(avant) >= 0, 'fusion acceptée');
ok(M.perso().some((x) => x.id === local.id) && M.perso().some((x) => x.id === a2.id) && !M.perso().some((x) => x.id === a1.id), 'fusion : les deux côtés gardés, la supprimée ne revient pas');
ok(M.lettres().length === 2 && M.lettres().find((x) => x.id === L.id).lue > 0, 'fusion : lettres, lue reste lue');
const vieil = JSON.parse(JSON.stringify(avant)); vieil.perso.affirmations.find((x) => x.id === a2.id).txt = 'Ancienne version'; vieil.perso.affirmations.find((x) => x.id === a2.id).maj = 1;
App.db.fusion(vieil);
ok(M.perso().find((x) => x.id === a2.id).txt === 'Je mérite le repos.', 'fusion : la version la plus récente gagne');

console.log(fails ? fails + ' échec(s)' : 'mots : tout est bon');
process.exitCode = fails ? 1 : 0;
