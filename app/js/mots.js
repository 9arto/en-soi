/* En soi — lot 7 : affirmations favorites, affirmations écrites par la personne, lettres à soi-même.
   Données (dans App.db.data, voir storage.js) :
     perso.affirmations [{ id 'a…', txt, maj, sup? }]  — sup = supprimée (gardée pour que la restauration ne la fasse pas revenir)
     perso.favoris      [{ cle, maj, sup? }]           — cle = texte modèle de l'affirmation de l'appli, ou id 'a…'
     lettres            [{ id 'l…', txt, ecrit ms, ouvre 'AAAA-MM-JJ', lue ms|0, maj, sup? }]
   Vos affirmations : un jour sur trois s'il y en a au moins une. Lettre scellée jusqu'à sa date (pas d'ouverture avant). */
window.App = window.App || {};
(() => {
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const fmtDate = (s) => new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const nid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const DELAIS = { 1: 'Dans 1 mois', 3: 'Dans 3 mois', 6: 'Dans 6 mois', 12: 'Dans 1 an' };
  const vivants = (l) => l.filter((x) => !x.sup);
  const D = () => App.db.data;

  App.mots = {
    DELAIS,
    perso() { return vivants(D().perso.affirmations); },
    /* Affirmation affichée un jour donné : { cle, txt (prêt à afficher, non échappé), perso }. */
    duJour(day, douce) {
      const P = this.perso(), n = App.voix.dayNum(day);
      if (P.length && ((n % 3) + 3) % 3 === 0) { const a = P[Math.floor(n / 3) % P.length]; return { cle: a.id, txt: a.txt, perso: true }; }
      const m = App.affirmations.forDay(day, douce);
      return { cle: m, txt: App.voix.t(m), perso: false };
    },
    /* Texte d'une favorite (null si son affirmation personnelle a été supprimée). */
    texte(cle) {
      if (/^a[a-z0-9]+$/.test(cle)) { const a = this.perso().find((x) => x.id === cle); return a ? a.txt : null; }
      return App.voix.t(cle);
    },
    estFavori(cle) { return D().perso.favoris.some((f) => f.cle === cle && !f.sup); },
    favoris() { return vivants(D().perso.favoris).slice().sort((a, b) => b.maj - a.maj).map((f) => ({ cle: f.cle, txt: this.texte(f.cle) })).filter((f) => f.txt); },
    basculer(cle) {
      const L = D().perso.favoris, f = L.find((x) => x.cle === cle), on = !this.estFavori(cle);
      if (f) { f.maj = Date.now(); if (on) delete f.sup; else f.sup = true; } else L.push({ cle, maj: Date.now() });
      App.db.save();
      return on;
    },
    ajouter(txt) {
      txt = String(txt || '').trim().slice(0, 200);
      if (!txt) return null;
      const a = { id: nid('a'), txt, maj: Date.now() };
      D().perso.affirmations.push(a); App.db.save();
      return a;
    },
    modifier(id, txt) {
      txt = String(txt || '').trim().slice(0, 200);
      const a = D().perso.affirmations.find((x) => x.id === id);
      if (!a || !txt) return false;
      a.txt = txt; a.maj = Date.now(); App.db.save();
      return true;
    },
    supprimer(id) {
      const a = D().perso.affirmations.find((x) => x.id === id);
      if (!a) return;
      a.sup = true; a.maj = Date.now(); delete a.txt;
      const f = D().perso.favoris.find((x) => x.cle === id);
      if (f) { f.sup = true; f.maj = Date.now(); }
      App.db.save();
    },

    /* ---------- Lettres à soi-même ---------- */
    lettres() { return vivants(D().lettres); },
    dateOuverture(mois, depuis) {
      const x = new Date((depuis || App.ui.today()) + 'T12:00:00'), j = x.getDate();
      x.setDate(1); x.setMonth(x.getMonth() + mois);
      x.setDate(Math.min(j, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()));
      return iso(x);
    },
    ecrire(txt, mois) {
      txt = String(txt || '').trim().slice(0, 4000);
      if (!txt || !DELAIS[mois]) return null;
      const l = { id: nid('l'), txt, ecrit: Date.now(), ouvre: this.dateOuverture(+mois), lue: 0, maj: Date.now() };
      D().lettres.push(l); App.db.save();
      return l;
    },
    ouvrable(l, day) { return l.ouvre <= (day || App.ui.today()); },
    /* Lettres arrivées et pas encore lues. */
    arrivees(day) { return this.lettres().filter((l) => this.ouvrable(l, day) && !l.lue); },
    lire(id) {
      const l = this.lettres().find((x) => x.id === id);
      if (!l || !this.ouvrable(l)) return null;
      if (!l.lue) { l.lue = Date.now(); l.maj = Date.now(); App.db.save(); }
      return l;
    },
    jeter(id) {
      const l = D().lettres.find((x) => x.id === id);
      if (!l) return;
      l.sup = true; l.maj = Date.now(); delete l.txt; App.db.save();
    },

    /* ---------- Affichage ---------- */
    coeur(cle, day) {
      const on = this.estFavori(cle);
      return '<button type="button" class="aff-fav' + (on ? ' on' : '') + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Retirer des favorites' : 'Ajouter aux favorites')
        + '" data-act="mots.fav" data-arg="' + day + '">' + App.icon('heart') + '</button>';
    },
    arriveeCard(day) {
      if (day !== App.ui.today()) return '';
      const L = this.arrivees(day);
      if (!L.length) return '';
      const l = L[0], t = (s) => App.voix.t(s);
      return '<section class="card lettre-arr"><div class="kicker">' + App.ui.esc(t('Une lettre de {toi|vous}')) + '</div>'
        + '<p class="mt-8">' + App.ui.esc(t('Écrite le ' + fmtDate(iso(new Date(l.ecrit))) + ', elle {t\'|vous }attendait jusqu\'à aujourd\'hui.')) + '</p>'
        + '<button type="button" class="btn-primary btn-block mt-14" data-act="mots.lire" data-arg="' + l.id + '">' + App.icon('mail') + 'L\'ouvrir</button></section>';
    },
    /* Section du Profil. */
    section() {
      const nP = this.perso().length, nF = this.favoris().length, nL = this.lettres().length;
      const det = (n, un, plus) => n ? n + ' ' + (n > 1 ? plus : un) : '';
      return '<div class="sheet-sec"><h3>Mes affirmations et lettres</h3>'
        + '<p class="muted">' + ([det(nF, 'favorite', 'favorites'), det(nP, 'écrite par vous', 'écrites par vous'), det(nL, 'lettre', 'lettres')].filter(Boolean).join(' · ') || 'Gardez les affirmations qui vous parlent, écrivez les vôtres, ou une lettre à ouvrir plus tard.') + '</p>'
        + '<div class="pair mt-8"><button type="button" class="btn-secondary" data-act="mots.liste">' + App.icon('heart') + 'Affirmations</button>'
        + '<button type="button" class="btn-secondary" data-act="mots.lettres">' + App.icon('mail') + 'Lettres</button></div></div>';
    },
    liste() {
      const esc = App.ui.esc, F = this.favoris(), P = this.perso();
      App.ui.openSheet(App.ui.sheetHead('Mes affirmations')
        + '<div class="sheet-sec"><h3>Écrites par vous</h3><p class="muted">Elles remplacent l\'affirmation du jour un jour sur trois.</p>'
        + P.map((a) => '<div class="mot-l"><p class="mot-t">« ' + esc(a.txt) + ' »</p><div class="mot-b">'
          + '<button type="button" class="btn-round" aria-label="Modifier" data-act="mots.modifier" data-arg="' + a.id + '">' + App.icon('pencil') + '</button>'
          + '<button type="button" class="btn-round" aria-label="Supprimer" data-act="mots.supprimer" data-arg="' + a.id + '">' + App.icon('x') + '</button></div></div>').join('')
        + '<label for="motTxt" class="mt-14">' + (P.length ? 'Une autre' : 'Votre première affirmation') + '</label>'
        + '<textarea id="motTxt" rows="2" maxlength="200" placeholder="Je suis capable de grandes choses."></textarea>'
        + '<button type="button" class="btn-primary btn-block mt-8" data-act="mots.ajouter">' + App.icon('plus') + 'Ajouter</button></div>'
        + '<div class="sheet-sec"><h3>Favorites</h3>'
        + (F.length ? F.map((f) => '<div class="mot-l"><p class="mot-t">« ' + esc(f.txt) + ' »</p><div class="mot-b">'
          + '<button type="button" class="aff-fav on" aria-pressed="true" aria-label="Retirer des favorites" data-act="mots.defav" data-arg="' + esc(f.cle) + '">' + App.icon('heart') + '</button></div></div>').join('')
          : '<p class="muted">Touchez le cœur d\'une affirmation du jour pour la garder ici.</p>') + '</div>', { tall: true });
    },
    lettresSheet() {
      const esc = App.ui.esc, L = this.lettres().slice().sort((a, b) => (a.ouvre < b.ouvre ? -1 : 1)), today = App.ui.today();
      App.ui.openSheet(App.ui.sheetHead('Lettres à moi-même')
        + '<div class="sheet-sec"><p class="muted">Écrivez à la personne que vous serez. La lettre reste scellée jusqu\'à sa date : même vous ne pourrez pas la relire avant.</p>'
        + '<label for="lettreTxt">Ma lettre</label><textarea id="lettreTxt" rows="6" maxlength="4000" placeholder="' + App.ui.esc(App.voix.t('[Chère|Cher|Cher·e] moi de plus tard…')) + '"></textarea>'
        + '<p class="muted mt-14">À ouvrir :</p><div class="segmented" role="group" aria-label="À ouvrir">' + Object.keys(DELAIS).map((k) => '<button type="button" class="' + (k === '3' ? 'active' : '')
          + '" aria-pressed="' + (k === '3') + '" data-act="mots.delai" data-arg="' + k + '">' + DELAIS[k].replace('Dans ', '') + '</button>').join('') + '</div>'
        + '<button type="button" class="btn-primary btn-block mt-14" data-act="mots.sceller">' + App.icon('check') + 'Sceller la lettre</button>'
        + '<p class="muted mt-8">Elle est cachée dans l\'appli, mais lisible dans le fichier de sauvegarde.</p></div>'
        + (L.length ? '<div class="sheet-sec"><h3>Mes lettres</h3>' + L.map((l) => {
          const ok = this.ouvrable(l, today);
          return '<div class="mot-l"><div class="mot-t"><b>' + (ok ? (l.lue ? 'Ouverte' : 'Arrivée') : 'Scellée') + '</b><br><span class="muted">Écrite le ' + esc(fmtDate(iso(new Date(l.ecrit))))
            + (ok ? '' : ', à ouvrir le ' + esc(fmtDate(l.ouvre))) + '</span></div><div class="mot-b">'
            + (ok ? '<button type="button" class="btn-round" aria-label="Lire" data-act="mots.lire" data-arg="' + l.id + '">' + App.icon('arrow-right') + '</button>' : '')
            + '<button type="button" class="btn-round" aria-label="Supprimer la lettre" data-act="mots.jeter" data-arg="' + l.id + '">' + App.icon('x') + '</button></div></div>';
        }).join('') + '</div>' : ''), { tall: true });
    }
  };

  let delai = 3;
  App.actions['mots.fav'] = (day, el) => {
    const a = App.mots.duJour(day, App.tabs.journal.douce(day)), on = App.mots.basculer(a.cle);
    el.classList.toggle('on', on); el.setAttribute('aria-pressed', String(on)); el.setAttribute('aria-label', on ? 'Retirer des favorites' : 'Ajouter aux favorites');
    if (on) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    App.ui.toast(on ? 'Gardée dans Mes affirmations' : 'Retirée des favorites');
  };
  App.actions['mots.liste'] = () => App.mots.liste();
  App.actions['mots.lettres'] = () => { delai = 3; App.mots.lettresSheet(); };
  App.actions['mots.ajouter'] = () => {
    const el = document.getElementById('motTxt');
    if (!App.mots.ajouter(el && el.value)) { App.ui.toast('Écrivez d\'abord votre affirmation.'); return; }
    App.mots.liste(); App.render(); App.ui.toast('Ajoutée');
  };
  App.actions['mots.modifier'] = (id) => {
    const a = App.mots.perso().find((x) => x.id === id);
    if (!a) return;
    App.ui.openSheet(App.ui.sheetHead('Modifier') + '<label for="motEdit">Mon affirmation</label><textarea id="motEdit" rows="3" maxlength="200">' + App.ui.esc(a.txt) + '</textarea>'
      + '<button type="button" class="btn-primary btn-block mt-14" data-act="mots.garder" data-arg="' + id + '">' + App.icon('check') + 'Enregistrer</button>'
      + '<button type="button" class="btn-link btn-block mt-8" data-act="mots.liste">Annuler</button>', { tall: true });
  };
  App.actions['mots.garder'] = (id) => {
    const el = document.getElementById('motEdit');
    if (!App.mots.modifier(id, el && el.value)) { App.ui.toast('L\'affirmation ne peut pas être vide.'); return; }
    App.mots.liste(); App.render();
  };
  App.actions['mots.supprimer'] = (id) => {
    if (!confirm('Supprimer cette affirmation ?')) return;
    App.mots.supprimer(id); App.mots.liste(); App.render();
  };
  App.actions['mots.defav'] = (cle) => { App.mots.basculer(cle); App.mots.liste(); App.render(); };
  App.actions['mots.delai'] = (k, el) => {
    delai = +k;
    el.parentNode.querySelectorAll('button').forEach((b) => { const on = b === el; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
  };
  App.actions['mots.sceller'] = () => {
    const el = document.getElementById('lettreTxt'), l = App.mots.ecrire(el && el.value, delai);
    if (!l) { App.ui.toast('Écrivez d\'abord votre lettre.'); return; }
    App.mots.lettresSheet(); App.ui.toast('Scellée jusqu\'au ' + fmtDate(l.ouvre));
  };
  App.actions['mots.lire'] = (id) => {
    const l = App.mots.lire(id);
    if (!l) return;
    App.ui.openSheet(App.ui.sheetHead('Une lettre de vous') + '<p class="muted">Écrite le ' + App.ui.esc(fmtDate(iso(new Date(l.ecrit)))) + '</p>'
      + '<div class="card lettre">' + App.ui.esc(l.txt).replace(/\n/g, '<br>') + '</div>'
      + '<button type="button" class="btn-secondary btn-block mt-14" data-act="mots.lettres">' + App.icon('feather') + 'Écrire une nouvelle lettre</button>', { tall: true });
    App.render();
  };
  App.actions['mots.jeter'] = (id) => {
    if (!confirm('Supprimer cette lettre ? Elle ne pourra pas être récupérée.')) return;
    App.mots.jeter(id); App.mots.lettresSheet(); App.render();
  };
})();
