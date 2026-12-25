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
    // Pour VoiceOver et le clavier : retenir le bouton d'où l'on vient, cacher le fond, entrer dans la fenêtre.
    if (!bd.classList.contains('open')) this._retour = this._dernier;
    bd.classList.add('open'); if (App.figer) App.figer(550);
    document.body.style.overflow = 'hidden';
    this._fond(true); this._nommer(panel);
    if (panel.focus) panel.focus({ preventScroll: true });
  },
  _fond(cache) { ['main', 'tabbar', 'updateBar'].forEach((id) => { const e = document.getElementById(id); if (e) e.inert = cache; }); },
  /* Le titre de la fenêtre devient son nom, lu à l'ouverture. */
  _nommer(panel) { const h = panel.querySelector && panel.querySelector('h2'); if (h) { h.id = 'sheetTitre'; panel.setAttribute('aria-labelledby', 'sheetTitre'); } else if (panel.removeAttribute) panel.removeAttribute('aria-labelledby'); },
  /* Remet le curseur sur le même bouton après un redessin ([act, arg]). */
  _viser(zone, r) { const b = r && Array.from(zone.querySelectorAll('[data-act]')).find((e) => e.dataset.act === r[0] && (e.dataset.arg || '') === r[1]); if (b) b.focus({ preventScroll: true }); return !!b; },
  closeSheet() {
    const bd = typeof document !== 'undefined' && document.getElementById('sheetBackdrop');
    if (!bd || !bd.classList.contains('open')) return;
    bd.classList.remove('open'); if (App.figer) App.figer(400);
    document.body.style.overflow = '';
    this._fond(false);
    this._viser(document.getElementById('main'), this._retour);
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
  /* Choix en rangée (Mois | Année, sommeil, énergie, réglages…) : la pastille glisse de l'ancien choix au nouveau.
     Marche pour tout groupe .segmented ou .scale5, que l'action redessine l'écran ou non. */
  _choisi: (g) => g.querySelector('button.active, button.on'),
  _place: (b) => ({ x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight }), // sans l'effet d'appui, qui rétrécit le bouton
  _enVol(g) { const p = g.querySelector('.gliss'); if (!p) return null; const a = g.getBoundingClientRect(), r = p.getBoundingClientRect(); return { x: r.left - a.left, y: r.top - a.top }; },
  avantChoix(el) {
    const g = el.closest && el.closest('.segmented, .scale5'); if (!g || App.calme()) return null;
    const b = this._choisi(g); return { nom: g.getAttribute('aria-label'), de: this._enVol(g) || (b && this._place(b)), arg: b && b.dataset.arg, feuille: !!g.closest('.sheet-panel') };
  },
  glisserChoix(ch) {
    const zone = document.querySelector(ch.feuille ? '.sheet-backdrop.open .sheet-panel' : '#main'); if (!zone) return;
    const g = Array.from(zone.querySelectorAll('.segmented, .scale5')).find((e) => e.getAttribute('aria-label') === ch.nom), b = g && this._choisi(g);
    if (!b || b.dataset.arg === ch.arg) return;
    g.querySelectorAll('.gliss').forEach((e) => e.remove()); g.querySelectorAll('.vise').forEach((e) => e.classList.remove('vise'));
    const a = this._place(b), p = document.createElement('span'), dx = ch.de ? ch.de.x - a.x : 0, dy = ch.de ? ch.de.y - a.y : 0;
    p.className = 'gliss'; p.setAttribute('aria-hidden', 'true');
    ['left:x', 'top:y', 'width:w', 'height:h'].forEach((k) => { const [css, v] = k.split(':'); p.style[css] = a[v] + 'px'; });
    g.appendChild(p); b.classList.add('vise');
    // Plus le trajet est long, plus le ressort est retenu : la pastille ne doit pas sortir de sa rangée.
    const loin = Math.hypot(dx, dy) > 75, an = p.animate(ch.de ? [{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }] : [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 450, easing: 'cubic-bezier(.3, ' + (loin ? 1.2 : 1.35) + ', .5, 1)', id: 'choix' });
    an.onfinish = an.oncancel = () => {
      // Le bouton reprend sa couleur AVANT que la bulle parte, sans fondu : sinon un trou d'un instant (clignotement).
      b.classList.add('net'); b.classList.remove('vise'); void b.offsetWidth; p.remove(); setTimeout(() => b.classList.remove('net'), 60);
    };
  },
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
  App.ui._dernier = [el.dataset.act, el.dataset.arg || ''];
  const fn = App.actions[el.dataset.act];
  if (fn) { const ch = App.ui.avantChoix(el); fn(el.dataset.arg, el, e); if (ch) App.ui.glisserChoix(ch); }
  else console.error('Action inconnue : ' + el.dataset.act); // repéré par les tests (erreur de console)
});

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') App.ui.closeSheet(); if (e.key === 'Tab') document.documentElement.classList.remove('doigt'); });
  document.addEventListener('pointerdown', () => document.documentElement.classList.add('doigt'), { passive: true });
}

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
