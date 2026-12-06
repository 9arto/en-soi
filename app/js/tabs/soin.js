/* En soi — lot 4 « prendre soin » : respiration guidée (1 min, 5 s / 5 s), pot à bonheurs, message d'aide 3114.
   Le message 3114 apparaît si les 2 dernières journées notées (sur 7 jours) sont à 2 ou moins ; il est aussi toujours dans le Profil. */
window.App = window.App || {};
(() => {
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const fmtDate = (s) => new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const DUREE = 60, DEMI = 5; // secondes
  let minuteur = null;

  App.soin = {
    /* ---------- Message d'aide ---------- */
    aide(day) {
      const d = new Date(day + 'T12:00:00'), notes = [];
      for (let i = 0; i < 7 && notes.length < 2; i++) {
        const k = iso(d), h = App.db.day(k) && App.db.day(k).humeur;
        if (h && h.niveau) notes.push(h.niveau);
        d.setDate(d.getDate() - 1);
      }
      return notes.length === 2 && notes.every((n) => n <= 2);
    },
    aideCard(court) {
      const esc = App.ui.esc, t = (s) => App.voix.t(s);
      return '<section class="card aide"><div class="kicker">' + esc(t(court ? 'Besoin de parler ?' : '{Tu n\'es|Vous n\'êtes} pas [seule|seul|seul·e]')) + '</div>'
        + (court ? '' : '<p class="aide-t">' + esc(t('Ces derniers jours ont l\'air lourds. En parler peut aider, même un peu.')) + '</p>')
        + '<p class="muted">' + esc(t('3114 : numéro national de prévention du suicide. Gratuit, 24 h/24 et 7 j/7, des professionnels à l\'écoute, pour {toi|vous} ou pour un proche.')) + '</p>'
        + '<a class="btn-primary btn-block mt-14" href="tel:3114">Appeler le 3114</a>'
        + '<p class="muted center mt-8">Danger immédiat : 15 ou 112.</p></section>';
    },

    /* ---------- Pot à bonheurs : victoires et gratitudes des autres jours ---------- */
    pot(sauf) {
      const days = App.db.data.days, res = [];
      Object.keys(days).sort().forEach((k) => {
        const j = days[k].journal;
        if (!j || k === sauf) return;
        ['victoires', 'gratitude'].forEach((f) => (Array.isArray(j[f]) ? j[f] : []).forEach((x) => { const s = (x || '').trim(); if (s) res.push({ iso: k, txt: s }); }));
      });
      return res;
    },
    tirage: null,
    /* Un bonheur stable pour la journée (ne change pas à chaque affichage), « Un autre » en tire un nouveau. */
    piocher(day, autre) {
      const P = this.pot(day);
      if (!P.length) return null;
      if (autre || this.tirage == null || this.tirage >= P.length) {
        const avant = this.tirage;
        this.tirage = autre ? Math.floor(Math.random() * P.length) : App.voix.dayNum(day) % P.length;
        if (autre && P.length > 1 && this.tirage === avant) this.tirage = (avant + 1) % P.length;
      }
      return P[this.tirage];
    },
    potCard(day) {
      const b = this.piocher(day), esc = App.ui.esc;
      if (!b) return '';
      return '<section class="card pot" id="potCard"><div class="kicker">Du pot à bonheurs</div><p class="souv-txt">' + esc(b.txt) + '</p>'
        + '<p class="muted">Le ' + esc(fmtDate(b.iso)) + '</p>'
        + '<button type="button" class="btn-link" data-act="soin.autre" data-arg="' + day + '">Un autre</button></section>';
    },

    /* ---------- Respiration guidée ---------- */
    respirer() {
      const t = (s) => App.voix.t(s);
      App.ui.openSheet(App.ui.sheetHead('Respirer une minute')
        + '<div class="br-zone"><div class="br-halo"><div class="sph s150 lv-6 br-sph" id="brSph" aria-hidden="true"></div></div>'
        + '<p class="br-t" id="brT" aria-live="polite">' + App.ui.esc(t('Suivez la sphère : elle grandit, {tu inspires|vous inspirez} ; elle diminue, {tu expires|vous expirez}.')) + '</p>'
        + '<p class="muted center" id="brN"></p></div>'
        + '<button type="button" class="btn-primary btn-block" id="brGo" data-act="soin.go">Commencer</button>', { fit: true });
    },
    go() {
      const t = (s) => App.voix.t(s), sph = document.getElementById('brSph'), txt = document.getElementById('brT'), n = document.getElementById('brN'), btn = document.getElementById('brGo');
      if (!sph) return;
      clearInterval(minuteur);
      let s = 0;
      btn.hidden = true; sph.classList.add('br-on');
      const tic = () => {
        const encore = document.getElementById('brSph');
        if (!encore || !document.getElementById('sheetBackdrop').classList.contains('open')) { clearInterval(minuteur); return; }
        if (s >= DUREE) {
          clearInterval(minuteur); sph.classList.remove('br-on');
          txt.textContent = t('C\'est fait. {Prends|Prenez} un instant pour sentir comment {tu vas|vous allez}.');
          n.textContent = '';
          btn.hidden = false; btn.textContent = 'Terminer'; btn.dataset.act = 'ui.close';
          return;
        }
        if (s % DEMI === 0) txt.textContent = t(Math.floor(s / DEMI) % 2 ? '{Expire|Expirez}…' : '{Inspire|Inspirez}…');
        n.textContent = 'Encore ' + (DUREE - s) + ' s';
        s++;
      };
      tic(); minuteur = setInterval(tic, 1000);
    }
  };

  App.actions['soin.respirer'] = () => App.soin.respirer();
  App.actions['soin.go'] = () => App.soin.go();
  App.actions['soin.autre'] = (day) => {
    App.soin.piocher(day, true);
    const el = document.getElementById('potCard');
    if (el) el.outerHTML = App.soin.potCard(day);
  };
  App.actions['soin.pot'] = () => {
    const day = App.ui.today();
    App.ui.openSheet(App.ui.sheetHead('Pot à bonheurs') + (App.soin.potCard(day) || '<p class="muted">Vos victoires et gratitudes viendront remplir le pot.</p>'));
  };
})();
