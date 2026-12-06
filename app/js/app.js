/* En soi — démarrage et navigation. */
window.App = window.App || {};
App.VERSION = '0.4.0'; // à augmenter en même temps que VERSION dans sw.js
App.TABS = ['journal', 'humeur', 'mois'];
App.current = 'journal';
App.render = function () {
  const t = App.tabs[App.current];
  document.getElementById('main').innerHTML = t.render();
  document.getElementById('tabbar').innerHTML = App.TABS.map((k) => '<button type="button" class="' + (k === App.current ? 'active' : '') + '"'
    + (k === App.current ? ' aria-current="page"' : '') + ' data-act="go" data-arg="' + k + '">' + App.icon(App.tabs[k].icon) + App.tabs[k].title + '</button>').join('');
};
App.go = function (tab) { App.current = tab; App.render(); window.scrollTo(0, 0); };
App.actions.go = (tab) => App.go(tab);

/* Écrans et fenêtres passés à l'audit (outil app/_apercu/audit.js, non publié). Ajouter chaque nouvel écran ici. */
window.AUDIT_SCREENS = [
  ['Journal à remplir', () => { App.tabs.journal.editing = true; App.go('journal'); }],
  ['Journal rempli', () => { App.tabs.journal.editing = false; App.go('journal'); }],
  ['Humeur à remplir', () => { App.tabs.humeur.editing = true; App.go('humeur'); }],
  ['Humeur : carte', () => { App.tabs.humeur.editing = false; App.go('humeur'); }],
  ['Mois', () => { App.tabs.mois.annee = null; App.go('mois'); }],
  ['Mois précédent', () => App.actions['mois.nav']('-1')],
  ['Jour passé (journal)', () => { const d = new Date(); d.setDate(d.getDate() - 3); App.actions['mois.day'](d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')); }],
  ['Profil', () => App.tabs.profil.open()]
];

(function init() {
  App.db.load();
  App.render();
  // Météo (si une ville est choisie) : met à jour la phrase d'accueil quand elle arrive.
  App.meteo.refresh(() => { if (App.current === 'journal') App.render(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { App.render(); App.meteo.refresh(() => App.render()); } });
  App.update.init();
})();
