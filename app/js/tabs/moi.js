/* En soi — onglet « Pour moi » (v0.12.0) : lettres à soi-même, les deux pots, affirmations, respiration, lettres du mois.
   Tout ce qui fait du bien est ici ; les réglages (js/tabs/profil.js) ne contiennent plus que des réglages. */
window.App = window.App || {};
App.tabs = App.tabs || {};
(() => {
  const fmtDate = (s) => new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/ 1 /, ' 1er ');
  App.tabs.moi = {
    title: 'Pour moi', icon: 'heart',
    /* Mois terminés qui ont une lettre, du plus récent au plus ancien. */
    lettresMois() {
      const now = App.ui.today().slice(0, 7), mois = [...new Set(Object.keys(App.db.data.days).map((k) => k.slice(0, 7)))].filter((m) => m < now).sort().reverse();
      return mois.map((m) => App.recul.lettre(+m.slice(0, 4), +m.slice(5) - 1)).filter(Boolean);
    },
    render() {
      const esc = App.ui.esc, day = App.ui.today(), M = App.mots, row = App.ui.row;
      const nA = new Set([...M.perso().map((a) => a.id), ...M.favoris().map((f) => f.cle)]).size, nL = this.lettresMois().length;
      const a = M.lettres().length;
      const hero = '<span class="grow"><b>' + 'Lettre à moi-même</b><span class="muted">' + esc(M.etat(day)) + '</span></span>';
      return '<div class="screen-head"><div class="kicker">' + esc(fmtDate(day)) + '</div>'
        + '<button type="button" class="btn-round" aria-label="Réglages" data-act="profil.open">' + App.icon('user') + '</button></div>'
        + '<h1 class="hello">Pour moi</h1>'
        + M.arriveeCard(day)
        + (a ? '<button type="button" class="card env-t mt-14" data-act="mots.lettres" data-arg="liste">' + M.enveloppe() + hero + App.icon('chevron-right') + '</button>'
          : '<section class="card env-t mt-14">' + M.enveloppe() + hero + '</section>')
        + '<button type="button" class="btn-primary btn-block" data-act="mots.lettres">' + App.icon('feather') + (M.brouillon ? 'Continuer ma lettre' : 'Écrire une lettre') + '</button>'
        + App.pots.tuiles()
        + '<div class="rangees">' + row('sparkles', 'Mes affirmations', nA || '', 'mots.liste') + row('wind', 'Respirer une minute', '', 'soin.respirer')
        + (nL ? row('mail', 'Lettres du mois', nL, 'moi.lettresMois') : '') + '</div>';
    }
  };
  App.actions['moi.lettresMois'] = () => App.ui.openSheet(App.ui.sheetHead('Lettres du mois') + '<div class="rangees">'
    + App.tabs.moi.lettresMois().map((l) => App.ui.row('mail', l.titre.replace(/^Lettre d(e |')/, '').replace(/^./, (c) => c.toUpperCase()) + ' ' + l.cle.slice(0, 4), '', 'recul.lettre', l.cle)).join('') + '</div>', { tall: true });
})();
