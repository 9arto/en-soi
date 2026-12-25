// Tests du lot 3 : statistiques du mois, écran Mois, souvenirs. Lancer : node tests/mois_test.js
const path = require('path');
const App = require(path.join(__dirname, 'load.js'))(['js/icons.js', 'js/storage.js', 'js/ui.js', 'js/donnees.js', 'js/voix.js', 'js/accueil.js', 'js/data/affirmations.js', 'js/data/humeur.js', 'js/stats.js', 'js/tabs/journal.js', 'js/tabs/humeur.js', 'js/tabs/mois.js', 'js/tabs/soin.js', 'js/sante.js', 'js/mots.js', 'js/recul.js', 'js/pots.js', 'js/tabs/moi.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
App.db.load();
const H = (niveau, aspects, emotions, sommeil) => ({ niveau, aspects: aspects || [], emotions: emotions || [], sommeil: sommeil || 0, energie: 0 });
const allAsp = App.HUMEUR.ASPECTS.flat().map((x) => x[0]), allEmo = App.HUMEUR.EMOTIONS.flatMap((g) => g.items.map((x) => x[0]));
const [a1, a2] = allAsp, e1 = App.HUMEUR.EMOTIONS[0].items[0][0], e2 = App.HUMEUR.EMOTIONS[1].items[0][0];

// Mois vide
let S = App.stats.month({}, 2026, 10);
ok(S.n === 0 && S.moyenne === null && S.liens.length === 0 && S.sommeil === null, 'mois vide : rien');

// Mois rempli : 6 jours en novembre 2026, un jour d'octobre et un jour sans niveau ignorés
const days = {
  '2026-10-31': { humeur: H(1, [a1]) },
  '2026-11-01': { humeur: H(8, [a1], [e1], 5) },
  '2026-11-02': { humeur: H(9, [a1], [e1, e2], 4) },
  '2026-11-03': { humeur: H(7, [a1, a2], [e1], 5) },
  '2026-11-04': { humeur: H(3, [a2], [e2], 1) },
  '2026-11-05': { humeur: H(4, [a2], [e2], 2) },
  '2026-11-06': { humeur: H(5, [], [], 3) },
  '2026-11-07': { journal: { victoires: ['x'] } }
};
S = App.stats.month(days, 2026, 10);
ok(S.n === 6, '6 jours notés (' + S.n + ')');
ok(Math.abs(S.moyenne - 6) < 1e-9, 'moyenne 6 (' + S.moyenne + ')');
ok(S.courbe.length === 6 && S.courbe[0][0] === 1 && S.courbe[5][1] === 5, 'courbe triée par jour');
ok(S.aspects[0].id === a1 && S.aspects[0].pct === 50 && S.aspects[1].pct === 50, 'sujets en % des jours notés');
ok(S.emotions.total === 6 && S.emotions.agreable === 3 && S.emotions.desagreable === 3, 'répartition des émotions');
ok(S.topEmotions.length === 2 && S.topEmotions[0].fois === 3, 'émotions les plus fréquentes');
const l1 = S.liens.find((l) => l.id === a1), l2 = S.liens.find((l) => l.id === a2);
ok(l1 && Math.abs(l1.moyenne - 8) < 1e-9 && l1.ecart > 0, 'lien positif pour le sujet 1');
ok(l2 && Math.abs(l2.moyenne - 14 / 3) < 1e-9 && l2.ecart < 0, 'lien négatif pour le sujet 2');
ok(S.sommeil && S.sommeil.bon === 8 && S.sommeil.mal === 3.5, 'sommeil : bonne nuit 8, mauvaise 3,5');
// Trop peu de jours : pas de lien ni de sommeil
S = App.stats.month({ '2026-11-01': { humeur: H(8, [a1], [], 5) }, '2026-11-02': { humeur: H(2, [a2], [], 1) } }, 2026, 10);
ok(S.liens.length === 0 && S.sommeil === null, 'pas de conclusion tirée de 2 jours');
// Sujet présent tous les jours : pas de lien (rien à comparer)
S = App.stats.month({ '2026-11-01': { humeur: H(8, [a1]) }, '2026-11-02': { humeur: H(2, [a1]) }, '2026-11-03': { humeur: H(5, [a1]) } }, 2026, 10);
ok(S.liens.length === 0, 'sujet de tous les jours : pas de lien');

// Écran Mois : rendu sans erreur, vide et rempli, dans les 3 accords et tu/vous
for (const adresse of ['vous', 'tu']) for (const accord of ['f', 'm', 'n']) {
  App.db.data.profile.adresse = adresse; App.db.data.profile.accord = accord;
  App.db.data.days = {};
  App.tabs.mois.annee = 2026; App.tabs.mois.mois = 10;
  let h = App.tabs.mois.render();
  ok(/data-act="mois.day" data-arg="2026-11-01"/.test(h) || /cal-d futur/.test(h), 'calendrier vide');
  ok(!/[{}[\]|]/.test(h.replace(/<[^>]*>/g, '')), 'aucun marqueur restant (vide, ' + adresse + '/' + accord + ')');
  App.db.data.days = JSON.parse(JSON.stringify(days));
  h = App.tabs.mois.render();
  ok(/Humeur moyenne/.test(h) && /class="courbe"/.test(h) && /50 %/.test(h), 'stats affichées (' + adresse + '/' + accord + ')');
  ok(!/NaN|undefined|null/.test(h), 'pas de NaN/undefined');
  ok(!/[{}[\]|]/.test(h.replace(/<[^>]*>/g, '')), 'aucun marqueur restant (rempli)');
  ok((h.match(/class="sph s30 lv-/g) || []).length >= 7, 'sphères du calendrier + liens');
}
// Novembre 2026 commence un dimanche : 6 cases vides avant le 1er
App.tabs.mois.annee = 2026; App.tabs.mois.mois = 10;
ok(/(<div><\/div>){6}<(button|div) [^>]*class="cal-d/.test(App.tabs.mois.render()), 'semaine du lundi : 6 cases avant le dim. 1er nov.');
// Pas de navigation dans le futur
const now = new Date();
App.tabs.mois.annee = now.getFullYear(); App.tabs.mois.mois = now.getMonth();
App.render = () => {};
App.actions['mois.nav']('1');
ok(App.tabs.mois.annee === now.getFullYear() && App.tabs.mois.mois === now.getMonth(), 'pas de mois futur');
App.actions['mois.nav']('-1');
ok(App.tabs.mois.mois === (now.getMonth() + 11) % 12, 'mois précédent');
// Échappement : un sujet inconnu (donnée abîmée) ne casse pas l'écran
App.db.data.days = { '2026-11-01': { humeur: H(6, ['<img src=x>', '<img src=x>', '<img src=x>']) }, '2026-11-02': { humeur: H(6, ['<img src=x>']) } };
App.tabs.mois.annee = 2026; App.tabs.mois.mois = 10;
ok(!/<img/.test(App.tabs.mois.render()), 'texte inconnu échappé');

// Souvenirs : il y a un mois / un an, y compris fin de mois
App.db.data.days = {
  '2026-11-06': { journal: App.db.journal({ gratitude: ['', 'Le café avec Lucie'] }) },
  '2025-12-06': { journal: App.db.journal({ fun: 'Neige' }) },
  '2026-02-28': { journal: App.db.journal({ victoires: ['Fin février'] }) }
};
let sv = App.tabs.journal.souvenirs('2026-12-06');
ok(sv.length === 2 && sv[0].iso === '2026-11-06' && sv[0].extrait === 'Le café avec Lucie' && sv[1].extrait === 'Neige', 'souvenirs un mois / un an');
sv = App.tabs.journal.souvenirs('2026-03-31');
ok(sv.length === 1 && sv[0].iso === '2026-02-28', '31 mars → 28 février');
ok(App.tabs.journal.souvenirs('2026-01-15').length === 0, 'rien sans journal');
App.db.data.days['2025-12-15'] = { humeur: H(5) };
ok(App.tabs.journal.souvenirs('2026-01-15').length === 0, 'humeur seule : pas de souvenir');

console.log(fails ? fails + ' échec(s)' : 'mois : tout est bon');
process.exitCode = fails ? 1 : 0;
