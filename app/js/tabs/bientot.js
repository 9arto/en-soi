/* En soi — onglets « Humeur » et « Mois » : arrivent dans les prochaines versions (lots 2 et 3). */
window.App = window.App || {};
App.tabs = App.tabs || {};
(() => {
  const soon = (titre, texte, lv) => '<div class="screen-head"><div class="kicker">' + titre + '</div>'
    + '<button type="button" class="btn-round" aria-label="Profil" data-act="profil.open">' + App.icon('user') + '</button></div>'
    + '<section class="card soon"><div class="sph s96 ' + lv + '" aria-hidden="true"></div><h1 class="h2">' + titre + '</h1><p class="muted mt-8">' + texte + '</p></section>';
  App.tabs.humeur = { title: 'Humeur', icon: 'sun', render: () => soon('Humeur', 'Émotions, sommeil, énergie et la jauge de votre journée arrivent dans la prochaine version.', 'lv-7') };
  App.tabs.mois = { title: 'Mois', icon: 'calendar', render: () => soon('Mois', 'Le calendrier de sphères et vos statistiques arrivent bientôt.', 'lv-9') };
})();
