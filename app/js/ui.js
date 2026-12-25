/* En soi — outils d'affichage. */
window.App = window.App || {};
/* Actions des boutons. La CSP interdit onclick="…" : un bouton porte data-act="nom" (et data-arg="valeur"),
   et chaque écran enregistre ses actions : App.actions['today.add'] = (arg, el, event) => { … }. */
App.actions = App.actions || {};
App.ui = {
  /* Tout texte venant de l'utilisateur passe par esc() avant d'aller dans le HTML. */
  esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
  /* Lit un nombre tapé à la française (« 1,25 ») ; null si vide ou invalide. */
  num(v) { const n = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : null; },
  /* Affiche un nombre : 2 décimales max, virgule (1,25 reste 1,25). */
  fmtNum(n, dec) { if (n == null || !isFinite(n)) return '–'; const f = Math.pow(10, dec == null ? 2 : dec); return String(Math.round(n * f) / f).replace('.', ','); },
  /* La journée dure jusqu'à 4 h du matin : écrire à 0 h 30, c'est encore raconter la soirée. */
  FIN_JOUR: 4,
  jourDe(date) {
    const d = new Date(date);
    if (d.getHours() < this.FIN_JOUR) d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  },
  today() { return App.ui.jourDe(new Date()); },
  /* Le même jour, en objet Date (midi). À utiliser à la place de new Date() pour tout calcul de jour, mois ou année. */
  jour() { return new Date(App.ui.today() + 'T12:00:00'); },

  /* Fenêtre du bas. opts.fit = hauteur fixe sans défilement ; opts.tall = peut monter jusque sous la bande du haut. */
  openSheet(html, opts) {
    opts = opts || {};
    const bd = document.getElementById('sheetBackdrop'), panel = bd.querySelector('.sheet-panel');
    panel.className = 'sheet-panel' + (opts.fit ? ' sheet-fit' : '') + (opts.tall ? ' sheet-tall' : '');
    panel.innerHTML = '<div class="sheet-grip" aria-hidden="true"></div>' + html;
    panel.style.transform = '';
    bd.classList.add('open');
    document.body.style.overflow = 'hidden';
  },
  closeSheet() {
    const bd = typeof document !== 'undefined' && document.getElementById('sheetBackdrop');
    if (!bd || !bd.classList.contains('open')) return;
    bd.classList.remove('open');
    document.body.style.overflow = '';
  },
  /* En-tête de fenêtre : titre + bouton fermer, et flèche de retour si « retour » (nom d'action) est donné (aria-label obligatoire sur un bouton à icône seule). */
  sheetHead(title, retour, arg) {
    return '<div class="sheet-head">' + (retour ? '<button type="button" class="btn-icon retour" aria-label="Retour" data-act="' + retour + '" data-arg="' + this.esc(arg || '') + '">' + App.icon('chevron-left') + '</button>' : '') + '<h2>' + this.esc(title) + '</h2><button type="button" class="btn-icon" aria-label="Fermer" data-act="ui.close">' + App.icon('x') + '</button></div>';
  },
  /* Ligne d'une liste : icône, libellé, valeur actuelle, flèche. À mettre dans <div class="rangees">. */
  row(icone, libelle, valeur, act, arg) {
    return '<button type="button" class="rangee" data-act="' + act + '" data-arg="' + App.ui.esc(arg || '') + '">' + App.icon(icone) + '<span class="rangee-l">' + App.ui.esc(libelle) + '</span>'
      + '<span class="rangee-v">' + App.ui.esc(valeur) + '</span>' + App.icon('chevron-right') + '</button>';
  },
  /* Zone de texte d'une ligne qui grandit avec son contenu. */
  grandir(el) { if (!el || !el.style) return; el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; },
  /* L'enregistrement a échoué : le dire franchement, ne rien laisser croire. */
  plein() { App.ui.toast(App.voix.t('Pas enregistré : la mémoire est pleine. {Exporte|Exportez} {tes|vos} données dans les Réglages.'), 6000); },
  toast(msg, ms) {
    const t = document.createElement('div');
    t.className = 'update-bar show'; t.setAttribute('role', 'status');
    t.innerHTML = '<div class="update-txt">' + this.esc(msg) + '</div>';
    document.body.appendChild(t);
    setTimeout(() => t.remove(), ms || 2500);
  }
};

App.actions['ui.close'] = () => App.ui.closeSheet();

/* Un seul écouteur pour toute l'appli : un toucher sur [data-act] lance l'action enregistrée. */
if (typeof document !== 'undefined') document.addEventListener('click', (e) => {
  const bd = document.getElementById('sheetBackdrop');
  if (e.target === bd) { App.ui.closeSheet(); return; } // toucher à côté de la fenêtre = fermer
  const el = e.target.closest && e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = App.actions[el.dataset.act];
  if (fn) fn(el.dataset.arg, el, e);
  else console.error('Action inconnue : ' + el.dataset.act); // repéré par les tests (erreur de console)
});

/* Glisser la fenêtre du bas vers le bas pour la fermer (quand son contenu est tout en haut).
   Ajouter la classe no-swipe à une zone qui doit garder le geste (curseur, carte…). */
if (typeof document !== 'undefined') (() => {
  let y0 = null, dy = 0, panel = null;
  document.addEventListener('touchstart', (e) => {
    panel = e.target.closest && e.target.closest('.sheet-panel');
    if (!panel || e.target.closest('.no-swipe, input, textarea, select, canvas') || panel.scrollTop > 0) { y0 = null; return; }
    y0 = e.touches[0].clientY; dy = 0;
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (y0 == null) return;
    const d = e.touches[0].clientY - y0;
    // Le doigt monte : on laisse le contenu défiler normalement.
    if (d < 0 && !dy) { y0 = null; return; }
    // Le doigt descend : seule la fenêtre bouge. preventDefault bloque le rebond d'iOS, qui sinon tirait
    // le contenu vers le bas DANS la fenêtre et laissait un grand vide au-dessus (06/12/2026).
    e.preventDefault();
    dy = Math.max(0, d);
    panel.style.transition = 'none';
    panel.style.transform = 'translateY(' + dy + 'px)';
  }, { passive: false });
  document.addEventListener('touchend', () => {
    if (y0 == null) return;
    panel.style.transition = ''; panel.style.transform = '';
    if (dy > 90) App.ui.closeSheet();
    y0 = null;
  });
})();
