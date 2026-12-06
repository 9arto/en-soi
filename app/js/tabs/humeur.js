/* En soi — onglet « Humeur » : émotions, ce qui affecte, sommeil, énergie, jauge 1–10,
   puis la carte « spectre lumineux » de la journée. Même jour que le Journal (rattraper hier compris). */
window.App = window.App || {};
App.tabs = App.tabs || {};
(() => {
  const H = () => App.HUMEUR;
  const yday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const fmtDate = (s) => new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  App.tabs.humeur = {
    title: 'Humeur', icon: 'sun',
    editing: false, justSaved: false,
    day() { return App.tabs.journal.current(); },
    /* Saisie en cours : brouillon, sinon l'humeur enregistrée (pour « Modifier »), sinon vide. */
    draft() {
      const d = this.day(), md = App.db.data.moodDrafts;
      if (!md[d]) md[d] = App.db.humeur((App.db.day(d) && App.db.day(d).humeur) || {});
      return md[d];
    },
    render() {
      const esc = App.ui.esc, t = (s) => App.voix.t(s), day = this.day(), isToday = day === App.ui.today();
      const saved = App.db.day(day) && App.db.day(day).humeur;
      let h = '<div class="screen-head"><div class="kicker">' + esc(fmtDate(day)) + '</div><div class="head-btns">'
        + '<button type="button" class="btn-round" aria-label="Respirer une minute" data-act="soin.respirer">' + App.icon('wind') + '</button>'
        + '<button type="button" class="btn-round" aria-label="Profil" data-act="profil.open">' + App.icon('user') + '</button></div></div>';
      if (!isToday) h += '<button type="button" class="btn-link" data-act="journal.today">' + App.icon('chevron-left') + 'Revenir à aujourd\'hui</button>';
      if (saved && saved.niveau && !this.editing) return h + this.card(saved) + this.soutien(day, saved);

      const p = App.voix.profile(), m = this.draft();
      h += '<h1 class="hello hello-q">' + esc(t(isToday ? 'Comment {te sens-tu|vous sentez-vous}' + (p.name ? ', ' + p.name : '') + ' ?' : (day === yday() ? 'Comment était hier ?' : 'Comment était cette journée ?'))) + '</h1>';
      const chip = (id, label, on) => '<button type="button" class="chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-act="humeur.tog" data-arg="' + id + '">' + esc(label) + '</button>';
      // Émotions
      h += '<section class="card mt-14"><h2 class="h2">Ma palette d\'émotions</h2>' + H().EMOTIONS.map((g) => '<div class="grp">' + g.titre + '</div><div class="chips">'
        + g.items.map(([id, l]) => chip(id, t(l), m.emotions.includes(id))).join('') + '</div>').join('') + '</section>';
      // Ce qui affecte
      h += '<section class="card"><h2 class="h2">' + esc(t('Ce qui m\'a le plus [affectée|affecté|affecté·e] aujourd\'hui')) + '</h2>'
        + H().ASPECTS.map((g) => '<div class="chips chips-grp">' + g.map(([id, l]) => chip(id, l, m.aspects.includes(id))).join('') + '</div>').join('') + '</section>';
      // Sommeil et énergie
      const scale = (k, ico, titre, labels) => '<div class="scale-head"><span class="h2 scale-t">' + App.icon(ico) + titre + '</span><span class="muted">' + esc(m[k] ? labels[m[k] - 1] : '') + '</span></div>'
        + '<div class="scale5" role="group" aria-label="' + titre + '">' + [1, 2, 3, 4, 5].map((n) => '<button type="button" class="' + (m[k] === n ? 'on' : '') + '" aria-pressed="' + (m[k] === n)
          + '" aria-label="' + titre + ' ' + n + ' sur 5 : ' + labels[n - 1] + '" data-act="humeur.note" data-arg="' + k + ':' + n + '">' + n + '</button>').join('') + '</div>';
      h += '<section class="card">' + scale('sommeil', 'moon', 'Sommeil', H().SOMMEIL) + '<div class="mt-14"></div>' + scale('energie', 'zap', 'Énergie', H().ENERGIE) + '</section>';
      // Jauge
      const nv = m.niveau, N = H().NIVEAUX;
      h += '<section class="card"><h2 class="h2">Comment était ma journée ?</h2><div class="gauge" role="group" aria-label="Note de la journée sur 10">'
        + Array.from({ length: 10 }, (_, i) => i + 1).map((n) => '<button type="button" class="g lv-' + n + (nv === n ? ' on' : '') + '" aria-pressed="' + (nv === n) + '" aria-label="' + n + ' sur 10 : ' + N[n][0]
          + '" data-act="humeur.niveau" data-arg="' + n + '">' + n + '</button>').join('') + '</div>'
        + (nv ? '<div class="gauge-info"><div class="sph lv-' + nv + '" aria-hidden="true"></div><div><div class="gauge-t">' + esc(N[nv][0]) + '</div><div class="muted">' + esc(t(N[nv][1])) + '</div></div></div>'
          : '<p class="muted mt-14">Choisissez un niveau pour voir ce qu\'il représente.</p>')
        + '</section>'
        + '<button type="button" class="btn-primary btn-block"' + (nv ? '' : ' disabled') + ' data-act="humeur.save">' + App.icon('check') + 'Valider ma journée</button>'
        + (this.editing ? '<button type="button" class="btn-link btn-block mt-8" data-act="humeur.cancel">Annuler</button>' : '');
      return h;
    },
    /* Carte « spectre lumineux ». */
    card(m) {
      const esc = App.ui.esc, t = (s) => App.voix.t(s), N = H().NIVEAUX, n = m.niveau, anim = this.justSaved;
      this.justSaved = false;
      const tags = (arr) => arr.map((id) => '<span class="tag">' + esc(H().label(id)) + '</span>').join('');
      let h = '<section class="card spec lv-' + n + (anim ? ' reveal' : '') + '">'
        + '<div class="kicker muted-k">Niveau ' + n + ' sur 10</div>'
        + '<div class="orb' + (anim ? ' lit' : '') + '"><div class="sph s150 lv-' + n + '" aria-hidden="true"></div></div>'
        + '<h1 class="hello spec-t">' + esc(N[n][0]) + '</h1><p class="lead">' + esc(t(N[n][1])) + '</p>';
      if (m.emotions.length) h += '<div class="spec-sep"></div><div class="kicker">Émotions</div><div class="tags">' + tags(m.emotions) + '</div>';
      if (m.aspects.length) h += '<div class="kicker mt-14">' + esc(t('Ce qui m\'a [affectée|affecté|affecté·e]')) + '</div><div class="tags">' + tags(m.aspects) + '</div>';
      if (m.sommeil || m.energie) h += '<div class="spec-foot">'
        + (m.sommeil ? '<span>' + App.icon('moon') + esc(H().SOMMEIL[m.sommeil - 1]) + '</span>' : '')
        + (m.energie ? '<span>' + App.icon('zap') + esc(H().ENERGIE[m.energie - 1]) + '</span>' : '') + '</div>';
      return h + '<button type="button" class="btn-link btn-block mt-14" data-act="humeur.edit">' + App.icon('pencil') + 'Modifier</button></section>';
    },
    /* Journée difficile (≤ 4) : 3114 si besoin, respiration, pot à bonheurs. */
    soutien(day, m) {
      if (m.niveau > 4) return '';
      const t = (s) => App.voix.t(s);
      return (App.soin.aide(day) ? App.soin.aideCard() : '')
        + '<section class="card"><div class="kicker">' + App.ui.esc(t('Pour {toi|vous}, maintenant')) + '</div>'
        + '<p class="muted mt-8">Une minute à respirer avec la sphère, ça peut faire du bien.</p>'
        + '<button type="button" class="btn-secondary btn-block mt-14" data-act="soin.respirer">' + App.icon('wind') + 'Respirer une minute</button></section>'
        + App.soin.potCard(day);
    },
    save() {
      const day = this.day();
      if (!App.db.saveHumeur(day, this.draft())) { App.ui.toast('Choisissez d\'abord un niveau.'); return; }
      this.editing = false; this.justSaved = true;
      App.render(); window.scrollTo(0, 0);
    }
  };

  const store = () => App.db.save();
  App.actions['humeur.tog'] = (id, el) => {
    const m = App.tabs.humeur.draft(), k = App.HUMEUR.famille(id) ? 'emotions' : 'aspects', i = m[k].indexOf(id);
    if (i >= 0) m[k].splice(i, 1); else m[k].push(id);
    store();
    // Bascule directe (pas de redessin : l'écran ne saute pas).
    el.classList.toggle('on', i < 0); el.setAttribute('aria-pressed', String(i < 0));
  };
  App.actions['humeur.note'] = (arg) => { const [k, n] = arg.split(':'), m = App.tabs.humeur.draft(); m[k] = m[k] === +n ? 0 : +n; store(); App.render(); };
  App.actions['humeur.niveau'] = (n) => { App.tabs.humeur.draft().niveau = +n; store(); App.render(); };
  App.actions['humeur.save'] = () => App.tabs.humeur.save();
  App.actions['humeur.edit'] = () => { const t = App.tabs.humeur, d = t.day(); delete App.db.data.moodDrafts[d]; t.editing = true; App.render(); window.scrollTo(0, 0); };
  App.actions['humeur.cancel'] = () => { const t = App.tabs.humeur; delete App.db.data.moodDrafts[t.day()]; store(); t.editing = false; App.render(); };
})();
