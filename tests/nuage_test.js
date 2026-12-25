// Sauvegarde chiffrée en ligne (js/nuage.js), avec un faux serveur en mémoire qui applique les règles de serveur/regles.json.
// Aucun appel au vrai serveur. Lancer : node tests/nuage_test.js — parcours à l'écran : tools/nuage/essai.js
const path = require('path'), fs = require('fs'), charger = require(path.join(__dirname, 'load.js')), lire = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('ÉCHEC :', m); } };

/* ---------- Faux serveur ---------- */
const S = { base: {}, journal: [], corps: [], panne: null, avant: null };
const R = JSON.parse(lire('serveur/regles.json')).rules, regle = R.journaux.$id, reg = (t, v) => new RegExp(t.match(new RegExp('\\$' + v + '\\.matches\\(/(.*?)/\\)'))[1]);
const rId = reg(regle['.read'], 'id'), rCopie = reg(regle.$copie['.write'], 'copie'), forme = new RegExp(regle.$copie['.write'].match(/newData\.val\(\)\.matches\(\/(.*)\/\)/)[1]), max = +regle.$copie['.write'].match(/length < (\d+)/)[1];
const rep = (statut, v) => ({ ok: statut < 300, status: statut, text: async () => JSON.stringify(v === undefined ? null : v) });
const fauxFetch = async (url, o) => {
  const [id, c] = url.replace(/^https:\/\/[^/]+\/journaux\//, '').replace(/\.json.*$/, '').split('/'), n = S.journal.push(o.method + ' ' + (c || '*'));
  if (S.avant) await S.avant(n);
  const p = S.panne && S.panne(n, o.method, c);
  if (p === 'coupe') throw new TypeError('Load failed');
  if (p) return p;
  if (!rId.test(id)) return rep(401);
  if (o.method === 'GET') return rep(200, c ? (S.base[id] || {})[c] : S.base[id]);
  if (!rCopie.test(c || '')) return rep(401);
  if (o.method === 'DELETE') { if (S.base[id]) { delete S.base[id][c]; if (!Object.keys(S.base[id]).length) delete S.base[id]; } return rep(200); }
  const v = JSON.parse(o.body); S.corps.push(v);
  if (typeof v !== 'string' || v.length >= max || !forme.test(v)) return rep(401);
  (S.base[id] = S.base[id] || {})[c] = v;
  return rep(200);
};
const raz = () => Object.assign(S, { base: {}, journal: [], corps: [], panne: null, avant: null });

/* ---------- Un téléphone ---------- */
const telephone = (donnees) => {
  const App = charger(['js/icons.js', 'js/storage.js', 'js/ui.js', 'js/donnees.js', 'js/historique.js', 'js/nuage.js', 'js/voix.js', 'js/mots.js']), b = App._bac;
  b.prevu = null; b.decalage = 0;
  Object.assign(b, { fetch: fauxFetch, Response, CompressionStream, DecompressionStream, AbortController, clearTimeout: (i) => (i === 'envoi' ? (b.prevu = null) : clearTimeout(i)),
    setTimeout: (f, ms) => (ms === 1500 ? (b.prevu = f, 'envoi') : setTimeout(f, ms)) }); // l'envoi différé est lancé à la main
  b.Date = class extends Date { constructor(...a) { super(...(a.length ? a : [Date.now() + b.decalage])); } static now() { return Date.now() + b.decalage; } };
  // Comme dans un vrai navigateur : Object.keys(localStorage) donne les clés (utilisé par « Tout effacer »).
  b.localStorage = new Proxy(b.localStorage, { ownKeys: (o) => Object.keys(o._d), getOwnPropertyDescriptor: (o, k) => (k in o._d ? { configurable: true, enumerable: true, value: o._d[k] } : undefined) });
  App.db.data = App.db.normalize(donnees || null); App.db.save(true);
  return App;
};
const actif = async (donnees, code) => { const A = telephone(donnees); A.nuage.demarrer(code || A.nuage.nouveauCode()); await A.nuage.envoyer(); return A; };
/* Laisse partir l'envoi prévu, comme 1,5 s plus tard. */
const partir = async (A) => { for (let i = 0; i < 5 && A._bac.prevu; i++) { const f = A._bac.prevu; A._bac.prevu = null; await f(); } };
const etat = (A) => A.nuage.etat(), jours = (A) => Object.keys(A.db.data.days).length;
const copie = async (A, c) => (await A.nuage.chercher(etat(A).code)).find((x) => x.copie === c).data;
const J = (t, le) => ({ journal: { victoires: [t, '', ''], gratitude: ['', '', ''], moi: '', fun: '', demain: '', savedAt: le || 1000 } });
const base = () => ({ profile: { name: 'Zoé', onboarded: true }, days: { '2026-12-01': J('jardin 😀 été'), '2026-12-02': J('vélo'), '2026-12-03': Object.assign(J('lecture'), { humeur: { niveau: 7, savedAt: 1000 } }) } });
const erreurDe = async (p) => { try { await p; return ''; } catch (e) { return e.nom || 'inconnue'; } };

(async () => {
  /* ---------- Réglages du serveur et de l'appli ---------- */
  let A = telephone(base()), N = A.nuage;
  ok(/^https:\/\/[a-z0-9.-]+\.firebasedatabase\.app$/.test(N.URL), 'adresse du serveur bien formée');
  const csp = lire('app/index.html').match(/connect-src ([^;]*)/)[1].split(' ');
  ok(csp.includes(N.URL) && !csp.some((x) => x.includes('*')), 'adresse exacte autorisée dans index.html, sans joker');
  ok(R['.read'] === false && R['.write'] === false && !R.journaux['.read'] && !R.journaux['.write'], 'règles : tout est fermé par défaut, casiers impossibles à lister');
  ok(!rId.test('a'.repeat(63)) && !rId.test('A'.repeat(64)) && !rId.test('a'.repeat(64) + '/') && N.COPIES.every((c) => rCopie.test(c)) && !rCopie.test('autre'), 'règles : adresse entière et trois copies seulement');

  ok(['bonjour', '', '<script>', 'ES1z.AAAA.BBBB', 'ES1z.' + 'A'.repeat(16) + '.AAAA\n<b>'].every((x) => !forme.test(x)), 'règles : seul un bloc chiffré de l\'appli est accepté');

  /* ---------- Code ---------- */
  const codes = Array.from({ length: 300 }, () => N.nouveauCode());
  ok(new Set(codes).size === 300 && codes.every((c) => /^[0-9A-HJKMNP-TV-Z]{24}$/.test(c)) && new Set(codes.join('')).size === 32, 'codes différents, 24 caractères, sans I L O U');
  ok(N.lireCode(N.joli(codes[0]).toLowerCase().replace(/-/g, ' ')) === codes[0], 'minuscules et espaces acceptés');
  ok(N.lireCode('oil0-oil0-oil0-oil0-oil0-oil0') === '011001100110011001100110', 'O, I et L lus 0 et 1');
  ok([null, '', 'abc', codes[0] + 'A', codes[0].slice(1)].every((c) => N.lireCode(c) === ''), 'code incomplet ou trop long refusé');
  // FIGÉ : si ces deux contrôles échouent, les codes déjà donnés aux personnes n'ouvrent plus rien. Ne pas les adapter : corriger le code.
  const FIXE = '7KQMX4TD9HRA2WVEPN63JCY8', fixe = await N.cles(FIXE);
  ok(fixe.id === 'e6ccff8ba1b65b5680fc613bd3ef68383d765490d40fde84e6836288f95f42a2', 'adresse tirée du code : inchangée d\'une version à l\'autre');
  const vu = await N.ouvrir('ES1z.A1srUZX3H9erH5Sl.PdyXy9TbJ1eGSHcfUhxsR8BrpHfQ4uAw9Sb7kiT2YVdpuOpT05IXeqmmf/Kgun3o5i9wfuEHTp7p602G9TjZMi8C+szr7tJabNFm90WK2wg6PLBi/pnlvoSt9f9D67HH89ISIPrWO0jdUWI279GopM9YYhyejCxCBx4s/BUi5Zzc3Hqk', fixe.cle, 'jour');
  ok(vu && vu.data.days['2026-12-01'].journal.fun === 'été 😀', 'une ancienne copie s\'ouvre toujours');

  /* ---------- Chiffrement ---------- */
  const env = { v: 1, le: 1, n: 1, data: base() }, b1 = await N.sceller(env, fixe.cle, 'jour'), b2 = await N.sceller(env, fixe.cle, 'jour');
  ok(b1 !== b2 && JSON.stringify(await N.ouvrir(b1, fixe.cle, 'jour')) === JSON.stringify(env), 'aller-retour identique, deux envois différents');
  ok(await N.ouvrir(b1, (await N.cles(codes[0])).cle, 'jour') === null && await N.ouvrir(b1, fixe.cle, 'mois') === null, 'autre code ou copie déplacée : refusé');
  const milieu = b1.length - 20, abime = b1.slice(0, milieu) + (b1[milieu] === 'A' ? 'B' : 'A') + b1.slice(milieu + 1);
  for (const x of [abime, '', 'n\'importe quoi', 'ES1z..', 42, null, undefined, {}]) ok(await N.ouvrir(x, fixe.cle, 'jour') === null, 'copie abîmée refusée : ' + JSON.stringify(x === abime ? '1 caractère changé' : x));
  ok(await erreurDe(N.ouvrir('ES2z.a.b', fixe.cle, 'jour')) === 'ancien' && await erreurDe(N.ouvrir(await N.sceller({ v: 2, data: {} }, fixe.cle, 'jour'), fixe.cle, 'jour')) === 'ancien', 'format plus récent : demande une mise à jour');
  delete A._bac.CompressionStream; const nu = await N.sceller(env, fixe.cle, 'jour'); A._bac.CompressionStream = CompressionStream;
  ok(nu.startsWith('ES1n') && (await N.ouvrir(nu, fixe.cle, 'jour')).n === 1, 'marche aussi sans compression');

  /* ---------- Éteinte ---------- */
  raz(); A.db.saveHumeur('2026-12-04', { niveau: 5 }); await N.reprendre(); await partir(A);
  ok(!S.journal.length && !etat(A), 'éteinte : aucun appel');
  const prep = N.preparer(); ok(N.preparer() === prep && !N.actif(), 'code préparé, gardé, pas encore actif');
  await N.reprendre(); await partir(A); ok(!S.journal.length, 'code pas confirmé : aucun appel');

  /* ---------- Envoi ---------- */
  raz(); A = await actif(base()); N = A.nuage; let code = etat(A).code, id = (await N.cles(code)).id;
  ok(etat(A).ok && !etat(A).attente && etat(A).n === 3 && Object.keys(S.base[id]).sort().join() === 'jour,mois,semaine', 'activée : trois copies');
  const recu = JSON.stringify(S.base) + S.corps.join(''); ok(!/jardin|Zoé|days|savedAt/.test(recu) && !recu.includes(code) && !A.db.exportJSON().includes(code), 'serveur : rien de lisible ; code ni envoyé ni exporté');
  ok(JSON.stringify(await copie(A, 'jour')) === JSON.stringify(A.db.data), 'copie identique au téléphone');
  S.journal = []; await N.reprendre(); ok(!S.journal.length, 'rien de changé : rien d\'envoyé');
  A.db.saveJournal('2026-12-05', J('neige').journal); A.db.saveHumeur('2026-12-05', { niveau: 8 }); ok(etat(A).attente && A._bac.prevu, 'journée gardée : envoi prévu');
  await partir(A); ok(!etat(A).attente && S.journal.join() === 'GET jour,PUT jour,GET jour', 'deux changements rapprochés : un seul envoi, copie du jour seulement');
  A.db.data.lettreBrouillon = { txt: 'cher moi', mois: 3, maj: 1 }; A.db.save(); await N.reprendre(); ok((await copie(A, 'jour')).lettreBrouillon, 'changement sans journée : envoyé à l\'ouverture suivante');
  // Semaine et mois : refaits au changement de période seulement
  const avant = Object.assign({}, S.base[id]); A._bac.decalage = 7 * 864e5; await N.envoyer(); ok(S.base[id].semaine !== avant.semaine, 'une semaine plus tard : copie de la semaine refaite');
  A._bac.decalage = 40 * 864e5; const m0 = S.base[id].mois; await N.envoyer(); ok(S.base[id].mois !== m0, 'le mois suivant : copie du mois refaite'); A._bac.decalage = 0;

  /* ---------- Pannes ---------- */
  for (const [p, nom] of [['coupe', 'reseau'], [rep(402), 'plein'], [rep(429), 'plein'], [rep(503), 'plein'], [rep(401), 'refus'], [rep(500), 'serveur'], [{ ok: true, status: 200, text: async () => '<html>' }, 'serveur']]) {
    S.panne = () => p; ok(await N.envoyer() === false && etat(A).erreur === nom && etat(A).attente, 'panne « ' + nom + ' » : en attente');
  }
  S.panne = (n, m, c) => (m === 'GET' && S.corps.length > c0 ? rep(200, 'autre chose') : null); let c0 = S.corps.length;
  ok(await N.envoyer() === false && etat(A).attente, 'relecture différente : pas « à l\'abri »');
  S.panne = null; ok(await N.envoyer() && !etat(A).erreur, 'reprise après panne');
  A.db.data.lettreBrouillon = { txt: require('crypto').randomBytes(1600000).toString('base64'), mois: 3, maj: 1 };
  c0 = S.corps.length; ok(await N.envoyer() === false && etat(A).erreur === 'gros' && S.corps.length === c0, 'trop gros : dit clairement, rien d\'envoyé'); delete A.db.data.lettreBrouillon;
  // Coupure à CHAQUE requête possible d'un envoi complet : le serveur garde toujours tout, et la reprise finit le travail
  for (let k = 1; k <= 12; k++) {
    raz(); const T = await actif(base()), tid = (await T.nuage.cles(etat(T).code)).id;
    T.db.effacerJour('2026-12-02'); T.db.saveJournal('2026-12-06', J('patin').journal);
    S.journal = []; S.panne = (n) => (n === k ? 'coupe' : null); await partir(T); const total = S.journal.length; S.panne = null;
    const reste = await Promise.all(['jour', 'semaine', 'mois'].map((c) => copie(T, c)));
    ok(reste.every((d) => d.days['2026-12-01'] && d.days['2026-12-03']) && jours(T) === 3, 'coupure à la requête ' + k + ' : rien de perdu');
    ok(total < k || etat(T).attente, 'coupure à la requête ' + k + ' : reste en attente');
    await T.nuage.reprendre(); const fin = await Promise.all(['jour', 'semaine', 'mois'].map((c) => copie(T, c)));
    ok(!etat(T).attente && !etat(T).retraits.length && fin.every((d) => !d.days['2026-12-02']) && fin[0].days['2026-12-06'], 'coupure à la requête ' + k + ' : reprise complète');
    ok(Object.keys(S.base).join() === tid, 'un seul casier');
  }

  /* ---------- Garde-fou ---------- */
  raz(); A = await actif(base()); N = A.nuage; code = etat(A).code; id = (await N.cles(code)).id; let bon = S.base[id].jour;
  A.db.data = A.db.normalize(null); A.db.save(true); ok(await N.envoyer() === false && etat(A).conflit.j === 3 && S.base[id].jour === bon, 'journal vide : la bonne copie n\'est pas remplacée');
  ok(N.alerte() === 'conflit', 'conflit signalé'); ok(await N.reprendreManques() === 3 && jours(A) === 3, 'journées reprises'); await N.envoyer(); ok(!etat(A).conflit && N.alerte() === '', 'conflit réglé');
  delete A.db.data.days['2026-12-01']; bon = S.base[id].jour; await N.envoyer(); ok(etat(A).conflit.j === 1 && S.base[id].jour === bon, 'une seule journée manquante suffit à bloquer');
  ok(await N.envoyer(true) && !(await copie(A, 'jour')).days['2026-12-01'] && (await copie(A, 'mois')).days['2026-12-01'], 'remplacée si la personne le demande ; copie du mois gardée');
  A.db.data.days['2026-12-02'].journal.savedAt = 5; await N.envoyer(); ok(etat(A).conflit && etat(A).conflit.j === 1, 'version plus récente en ligne : ne pas l\'écraser');
  S.base[id].jour = abime; ok(await N.envoyer() && jours(A) === 2, 'copie du jour abîmée : refaite');
  S.base[id].jour = 'ES2z.a.b'; ok(await N.envoyer() === false && etat(A).erreur === 'ancien' && S.base[id].jour === 'ES2z.a.b', 'copie d\'une version plus récente : jamais écrasée');

  /* ---------- Effacer ---------- */
  raz(); A = await actif(base()); N = A.nuage; const l = A.mots.ecrire('lettre intime', 3), a = A.mots.ajouter && A.mots.ajouter('phrase intime'); A._bac.decalage = 40 * 864e5; await N.envoyer();
  ok((await copie(A, 'mois')).lettres.some((x) => x.txt === 'lettre intime'), 'la lettre est dans la copie du mois');
  A.db.effacerJour('2026-12-03'); A.mots.jeter(l.id); const af = A.db.data.perso.affirmations[0]; if (af) A.mots.supprimer(af.id); await partir(A);
  const trois = await Promise.all(['jour', 'semaine', 'mois'].map((c) => copie(A, c)));
  ok(trois.every((d) => !d.days['2026-12-03'] && d.days['2026-12-01']) && !/intime/.test(JSON.stringify(trois)), 'journée, lettre et phrase effacées : parties des trois copies');
  A.db.effacerJour('2026-12-02'); A.db.saveJournal('2026-12-02', J('réécrit').journal); await partir(A); ok((await copie(A, 'jour')).days['2026-12-02'].journal.victoires[0] === 'réécrit' && !etat(A).conflit, 'journée effacée puis réécrite : gardée');

  /* ---------- Pendant l'envoi ---------- */
  raz(); A = await actif(base()); N = A.nuage; let fait = 0;
  S.avant = async () => { if (!fait++) A.db.saveJournal('2026-12-07', J('pendant').journal); }; await N.envoyer(); S.avant = null; ok(etat(A).attente, 'écrit pendant l\'envoi : encore en attente'); await partir(A); ok((await copie(A, 'jour')).days['2026-12-07'] && !etat(A).attente, '… puis envoyé');
  S.avant = async () => { S.avant = null; A.db.toutEffacer(); }; await N.envoyer(); await partir(A); ok(!etat(A), 'tout effacé pendant l\'envoi : la sauvegarde ne se rallume pas');
  raz(); A = await actif(base()); N = A.nuage; S.avant = async () => { S.avant = null; S.panne = () => 'coupe'; N.demarrer(codes[1]); }; await N.envoyer(); S.panne = null; ok(etat(A).code === codes[1] && etat(A).erreur === '', 'code changé pendant l\'envoi : l\'ancien envoi ne touche pas au nouveau');

  /* ---------- Arrêter ---------- */
  raz(); A = await actif(base()); N = A.nuage; S.panne = () => 'coupe'; ok(await erreurDe(N.arreter()) === 'reseau' && N.actif(), 'arrêt sans réseau : rien d\'oublié');
  S.panne = null; const course = N.envoyer(); await N.arreter(); await course; await partir(A); ok(!Object.keys(S.base).length && !etat(A) && jours(A) === 3, 'arrêt : serveur vide, code oublié, journal gardé');

  /* ---------- Récupérer ---------- */
  raz(); A = await actif(base()); code = etat(A).code; id = (await A.nuage.cles(code)).id; let B = telephone();
  ok(await erreurDe(B.nuage.chercher(B.nuage.nouveauCode())) === 'vide', 'code faux : aucun journal');
  S.panne = () => 'coupe'; ok(await erreurDe(B.nuage.chercher(code)) === 'reseau', 'sans réseau'); S.panne = null;
  let t = await B.nuage.chercher(code); B.db.fusion(t[0].data); ok(JSON.stringify(B.db.data.days) === JSON.stringify(A.db.data.days) && B.db.data.profile.name === 'Zoé', 'téléphone neuf : tout revient');
  B.nuage.demarrer(code); await B.nuage.envoyer(); ok(!etat(B).conflit && !etat(B).attente, 'même code repris sans fausse alerte');
  B = telephone({ profile: { name: 'Léa' }, days: { '2026-12-01': J('plus récent', 9e15), '2026-11-30': J('seul ici') } }); B.db.fusion((await B.nuage.chercher(code))[0].data);
  ok(jours(B) === 4 && B.db.data.days['2026-12-01'].journal.victoires[0] === 'plus récent' && B.db.data.profile.name === 'Léa', 'téléphone déjà utilisé : rien d\'effacé');
  S.base[id].jour = abime; ok((await B.nuage.chercher(code)).length === 2, 'copie du jour abîmée : les deux autres servent');
  S.base[id].semaine = S.base[id].mois = abime; ok(await erreurDe(B.nuage.chercher(code)) === 'abime', 'tout abîmé : dit clairement');
  // Journal d'une ancienne version, avec des champs inconnus
  raz(); const vieux = { profile: { name: 'Ana', inconnu: 1 }, days: { '2026-12-01': { journal: { fun: 'vieux' }, humeur: { niveau: 4 }, autre: 2 } } };
  A = await actif(vieux); B = telephone(); B.db.fusion((await B.nuage.chercher(etat(A).code))[0].data); ok(JSON.stringify(B.db.data.days) === JSON.stringify(A.db.data.days) && B.db.data.days['2026-12-01'].autre === 2, 'anciennes données : sauvées et rendues telles quelles');

  /* ---------- Alerte, état illisible ---------- */
  raz(); A = await actif(base()); const plus = Date.now() + 15 * 864e5; ok(A.nuage.alerte(plus) === '', 'rien à envoyer depuis 15 jours : pas d\'alerte');
  S.panne = () => 'coupe'; await A.nuage.envoyer(); ok(A.nuage.alerte() === '' && A.nuage.alerte(plus) === 'retard', '15 jours sans réussite : alerte'); S.panne = null;
  A._bac.localStorage.setItem(A.nuage.KEY, '{cassé'); ok(!A.nuage.actif() && await A.nuage.envoyer() === false, 'état illisible : éteinte, sans erreur');

  /* ---------- Historique repris, puis retiré ---------- */
  const hist = { format: 'en-soi-historique', version: 1, source: 'Santé', jours: { '2025-01-01': 5, '2025-01-02': 7 } };
  raz(); A = await actif(base()); const nb = jours(A); A.historique.ajouter(hist); await partir(A);
  ok(jours(A) === nb + 2 && Object.keys((await copie(A, 'jour')).days).length === nb + 2, 'historique repris : dans la copie en ligne');
  A.historique.retirer(); await partir(A);
  const restes = await A.nuage.chercher(etat(A).code);
  ok(restes.length > 1 && restes.every((c) => !/"reprise"/.test(JSON.stringify(c.data))) && jours(A) === nb && !etat(A).conflit && !etat(A).retraits.length, 'historique retiré : enlevé de toutes les copies, sans fausse alerte');
  A.historique.ajouter(hist); await partir(A); ok(Object.keys((await copie(A, 'jour')).days).length === nb + 2, 'historique remis : de nouveau en ligne');

  console.log(fails ? fails + ' échec(s)' : 'nuage : tout est bon');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ÉCHEC : arrêt', e); process.exit(1); });
