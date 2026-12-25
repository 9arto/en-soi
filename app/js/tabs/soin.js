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
      return '<section class="card aide">'
        + (court ? '' : '<div class="kicker">' + esc(t('{Tu n\'es|Vous n\'êtes} pas [seule|seul|seul·e]')) + '</div><p class="aide-t">' + esc(t('Ces derniers jours ont l\'air lourds. En parler peut aider, même un peu.')) + '</p>')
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

    /* ---------- « Ce qui me fait du bien » : suggestion un jour sur deux, tirée des meilleures journées ---------- */
    bienfait(day) {
      const D = App.db.data;
      if (D.bienfait[day] || App.voix.dayNum(day) % 2) return null;
      // Un sujet refusé (« Non merci ») n'est plus proposé pendant 14 jours.
      const refus = Object.keys(D.bienfait).filter((k) => D.bienfait[k].r === 'non' && k > iso(new Date(new Date(day + 'T12:00:00').getTime() - 14 * 864e5))).map((k) => D.bienfait[k].id);
      const L = App.stats.bienfaits(D.days, day, 60).filter((b) => !refus.includes(b.id));
      return L.length ? L[App.voix.dayNum(day) % Math.min(L.length, 3)] : null;
    },
    bienfaitCard(day) {
      const b = this.bienfait(day);
      if (!b) return '';
      const esc = App.ui.esc, t = (s) => App.voix.t(s), f = (x) => App.ui.fmtNum(x, 1);
      return '<section class="card bienfait"><div class="kicker">' + esc(t('Ce qui {te|vous} fait du bien')) + '</div>'
        + '<p class="mt-8">' + esc(t('Les jours avec')) + ' <b>' + esc(App.HUMEUR.label(b.id)) + '</b>, ' + esc(t('{ton|votre} humeur est en moyenne de ')) + f(b.avec)
        + ' (' + f(b.sans) + ' les autres jours). ' + esc(t('Et si {tu en gardais|vous en gardiez} un peu pour aujourd\'hui ?')) + '</p>'
        + '<div class="bienfait-btns"><button type="button" class="btn-secondary" data-act="soin.bienfait" data-arg="oui:' + esc(b.id) + '">Pourquoi pas</button>'
        + '<button type="button" class="btn-link" data-act="soin.bienfait" data-arg="non:' + esc(b.id) + '">Non merci</button></div></section>';
    },

    /* ---------- Rappel de sauvegarde : plus de 14 jours sans export (au moins 3 journées écrites) ---------- */
    rappel(maintenant) {
      const D = App.db.data, now = maintenant || Date.now(), ks = Object.keys(D.days).filter((k) => D.days[k].journal || !(D.days[k].humeur && D.days[k].humeur.reprise)).sort(); // sans l'historique repris
      if (ks.length < 3 || now - D.exportSnooze < 3 * 864e5) return false;
      const ligne = App.nuage && App.nuage.actif();
      if (ligne) return !!App.nuage.alerte(now);
      const ref = D.lastExport || Date.parse(ks[0] + 'T12:00:00');
      return now - ref > 14 * 864e5;
    },
    rappelCard() {
      if (!this.rappel()) return '';
      if (App.nuage && App.nuage.actif()) return '<section class="card rappel"><div class="kicker">Sauvegarde</div><p class="mt-8">' + App.ui.esc(App.voix.t(App.nuage.alerte() === 'conflit'
        ? 'La copie en ligne contient des journées absentes de ce téléphone.' : 'La sauvegarde en ligne n\'a pas abouti depuis plus de 2 semaines.')) + '</p>'
        + '<div class="bienfait-btns"><button type="button" class="btn-secondary" data-act="profil.page" data-arg="sauvegarde">' + App.icon('lock') + 'Voir</button>'
        + '<button type="button" class="btn-link" data-act="soin.plusTard">Plus tard</button></div></section>';
      const t = (s) => App.voix.t(s), D = App.db.data;
      return '<section class="card rappel"><div class="kicker">Sauvegarde</div><p class="mt-8">' + App.ui.esc(t('{Tes|Vos} souvenirs ne sont que sur ce téléphone. '
        + (D.lastExport ? 'La dernière sauvegarde date de plus de 2 semaines.' : '{Fais|Faites} une première sauvegarde, pour ne rien perdre.'))) + '</p>'
        + '<div class="bienfait-btns"><button type="button" class="btn-secondary" data-act="profil.export">' + App.icon('download') + 'Sauvegarder</button>'
        + '<button type="button" class="btn-link" data-act="soin.plusTard">Plus tard</button></div></section>';
    },

    /* ---------- Respiration guidée ---------- */
    respirer() {
      const t = (s) => App.voix.t(s);
      App.ui.openSheet(App.ui.sheetHead('Respirer une minute')
        + '<div class="br-zone"><div class="br-halo"><div class="sph s150 lv-6 br-sph" id="brSph" aria-hidden="true"></div></div>'
        + '<p class="br-t" id="brT" aria-live="polite">' + App.ui.esc(t('{Suis|Suivez} la sphère : elle grandit, {tu inspires|vous inspirez} ; elle diminue, {tu expires|vous expirez}.')) + '</p>'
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
  App.actions['soin.bienfait'] = (arg) => {
    const [r, id] = arg.split(':');
    App.db.data.bienfait[App.ui.today()] = { id, r }; App.db.save(); App.render();
    if (r === 'oui') App.ui.toast('Belle idée.');
  };
  App.actions['soin.plusTard'] = () => { App.db.data.exportSnooze = Date.now(); App.db.save(); App.render(); };
  App.actions['soin.go'] = () => App.soin.go();
  App.actions['soin.autre'] = (day) => {
    App.soin.piocher(day, true);
    const el = document.getElementById('potCard');
    if (el) el.outerHTML = App.soin.potCard(day);
  };
})();
