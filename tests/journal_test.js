// Tests du lot 1 : voix (tu/vous, accords, ton), accueil, affirmations, journal. Lancer : node tests/journal_test.js
const path = require('path');
const App = require(path.join(__dirname, 'load.js'))(['js/icons.js', 'js/storage.js', 'js/ui.js', 'js/donnees.js', 'js/voix.js', 'js/accueil.js', 'js/data/affirmations.js', 'js/tabs/journal.js', 'js/stats.js', 'js/tabs/soin.js', 'js/sante.js', 'js/mots.js', 'js/recul.js', 'js/pots.js', 'js/tabs/moi.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const P = (o) => Object.assign({ name: '', accord: 'f', adresse: 'vous', ton: 'chaleureux', anniv: '', ville: null }, o);

// Voix
const V = App.voix;
ok(V.t('{Prends|Prenez} du temps pour {toi|vous}.', P({})) === 'Prenez du temps pour vous.', 'vouvoiement');
ok(V.t('{Prends|Prenez} du temps pour {toi|vous}.', P({ adresse: 'tu' })) === 'Prends du temps pour toi.', 'tutoiement');
ok(V.t('Je suis [fière|fier|fier·e].', P({ accord: 'm' })) === 'Je suis fier.', 'accord masculin');
ok(V.t('Je suis [fière|fier|fier·e].', P({ accord: 'n' })) === 'Je suis fier·e.', 'accord neutre');
ok(V.t('[sentie|senti]', P({ accord: 'n' })) === 'senti·e', 'neutre par défaut');
for (const ton of Object.keys(V.TONS)) for (const k of ['lead', 'saved', 'catchup']) {
  const s = V.phrase(k, '2026-12-06', P({ ton })); ok(s && !/[{}[\]|]/.test(s), 'phrase ' + k + ' / ' + ton + ' : ' + s);
}
ok(V.hello(new Date(2026, 11, 6, 21), P({ name: 'Lucie' })) === 'Bonsoir Lucie' && V.hello(new Date(2026, 11, 6, 9), P({})) === 'Bonjour', 'salutation selon l\'heure');

// Accueil : jours particuliers, météo, heure — aucune phrase avec des marqueurs restants, tu et vous
const A = App.accueil;
ok(/Noël/.test(A.lead(new Date(2026, 11, 25, 20), null, P({}))), 'Noël prioritaire');
ok(/anniversaire Lucie/.test(A.lead(new Date(2026, 4, 3, 9), null, P({ name: 'Lucie', anniv: '05-03' }))), 'anniversaire');
ok(/Il pleut|pluie/.test(A.candidates(new Date(2026, 2, 10, 10), { code: 61, temp: 12, jour: true }, P({}))[0]), 'météo pluie');
ok(/°C/.test(A.candidates(new Date(2026, 0, 10, 10), { code: 0, temp: -3, jour: true }, P({}))[0]), 'froid');
for (let m = 0; m < 12; m++) for (let d = 1; d <= 31; d += 3) for (const h of [8, 15, 22, 23]) for (const adresse of ['tu', 'vous']) for (const code of [null, 0, 3, 45, 61, 73, 95]) {
  const s = A.lead(new Date(2026, m, d, h), code == null ? null : { code, temp: 15, jour: h < 20 }, P({ adresse, accord: 'n' }));
  if (/[{}[\]|]/.test(s) || !s) { ok(false, 'phrase d\'accueil mal formée : ' + s); m = 12; break; }
}
for (const md of Object.keys(A.FETES)) for (const adresse of ['tu', 'vous']) ok(!/[{}[\]|]/.test(V.t(A.FETES[md], P({ adresse }))), 'fête ' + md);

// Affirmations : nombreuses, uniques, bien accordées, aucune répétition avant un tour complet
const L = App.AFFIRMATIONS, D = App.AFFIRMATIONS_DOUCES;
ok(L.length >= 280 && D.length >= 60, 'nombre d\'affirmations : ' + L.length + ' + ' + D.length);
ok(new Set(L).size === L.length && new Set(D).size === D.length, 'affirmations uniques');
for (const a of [...L, ...D]) for (const accord of ['f', 'm', 'n']) { const s = V.t(a, P({ accord })); if (/[[\]{}|]/.test(s)) ok(false, 'marqueur restant : ' + a); }
const seen = new Set(); const start = Date.UTC(2026, 0, 1);
for (let i = 0; i < L.length; i++) seen.add(App.affirmations.forDay(new Date(start + i * 86400000).toISOString().slice(0, 10)));
ok(seen.size === L.length, 'pas de répétition sur ' + L.length + ' jours (' + seen.size + ')');

// Journal : saisie, brouillon, « au moins une ligne »
App.db.load();
ok(!App.db.filled({}), 'saisie vide refusée');
App.db.data.drafts['2026-12-06'] = App.db.journal({ victoires: ['brouillon'] });
App.db.saveJournal('2026-12-06', { victoires: ['Footing', '', ''], gratitude: ['Chloé'], moi: 'En chantant' });
const j = App.db.day('2026-12-06').journal;
ok(j.victoires[0] === 'Footing' && j.gratitude.length === 3 && j.savedAt > 0, 'journal enregistré');
ok(!App.db.data.drafts['2026-12-06'], 'brouillon effacé après enregistrement');
// Modifier ne perd pas les autres champs du jour (futur : humeur)
App.db.data.days['2026-12-06'].humeur = { niveau: 7 };
App.db.saveJournal('2026-12-06', { victoires: ['Autre'] });
ok(App.db.day('2026-12-06').humeur.niveau === 7, 'modifier le journal garde l\'humeur du jour');

console.log(fails ? fails + ' échec(s)' : 'journal : tout est bon');
process.exitCode = fails ? 1 : 0;
