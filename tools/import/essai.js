// Essai de la reprise des humeurs sur données fictives. Lancer : node tools/import/essai.js
process.env.TZ = 'Europe/Paris';
const R = require('./convertir.js'), { page, r, longue } = require('./exemples.js');
const App = require('../../tests/load.js')(['js/storage.js', 'js/ui.js', 'js/voix.js', 'js/data/humeur.js']);
let ko = 0, nb = 0; const ok = (n, v, x) => { nb++; if (!v) ko++; console.log((v ? 'ok   ' : 'KO   ') + n + (v ? '' : ' → ' + JSON.stringify(x))); };
// Listes officielles d'Apple
const E = 'amazed amused angry annoyed anxious ashamed brave calm confident content disappointed discouraged disgusted drained embarrassed excited frustrated grateful guilty happy hopeful hopeless indifferent irritated jealous joyful lonely overwhelmed passionate peaceful proud relieved sad satisfied scared stressed surprised worried'.split(' ');
const S = 'community current_events dating education family fitness friends health hobbies identity money partner self_care spirituality tasks travel weather work'.split(' ');
let inc = {};
const tout = R.lireSante({ data: { stateOfMind: [r('1', '2025-03-01T10:00:00Z', 'daily_mood', 0, E, S)] } }, inc).moments[0];
ok('38 émotions reconnues, toutes différentes', tout.emotions.length === 38 && !Object.keys(inc).length, inc);
ok('18 sujets reconnus = les 18 d’En soi', tout.aspects.length === 18 && tout.aspects.slice().sort().join() === App.HUMEUR.ASPECTS.flat().map((x) => x[0]).sort().join(), tout.aspects);
const base = App.HUMEUR.EMOTIONS.flatMap((g) => g.items.map((x) => x[0])), V = Object.values(R.EMOTIONS);
ok('émotions déjà dans En soi : identifiants existants', V.filter((x) => !x[2]).every((x) => base.includes(x[0])), V);
ok('émotions nouvelles : pas de doublon d’identifiant', V.filter((x) => x[2]).every((x) => !base.includes(x[0]) && ['agreable', 'desagreable', 'neutre'].includes(x[1])));
console.log('     déjà présentes', V.filter((x) => !x[2]).length, '· à ajouter', V.filter((x) => x[2]).length);
ok('accords bien écrits', V.filter((x) => x[2]).every((x) => ['f', 'm', 'n'].every((a) => { const t = App.voix.t(x[2], { accord: a, adresse: 'vous' }); return t && !/[\[\]|]/.test(t); })), V.filter((x) => x[2]).map((x) => App.voix.t(x[2], { accord: 'n', adresse: 'vous' })));
ok('notes : bornes et milieu', [-1, -0.5, 0, 0.5, 1].map(R.enNote).join() === '1,3,5,7,9', [-1, -0.5, 0, 0.5, 1].map(R.enNote));
ok('notes : toujours croissantes', Array.from({ length: 201 }, (_, i) => R.enNote(i / 100 - 1)).every((n, i, a) => n >= 1 && n <= 10 && (!i || n >= a[i - 1])));
// Cas particuliers
inc = {};
const J = { '2025-05-02': { humeur: { niveau: 9, emotions: ['fier'], aspects: [] }, journal: { fun: 'x' } }, '2025-05-03': { journal: { fun: 'gardé' } } }, avant = JSON.stringify(J);
const P = R.preparer(R.lireSante({ data: { stateOfMind: [
  r('a', '2025-05-01T06:00:00Z', 'momentary_emotion', -0.5, ['worried'], ['work']), r('b', '2025-05-01T19:00:00Z', 'daily_mood', 0.6, ['happy'], ['work', 'family']),
  r('c', '2025-05-02T10:00:00Z', 'daily_mood', -1, ['sad'], []), r('d', '2025-05-03T08:00:00Z', 'momentary_emotion', 0.2, ['calm'], []), r('e', '2025-05-03T18:00:00Z', 'momentary_emotion', 0.6, ['calm'], []),
  r('f', '2025-05-04T22:30:00Z', 'daily_mood', 0, ['mot_futur'], []), r('b', '2025-05-01T19:00:00Z', 'daily_mood', 0.6, ['happy'], []),
  r('g', 'pas une date', 'daily_mood', 0, [], []), r('h', '2025-05-06T10:00:00Z', 'daily_mood', 7, [], []), r('i', '2025-05-07T10:00:00Z', 'daily_mood', 0, ['constructor', '<img src=x>'], []) ] } }, inc), J, 'sante'), N = P.nouvelles;
ok('humeur du jour prioritaire, émotions du jour réunies', N['2025-05-01'].niveau === 7 && N['2025-05-01'].emotions.join() === 'inquiet,heureux' && N['2025-05-01'].aspects.join() === 'travail,famille', N['2025-05-01']);
ok('sans humeur du jour : moyenne', N['2025-05-03'].niveau === R.enNote(0.4) && N['2025-05-03'].reprise.note === 'moyenne', N['2025-05-03']);
ok('jour déjà noté : non repris', !N['2025-05-02'] && P.gardees.join() === '2025-05-02');
ok('journées actuelles intactes', JSON.stringify(J) === avant);
ok('après minuit à Paris : bon jour', N['2025-05-05'] && !N['2025-05-04'], Object.keys(N));
ok('relevé en double compté une fois', N['2025-05-01'].reprise.moments.length === 2);
ok('relevés illisibles comptés, pas inventés', P.ignores === 2 && !N['2025-05-06'], P.ignores);
ok('mots inconnus signalés', Object.keys(inc).length === 3, inc);
ok('sommeil et énergie vides', Object.values(N).every((h) => h.sommeil === 0 && h.energie === 0));
ok('l’appli garde tout, détail compris', JSON.stringify(App.db.normalize({ days: { '2025-05-01': { humeur: N['2025-05-01'] } } }).days['2025-05-01'].humeur) === JSON.stringify(N['2025-05-01']));
ok('mauvais fichier refusé', R.lireSante({ data: { metrics: [] } }, {}) === null && R.lireSante(null, {}) === null);
// Journal
inc = {};
const B = R.preparer(R.lireJournal([page('Sunday, 3 November 2024', 'Sad, Overwhelmed', 'Health'), page('dimanche 1er décembre 2024', 'Heureuse, Soulagé', 'Famille, Météo'), page('November 5, 2024', 'Calm', ''), page('??', 'Calm', ''), '<div class="pageHeader">3 mai 2025</div>texte seul'], inc), {}, 'journal'), b = B.nouvelles;
ok('Journal : 3 jours, dates anglaises et françaises', Object.keys(b).join() === '2024-11-03,2024-11-05,2024-12-01' && B.ignores === 1, b);
ok('Journal : émotions et sujets', b['2024-11-03'].emotions.join() === 'triste,deborde' && b['2024-11-03'].aspects.join() === 'sante' && b['2024-12-01'].emotions.join() === 'heureux,soulage' && b['2024-12-01'].aspects.join() === 'famille,meteo' && !Object.keys(inc).length, [b, inc]);
ok('Journal : aucune note inventée', Object.values(b).every((h) => h.niveau === null));
const l = longue(); console.log('     exemple long :', Object.keys(R.preparer(R.lireSante(l, {}), {}, 'sante').nouvelles).length, 'journées');
console.log(nb - ko + '/' + nb + ' contrôles bons'); process.exit(ko ? 1 : 0);
