/* En soi — onglet « Humeur » : jauge 1–10, émotions, ce qui affecte, sommeil, énergie,
   puis la carte « spectre lumineux » de la journée. Même jour que le Journal (rattraper hier compris). */
window.App = window.App || {};
App.tabs = App.tabs || {};
(() => {
  const H = () => App.HUMEUR;
  const yday = () => { const d = App.ui.jour(); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const fmtDate = (s) => new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/ 1 /, ' 1er ');

  App.tabs.humeur = {
    title: 'Humeur', icon: 'sun',
    editing: false, justSaved: false,
    jour: null, // jour affiché : la saisie lui reste attachée, même si l'heure tourne
    tout: { emotions: false, aspects: false }, // listes dépliées
    day() { return App.tabs.journal.current(); },
    /* Saisie en cours : brouillon, sinon l'humeur enregistrée (pour « Modifier »), sinon vide. */
    draft() {
      const d = this.jour || this.day(), md = App.db.data.moodDrafts;
      if (!md[d]) md[d] = App.db.humeur((App.db.day(d) && App.db.day(d).humeur) || {});
      return md[d];
    },
    render() {
      const esc = App.ui.esc, t = (s) => App.voix.t(s), day = this.jour = this.day(), isToday = day === App.ui.today();
      const saved = App.db.day(day) && App.db.day(day).humeur;
      let h = '<div class="screen-head"><div class="kicker">' + esc(fmtDate(day)) + '</div><div class="head-btns">'
        + '<button type="button" class="btn-round" aria-label="Respirer une minute" data-act="soin.respirer">' + App.icon('wind') + '</button>'
        + '<button type="button" class="btn-round" aria-label="Réglages" data-act="profil.open">' + App.icon('settings') + '</button></div></div>';
      if (!isToday) h += '<button type="button" class="btn-link" data-act="journal.today">' + App.icon('chevron-left') + 'Revenir à aujourd\'hui</button>';
      if (saved && saved.niveau && !this.editing) return h + this.card(saved) + this.soutien(day, saved) + this.versJournal(day) + App.donnees.lien(day);

      const p = App.voix.profile(), m = this.draft();
      h += '<h1 class="hello hello-q">' + esc(t(isToday ? 'Comment {te sens-tu|vous sentez-vous}' + (p.name ? ', ' + p.name : '') + ' ?' : (day === yday() ? 'Comment était hier ?' : 'Comment était cette journée ?'))) + '</h1>';
      const chip = (id, label, on) => '<button type="button" class="chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-act="humeur.tog" data-arg="' + id + '">' + esc(label) + '</button>';
      // Jauge en premier : la seule réponse obligatoire
      const nv = m.niveau, N = H().NIVEAUX;
      h += '<section class="card mt-14"><h2 class="h2">Comment était ma journée ?</h2><div class="gauge" role="group" aria-label="Note de la journée sur 10">'
        + Array.from({ length: 10 }, (_, i) => i + 1).map((n) => '<button type="button" class="g lv-' + n + (nv === n ? ' on' : '') + '" aria-pressed="' + (nv === n) + '" aria-label="' + n + ' sur 10 : ' + N[n][0]
          + '" data-act="humeur.niveau" data-arg="' + n + '">' + n + '</button>').join('') + '</div>'
        + (nv ? '<div class="gauge-info"><div class="sph lv-' + nv + '" aria-hidden="true"></div><div><div class="gauge-t">' + esc(N[nv][0]) + '</div><div class="muted">' + esc(t(N[nv][1])) + '</div></div></div>'
          : '<p class="muted mt-14">' + esc(t('{Choisis|Choisissez} un niveau pour voir ce qu\'il représente.')) + '</p>')
        + '</section>';
      // Sommeil et énergie
      const scale = (k, ico, titre, labels) => '<div class="scale-head"><span class="h2 scale-t">' + App.icon(ico) + titre + '</span><span class="muted">' + esc(m[k] ? labels[m[k] - 1] : '') + '</span></div>'
        + '<div class="scale5" role="group" aria-label="' + titre + '">' + [1, 2, 3, 4, 5].map((n) => '<button type="button" class="' + (m[k] === n ? 'on' : '') + '" aria-pressed="' + (m[k] === n)
          + '" aria-label="' + titre + ' ' + n + ' sur 5 : ' + labels[n - 1] + '" data-act="humeur.note" data-arg="' + k + ':' + n + '">' + n + '</button>').join('') + '</div>';
      const S = App.sante, vals = [m.sommeilH ? S.heures(m.sommeilH) + ' de sommeil' : '', m.pas != null ? S.pas(m.pas) : ''].filter(Boolean).join(' · ');
      const sante = S.actif() || vals ? '<div class="sante-row">' + (vals ? '<span class="muted">' + App.icon('heart') + esc(vals) + '</span>' : '<span class="muted">Santé : rien de collé</span>')
        + '<button type="button" class="btn-link" data-act="sante.coller">' + App.icon('clipboard') + 'Coller depuis Santé</button></div>' : '';
      h += '<section class="card">' + sante + scale('sommeil', 'moon', 'Sommeil', H().SOMMEIL) + '<div class="mt-14"></div>' + scale('energie', 'zap', 'Énergie', H().ENERGIE) + '</section>';
      // Émotions et sujets : 8 choix d'abord, tout le reste derrière un bouton
      const plus = (arg, quoi) => '<button type="button" class="chip chip-add" aria-label="Ajouter ' + quoi + '" data-act="humeur.ajout" data-arg="' + arg + '">+ Ajouter</button>';
      const deplier = (k, voir) => '<button type="button" class="btn-link voir-tout" aria-expanded="' + this.tout[k] + '" data-act="humeur.tout" data-arg="' + k + '">' + (this.tout[k] ? 'Réduire' : voir) + '</button>';
      const courts = (k) => '<div class="chips">' + H().rapides(k, m[k]).map(([id, l]) => chip(id, l, m[k].includes(id))).join('') + '</div>';
      h += '<section class="card"><h2 class="h2">Ma palette d\'émotions</h2>' + (this.tout.emotions ? H().groupes('emotions', m.emotions).map((g) => '<div class="grp">' + g.titre + '</div><div class="chips">'
        + g.items.map(([id, l]) => chip(id, l, m.emotions.includes(id))).join('') + plus('e:' + g.id, 'une émotion ' + g.titre.toLowerCase()) + '</div>').join('') : courts('emotions'))
        + deplier('emotions', 'Voir toutes les émotions') + '</section>';
      h += '<section class="card"><h2 class="h2">' + esc(t('Ce qui m\'a le plus [affectée|affecté|affecté·e] aujourd\'hui')) + '</h2>'
        + (this.tout.aspects ? H().groupes('aspects', m.aspects).map((g, i, all) => (g.titre ? '<div class="grp">' + g.titre + '</div>' : '') + '<div class="chips chips-grp">' + g.items.map(([id, l]) => chip(id, l, m.aspects.includes(id))).join('')
          + (i === all.length - 1 ? plus('a', 'un sujet') : '') + '</div>').join('') + '<button type="button" class="btn-link voir-tout" data-act="humeur.gerer">Masquer ou retrouver des choix</button>' : courts('aspects'))
        + deplier('aspects', 'Voir tous les sujets') + '</section>';
      h += '<button type="button" class="btn-primary btn-block"' + (nv ? '' : ' disabled') + ' data-act="humeur.save">' + App.icon('check') + 'Valider ma journée</button>'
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
      if (m.sommeil || m.energie || m.pas != null) h += '<div class="spec-foot">'
        + (m.sommeil ? '<span>' + App.icon('moon') + esc(H().SOMMEIL[m.sommeil - 1] + (m.sommeilH ? ' (' + App.sante.heures(m.sommeilH) + ')' : '')) + '</span>' : '')
        + (m.pas != null ? '<span>' + App.icon('footprints') + esc(App.sante.pas(m.pas)) + '</span>' : '')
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
    /* Après l'humeur, le journal s'il n'est pas écrit. */
    versJournal(day) {
      const d = App.db.day(day);
      return d && d.journal ? '' : '<button type="button" class="btn-secondary btn-block" data-act="go" data-arg="journal">' + App.icon('feather') + (App.db.data.drafts[day] ? 'Continuer mon journal' : 'Écrire mon journal') + '</button>';
    },
    save() {
      const day = this.jour || this.day(), m = this.draft();
      if (!m.niveau) { App.ui.toast(App.voix.t('{Choisis|Choisissez} d\'abord un niveau.')); return; }
      if (!App.db.saveHumeur(day, m)) { App.ui.plein(); return; } // rien d'écrit : on reste sur la saisie
      App.tabs.journal.date = day === App.ui.today() ? null : day;
      this.tout = { emotions: false, aspects: false };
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
    if (i < 0) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  };
  App.actions['humeur.note'] = (arg) => { const [k, n] = arg.split(':'), m = App.tabs.humeur.draft(); m[k] = m[k] === +n ? 0 : +n; store(); App.render(); };
  /* Changer de niveau : mise à jour sur place, pour que la sphère passe en douceur d'une couleur à l'autre. */
  App.actions['humeur.niveau'] = (n) => {
    n = +n; App.tabs.humeur.draft().niveau = n; store();
    const info = document.querySelector('.gauge-info'), N = App.HUMEUR.NIVEAUX;
    const reagir = () => { const s = document.querySelector('.gauge-info .sph'); if (s) { s.classList.remove('reagit'); void s.offsetWidth; s.classList.add('reagit'); } };
    if (!info) { App.render(); reagir(); return; }
    document.querySelectorAll('.gauge .g').forEach((b) => { const on = +b.dataset.arg === n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    const s = info.querySelector('.sph'); s.className = 'sph lv-' + n; reagir();
    info.querySelector('.gauge-t').textContent = N[n][0];
    info.querySelector('.muted').textContent = App.voix.t(N[n][1]);
    const tx = info.querySelector('div:last-child'); tx.classList.remove('fondu'); void tx.offsetWidth; tx.classList.add('fondu');
  };
  App.actions['humeur.tout'] = (k) => { const T = App.tabs.humeur.tout; T[k] = !T[k]; App.render(); };
  App.actions['humeur.save'] = () => App.tabs.humeur.save();
  /* Ajouter une émotion (dans sa famille) ou un sujet. */
  App.actions['humeur.ajout'] = (arg) => {
    const [k, fam] = arg.split(':'), emo = k === 'e', esc = App.ui.esc;
    const FAM = { agreable: 'Agréable', desagreable: 'Désagréable', neutre: 'Neutre' };
    App.ui.openSheet(App.ui.sheetHead(emo ? 'Ajouter une émotion' : 'Ajouter un sujet')
      + '<label for="ajoutTxt">' + (emo ? 'Émotion' : 'Sujet') + '</label><input type="text" id="ajoutTxt" maxlength="30" enterkeyhint="done" placeholder="' + (emo ? 'Par exemple : Apaisé' : 'Par exemple : Musique') + '">'
      + (emo ? '<div class="sheet-sec"><h3>Famille</h3><div class="segmented" role="group" aria-label="Famille">' + Object.keys(FAM).map((f) => '<button type="button" class="' + (f === fam ? 'active' : '')
        + '" aria-pressed="' + (f === fam) + '" data-act="humeur.fam" data-arg="' + f + '">' + esc(FAM[f]) + '</button>').join('') + '</div></div>' : '')
      + '<button type="button" class="btn-primary btn-block mt-20" data-act="humeur.ajouter" data-arg="' + (emo ? 'e:' + fam : 'a') + '">' + App.icon('check') + 'Ajouter</button>', { tall: true });
  };
  App.actions['humeur.fam'] = (f, el) => {
    el.parentNode.querySelectorAll('button').forEach((b) => { const on = b === el; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
    document.querySelector('[data-act="humeur.ajouter"]').dataset.arg = 'e:' + f;
  };
  App.actions['humeur.ajouter'] = (arg) => {
    const [k, fam] = arg.split(':'), emo = k === 'e', el = document.getElementById('ajoutTxt');
    const label = (el && el.value || '').trim().replace(/\s+/g, ' ').slice(0, 30);
    if (!label) { App.ui.toast(App.voix.t('{Écris|Écrivez} d\'abord un mot.')); return; }
    const P = App.db.data.perso, H = App.HUMEUR, m = App.tabs.humeur.draft(), champ = emo ? 'emotions' : 'aspects';
    // Déjà là (même libellé, accents et majuscules compris) : on le réaffiche et on le coche au lieu de doubler.
    const same = (s) => s.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const exist = H.groupes(champ, null, true).flatMap((g) => g.items).find(([, l]) => same(l) === same(label));
    const id = exist ? exist[0] : 'p' + Date.now().toString(36);
    if (!exist) P[champ].push(emo ? { id, label, famille: fam } : { id, label });
    P.masques = P.masques.filter((x) => x !== id);
    if (!m[champ].includes(id)) m[champ].push(id);
    App.db.save(); App.ui.closeSheet(); App.render();
    App.ui.toast(exist ? '« ' + label + ' » était déjà là : il est coché.' : '« ' + label + ' » ajouté.');
  };
  /* Masquer ou réafficher des choix (rien n'est supprimé : l'historique garde ses libellés). */
  App.actions['humeur.gerer'] = () => {
    const H = App.HUMEUR, P = App.db.data.perso, esc = App.ui.esc;
    const bloc = (titre, gs) => '<div class="sheet-sec"><h3>' + titre + '</h3>' + gs.map((g) => (g.titre ? '<div class="grp">' + esc(g.titre) + '</div>' : '') + '<div class="chips chips-grp">'
      + g.items.map(([id, l]) => { const on = !P.masques.includes(id); return '<button type="button" class="chip' + (on ? '' : ' off') + '" aria-pressed="' + on + '" data-act="humeur.masque" data-arg="' + id + '">' + esc(l) + '</button>'; }).join('') + '</div>').join('') + '</div>';
    App.ui.openSheet(App.ui.sheetHead('Mes choix') + '<p class="muted">' + App.voix.t('{Touche|Touchez} un choix pour le masquer ou le réafficher. Rien n\'est effacé de {tes|vos} journées.') + '</p>'
      + bloc('Émotions', H.groupes('emotions', null, true)) + bloc('Ce qui m\'affecte', H.groupes('aspects', null, true)), { tall: true });
  };
  App.actions['humeur.masque'] = (id, el) => {
    const P = App.db.data.perso, i = P.masques.indexOf(id);
    if (i >= 0) P.masques.splice(i, 1); else P.masques.push(id);
    App.db.save();
    el.classList.toggle('off', i < 0); el.setAttribute('aria-pressed', String(i >= 0));
    App.render();
  };
  App.actions['humeur.edit'] = () => { const t = App.tabs.humeur, d = t.jour || t.day(); delete App.db.data.moodDrafts[d]; t.editing = true; App.render(); window.scrollTo(0, 0); };
  App.actions['humeur.cancel'] = () => { const t = App.tabs.humeur; delete App.db.data.moodDrafts[t.jour || t.day()]; store(); t.editing = false; App.render(); };
})();
if (typeof document !== 'undefined') document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target || e.target.id !== 'ajoutTxt') return;
  e.preventDefault();
  const b = document.querySelector('[data-act="humeur.ajouter"]');
  if (b) App.actions['humeur.ajouter'](b.dataset.arg);
});
