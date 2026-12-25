// Tests du lot 8 : Mon année, lettre du mois, recherche. Lancer : node tests/recul_test.js
const path = require('path');
const App = require(path.join(__dirname, 'load.js'))(['js/icons.js', 'js/storage.js', 'js/ui.js', 'js/donnees.js', 'js/voix.js', 'js/accueil.js', 'js/data/affirmations.js', 'js/data/humeur.js', 'js/stats.js', 'js/tabs/journal.js', 'js/tabs/humeur.js', 'js/tabs/mois.js', 'js/tabs/soin.js', 'js/sante.js', 'js/mots.js', 'js/recul.js', 'js/pots.js', 'js/tabs/moi.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const R = App.recul;
App.db.load();
App.render = () => {};

// Données : novembre 2026, 8 jours notés ; octobre 2026, 5 jours ; quelques journaux
const days = {};
const hu = (n, asp, emo, s) => App.db.humeur({ niveau: n, aspects: asp, emotions: emo, sommeil: s || 0 });
[[1, 9, ['famille', 'sport'], ['fier'], 5], [2, 8, ['famille'], ['fier'], 4], [3, 9, ['famille', 'sport'], ['fier'], 5], [5, 4, ['travail'], ['anxieux'], 1],
  [8, 3, ['travail'], ['anxieux'], 2], [10, 6, [], ['fier'], 0], [14, 7, ['sport'], [], 4], [20, 5, ['travail'], [], 1]].forEach(([d, n, a, e, s]) => {
  days['2026-11-' + String(d).padStart(2, '0')] = { humeur: hu(n, a, e, s) };
});
days['2026-11-03'].journal = App.db.journal({ victoires: ['', 'Fini le marathon de Vélo', ''], gratitude: ['Mamie'] });
days['2026-11-08'].journal = App.db.journal({ moi: 'Une journée à oublier', gratitude: ['Le thé de mamie'] });
[1, 4, 9, 12, 20].forEach((d) => { days['2026-10-' + String(d).padStart(2, '0')] = { humeur: hu(5, [], [], 0) }; });
days['2026-12-02'] = { journal: App.db.journal({ fun: 'Balade à vélo avec Léa' }) };
App.db.data.days = days;

// Mon année
const Y = R.annee(2026);
ok(Y.mois.length === 12 && Y.mois[10].pts.length === 30 && Y.mois[1].pts.length === 28, 'année : 12 mois, bon nombre de jours');
ok(Y.mois[10].n === 8 && Y.mois[10].pts[0] === 9 && Y.mois[10].pts[3] === 0, 'année : points du mois');
ok(Y.n === 13 && Y.meilleur && Y.meilleur.m === 10, 'année : total et mois le plus lumineux (novembre)');
const vA = R.vueAnnee(2026);
ok((vA.match(/class="an-l/g) || []).length === 12 && /data-act="mois.ouvrir" data-arg="2026-10"/.test(vA), 'vue année : 12 lignes, novembre cliquable');
ok(/aria-label="novembre : 8 jours notés, moyenne 6,4"/.test(vA), 'vue année : description accessible');
ok(!/data-arg="2099/.test(R.vueAnnee(2099)) && /disabled/.test(R.vueAnnee(2099)), 'année future : rien de cliquable');
ok(/Aucune humeur notée en 2020/.test(R.vueAnnee(2020)), 'année vide');
ok((vA.match(/class="t v lv-9"/g) || []).length >= 2 && (vA.match(/class="mos-m"/g) || []).length === 12, 'mosaïque : 12 mois, cases colorées');
const nov = vA.split('data-arg="2026-10"')[1].split('</button>')[0];
ok((nov.match(/<i class="t x"><\/i>/g) || []).length === 6 && (nov.match(/<i class="t/g) || []).length === 36, 'novembre 2026 commence un dimanche : 6 cases vides puis 30 jours');

// Lettre du mois
App.db.data.profile.adresse = 'vous';
const L = R.lettre(2026, 10);
ok(L && L.titre === 'Lettre de novembre' && L.cle === '2026-11', 'lettre de novembre');
ok(/noté 8 journées/.test(L.paragraphes[0]) && /6,4 sur 10/.test(L.paragraphes[0]) && /plus haute qu'en octobre \(5\)/.test(L.paragraphes[0]), 'lettre : moyenne et comparaison (' + L.paragraphes[0] + ')');
ok(L.paragraphes.some((p) => /en commun : famille et activité physique./.test(p)) && L.paragraphes.some((p) => /« Fière » \(4 fois\)/.test(p)), 'lettre : points communs des belles journées');
ok(L.paragraphes.some((p) => /bonne nuit/.test(p)), 'lettre : sommeil');
ok(L.victoire && L.victoire.txt === 'Fini le marathon de Vélo' && /le 3 novembre/.test(L.victoire.titre), 'lettre : plus belle victoire');
ok(R.lettre(2026, 9) && R.lettre(2026, 9).victoire === null, 'octobre : lettre sans victoire');
ok(R.lettre(2026, 8) === null, 'moins de 5 jours : pas de lettre');
App.db.data.profile.adresse = 'tu';
ok(/tu as noté/.test(R.lettre(2026, 10).paragraphes[0]) && /prendre soin de toi|soin de toi/.test(R.lettre(2026, 10).fin), 'lettre : tutoiement');
App.db.data.profile.adresse = 'vous';
ok(/Lettre d'octobre/.test(R.lettre(2026, 9).titre), 'élision « d\'octobre »');

// Carte dans le Journal du 1er au 7
App.ui.today = () => '2026-12-03';
ok(R.lettreDuJour('2026-12-03').cle === '2026-11' && /recul.lettre/.test(R.lettreCarte('2026-12-03')), 'carte du 1er au 7');
ok(R.lettreDuJour('2026-12-08') === null, 'plus de carte après le 7');
ok(R.lettreCarte('2026-12-02') === '', 'pas de carte sur un jour passé');
R.ouvrirLettre = R.ouvrirLettre.bind(R); App.ui.openSheet = () => {};
R.ouvrirLettre('2026-11');
ok(App.db.data.lettresMois['2026-11'] > 0 && R.lettreDuJour('2026-12-03') === null, 'lue : la carte disparaît');
ok(R.lettreLien(2026, 10).includes('recul.lettre') && R.lettreLien(2026, 8) === '', 'Mois : lien vers la lettre d\'un mois passé');
ok(R.lettreDuJour('2027-01-04') === null || R.lettreDuJour('2027-01-04').cle === '2026-12', 'janvier → lettre de décembre de l\'année d\'avant');

// Recherche
ok(R.chercher('v').length === 0, 'au moins 2 lettres');
const r = R.chercher('velo');
ok(r.length === 2 && r[0].iso === '2026-12-02' && r[1].iso === '2026-11-03', 'sans accents ni majuscules, du plus récent au plus ancien');
ok(R.chercher('MAMIE').length === 2 && R.chercher('zzz').length === 0, 'majuscules / aucun résultat');
ok(R.surligner('Balade à vélo avec Léa', 'velo') === 'Balade à <mark>vélo</mark> avec Léa', 'surlignage sur le mot d\'origine');
ok(R.surligner('Lea <b>', 'lea') === '<mark>Lea</mark> &lt;b&gt;', 'surlignage échappé');
ok(/2 jours/.test(R.resultats('mamie')) && /Aucun jour/.test(R.resultats('zzz')) && /2 lettres/.test(R.resultats('a')), 'affichage des résultats');
ok(!/<script>/.test(R.resultats('<script>')), 'recherche échappée');

// Onglet Mois : bascule et données
App.tabs.mois.vue = 'annee'; App.tabs.mois.an = 2026;
ok(/Mon année/.test(App.tabs.mois.render()) && /class="mos-m"/.test(App.tabs.mois.render()), 'onglet Mois : vue année');
App.tabs.mois.vue = 'mois'; App.tabs.mois.annee = 2026; App.tabs.mois.mois = 10;
ok(/recul.chercher/.test(App.tabs.mois.render()) && /Lettre de novembre/.test(App.tabs.mois.render()), 'onglet Mois : loupe et lettre');
ok(JSON.stringify(App.db.normalize({ days: {} }).lettresMois) === '{}' && App.db.normalize({ lettresMois: { '2026-11': 5, x: 3 } }).lettresMois['2026-11'] === 5, 'données : lettresMois');
const avant = JSON.parse(App.db.exportJSON());
App.db.data.lettresMois = {};
App.db.fusion(avant);
ok(App.db.data.lettresMois['2026-11'] > 0, 'fusion : lettre lue reste lue');

console.log(fails ? fails + ' échec(s)' : 'recul : tout est bon');
process.exitCode = fails ? 1 : 0;
