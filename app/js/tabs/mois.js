/* En soi — onglet « Mois » : calendrier de sphères + statistiques du mois.
   Toucher un jour passé ouvre ce jour dans le Journal (mémo, ou saisie pour le rattraper). */
window.App = window.App || {};
App.tabs = App.tabs || {};
(() => {
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const COURT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const pad = (n) => String(n).padStart(2, '0');
  const fmt1 = (x) => App.ui.fmtNum(x, 1);
  const bar = (pct, cls) => '<svg class="meter" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect class="m-bg" width="100" height="8" rx="4"/><rect class="' + (cls || 'm-fg') + '" width="' + Math.max(2, pct) + '" height="8" rx="4"/></svg>';

  App.tabs.mois = {
    title: 'Mois', icon: 'calendar',
    annee: null, mois: null, vue: 'mois', an: null,
    render() {
      const esc = App.ui.esc, t = (s) => App.voix.t(s), now = App.ui.jour();
      if (this.annee == null) { this.annee = now.getFullYear(); this.mois = now.getMonth(); }
      if (this.an == null) this.an = now.getFullYear();
      const A = this.annee, M = this.mois, days = App.db.data.days, today = App.ui.today();
      const estCeMois = A === now.getFullYear() && M === now.getMonth(), vueAn = this.vue === 'annee';
      let h = '<div class="screen-head"><div class="kicker">' + (vueAn ? 'Mon année' : 'Mon mois') + '</div><div class="head-btns">'
        + '<button type="button" class="btn-round" aria-label="Chercher dans mon journal" data-act="recul.chercher">' + App.icon('search') + '</button>'
        + '<button type="button" class="btn-round" aria-label="Réglages" data-act="profil.open">' + App.icon('settings') + '</button></div></div>'
        + '<div class="segmented vue-seg" role="group" aria-label="Vue">' + [['mois', 'Mois'], ['annee', 'Année']].map(([k, l]) => '<button type="button" class="' + (this.vue === k ? 'active' : '')
          + '" aria-pressed="' + (this.vue === k) + '" data-act="mois.vue" data-arg="' + k + '">' + l + '</button>').join('') + '</div>';
      if (vueAn) return h + App.recul.vueAnnee(this.an);
      h += '<div class="month-nav"><button type="button" class="btn-round" aria-label="Mois précédent" data-act="mois.nav" data-arg="-1">' + App.icon('chevron-left') + '</button>'
        + '<h1 class="month-t">' + MOIS[M] + ' ' + A + '</h1>'
        + '<button type="button" class="btn-round" aria-label="Mois suivant" data-act="mois.nav" data-arg="1"' + (estCeMois ? ' disabled' : '') + '>' + App.icon('chevron-right') + '</button></div>';

      const notes = App.db.data.profile.notes;
      // Calendrier (semaine du lundi au dimanche)
      const nb = new Date(A, M + 1, 0).getDate(), decal = (new Date(A, M, 1).getDay() + 6) % 7;
      let cal = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((w) => '<div class="cal-w" aria-hidden="true">' + w + '</div>').join('') + '<div></div>'.repeat(decal);
      for (let d = 1; d <= nb; d++) {
        const iso = A + '-' + pad(M + 1) + '-' + pad(d), j = days[iso], nv = j && j.humeur && j.humeur.niveau, ecrit = j && j.journal;
        const lbl = d + ' ' + MOIS[M] + ' : ' + (nv ? App.HUMEUR.NIVEAUX[nv][0] + ', ' + nv + ' sur 10' : ecrit ? 'journal écrit' : 'rien de noté');
        const sph = nv ? '<span class="sph s30 lv-' + nv + (notes ? ' nt' : '') + '">' + (notes ? nv : '') + '</span>' : '<span class="cal-empty' + (ecrit ? ' ecrit' : '') + '"></span>';
        cal += iso > today ? '<div class="cal-d futur"><span class="cal-n">' + d + '</span></div>'
          : '<button type="button" class="cal-d' + (iso === today ? ' auj' : '') + '" aria-label="' + esc(lbl) + '" data-act="mois.day" data-arg="' + iso + '"><span class="cal-n">' + d + '</span>' + sph + '</button>';
      }
      h += '<section class="card cal">' + cal + '</section><div class="cal-leg">' + App.recul.legende()
        + '<button type="button" class="btn-link" aria-label="' + (notes ? 'Masquer' : 'Voir') + ' les notes" data-act="mois.notes">' + (notes ? 'Masquer' : 'Voir les notes') + '</button></div>';

      // Statistiques
      const S = App.stats.month(days, A, M);
      if (!S.n) return h + '<section class="card center"><p class="muted">' + esc(t('{Note|Notez} {ta|votre} humeur dans l\'onglet Humeur : {ton|votre} mois apparaîtra ici.')) + '</p></section>';
      h += '<section class="card stat-moy"><div><div class="kicker">Humeur moyenne</div><div class="big"><span class="big-n" data-v="' + S.moyenne.toFixed(3) + '">' + fmt1(S.moyenne) + '</span><span class="sur"> / 10</span></div>'
        + '<div class="muted">' + S.n + (S.n > 1 ? ' jours notés' : ' jour noté') + ' ce mois-ci</div></div>'
        + '<span class="sph s56 lv-' + Math.round(S.moyenne) + '" aria-hidden="true"></span></section>' + App.recul.lettreLien(A, M);
      if (S.courbe.length >= 2) {
        const fin = estCeMois ? now.getDate() : nb, X = (d) => ((d - 1) / Math.max(1, fin - 1) * 292 + 4).toFixed(1), Y = (v) => (84 - (v - 1) / 9 * 76).toFixed(1);
        h += '<section class="card"><div class="kicker">Au fil du mois</div><svg class="courbe" viewBox="0 0 300 90" role="img" aria-label="Courbe de l\'humeur du mois">'
          + '<polyline class="crb" pathLength="1" points="' + S.courbe.map(([d, v]) => X(d) + ',' + Y(v)).join(' ') + '"/>'
          + S.courbe.map(([d, v]) => '<circle class="pt lv-' + v + '" cx="' + X(d) + '" cy="' + Y(v) + '" r="4"/>').join('') + '</svg>'
          + '<div class="courbe-ax muted"><span>1 ' + COURT[M] + '</span><span>' + (estCeMois ? 'aujourd\'hui' : nb + ' ' + COURT[M]) + '</span></div></section>';
      }
      if (S.aspects.length) h += '<section class="card"><div class="kicker">Ce qui m\'affecte le plus</div>'
        + S.aspects.map((a) => '<div class="stat-row"><span class="stat-l">' + esc(App.HUMEUR.label(a.id)) + '</span>' + bar(a.pct) + '<span class="stat-v">' + a.pct + ' %</span></div>').join('')
        + '<p class="muted mt-8">Part des jours notés où ce sujet a compté.</p></section>';
      const E = S.emotions;
      if (E.total) {
        const p = (k) => Math.round(E[k] / E.total * 100);
        let x = 0;
        const seg = ['agreable', 'neutre', 'desagreable'].map((k) => { const w = E[k] / E.total * 100, r = '<rect class="f-' + k + '" x="' + x.toFixed(2) + '" width="' + w.toFixed(2) + '" height="10"/>'; x += w; return r; }).join('');
        h += '<section class="card"><div class="kicker">Mes émotions</div><svg class="emo-bar" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">' + seg + '</svg>'
          + '<div class="emo-leg"><span><i class="lg f-agreable"></i>Agréables ' + p('agreable') + ' %</span><span><i class="lg f-neutre"></i>Neutres ' + p('neutre') + ' %</span><span><i class="lg f-desagreable"></i>Désagréables ' + p('desagreable') + ' %</span></div>'
          + (S.topEmotions.length ? '<div class="tags tags-l">' + S.topEmotions.map((e) => '<span class="tag">' + esc(App.HUMEUR.label(e.id)) + ' · ' + e.fois + '</span>').join('') + '</div>' : '') + '</section>';
      }
      if (S.liens.length || S.sommeil || S.pas) {
        h += '<section class="card"><div class="kicker">' + esc(t('Ce qui {te|vous} fait du bien')) + '</div>'
          + S.liens.map((l) => '<p class="lien"><span class="sph s30 lv-' + Math.round(l.moyenne) + '" aria-hidden="true"></span><span>Les jours avec <b>' + esc(App.HUMEUR.label(l.id)) + '</b> : '
            + fmt1(l.moyenne) + ' de moyenne (' + (l.ecart > 0 ? '+' : '') + fmt1(l.ecart) + ')</span></p>').join('')
          + (S.sommeil ? '<p class="lien">' + App.icon('moon') + '<span>Après une bonne nuit : <b>' + fmt1(S.sommeil.bon) + '</b> · après une mauvaise : <b>' + fmt1(S.sommeil.mal) + '</b></span></p>' : '')
          + (S.pas ? '<p class="lien">' + App.icon('footprints') + '<span>Les jours les plus actifs (' + esc(App.sante.pas(S.pas.seuil)) + ' et plus) : <b>' + fmt1(S.pas.haut) + '</b> · les moins actifs : <b>' + fmt1(S.pas.bas) + '</b></span></p>' : '')
          + '<p class="muted mt-8">' + esc(t('Des tendances de {ton|votre} mois, pas des certitudes.')) + '</p></section>';
      }
      return h;
    }
  };

  App.actions['mois.nav'] = (d) => {
    const m = App.tabs.mois, x = new Date(m.annee, m.mois + +d, 1), now = App.ui.jour();
    if (x > now) return;
    m.annee = x.getFullYear(); m.mois = x.getMonth(); m.an = m.annee; App._entree = true; App.render();
  };
  App.actions['mois.notes'] = () => { const p = App.db.data.profile; p.notes = !p.notes; App.db.save(); App.render(); };
  App.actions['mois.day'] = (iso) => {
    App.tabs.journal.date = iso === App.ui.today() ? null : iso;
    App.tabs.journal.editing = false; App.tabs.humeur.editing = false;
    App.go('journal');
  };
})();
