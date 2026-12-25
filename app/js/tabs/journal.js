/* En soi — onglet « Journal » : 5 questions du soir, puis mémo du jour avec l'affirmation. */
window.App = window.App || {};
App.tabs = App.tabs || {};
(() => {
  // Les 5 questions (1re personne ; accords [f|m|n]). n = nombre de lignes à puces.
  const Q = [
    { k: 'victoires', n: 3, q: 'Les petites victoires du jour', t: 'Petites victoires' },
    { k: 'gratitude', n: 3, q: 'Je suis [reconnaissante|reconnaissant|reconnaissant·e] de…', t: '[Reconnaissante|Reconnaissant|Reconnaissant·e] de' },
    { k: 'moi', n: 1, q: 'À quel moment me suis-je [sentie|senti|senti·e] le plus moi-même ?', t: 'Le plus moi-même' },
    { k: 'fun', n: 1, q: 'Petit fun fact de cette journée', t: 'Fun fact' },
    { k: 'demain', n: 1, q: 'Demain sera une bonne journée car…', t: 'Demain sera une bonne journée car' }
  ];
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const yesterday = () => { const d = App.ui.jour(); d.setDate(d.getDate() - 1); return iso(d); };
  const fmtDate = (s) => new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/ 1 /, ' 1er ');
  const val = (j, k, i) => (Array.isArray(j[k]) ? j[k][i] : j[k]) || '';

  App.tabs.journal = {
    title: 'Journal', icon: 'feather',
    date: null, jour: null, editing: false, justSaved: false, Q,
    current() { return this.date || App.ui.today(); },
    render() {
      const esc = App.ui.esc, t = (s) => App.voix.t(s), day = this.current(), isToday = day === App.ui.today();
      const entry = App.db.day(day) && App.db.day(day).journal;
      this.jour = day; // le jour affiché : la saisie lui reste attachée, même si l'heure tourne
      let h = '<div class="screen-head"><div class="kicker">' + esc(fmtDate(day)) + '</div>'
        + '<button type="button" class="btn-round" aria-label="Réglages" data-act="profil.open">' + App.icon('settings') + '</button></div>';
      if (isToday) h += '<h1 class="hello">' + esc(App.voix.hello()) + '</h1><p class="lead" id="lead">' + esc(App.accueil.lead(new Date(), App.meteo.cached())) + '</p>' + App.mots.arriveeCard(day) + this.cartes(day);
      else h += '<h1 class="hello">' + esc(entry ? 'Ce jour-là' : day === yesterday() ? 'Rattraper hier' : 'Rattraper ce jour') + '</h1><button type="button" class="btn-link" data-act="journal.today">' + App.icon('chevron-left') + 'Revenir à aujourd\'hui</button>';

      if (entry && !this.editing) return h + this.memo(day, entry);

      // Proposer de rattraper hier (seulement si l'appli a déjà servi et qu'hier est vide).
      const y = yesterday(), yd = App.db.day(y);
      if (isToday && !entry && Object.keys(App.db.data.days).length && !(yd && yd.journal)) {
        h += '<div class="card catchup"><p>' + esc(App.voix.phrase('catchup', day)) + '</p>'
          + '<button type="button" class="btn-link" data-act="journal.yesterday">Hier' + App.icon('arrow-right') + '</button></div>';
      }
      const j = App.db.journal(App.db.data.drafts[day] || entry || {});
      h += '<form id="journalForm" autocomplete="off">' + Q.map((q, qi) => '<div class="jq"><h2 class="h2" id="q' + qi + '">' + esc(t(q.q)) + '</h2>'
        + Array.from({ length: q.n }, (_, i) => '<div class="bul"><span class="dot" aria-hidden="true"></span><textarea rows="1" enterkeyhint="next" aria-labelledby="q' + qi + '"'
          + ' data-f="' + q.k + (q.n > 1 ? '.' + i : '') + '" placeholder="' + (i === 0 ? 'Écrire…' : ' ') + '">' + esc(val(j, q.k, i)) + '</textarea></div>').join('')
        + '</div>').join('') + '</form>'
        + '<button type="button" class="btn-primary btn-block journal-save" data-act="journal.save">' + App.icon('check') + 'Garder ma journée</button>'
        + (this.editing ? '<button type="button" class="btn-link btn-block mt-8" data-act="journal.cancel">Annuler</button>' : '');
      return h;
    },
    /* Cartes du jour. Avec une invitation à écrire une lettre, les autres attendent (la lettre du mois reste proposée jusqu'au 7). */
    cartes(day) {
      return App.mots.inviteCard(day) || App.recul.lettreCarte(day) + App.soin.bienfaitCard(day);
    },
    /* Après affichage : chaque ligne prend la hauteur de son texte. */
    apres() { document.querySelectorAll('#journalForm textarea').forEach((el) => App.ui.grandir(el)); },
    /* Mémo du jour : affirmation + contenu rempli. */
    memo(day, j) {
      const esc = App.ui.esc, t = (s) => App.voix.t(s), anim = this.justSaved ? ' reveal' : '';
      this.justSaved = false;
      const sec = (q) => {
        const v = (Array.isArray(j[q.k]) ? j[q.k] : [j[q.k]]).map((x) => (x || '').trim()).filter(Boolean);
        return v.length ? '<div class="memo-sec"><div class="memo-t">' + esc(t(q.t)) + '</div><div class="memo-v">' + v.map(esc).join('<span class="sep">·</span>') + '</div></div>' : '';
      };
      const hu = App.db.day(day) && App.db.day(day).humeur, nv = hu && hu.niveau;
      const orb = nv ? '<button type="button" class="sph-link" aria-label="Voir mon humeur" data-act="go" data-arg="humeur"><span class="sph s30 lv-' + nv + '"></span></button>' : '';
      // Journée tout juste gardée : paillettes nacrées, puis l'affirmation s'écrit mot à mot.
      const A = App.mots.duJour(day, this.douce(day)), aff = esc(A.txt);
      return '<section class="card aff mt-14' + anim + '">' + (anim ? '<div class="paillettes" aria-hidden="true">' + '<i></i>'.repeat(12) + '</div>' : '')
        + App.mots.coeur(A.cle, day)
        + '<div class="kicker">' + (A.perso ? t('{Ton|Votre} affirmation') : day === App.ui.today() ? 'Affirmation du jour' : 'Affirmation de ce jour') + '</div>'
        + '<p class="aff-txt' + (anim ? ' ecrit' : '') + '">« ' + (anim ? aff.split(' ').map((w) => '<span class="w">' + w + '</span>').join(' ') : aff) + ' »</p></section>'
        + '<section class="card' + anim + (anim ? ' reveal-2' : '') + '"><div class="memo-head"><h2 class="h2">Mon mémo</h2>' + orb + '</div>'
        + Q.map(sec).join('')
        + '<p class="muted center mt-14">' + esc(App.voix.phrase('saved', day)) + '</p>'
        + '<button type="button" class="btn-link btn-block" data-act="journal.edit">' + App.icon('pencil') + 'Modifier</button></section>'
        + (nv ? '' : '<button type="button" class="btn-secondary btn-block" data-act="go" data-arg="humeur">' + App.icon('sun') + 'Noter mon humeur</button>')
        + (day === App.ui.today() ? App.soin.rappelCard() : '')
        + (day === App.ui.today() ? this.souvenirs(day).map((s) => '<section class="card souvenir"><div class="kicker">' + s.titre + '</div>'
          + '<p class="souv-txt">' + esc(s.extrait) + '</p><button type="button" class="btn-link" data-act="mois.day" data-arg="' + s.iso + '">Relire ce jour' + App.icon('arrow-right') + '</button></section>').join('') : '') + App.donnees.lien(day);
    },
    /* Souvenirs : le même jour il y a un mois et il y a un an, s'il y a un journal écrit ce jour-là. */
    souvenirs(day) {
      const [a, m, d] = day.split('-').map(Number);
      const meme = (an, mo) => { const x = new Date(an, mo, 1), der = new Date(an, mo + 1, 0).getDate(); x.setDate(Math.min(d, der)); return iso(x); };
      return [['Il y a un mois', meme(a, m - 2)], ['Il y a un an', meme(a - 1, m - 1)]].map(([titre, k]) => {
        const j = App.db.day(k) && App.db.day(k).journal;
        if (!j) return null;
        const extrait = ['gratitude', 'victoires', 'moi', 'fun', 'demain'].map((f) => (Array.isArray(j[f]) ? j[f] : [j[f]]).map((x) => (x || '').trim()).filter(Boolean)[0]).filter(Boolean)[0];
        return extrait ? { titre, iso: k, extrait } : null;
      }).filter(Boolean);
    },
    /* Affirmation douce si la journée (ou la veille) a été notée 3 ou moins. */
    douce(day) {
      const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() - 1);
      return [day, iso(d)].some((k) => { const h = App.db.day(k) && App.db.day(k).humeur; return !!(h && h.niveau && h.niveau <= 3); });
    },
    /* Lit le formulaire affiché. */
    read() {
      const j = App.db.journal({});
      document.querySelectorAll('#journalForm [data-f]').forEach((el) => {
        const [k, i] = el.dataset.f.split('.');
        const v = el.value.replace(/\s*\n\s*/g, ' '); // un collage sur plusieurs lignes devient une phrase
        if (i != null) j[k][+i] = v; else j[k] = v;
      });
      return j;
    },
    save() {
      const j = this.read(), day = this.jour || this.current();
      if (!App.db.filled(j)) { App.ui.toast(App.voix.t('{Écris|Écrivez} au moins une ligne.')); return; }
      if (!App.db.saveJournal(day, j)) { App.ui.plein(); return; } // rien d'écrit : on reste sur la saisie
      this.date = day === App.ui.today() ? null : day;
      this.editing = false; this.justSaved = true;
      App.render(); window.scrollTo(0, 0);
    }
  };

  App.actions['journal.save'] = () => App.tabs.journal.save();
  App.actions['journal.edit'] = () => { App.tabs.journal.editing = true; App.render(); };
  App.actions['journal.cancel'] = () => { const d = App.tabs.journal.jour || App.tabs.journal.current(); delete App.db.data.drafts[d]; App.db.save(); App.tabs.journal.editing = false; App.render(); };
  App.actions['journal.yesterday'] = () => { App.tabs.journal.date = yesterday(); App.tabs.journal.editing = false; App.render(); window.scrollTo(0, 0); };
  App.actions['journal.today'] = () => { App.tabs.journal.date = null; App.tabs.journal.editing = false; App.render(); window.scrollTo(0, 0); };

  if (typeof document !== 'undefined') {
    // Brouillon gardé à chaque lettre : rien n'est perdu si l'appli se ferme.
    document.addEventListener('input', (e) => {
      if (!e.target.closest || !e.target.closest('#journalForm')) return;
      const J = App.tabs.journal;
      App.ui.grandir(e.target);
      App.db.data.drafts[J.jour || J.current()] = J.read();
      App.db.save();
    });
    // « Suivant » du clavier : passe à la ligne suivante, et valide à la dernière.
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !e.target.closest || !e.target.closest('#journalForm')) return;
      e.preventDefault();
      const all = Array.from(document.querySelectorAll('#journalForm textarea'));
      const next = all[all.indexOf(e.target) + 1];
      if (next) next.focus(); else e.target.blur();
    });
  }
})();
