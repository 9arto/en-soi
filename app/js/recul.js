/* En soi — lot 8 « prendre du recul » : Mon année, lettre du mois, recherche dans le journal.
   Calculs seulement à partir des données du téléphone (aucune IA externe).
   Données : lettresMois { 'AAAA-MM': date de lecture } (ajouté v0.10.0) — seulement pour ne plus montrer la carte du Journal. */
window.App = window.App || {};
(() => {
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const COURT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const pad = (n) => String(n).padStart(2, '0');
  const f1 = (x) => App.ui.fmtNum(x, 1);
  const de = (m) => (/^[aeiouyéèê]/i.test(MOIS[m]) ? 'd\'' : 'de ') + MOIS[m];
  const fmtJour = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const sans = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const CHAMPS = ['victoires', 'gratitude', 'moi', 'fun', 'demain'];
  const textes = (j) => CHAMPS.flatMap((f) => (Array.isArray(j[f]) ? j[f] : [j[f]])).map((x) => String(x || '').trim()).filter(Boolean);
  const MIN_LETTRE = 5;

  App.recul = {
    MIN_LETTRE,
    /* ---------- Mon année ---------- */
    annee(A) {
      const days = App.db.data.days, R = [];
      for (let m = 0; m < 12; m++) {
        const nb = new Date(A, m + 1, 0).getDate(), pts = [];
        for (let d = 1; d <= nb; d++) { const h = days[A + '-' + pad(m + 1) + '-' + pad(d)]; pts.push(h && h.humeur && h.humeur.niveau || 0); }
        const S = App.stats.jours(days, A, m);
        R.push({ m, pts, n: S.length, moyenne: App.stats.moy(S.map((j) => j.h.niveau)) });
      }
      const tous = R.flatMap((r) => r.pts.filter(Boolean));
      const notes = R.filter((r) => r.n >= MIN_LETTRE);
      const best = notes.length >= 2 ? notes.reduce((a, b) => (b.moyenne > a.moyenne ? b : a)) : null;
      return { mois: R, n: tous.length, moyenne: App.stats.moy(tous), meilleur: best };
    },
    legende() { return '<div class="legende" role="img" aria-label="Couleurs : de lourde à lumineuse"><span>Lourde</span>' + [1, 3, 5, 7, 9, 10].map((n) => '<i class="t v lv-' + n + '"></i>').join('') + '<span>Lumineuse</span></div>'; },
    titre(M) { return 'Lettre ' + de(M); },
    vueAnnee(A) {
      const esc = App.ui.esc, Y = this.annee(A), now = App.ui.jour(), t = (s) => App.voix.t(s);
      let h = '<div class="month-nav"><button type="button" class="btn-round" aria-label="Année précédente" data-act="mois.an" data-arg="-1">' + App.icon('chevron-left') + '</button>'
        + '<h1 class="month-t">' + A + '</h1>'
        + '<button type="button" class="btn-round" aria-label="Année suivante" data-act="mois.an" data-arg="1"' + (A >= now.getFullYear() ? ' disabled' : '') + '>' + App.icon('chevron-right') + '</button></div>';
      // Mosaïque : 12 petits calendriers serrés (cases du lundi au dimanche), moyenne du mois en haut à droite.
      h += '<section class="card an"><div class="mos">' + Y.mois.map((r) => {
        const futur = A > now.getFullYear() || (A === now.getFullYear() && r.m > now.getMonth());
        const lbl = MOIS[r.m] + ' : ' + (r.n ? r.n + (r.n > 1 ? ' jours notés' : ' jour noté') + ', moyenne ' + f1(r.moyenne) : 'rien de noté');
        const dec = (new Date(A, r.m, 1).getDay() + 6) % 7, today = App.ui.today();
        const cases = '<i class="t x"></i>'.repeat(dec) + r.pts.map((v, i) => {
          const k = A + '-' + pad(r.m + 1) + '-' + pad(i + 1);
          return '<i class="t' + (k > today ? ' f' : v ? ' v lv-' + v : '') + '"></i>';
        }).join('');
        const inner = '<span class="mos-h"><span>' + COURT[r.m] + '</span><b>' + (r.n ? r.moyenne.toFixed(1).replace('.', ',') : '') + '</b></span><span class="mos-m" aria-hidden="true">' + cases + '</span>';
        return futur ? '<div class="an-l futur">' + inner + '</div>' : '<button type="button" class="an-l" aria-label="' + esc(lbl) + '" data-act="mois.ouvrir" data-arg="' + A + '-' + r.m + '">' + inner + '</button>';
      }).join('') + '</div>' + this.legende() + '</section>';
      if (!Y.n) return h + '<section class="card center"><p class="muted">' + esc(t('Aucune humeur notée en ' + A + '.')) + '</p></section>';
      h += '<section class="card stat-moy"><div><div class="kicker">Humeur de l\'année</div><div class="big"><span class="big-n" data-v="' + Y.moyenne.toFixed(3) + '">' + f1(Y.moyenne) + '</span><span class="sur"> / 10</span></div>'
        + '<div class="muted">' + Y.n + (Y.n > 1 ? ' jours notés' : ' jour noté') + (Y.meilleur ? ' · le plus lumineux : ' + MOIS[Y.meilleur.m] : '') + '</div></div>'
        + '<span class="sph s56 lv-' + Math.round(Y.moyenne) + '" aria-hidden="true"></span></section>';
      return h + '<p class="muted center">' + esc(t('{Touche|Touchez} un mois pour l\'ouvrir.')) + '</p>';
    },

    /* ---------- Lettre du mois ---------- */
    lettre(A, M) {
      const days = App.db.data.days, S = App.stats.month(days, A, M), t = (s) => App.voix.t(s);
      if (S.n < MIN_LETTRE) return null;
      const P = [];
      const prec = App.stats.month(days, M ? A : A - 1, M ? M - 1 : 11);
      let comp = '';
      if (prec.n >= MIN_LETTRE) {
        const e = S.moyenne - prec.moyenne;
        comp = Math.abs(e) < 0.3 ? ', à peu près comme en ' + MOIS[(M + 11) % 12] : e > 0 ? ', plus haute qu\'en ' + MOIS[(M + 11) % 12] + ' (' + f1(prec.moyenne) + ')' : ', un peu plus basse qu\'en ' + MOIS[(M + 11) % 12] + ' (' + f1(prec.moyenne) + ')';
      }
      P.push(t('En ' + MOIS[M] + ', {tu as|vous avez} noté ' + S.n + ' journées. {Ton|Votre} humeur moyenne : ' + f1(S.moyenne) + ' sur 10' + comp + '.'));
      // Ce que les plus belles journées avaient en commun
      const J = App.stats.jours(days, A, M).sort((a, b) => b.h.niveau - a.h.niveau || (a.iso < b.iso ? -1 : 1));
      const top = J.slice(0, Math.max(3, Math.round(J.length / 4)));
      const cpt = {};
      top.forEach((j) => j.h.aspects.forEach((a) => { cpt[a] = (cpt[a] || 0) + 1; }));
      const communs = Object.keys(cpt).filter((k) => cpt[k] >= 2).sort((a, b) => cpt[b] - cpt[a] || a.localeCompare(b)).slice(0, 2).map((k) => { const l = App.HUMEUR.label(k); return /^p[a-z0-9]+$/.test(k) ? l : l.charAt(0).toLowerCase() + l.slice(1); }); // sujets perso : écrits tels quels (prénoms…)
      if (communs.length) P.push(t('{Tes|Vos} plus belles journées avaient souvent en commun : ' + communs.join(' et ') + '.'));
      if (S.topEmotions.length) P.push(t('L\'émotion qui est revenue le plus souvent : « ' + App.HUMEUR.label(S.topEmotions[0].id) + ' » (' + S.topEmotions[0].fois + ' fois).'));
      if (S.sommeil) P.push(t('Après une bonne nuit, {ton|votre} humeur montait à ' + f1(S.sommeil.bon) + ', contre ' + f1(S.sommeil.mal) + ' après une mauvaise.'));
      // Plus belle victoire : celle du meilleur jour qui a un journal (sinon une gratitude)
      let vic = null;
      for (const j of J) { const jr = days[j.iso].journal; if (!jr) continue; const v = (jr.victoires || []).map((x) => String(x || '').trim()).filter(Boolean)[0]; if (v) { vic = { iso: j.iso, v, g: false }; break; } }
      if (!vic) for (const j of J) { const jr = days[j.iso].journal; const g = jr && (jr.gratitude || []).map((x) => String(x || '').trim()).filter(Boolean)[0]; if (g) { vic = { iso: j.iso, v: g, g: true }; break; } }
      const victoire = vic ? { titre: vic.g ? t('{Ta|Votre} gratitude du ' + (+vic.iso.slice(8)) + ' ' + MOIS[M]) : t('{Ta|Votre} plus belle victoire, le ' + (+vic.iso.slice(8)) + ' ' + MOIS[M]), txt: vic.v } : null;
      return { titre: this.titre(M), cle: A + '-' + pad(M + 1), paragraphes: P, victoire, fin: t('Merci d\'avoir pris soin de {toi|vous} ce mois-ci.') };
    },
    /* Le mois dont la lettre est à montrer dans le Journal (du 1er au 7), ou null. */
    lettreDuJour(day) {
      const d = new Date(day + 'T12:00:00');
      if (d.getDate() > 7) return null;
      const A = d.getMonth() ? d.getFullYear() : d.getFullYear() - 1, M = (d.getMonth() + 11) % 12;
      const L = this.lettre(A, M);
      return L && !App.db.data.lettresMois[L.cle] ? L : null;
    },
    lettreCarte(day) {
      if (day !== App.ui.today()) return '';
      const L = this.lettreDuJour(day);
      if (!L) return '';
      return '<section class="card lettre-arr"><div class="kicker">' + App.ui.esc(L.titre) + '</div><p class="mt-8">' + App.ui.esc(App.voix.t('Le mois est terminé. Voici ce qu\'il {te|vous} a apporté.')) + '</p>'
        + '<button type="button" class="btn-primary btn-block mt-14" data-act="recul.lettre" data-arg="' + L.cle + '">' + App.icon('mail') + 'La lire</button></section>';
    },
    lettreLien(A, M) {
      const now = App.ui.jour();
      if (A === now.getFullYear() && M === now.getMonth()) return '';
      const L = this.lettre(A, M);
      return L ? '<section class="card pot-entree"><div><div class="kicker">' + App.ui.esc(L.titre) + '</div><p class="muted mt-8">' + App.ui.esc(App.voix.t('Ce que ce mois {t\'|vous }a apporté')) + '</p></div>'
        + '<button type="button" class="btn-secondary" data-act="recul.lettre" data-arg="' + L.cle + '">Lire</button></section>' : '';
    },
    ouvrirLettre(cle) {
      const [A, m] = cle.split('-').map(Number), L = this.lettre(A, m - 1), esc = App.ui.esc;
      if (!L) return;
      if (!App.db.data.lettresMois[cle]) { App.db.data.lettresMois[cle] = Date.now(); App.db.save(); }
      App.ui.openSheet(App.ui.sheetHead(L.titre)
        + '<div class="card lettre">' + L.paragraphes.map((p) => '<p>' + esc(p) + '</p>').join('')
        + (L.victoire ? '<p class="lm-vic"><span class="kicker">' + esc(L.victoire.titre) + '</span>« ' + esc(L.victoire.txt) + ' »</p>' : '')
        + '<p>' + esc(L.fin) + '</p></div>'
        + '<p class="muted mt-8">' + esc(App.voix.t('Écrite à partir de {tes|vos} journées, sur ce téléphone.')) + '</p>', { tall: true });
    },

    /* ---------- Recherche ---------- */
    chercher(q, max) {
      const Q = sans(q).trim();
      if (Q.length < 2) return [];
      const days = App.db.data.days, res = [];
      Object.keys(days).sort().reverse().forEach((iso) => {
        const j = days[iso].journal;
        if (!j || res.length >= (max || 60)) return;
        const hit = textes(j).find((s) => sans(s).includes(Q));
        if (hit) res.push({ iso, txt: hit, n: textes(j).filter((s) => sans(s).includes(Q)).length });
      });
      return res;
    },
    /* Extrait échappé avec le mot surligné (comparaison sans accents ni majuscules ; NFD garde la longueur hors accents). */
    surligner(txt, q) {
      const esc = App.ui.esc, Q = sans(q).trim(), chars = [...txt];
      // Texte sans accents + correspondance vers la position du caractère d'origine.
      let base = ''; const pos = [];
      chars.forEach((c, k) => { const s = sans(c); for (const x of s) { base += x; pos.push(k); } });
      const i0 = Q ? base.indexOf(Q) : -1;
      if (i0 < 0) return esc(txt);
      const i = pos[i0], fin = pos[i0 + Q.length - 1] + 1, deb = Math.max(0, i - 40);
      const avant = (deb ? '…' : '') + chars.slice(deb, i).join(''), mot = chars.slice(i, fin).join(''), apres = chars.slice(fin).join('');
      return esc(avant) + '<mark>' + esc(mot) + '</mark>' + esc(apres.length > 80 ? apres.slice(0, 80) + '…' : apres);
    },
    resultats(q) {
      const R = this.chercher(q);
      if (sans(q).trim().length < 2) return '<p class="muted">' + App.voix.t('{Tape|Tapez} au moins 2 lettres.') + '</p>';
      if (!R.length) return '<p class="muted">Aucun jour ne contient « ' + App.ui.esc(q.trim()) + ' ».</p>';
      return '<p class="muted">' + R.length + (R.length >= 60 ? '+ jours' : R.length > 1 ? ' jours' : ' jour') + '</p>'
        + R.map((r) => '<button type="button" class="ch-r" data-act="recul.jour" data-arg="' + r.iso + '"><span class="ch-d">' + App.ui.esc(fmtJour(r.iso)) + '</span>'
          + '<span class="ch-t">' + this.surligner(r.txt, q) + '</span></button>').join('');
    },
    rechercher() {
      App.ui.openSheet(App.ui.sheetHead('Chercher dans mon journal')
        + '<label for="chTxt">Un mot, un prénom, un lieu…</label><input type="search" id="chTxt" enterkeyhint="search" autocomplete="off" placeholder="vélo, mamie, plage…">'
        + '<div id="chRes" class="ch-res" aria-live="polite"></div>', { tall: true });
      const el = document.getElementById('chTxt');
      if (el) setTimeout(() => el.focus(), 50);
    }
  };

  App.actions['mois.vue'] = (v) => { App.tabs.mois.vue = v; App._entree = true; App.render(); };
  App.actions['mois.an'] = (d) => {
    const m = App.tabs.mois, a = m.an + +d;
    if (a > App.ui.jour().getFullYear()) return;
    m.an = a; App._entree = true; App.render();
  };
  App.actions['mois.ouvrir'] = (arg) => {
    const [a, mo] = arg.split('-').map(Number), m = App.tabs.mois;
    m.annee = a; m.mois = mo; m.vue = 'mois'; App._entree = true; App.render(); window.scrollTo(0, 0);
  };
  App.actions['recul.lettre'] = (cle) => { App.recul.ouvrirLettre(cle); App.render(); };
  App.actions['recul.chercher'] = () => App.recul.rechercher();
  App.actions['recul.jour'] = (iso) => { App.ui.closeSheet(); App.actions['mois.day'](iso); };
  if (typeof document !== 'undefined') document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'chTxt') { const r = document.getElementById('chRes'); if (r) r.innerHTML = App.recul.resultats(e.target.value); }
  });
})();
