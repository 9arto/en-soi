/* En soi — onglet « Mois » : arrive dans la prochaine version (lot 3). */
window.App = window.App || {};
App.tabs = App.tabs || {};
(() => {
  const soon = (titre, texte, lv) => '<div class="screen-head"><div class="kicker">' + titre + '</div>'
    + '<button type="button" class="btn-round" aria-label="Profil" data-act="profil.open">' + App.icon('user') + '</button></div>'
    + '<section class="card soon"><div class="sph s96 ' + lv + '" aria-hidden="true"></div><h1 class="h2">' + titre + '</h1><p class="muted mt-8">' + texte + '</p></section>';
  App.tabs.mois = { title: 'Mois', icon: 'calendar', render: () => soon('Mois', 'Le calendrier de sphères et vos statistiques arrivent bientôt.', 'lv-9') };
})();
