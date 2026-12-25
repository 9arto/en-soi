/* En soi — lot 7 : affirmations favorites, affirmations écrites par la personne, lettres à soi-même.
   Données (dans App.db.data, voir storage.js) :
     perso.affirmations [{ id 'a…', txt, maj, sup? }]  — sup = supprimée (gardée pour que la restauration ne la fasse pas revenir)
     perso.favoris      [{ cle, maj, sup? }]           — cle = texte modèle de l'affirmation de l'appli, ou id 'a…'
     lettres            [{ id 'l…', txt, ecrit ms, ouvre 'AAAA-MM-JJ', lue ms|0, maj, sup? }]
   Vos affirmations : un jour sur trois s'il y en a au moins une. Lettre scellée jusqu'à sa date (pas d'ouverture avant). */
window.App = window.App || {};
(() => {
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const premier = (s) => s.replace(/^1 /, '1er '); // « 1er janvier », pas « 1 janvier »
  const fmtDate = (s) => premier(new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }));
  const nid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const DELAIS = { 1: 'Dans 1 mois', 3: 'Dans 3 mois', 6: 'Dans 6 mois', 12: 'Dans 1 an' };
  let delai = 3; // délai choisi dans la fenêtre de lettre
  const vivants = (l) => l.filter((x) => !x.sup);
  const D = () => App.db.data;
  const INVITE = 'en-soi_invite'; // jour où l'invitation a été refusée (repère hors des données de la personne)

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
      App.db.save(); if (App.nuage) App.nuage.retirer(id);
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
      const l = { id: nid('l'), txt, ecrit: Date.now(), ouvre: this.dateOuverture(+mois), lue: 0, maj: Date.now() }, br = D().lettreBrouillon;
      D().lettres.push(l); delete D().lettreBrouillon;
      if (App.db.save(true)) { if (App.nuage) App.nuage.noter(); return l; }
      D().lettres.pop(); if (br) D().lettreBrouillon = br; // mémoire pleine : la lettre reste en cours
      return false;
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
      l.sup = true; l.maj = Date.now(); delete l.txt; App.db.save(); if (App.nuage) App.nuage.retirer(l.id);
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
    /* ---------- Invitation à écrire une lettre : le 1er janvier et le jour de l'anniversaire (v0.13.0) ---------- */
    occasion(day) {
      if (App.accueil.estAnniv(App.voix.profile(), new Date(day + 'T12:00:00'))) return 'anniv';
      return day.slice(5) === '01-01' ? 'an' : null;
    },
    /* Montrée le jour même seulement, tant qu'aucune lettre n'a été écrite ce jour-là et qu'elle n'est pas refusée. */
    invite(day) {
      const o = day === App.ui.today() && this.occasion(day);
      if (!o || D().lettres.some((l) => App.ui.jourDe(l.ecrit) === day)) return null;
      let refus = null; try { refus = localStorage.getItem(INVITE); } catch (e) {}
      return refus === day ? null : o;
    },
    inviteCard(day) {
      const o = this.invite(day), t = (s) => App.voix.t(s);
      if (!o) return '';
      return '<section class="card invite"><div class="kicker">' + App.ui.esc(o === 'anniv' ? t('{Ton|Votre} anniversaire') : 'Premier jour de l\'année') + '</div>'
        + '<p class="mt-8">' + App.ui.esc(t((o === 'anniv' ? 'Et si {tu écrivais|vous écriviez} à [celle|celui|la personne] que {tu seras|vous serez} dans un an ?' : 'Et si {tu écrivais|vous écriviez} une lettre à ouvrir au prochain Nouvel An ?'))) + '</p>'
        + '<div class="bienfait-btns"><button type="button" class="btn-secondary" data-act="mots.lettres" data-arg="an">' + App.icon('feather') + 'Écrire ma lettre</button>'
        + '<button type="button" class="btn-link" data-act="mots.inviteNon">Non merci</button></div></section>';
    },
    /* Où en sont les lettres, en une ligne (onglet Pour moi). */
    etat(day) {
      const L = this.lettres(), S = L.filter((l) => !this.ouvrable(l, day)).sort((a, b) => (a.ouvre < b.ouvre ? -1 : 1));
      if (!L.length) return 'Un mot pour plus tard, scellé jusqu\'à sa date.';
      const N = this.arrivees(day).length;
      if (N) return N > 1 ? N + ' lettres sont arrivées' : '1 lettre est arrivée';
      if (!S.length) return L.length > 1 ? L.length + ' lettres à relire' : '1 lettre à relire';
      return S.length > 1 ? S.length + ' scellées, la prochaine le ' + this.dateCourte(S[0].ouvre) : '1 scellée, à ouvrir le ' + this.dateCourte(S[0].ouvre);
    },
    /* « 25 mars », avec l'année seulement si ce n'est pas dans les 12 mois. */
    dateCourte(s) {
      const loin = s >= this.dateOuverture(12);
      return premier(new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', loin ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long' }));
    },
    /* Enveloppe dessinée (dessin original). */
    /* La lettre se ferme, reçoit son cachet et s'envole. Déjà enregistrée avant : fermer la fenêtre ne fait rien perdre. */
    envol(txt) {
      if (App.calme()) { App.ui.closeSheet(); App.ui.toast(txt); return; }
      const pan = document.querySelector('.sheet-panel'), haut = pan ? pan.offsetHeight : 0; // la fenêtre garde sa hauteur : pas de saut
      App.ui.openSheet('<div class="envol-z"><svg class="env envol" viewBox="0 0 100 72" aria-hidden="true"><rect class="env-f" x="3" y="3" width="94" height="66" rx="9"/><path class="env-r" d="M6 6 50 43 94 6z"/>'
        + '<g class="env-k"><circle class="env-s" cx="50" cy="42" r="11"/><path class="env-c" d="M50 47.500c-5-3.400-6.200-5.300-6.200-7.200a3.100 3.100 0 0 1 6.200-1 3.100 3.100 0 0 1 6.200 1c0 1.900-1.200 3.800-6.200 7.200z"/></g></svg>'
        + '<h2 class="envol-t">' + App.ui.esc(txt) + '</h2></div>');
      const z = document.querySelector('.envol-z');
      if (z && haut && pan.offsetHeight < haut) z.style.minHeight = (z.offsetHeight + haut - pan.offsetHeight) + 'px';
      setTimeout(() => { if (z && z.isConnected) App.ui.closeSheet(); }, 2300);
    },
    enveloppe() {
      return '<svg class="env" viewBox="0 0 100 72" aria-hidden="true"><rect class="env-f" x="3" y="3" width="94" height="66" rx="9"/><path class="env-p" d="M6 9 50 43 94 9"/><circle class="env-s" cx="50" cy="42" r="11"/>'
        + '<path class="env-c" d="M50 47.500c-5-3.400-6.200-5.300-6.200-7.200a3.100 3.100 0 0 1 6.200-1 3.100 3.100 0 0 1 6.200 1c0 1.900-1.200 3.800-6.200 7.200z"/></svg>';
    },
    liste() {
      const esc = App.ui.esc, t = (s) => App.voix.t(s), F = this.favoris(), P = this.perso();
      App.ui.openSheet(App.ui.sheetHead('Mes affirmations')
        + '<div class="sheet-sec"><h3>' + t('Écrites par {toi|vous}') + '</h3><p class="muted">Elles remplacent l\'affirmation du jour un jour sur trois.</p>'
        + P.map((a) => '<div class="mot-l"><p class="mot-t">« ' + esc(a.txt) + ' »</p><div class="mot-b">'
          + '<button type="button" class="btn-round" aria-label="Modifier" data-act="mots.modifier" data-arg="' + a.id + '">' + App.icon('pencil') + '</button>'
          + '<button type="button" class="btn-round" aria-label="Supprimer" data-act="mots.supprimer" data-arg="' + a.id + '">' + App.icon('x') + '</button></div></div>').join('')
        + '<label for="motTxt" class="mt-14">' + (P.length ? 'Une autre' : t('{Ta|Votre} première affirmation')) + '</label>'
        + '<textarea id="motTxt" rows="2" maxlength="200" placeholder="Je suis capable de grandes choses."></textarea>'
        + '<button type="button" class="btn-primary btn-block mt-8" data-act="mots.ajouter">' + App.icon('plus') + 'Ajouter</button></div>'
        + '<div class="sheet-sec"><h3>Favorites</h3>'
        + (F.length ? F.map((f) => '<div class="mot-l"><p class="mot-t">« ' + esc(f.txt) + ' »</p><div class="mot-b">'
          + '<button type="button" class="aff-fav on" aria-pressed="true" aria-label="Retirer des favorites" data-act="mots.defav" data-arg="' + esc(f.cle) + '">' + App.icon('heart') + '</button></div></div>').join('')
          : '<p class="muted">' + t('{Touche|Touchez} le cœur d\'une affirmation du jour pour la garder ici.') + '</p>') + '</div>', { tall: true });
    },
    /* Lettre en cours : gardée à chaque lettre tapée, même si l'appli se ferme. */
    get brouillon() { const b = D().lettreBrouillon; return b ? b.txt : ''; },
    garderBrouillon(txt, mois) {
      if (String(txt || '').trim()) D().lettreBrouillon = { txt: String(txt).slice(0, 4000), mois: mois || 3, maj: Date.now() }; else delete D().lettreBrouillon;
      App.db.save();
    },
    libelleSceller(mois) { return 'Sceller jusqu\'au ' + this.dateCourte(this.dateOuverture(mois)); },
    /* mois = délai choisi à l'ouverture (12 depuis l'invitation). */
    lettresSheet(liste, mois) {
      delai = mois || (D().lettreBrouillon && D().lettreBrouillon.mois) || 3;
      const esc = App.ui.esc, t = (s) => App.voix.t(s), L = this.lettres().slice().sort((a, b) => (a.ouvre < b.ouvre ? -1 : 1)), today = App.ui.today();
      App.ui.openSheet(App.ui.sheetHead('Lettre à moi-même')
        + '<div class="env-g">' + this.enveloppe() + '</div><p class="muted center">' + esc(t('Scellée jusqu\'à sa date : même {toi, tu ne pourras|vous, vous ne pourrez} pas la relire avant.')) + '</p>'
        + '<textarea id="lettreTxt" class="mt-14" rows="6" maxlength="4000" aria-label="Ma lettre" placeholder="' + esc(t('[Chère|Cher|Cher·e] moi de plus tard…')) + '">' + esc(this.brouillon) + '</textarea>'
        + '<div class="sheet-sec"><h3>À ouvrir dans</h3><div class="segmented" role="group" aria-label="À ouvrir dans">' + Object.keys(DELAIS).map((k) => '<button type="button" class="' + (+k === delai ? 'active' : '')
          + '" aria-pressed="' + (+k === delai) + '" data-act="mots.delai" data-arg="' + k + '">' + DELAIS[k].replace('Dans ', '') + '</button>').join('') + '</div></div>'
        + '<button type="button" class="btn-primary btn-block mt-14" id="lettreGo" data-act="mots.sceller">' + esc(this.libelleSceller(delai)) + '</button>'
        + '<p class="muted center mt-8">Elle reste lisible dans le fichier de sauvegarde.</p>'
        + (L.length ? '<div class="sheet-sec" id="mesLettres"><h3>Mes lettres</h3>' + L.map((l) => {
          const ok = this.ouvrable(l, today);
          return '<div class="mot-l"><div class="mot-t"><b>' + (ok ? (l.lue ? 'Ouverte' : 'Arrivée') : 'Scellée') + '</b><br><span class="muted">Écrite le ' + esc(fmtDate(iso(new Date(l.ecrit))))
            + (ok ? '' : ', à ouvrir le ' + esc(fmtDate(l.ouvre))) + '</span></div><div class="mot-b">'
            + (ok ? '<button type="button" class="btn-round" aria-label="Lire" data-act="mots.lire" data-arg="' + l.id + '">' + App.icon('arrow-right') + '</button>' : '')
            + '<button type="button" class="btn-round" aria-label="Supprimer la lettre" data-act="mots.jeter" data-arg="' + l.id + '">' + App.icon('x') + '</button></div></div>';
        }).join('') + '</div>' : ''), { tall: true });
      const el = liste && document.getElementById('mesLettres');
      if (el) el.scrollIntoView({ block: 'end' });
    }
  };

  App.actions['mots.fav'] = (day, el) => {
    const a = App.mots.duJour(day, App.tabs.journal.douce(day)), on = App.mots.basculer(a.cle);
    el.classList.toggle('on', on); el.setAttribute('aria-pressed', String(on)); el.setAttribute('aria-label', on ? 'Retirer des favorites' : 'Ajouter aux favorites');
    if (on) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    App.ui.toast(on ? 'Gardée dans Pour moi' : 'Retirée des favorites');
  };
  App.actions['mots.liste'] = () => App.mots.liste();
  App.actions['mots.lettres'] = (arg) => App.mots.lettresSheet(arg === 'liste', arg === 'an' ? 12 : 0);
  App.actions['mots.inviteNon'] = () => { try { localStorage.setItem(INVITE, App.ui.today()); } catch (e) {} App.render(); };
  if (typeof document !== 'undefined') document.addEventListener('input', (e) => { if (e.target && e.target.id === 'lettreTxt') App.mots.garderBrouillon(e.target.value, delai); });
  App.actions['mots.ajouter'] = () => {
    const el = document.getElementById('motTxt');
    if (!App.mots.ajouter(el && el.value)) { App.ui.toast(App.voix.t('{Écris|Écrivez} d\'abord {ton|votre} affirmation.')); return; }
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
    const tx = document.getElementById('lettreTxt'); if (tx) App.mots.garderBrouillon(tx.value, delai);
    el.parentNode.querySelectorAll('button').forEach((b) => { const on = b === el; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
    document.getElementById('lettreGo').textContent = App.mots.libelleSceller(delai);
  };
  App.actions['mots.sceller'] = () => {
    const el = document.getElementById('lettreTxt'), l = App.mots.ecrire(el && el.value, delai);
    if (l === false) { App.ui.plein(); return; }
    if (!l) { App.ui.toast(App.voix.t('{Écris|Écrivez} d\'abord {ta|votre} lettre.')); return; }
    delai = 3; el.value = '';
    App.render(); App.mots.envol('Scellée jusqu\'au ' + App.mots.dateCourte(l.ouvre));
  };
  App.actions['mots.lire'] = (id) => {
    const l = App.mots.lire(id);
    if (!l) return;
    App.ui.openSheet(App.ui.sheetHead(App.voix.t('Une lettre de {toi|vous}')) + '<p class="muted">Écrite le ' + App.ui.esc(fmtDate(iso(new Date(l.ecrit)))) + '</p>'
      + '<div class="card lettre">' + App.ui.esc(l.txt).replace(/\n/g, '<br>') + '</div>'
      + '<button type="button" class="btn-secondary btn-block mt-14" data-act="mots.lettres">' + App.icon('feather') + 'Écrire une nouvelle lettre</button>', { tall: true });
    App.render();
  };
  App.actions['mots.jeter'] = (id) => {
    if (!confirm('Supprimer cette lettre ? Elle ne pourra pas être récupérée.')) return;
    App.mots.jeter(id); App.mots.lettresSheet(true); App.render();
  };
})();
