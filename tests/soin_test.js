// Tests du lot 4 (respiration, pot à bonheurs, 3114) et de l'accueil guidé. Lancer : node tests/soin_test.js
const path = require('path');
const App = require(path.join(__dirname, 'load.js'))(['js/icons.js', 'js/storage.js', 'js/ui.js', 'js/donnees.js', 'js/voix.js', 'js/accueil.js', 'js/data/affirmations.js', 'js/data/humeur.js', 'js/stats.js', 'js/tabs/journal.js', 'js/tabs/humeur.js', 'js/tabs/mois.js', 'js/tabs/soin.js', 'js/sante.js', 'js/mots.js', 'js/recul.js', 'js/pots.js', 'js/tabs/moi.js', 'js/tabs/bienvenue.js']);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };
const H = (niveau) => ({ niveau, emotions: [], aspects: [], sommeil: 0, energie: 0 });
const propre = (h) => !/[{}[\]|]|NaN|undefined/.test(h.replace(/<[^>]*>/g, ''));
App.db.load();

// 3114 : les 2 dernières journées notées (sur 7 jours) à 2 ou moins
const S = App.soin;
App.db.data.days = { '2026-12-05': { humeur: H(2) }, '2026-12-06': { humeur: H(1) } };
ok(S.aide('2026-12-06'), '2 jours ≤ 2 de suite : message');
App.db.data.days = { '2026-12-01': { humeur: H(2) }, '2026-12-06': { humeur: H(2) } };
ok(S.aide('2026-12-06'), 'jours sans note entre les deux : message quand même');
App.db.data.days = { '2026-12-05': { humeur: H(3) }, '2026-12-06': { humeur: H(1) } };
ok(!S.aide('2026-12-06'), 'veille à 3 : pas de message');
App.db.data.days = { '2026-12-06': { humeur: H(1) } };
ok(!S.aide('2026-12-06'), 'une seule journée : pas de message');
App.db.data.days = { '2026-11-20': { humeur: H(1) }, '2026-12-06': { humeur: H(1) } };
ok(!S.aide('2026-12-06'), 'plus de 7 jours d\'écart : pas de message');
for (const adresse of ['vous', 'tu']) for (const accord of ['f', 'm', 'n']) {
  Object.assign(App.db.data.profile, { adresse, accord });
  const c = S.aideCard(); ok(/href="tel:3114"/.test(c) && propre(c), '3114 : lien et texte propre ' + adresse + '/' + accord);
  ok(propre(S.aideCard(true)), 'version Profil propre');
}

// Pot à bonheurs : victoires et gratitudes des autres jours, tirage stable dans la journée
App.db.data.days = {
  '2026-12-06': { journal: App.db.journal({ victoires: ['Aujourd\'hui'] }) },
  '2026-12-01': { journal: App.db.journal({ victoires: ['Footing', ' '], gratitude: ['<b>Lucie</b>'] }) },
  '2026-11-20': { journal: App.db.journal({ moi: 'pas dans le pot', gratitude: ['Le soleil'] }) },
  '2026-11-21': { humeur: H(5) }
};
const P = S.pot('2026-12-06');
ok(P.length === 3 && !P.some((b) => b.iso === '2026-12-06'), 'pot : 3 bonheurs, sans le jour même (' + P.length + ')');
S.tirage = null;
const b1 = S.piocher('2026-12-06'), b2 = S.piocher('2026-12-06');
ok(b1.txt === b2.txt, 'tirage stable');
const b3 = S.piocher('2026-12-06', true);
ok(b3 && b3.txt !== b1.txt, '« Un autre » change de bonheur');
S.tirage = P.findIndex((b) => /Lucie/.test(b.txt));
ok(/&lt;b&gt;Lucie/.test(S.potCard('2026-12-06')), 'pot : texte échappé');
App.db.data.days = {};
ok(S.pot('2026-12-06').length === 0 && S.potCard('2026-12-06') === '', 'pot vide : rien affiché');

// Carte Humeur : soutien seulement si ≤ 4
App.tabs.journal.date = '2026-12-06';
App.db.data.days = { '2026-12-05': { humeur: H(2), journal: App.db.journal({ gratitude: ['Le thé'] }) }, '2026-12-06': { humeur: H(2) } };
let h = App.tabs.humeur.render();
ok(/tel:3114/.test(h) && /soin.respirer/.test(h) && /Le thé/.test(h) && propre(h), 'journée à 2 : 3114, respiration, pot');
App.db.data.days['2026-12-06'].humeur = H(4);
h = App.tabs.humeur.render();
ok(!/tel:3114/.test(h) && /Respirer une minute<\/button><\/section>/.test(h), 'journée à 4 : respiration sans 3114');
App.db.data.days['2026-12-06'].humeur = H(7);
h = App.tabs.humeur.render();
ok(!/Pour (vous|toi), maintenant/.test(h), 'journée à 7 : pas de bloc soutien');

// Accueil guidé : affiché seulement sans prénom ni accueil terminé ; ne touche pas aux journées
App.db.data.profile = App.db.normalize({}).profile;
App.bienvenue.init(); ok(App.bienvenue.actif, 'nouveau profil : accueil');
App.db.data.profile.name = 'Lucie'; App.bienvenue.init(); ok(!App.bienvenue.actif, 'prénom déjà là : pas d\'accueil');
App.db.data.profile = Object.assign(App.db.normalize({}).profile, { onboarded: true }); App.bienvenue.init(); ok(!App.bienvenue.actif, 'accueil déjà fait : pas d\'accueil');
ok(App.db.normalize({ profile: { onboarded: true } }).profile.onboarded === true, 'onboarded gardé par normalize');
for (const adresse of ['vous', 'tu']) for (const accord of ['f', 'm', 'n']) for (let e = 0; e <= 4; e++) {
  App.db.data.profile = Object.assign(App.db.normalize({}).profile, { adresse, accord, name: e % 2 ? 'Lucie' : '' });
  App.bienvenue.etape = e; const r = App.bienvenue.render();
  ok(propre(r), 'accueil étape ' + e + ' ' + adresse + '/' + accord);
}
App.db.data.profile.name = '<img src=x>'; App.bienvenue.etape = 4;
ok(!/<img src=x>/.test(App.bienvenue.render()), 'prénom échappé dans l\'accueil');

console.log(fails ? fails + ' échec(s)' : 'soin : tout est bon');
process.exitCode = fails ? 1 : 0;
