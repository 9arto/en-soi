// Tests du lot 5 : choix personnels, ambiance, « ce qui me fait du bien », rappel et restauration. Lancer : node tests/perso_test.js
const path = require('path');
const App = require(path.join(__dirname, 'load.js'))(['js/icons.js', 'js/storage.js', 'js/ui.js', 'js/donnees.js', 'js/voix.js', 'js/accueil.js', 'js/data/affirmations.js', 'js/data/humeur.js', 'js/stats.js', 'js/tabs/journal.js', 'js/tabs/humeur.js', 'js/tabs/mois.js', 'js/tabs/soin.js', 'js/sante.js', 'js/mots.js', 'js/recul.js', 'js/pots.js', 'js/tabs/moi.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const H = (niveau, aspects, emotions) => ({ niveau, aspects: aspects || [], emotions: emotions || [], sommeil: 0, energie: 0, savedAt: 1 });
const propre = (h) => !/NaN|undefined/.test(h);
const db = App.db, HU = App.HUMEUR;

// Données d'avant (v0.5.0) : tout est gardé, valeurs par défaut ajoutées
const ancien = { profile: { name: 'Lucie', accord: 'f', onboarded: true, inconnu: 1 }, days: { '2026-12-01': { journal: db.journal({ victoires: ['x'] }), humeur: H(7, ['amis']) } }, lastExport: 5, autreChose: { a: 1 } };
let d = db.normalize(JSON.parse(JSON.stringify(ancien)));
ok(d.profile.ambiance === 'rose' && d.profile.inconnu === 1 && d.profile.onboarded === true, 'profil gardé + ambiance rose par défaut');
ok(d.perso.emotions.length === 0 && d.perso.masques.length === 0 && d.autreChose.a === 1 && d.lastExport === 5, 'perso vide ajouté, champs inconnus gardés');
ok(d.days['2026-12-01'].humeur.niveau === 7 && d.days['2026-12-01'].journal.victoires[0] === 'x', 'journées intactes');
d = db.normalize({ perso: { emotions: [{ id: 'pab', label: 'Apaisé', famille: 'agreable' }, { id: 'bad', label: 'x', famille: 'agreable' }, { id: 'pz', label: ' ', famille: 'neutre' }], aspects: [{ id: 'pq', label: 'Musique' }], masques: ['amis', 3] } });
ok(d.perso.emotions.length === 1 && d.perso.aspects.length === 1 && d.perso.masques.length === 1, 'perso nettoyé (ids, libellés vides, types)');

// Choix personnels : libellé, famille, tri par usage, masques
db.data = db.normalize({ perso: { emotions: [{ id: 'p1', label: 'Apaisé {vous} [f|m]', famille: 'agreable' }], aspects: [{ id: 'p2', label: 'Musique' }], masques: ['amuse'] },
  days: { '2026-12-01': { humeur: H(8, ['p2', 'travail'], ['serein', 'p1']) }, '2026-12-02': { humeur: H(6, ['travail'], ['serein']) } } });
ok(HU.label('p1') === 'Apaisé {vous} [f|m]', 'libellé perso tel quel (pas de t())');
ok(HU.famille('p1') === 'agreable' && HU.estEmotion('p1') && !HU.estEmotion('p2'), 'famille d\'une émotion perso');
let E = HU.groupes('emotions');
ok(E[0].items[0][0] === 'serein' && E[0].items[1][0] === 'p1', 'tri par usage (serein 2, Apaisé 1)');
ok(!E[0].items.some((x) => x[0] === 'amuse'), 'émotion masquée absente');
ok(HU.groupes('emotions', ['amuse'])[0].items.some((x) => x[0] === 'amuse'), 'masquée mais cochée : affichée');
ok(HU.groupes('emotions', null, true)[0].items.some((x) => x[0] === 'amuse'), '« Gérer » montre tout');
const A = HU.groupes('aspects');
ok(A.length === 4 && A[3].titre === 'Mes sujets' && A[3].items[0][1] === 'Musique', 'groupe « Mes sujets »');
ok(A[2].items[0][0] === 'travail', 'sujet le plus utilisé en premier');
let S = App.stats.month(db.data.days, 2026, 11);
ok(S.emotions.agreable === 3 && S.aspects.some((a) => a.id === 'p2'), 'stats comptent les choix perso');
// Rendu Humeur : chips perso échappés, « Ajouter », pas de marqueur mangé
App.tabs.journal.date = '2026-12-03';
db.data.perso.emotions.push({ id: 'p3', label: '<img src=x>', famille: 'neutre' });
App.tabs.humeur.tout = { emotions: true, aspects: true }; // listes dépliées (v0.14.0)
let h = App.tabs.humeur.render();
ok(/Apaisé \{vous\} \[f\|m\]/.test(h) && !/<img src=x>/.test(h) && /&lt;img/.test(h), 'chip perso échappé et non transformé');
ok((h.match(/data-act="humeur.ajout"/g) || []).length === 4 && /humeur.gerer/.test(h), '3 boutons Ajouter émotion + 1 sujet, lien Gérer');

// « Ce qui me fait du bien »
const days = {};
for (let i = 1; i <= 10; i++) { const k = '2026-11-' + String(10 + i).padStart(2, '0'); days[k] = { humeur: H(i % 2 ? 8 : 5, i % 2 ? ['amis'] : ['travail']) }; }
db.data = db.normalize({ days });
const B = App.stats.bienfaits(db.data.days, '2026-11-20', 60);
ok(B.length === 1 && B[0].id === 'amis' && B[0].avec === 8 && B[0].sans === 5, 'bienfait : amis 8 contre 5');
ok(App.stats.bienfaits(db.data.days, '2026-11-14', 60).length === 0, 'trop peu de jours : rien');
// jour pair/impair (une suggestion un jour sur deux)
const jour = ['2026-11-20', '2026-11-21'].find((k) => App.voix.dayNum(k) % 2 === 0);
const autre = ['2026-11-20', '2026-11-21'].find((k) => App.voix.dayNum(k) % 2 === 1);
ok(App.soin.bienfait(jour) && App.soin.bienfait(jour).id === 'amis', 'suggestion le bon jour');
ok(!App.soin.bienfait(autre), 'pas de suggestion l\'autre jour');
for (const adresse of ['vous', 'tu']) { db.data.profile.adresse = adresse; const c = App.soin.bienfaitCard(jour); ok(/Amis/.test(c) && /8 \(5 les autres/.test(c) && !/[{}[\]|]/.test(c.replace(/<[^>]*>/g, '')), 'carte bienfait ' + adresse); }
db.data.bienfait[jour] = { id: 'amis', r: 'non' };
ok(!App.soin.bienfait(jour), 'répondu : plus de suggestion ce jour');
const j2 = new Date(jour + 'T12:00:00'); j2.setDate(j2.getDate() + 2); const k2 = j2.toISOString().slice(0, 10);
ok(!App.soin.bienfait(k2), '« Non merci » : sujet écarté 14 jours');

// Rappel de sauvegarde
const T = Date.parse('2026-12-06T12:00:00');
db.data = db.normalize({ days: { '2026-11-01': { journal: db.journal({ fun: 'a' }) }, '2026-11-02': { journal: db.journal({ fun: 'b' }) } } });
ok(!App.soin.rappel(T), 'moins de 3 journées : pas de rappel');
db.data.days['2026-11-03'] = { journal: db.journal({ fun: 'c' }) };
ok(App.soin.rappel(T), 'jamais sauvegardé, 1re journée il y a > 14 j : rappel');
db.data.lastExport = T - 5 * 864e5; ok(!App.soin.rappel(T), 'sauvegarde récente : pas de rappel');
db.data.lastExport = T - 20 * 864e5; ok(App.soin.rappel(T), 'sauvegarde vieille de 20 j : rappel');
db.data.exportSnooze = T - 864e5; ok(!App.soin.rappel(T), '« Plus tard » : 3 jours de calme');
db.data.exportSnooze = T - 4 * 864e5; ok(App.soin.rappel(T), 'après 3 jours, rappel revenu');

// Restauration : ajoute sans rien effacer, la version la plus récente gagne, copie d'avant gardée
db.data = db.normalize({ profile: { name: '' }, days: { '2026-12-01': { journal: Object.assign(db.journal({ fun: 'local' }), { savedAt: 10 }) }, '2026-12-02': { humeur: H(6) } } });
const fichier = { profile: { name: 'Lucie', accord: 'n', ambiance: 'lavande' }, perso: { aspects: [{ id: 'pm', label: 'Musique' }] },
  days: { '2026-12-01': { journal: Object.assign(db.journal({ fun: 'ancien' }), { savedAt: 5 }), humeur: H(9) }, '2026-11-30': { journal: db.journal({ moi: 'nouveau' }) } } };
const n = db.fusion(JSON.parse(JSON.stringify(fichier)));
ok(n === 2, '2 journées touchées (' + n + ')');
ok(db.data.days['2026-12-01'].journal.fun === 'local' && db.data.days['2026-12-01'].humeur.niveau === 9, 'jour commun : journal local plus récent gardé, humeur ajoutée');
ok(db.data.days['2026-12-02'].humeur.niveau === 6 && db.data.days['2026-11-30'].journal.moi === 'nouveau', 'jour local gardé, jour du fichier ajouté');
ok(db.data.profile.name === 'Lucie' && db.data.profile.ambiance === 'lavande' && db.data.profile.onboarded === true, 'profil vide : repris du fichier');
ok(db.data.perso.aspects.length === 1, 'sujets perso ajoutés');
ok(JSON.parse(App._bac.localStorage.getItem('en-soi_data_avant_import')).days['2026-12-02'], 'copie d\'avant import gardée');
ok(db.fusion([1, 2]) === -1 && db.fusion({ x: 1 }) === -1 && db.fusion(null) === -1, 'fichier étranger refusé');
db.data.profile.name = 'Moi'; db.fusion({ profile: { name: 'Autre' }, days: {} });
ok(db.data.profile.name === 'Moi', 'profil local jamais écrasé');
ok(db.fusion(JSON.parse(db.exportJSON())) === 0, 'réimporter sa propre sauvegarde : rien ne change');

console.log(fails ? fails + ' échec(s)' : 'perso : tout est bon');
process.exitCode = fails ? 1 : 0;
