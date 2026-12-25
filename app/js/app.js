/* En soi — démarrage et navigation. */
window.App = window.App || {};
App.VERSION = '0.18.0'; // à augmenter en même temps que VERSION dans sw.js
App.TABS = ['journal', 'humeur', 'mois', 'moi'];
App.current = 'journal';
/* Animations d'entrée : seulement quand on arrive sur un écran (App._entree), pas à chaque redessin
   (cocher un choix ne doit pas tout refaire bouger). Réglage iPhone « Réduire les animations » respecté (CSS + calme()).
   'cascade' = ouverture de l'appli et accueil guidé ; 'glisse' = changement d'onglet ; true = même écran, autre contenu. */
App._entree = 'cascade';
App.calme = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
App.entrer = function (main, genre) {
  main.classList.remove('enter', 'cascade', 'bulles'); void main.offsetWidth;
  main.classList.add('enter'); if (genre === 'cascade') main.classList.add('cascade'); else if (genre === true) main.classList.add('bulles');
  clearTimeout(App._te); App._te = setTimeout(() => main.classList.remove('enter', 'cascade', 'bulles'), 1600);
  // La moyenne du mois compte jusqu'à sa valeur.
  const n = main.querySelector('.big-n[data-v]');
  if (n && !App.calme()) {
    const fin = +n.dataset.v, t0 = performance.now();
    const pas = (t) => { const k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3); n.textContent = App.ui.fmtNum(fin * e, 1); if (k < 1 && n.isConnected) requestAnimationFrame(pas); };
    n.textContent = '0'; requestAnimationFrame(pas);
  }
};
App.render = function () {
  const main = document.getElementById('main'), entree = App._entree;
  App._entree = false;
  // Première ouverture : accueil guidé en plein écran, sans barre d'onglets.
  const onb = App.bienvenue && App.bienvenue.actif;
  document.body.classList.toggle('onb-on', !!onb);
  if (onb) { main.innerHTML = App.bienvenue.render(); App.barre(false); if (entree) App.entrer(main, entree); return; }
  const t = App.tabs[App.current];
  const html = t.render(), part = entree === 'glisse' && App._sens && !App.calme() ? App.partir(main) : null;
  main.innerHTML = html;
  if (t.apres) t.apres();
  if (entree) App.entrer(main, entree);
  if (part) App.glisser(main, part, App._sens);
  App.barre(true);
};
/* Barre d'onglets : construite une seule fois, puis mise à jour sur place (sinon la pastille ne peut pas glisser). */
App.barre = function (visible) {
  const nav = document.getElementById('tabbar');
  if (!visible) { nav.innerHTML = ''; return; }
  if (!nav.childElementCount) nav.innerHTML = '<span class="lens" aria-hidden="true"></span>' + App.TABS.map((k) => '<button type="button" aria-label="' + App.tabs[k].title + '" data-act="go" data-arg="' + k + '">' + App.icon(App.tabs[k].icon) + '</button>').join('');
  const lens = nav.querySelector('.lens'), i = String(App.TABS.indexOf(App.current)), bouge = lens.dataset.i != null && lens.dataset.i !== i;
  const avant = bouge && !App.calme() ? lens.getBoundingClientRect() : null;
  lens.dataset.i = i; lens.style.setProperty('--i', i);
  nav.querySelectorAll('button').forEach((b) => {
    const on = b.dataset.arg === App.current;
    b.classList.toggle('active', on); b.classList.toggle('bump', on && bouge);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (avant) App.couler(nav, lens, avant);
};
/* La pastille coule d'un onglet à l'autre : UN seul mouvement continu, calculé d'avance. Son bord avant part vite, son bord
   arrière suit (elle s'étire puis se reprend), avec un léger rebond. Les bords ne sortent jamais de la barre.
   Part de l'endroit où elle EST, même touchée en plein trajet. */
App.ressort = (w, z) => (t) => { const d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + z * w / d * Math.sin(d * t)); };
App.couler = function (nav, lens, r) {
  lens.getAnimations().forEach((a) => a.cancel());
  const n = nav.getBoundingClientRect(), f = lens.getBoundingClientRect(), droite = f.left > r.left, vite = App.ressort(17, .76), suit = App.ressort(14, .84), K = [], N = 36, D = .62;
  for (let k = 0; k <= N; k++) {
    const t = D * k / N, a = k === N ? 1 : vite(t), b = k === N ? 1 : suit(t);
    const g = Math.max(n.left + 1.5, r.left + (f.left - r.left) * (droite ? b : a)), d = Math.min(n.right - 1.5, r.right + (f.right - r.right) * (droite ? a : b));
    const sx = (d - g) / f.width, x = (g + d) / 2 - (f.left + f.width / 2) + (f.left - n.left - lens.offsetLeft);
    K.push({ transform: 'translateX(' + x.toFixed(2) + 'px) scale(' + sx.toFixed(4) + ',' + (1 - Math.max(-.1, sx - 1) * .35).toFixed(4) + ')' });
  }
  lens.animate(K, { duration: D * 1000, id: 'pastille' });
};
/* Pendant un grand mouvement, les reflets des sphères se mettent en pause : l'iPhone ne redessine que ce qui bouge. */
App.figer = function (ms) { const c = document.documentElement.classList; c.add('fige'); clearTimeout(App._tf); App._tf = setTimeout(() => c.remove('fige'), ms); };
/* L'écran glisse dans le sens de l'onglet touché : l'ancien part d'un côté pendant que le nouveau arrive de l'autre.
   L'ancien contenu est déplacé (pas recopié) dans un calque sans identifiants, invisible pour VoiceOver, retiré à la fin. */
App.partir = function (main) {
  document.querySelectorAll('.sortant').forEach((e) => e.remove()); // touchers rapides : jamais deux anciens écrans
  main.getAnimations().forEach((a) => { if (a.id === 'ecran') a.cancel(); });
  const r = main.getBoundingClientRect(), c = document.createElement('div'), s = document.createElement('div');
  c.className = 'sortant'; c.setAttribute('aria-hidden', 'true'); c.inert = true;
  s.className = 'container'; s.style.width = r.width + 'px'; s.style.left = r.left + 'px'; s.style.top = r.top + 'px';
  while (main.firstChild) s.appendChild(main.firstChild);
  s.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
  c.appendChild(s); return c;
};
App.glisser = function (main, part, sens) {
  App.figer(400);
  document.body.insertBefore(part, document.getElementById('tabbar'));
  const c = 'cubic-bezier(.2, .8, .2, 1)';
  const a = part.firstChild.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(' + (-30 * sens) + '%)', opacity: 0 }], { duration: 240, easing: c, fill: 'forwards', id: 'ecran-ancien' });
  a.onfinish = a.oncancel = () => part.remove();
  main.animate([{ transform: 'translateX(' + (40 * sens) + '%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: c, id: 'ecran' });
};
App.go = function (tab) {
  App._sens = Math.sign(App.TABS.indexOf(tab) - App.TABS.indexOf(App.current));
  App.current = tab; App._entree = 'glisse'; App.render(); window.scrollTo(0, 0);
};
App.actions.go = (tab) => App.go(tab);

/* Écrans et fenêtres passés à l'audit (outil app/_apercu/audit.js, non publié). Ajouter chaque nouvel écran ici. */
/* Affiche un écran de la sauvegarde en ligne avec un état d'exemple, sans rien enregistrer ni envoyer. */
const auditNuage = (etat, f) => () => {
  const N = App.nuage, avant = { possible: N.possible, actif: N.actif, etat: N.etat };
  Object.assign(N, { possible: () => true, actif: () => !!etat.on, etat: () => Object.assign({ code: '7KQMX4TD9HRA2WVEPN63JCY8', on: true, n: 107, ok: Date.now() }, etat) });
  try { f(); } finally { Object.assign(N, avant); }
};
const pageNuage = (page, etat) => auditNuage(Object.assign({ on: true }, etat), () => App.tabs.profil.open(page));
window.AUDIT_SCREENS = [
  ['Journal à remplir', () => { App.tabs.journal.editing = true; App.go('journal'); }],
  ['Journal rempli', () => { App.tabs.journal.editing = false; App.go('journal'); }],
  ['Humeur à remplir', () => { App.tabs.humeur.editing = true; App.go('humeur'); }],
  ['Humeur : tout déplié', () => { const T = App.tabs.humeur; T.editing = true; T.tout = { emotions: true, aspects: true }; App.go('humeur'); T.tout = { emotions: false, aspects: false }; }],
  ['Humeur : carte', () => { App.tabs.humeur.editing = false; App.go('humeur'); }],
  ['Mois', () => { App.tabs.mois.annee = null; App.tabs.mois.vue = 'mois'; App.go('mois'); }],
  ['Mois avec les notes', () => { App.db.data.profile.notes = true; App.go('mois'); App.db.data.profile.notes = false; }],
  ['Mois précédent', () => App.actions['mois.nav']('-1')],
  ['Jour passé (journal)', () => { const d = new Date(); d.setDate(d.getDate() - 3); App.actions['mois.day'](d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')); }],
  ['Pour moi', () => { App.ui.closeSheet(); App.go('moi'); }],
  ['Réglages', () => App.tabs.profil.open()],
  ['Réglages : vous', () => App.tabs.profil.open('vous')],
  ['Réglages : voix', () => App.tabs.profil.open('voix')],
  ['Réglages : anniv', () => App.tabs.profil.open('anniv')],
  ['Réglages : couleurs', () => App.tabs.profil.open('couleurs')],
  ['Réglages : meteo', () => App.tabs.profil.open('meteo')],
  ['Réglages : sante', () => App.tabs.profil.open('sante')],
  ['Réglages : sauvegarde', () => App.tabs.profil.open('sauvegarde')],
  ['Reprendre un historique', () => { App.ui.closeSheet(); App.historique.demander({ format: 'en-soi-historique', version: 1, source: 'Santé', jours: { '2024-01-08': 7, '2024-01-09': 4, [Object.keys(App.db.data.days).sort().pop()]: 5 } }); }],
  ['Réglages : retirer l\'historique', () => App.tabs.profil.open('historique')],
  ['Réglages : mot de passe', () => App.tabs.profil.open('chiffrer')],
  ['Réglages : tout effacer', () => App.tabs.profil.open('effacer')],
  ['Ouvrir une sauvegarde protégée', () => App.tabs.profil.demanderMdp({})],
  ['Effacer un jour', () => { App.ui.closeSheet(); App.actions['donnees.jour'](Object.keys(App.db.data.days).sort().pop()); }],
  ['Sauvegarde en ligne : éteinte', pageNuage('sauvegarde', { on: false })],
  ['Sauvegarde en ligne : à l\'abri', pageNuage('sauvegarde')],
  ['Sauvegarde en ligne : en échec', pageNuage('sauvegarde', { erreur: 'plein' })],
  ['Sauvegarde en ligne : à vérifier', pageNuage('sauvegarde', { conflit: { j: 3, l: 0 } })],
  ['Sauvegarde en ligne : avant', pageNuage('nuageAvant')],
  ['Sauvegarde en ligne : code', pageNuage('nuageCode', { on: false })],
  ['Sauvegarde en ligne : vérification', pageNuage('nuageVerif')],
  ['Sauvegarde en ligne : remplacer', pageNuage('nuageForcer')],
  ['Sauvegarde en ligne : arrêter', pageNuage('nuageArret')],
  ['Sauvegarde en ligne : tout effacer', pageNuage('effacer')],
  ['Retrouver mon journal', auditNuage({ on: false }, () => { const N = App.nuage; N.retrouver(); N.choix = 0; N.trouve = { code: '', copies: [{ le: Date.now(), n: 107 }, { le: Date.now() - 9 * 864e5, n: 98 }] }; document.getElementById('nuTrouve').innerHTML = N.trouveHtml(); N.trouve = null; })],
  ['J\'ai déjà une sauvegarde', () => App.actions['nuage.dejaUne']()],
  ['Réglages : aide', () => App.tabs.profil.open('aide')],
  ['Ajouter une émotion', () => { App.ui.closeSheet(); App.go('humeur'); App.actions['humeur.ajout']('e:agreable'); }],
  ['Mes choix', () => { App.ui.closeSheet(); App.actions['humeur.gerer'](); }],
  ['Guide Raccourci', () => { App.ui.closeSheet(); App.sante.guide(); }],
  ['Coller depuis Santé', () => { App.ui.closeSheet(); App.db.data.profile.sante = true; App.tabs.humeur.editing = true; App.go('humeur'); App.actions['sante.coller'](); }],
  ['Respiration', () => { App.ui.closeSheet(); App.soin.respirer(); }],
  ['Pot à bonheurs', () => { App.ui.closeSheet(); App.pots.ouvrir('bonheurs'); }],
  ['Pot à fun facts', () => App.pots.ouvrir('fun')],
  ['Pot : tout voir', () => App.pots.tout('fun')],
  ['Lettres du mois', () => App.actions['moi.lettresMois']()],
  ['Mes affirmations', () => { App.ui.closeSheet(); App.mots.liste(); }],
  ['Lettres à moi-même', () => { App.ui.closeSheet(); App.mots.lettresSheet(); }],
  ['Mon année', () => { App.ui.closeSheet(); App.tabs.mois.vue = 'annee'; App.go('mois'); }],
  ['Recherche', () => { App.tabs.mois.vue = 'mois'; App.go('mois'); App.recul.rechercher(); const e = document.getElementById('chTxt'); e.value = 'a'; e.dispatchEvent(new Event('input', { bubbles: true })); }],
  ['Accueil 1', () => { App.ui.closeSheet(); App.bienvenue.actif = true; App.bienvenue.etape = 0; App.render(); }],
  ['Accueil 2', () => { App.bienvenue.etape = 1; App.render(); }],
  ['Accueil 3', () => { App.bienvenue.etape = 2; App.render(); }],
  ['Accueil 4', () => { App.bienvenue.etape = 3; App.render(); }],
  ['Accueil 5', () => { App.bienvenue.etape = 4; App.render(); }],
  ['Fin de l\'accueil', () => { App.bienvenue.actif = false; App.render(); }]
];

(function init() {
  App.db.load();
  App.bienvenue.init();
  App.render();
  // Météo (si une ville est choisie) : met à jour la phrase d'accueil quand elle arrive.
  // Seule la phrase change : redessiner l'écran fermerait le clavier pendant qu'on écrit.
  const phrase = () => { const el = document.getElementById('lead'); if (el) el.textContent = App.accueil.lead(new Date(), App.meteo.cached()); };
  App.meteo.refresh(phrase);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') {
    // Retour dans l'appli en pleine saisie, le même jour : on ne touche à rien.
    const a = document.activeElement, J = App.tabs.journal;
    if (!(a && a.closest && a.closest('#journalForm') && J.jour === J.current())) App.render();
    App.meteo.refresh(phrase);
    App.nuage.reprendre();
  } });
  App.nuage.reprendre();
  App.update.init();
})();
