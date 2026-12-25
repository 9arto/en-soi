/* En soi — écrans de la sauvegarde en ligne (v0.17.0) : carte des Réglages, activation, code, vérification, arrêt, récupération.
   Aucun chiffrement ni envoi ici : tout passe par App.nuage (js/nuage.js). Chargé après js/tabs/profil.js. */
window.App = window.App || {};
(() => {
  const N = App.nuage, P = App.tabs.profil, t = (s) => App.voix.t(s), esc = (s) => App.ui.esc(s), NB = '\u00a0';
  const btn = (classe, act, ico, libelle, arg) => '<button type="button" class="' + classe + ' btn-block mt-14" data-act="' + act + '"' + (arg ? ' data-arg="' + arg + '"' : '') + '>' + (ico ? App.icon(ico) : '') + esc(libelle) + '</button>';
  const journees = (n) => n + NB + (n > 1 ? 'journées' : 'journée');
  const point = (ico, titre, texte) => '<li>' + App.icon(ico) + '<span><b>' + esc(titre) + '</b><br><span class="muted">' + esc(texte) + '</span></span></li>';
  const ligne = (ico, titre, texte, ok) => '<div class="nu-ligne"><span class="nu-rond' + (ok ? ' ok' : '') + '">' + App.icon(ico) + '</span><span class="grow"><b>' + esc(titre) + '</b><br><span class="muted">' + esc(texte) + '</span></span></div>';
  /* « aujourd'hui à 21 h 42 », « hier à 8 h 05 », « le 3 mars à 21 h 42 » */
  const quand = (ms) => {
    const d = new Date(ms), j = Math.round((new Date().setHours(12, 0, 0, 0) - new Date(ms).setHours(12, 0, 0, 0)) / 864e5);
    const an = d.getFullYear() !== new Date().getFullYear();
    return (j === 0 ? 'aujourd\'hui' : j === 1 ? 'hier' : 'le ' + d.toLocaleDateString('fr-FR', an ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'long' }))
      + ' à ' + d.getHours() + NB + 'h' + NB + String(d.getMinutes()).padStart(2, '0');
  };
  const RAISONS = {
    reseau: 'Pas de connexion. L\'envoi reprendra tout seul.', refus: 'Le serveur a refusé l\'envoi. {Ton|Votre} journal reste entier sur ce téléphone.',
    plein: 'Le serveur est plein ou en pause. L\'envoi sera retenté.', serveur: 'Le serveur n\'a pas répondu correctement. L\'envoi sera retenté.',
    gros: '{Ton|Votre} journal est trop gros pour la copie en ligne. {Exporte|Exportez}-le dans un fichier.', ancien: 'La copie en ligne vient d\'une version plus récente. {Mets|Mettez} l\'appli à jour.'
  };
  const raison = (e) => t(RAISONS[e] || RAISONS.serveur);
  const sousConflit = (c) => (c.j ? journees(c.j) + (c.j > 1 ? ' plus récentes ou absentes' : ' plus récente ou absente') + ' de ce téléphone' : c.l + NB + (c.l > 1 ? 'lettres absentes' : 'lettre absente') + ' de ce téléphone');

  Object.assign(N, {
    quand,
    /* Mot affiché dans la liste des Réglages. */
    mot() { const s = this.etat(); return s.conflit ? 'À vérifier' : s.erreur && s.erreur !== 'reseau' ? 'En échec' : s.attente || !s.ok ? 'En attente' : 'À l\'abri'; },
    carte() {
      const s = this.etat();
      if (!s || !s.on) return '<div class="nu-carte">' + ligne('lock', 'Sauvegarde automatique', 'Chiffrée, en ligne. Éteinte.') + '<p class="muted mt-8">' + esc(t('Si {tu perds ton|vous perdez votre} téléphone, un code ramène tout {ton|votre} journal.')) + '</p>'
        + btn('btn-primary', 'profil.page', 'lock', s ? 'Reprendre l\'activation' : 'Activer', s ? 'nuageCode' : 'nuageAvant') + '<button type="button" class="btn-link btn-block mt-8" data-act="nuage.retrouver">' + esc(t('J\'ai déjà un code')) + '</button></div>';
      const der = s.ok ? 'Dernière copie ' + quand(s.ok) + ', ' + journees(s.n) : 'Aucune copie en ligne pour l\'instant.';
      if (s.conflit) return '<div class="nu-carte">' + ligne('search', 'À vérifier', 'La copie en ligne contient ' + sousConflit(s.conflit) + '.') + '<p class="muted mt-8">Rien n\'a été remplacé.</p>'
        + btn('btn-primary', 'nuage.reprendre', 'download', 'Les récupérer ici') + btn('btn-secondary', 'profil.page', '', 'Remplacer la copie en ligne', 'nuageForcer') + '</div>';
      if (this.encours) return '<div class="nu-carte">' + ligne('upload', 'Envoi en cours', der) + '</div>';
      if (s.erreur) return '<div class="nu-carte">' + ligne('upload', s.erreur === 'reseau' ? 'En attente de connexion' : 'L\'envoi n\'a pas abouti', der) + '<p class="muted mt-8">' + esc(raison(s.erreur)) + '</p></div>';
      if (s.attente || !s.ok) return '<div class="nu-carte">' + ligne('upload', 'En attente', der) + '</div>';
      return '<div class="nu-carte">' + ligne('check', 'À l\'abri', quand(s.ok).replace(/^./, (c) => c.toUpperCase()) + ', ' + journees(s.n), true) + '</div>';
    },
    /* Haut de la page Réglages › Sauvegarde. */
    section() {
      if (!this.possible()) return '';
      return '<div id="nuageCarte" aria-live="polite">' + this.carte() + '</div>' + (this.actif() ? '<div class="rangees mt-14">' + App.ui.row('lock', 'Mon code', 'Voir', 'profil.page', 'nuageCode')
        + App.ui.row('upload', 'Sauvegarder maintenant', '', 'nuage.envoyer') + App.ui.row('trash', 'Arrêter et supprimer', '', 'profil.page', 'nuageArret') + '</div>' : '') + '<h3 class="rangees-t">Dans un fichier</h3>';
    },
    montrer() { const e = typeof document !== 'undefined' && document.getElementById('nuageCarte'); if (e) e.innerHTML = this.carte(); },
    grille(code) { return '<div class="nu-code" role="img" aria-label="' + esc('Code : ' + this.groupes(code).map((g) => g.split('').join(' ')).join(', ')) + '">' + this.groupes(code).map((g) => '<span>' + g + '</span>').join('') + '</div>'; },

    /* ---------- Récupérer ---------- */
    trouve: null, choix: 0,
    retrouver() {
      this.trouve = null; this.choix = 0;
      App.ui.openSheet(this.retrouverHtml(), { tall: true });
    },
    retrouverHtml() {
      return App.ui.sheetHead('Retrouver mon journal', App.bienvenue.actif ? 'nuage.dejaUne' : 'profil.page', 'sauvegarde') + '<label for="nuCode">Code de récupération</label>'
        + '<textarea id="nuCode" class="nu-champ" rows="2" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-describedby="nuErr"></textarea>'
        + '<p class="muted mt-8">Les majuscules et les tirets n\'ont pas d\'importance.</p><p class="err" id="nuErr" role="alert"></p><div id="nuTrouve" aria-live="polite">' + btn('btn-primary', 'nuage.chercher', 'search', 'Chercher') + '</div>';
    },
    trouveHtml() {
      const l = this.trouve.copies, c = l[this.choix];
      const autres = l.length > 1 ? '<h3 class="rangees-t">Copie à reprendre</h3><div class="rangees">' + l.map((x, i) => '<button type="button" class="rangee nu-choix" aria-pressed="' + (i === this.choix) + '" data-act="nuage.choix" data-arg="' + i + '"><span class="rangee-l">' + esc(quand(x.le).replace(/^./, (m) => m.toUpperCase()))
        + '</span><span class="rangee-v">' + journees(x.n) + '</span>' + (i === this.choix ? App.icon('check') : '<span class="nu-vide"></span>') + '</button>').join('') + '</div>' : '';
      return '<div class="nu-carte">' + ligne('check', 'Journal trouvé', journees(c.n) + ', copie faite ' + quand(c.le), true) + '</div>' + autres + btn('btn-primary', 'nuage.recuperer', 'download', 'Tout récupérer')
        + '<p class="muted center mt-8">Rien n\'est effacé sur ce téléphone.' + (this.actif() ? '' : ' ' + esc(t('La sauvegarde continuera ici avec ce code : {arrête|arrêtez} d\'écrire sur l\'ancien téléphone. N\'{utilise|utilisez} qu\'un code créé par {toi|vous} : qui le connaît peut lire la suite.'))) + '</p>';
    }
  });

  Object.assign(P.PAGES, {
    nuageAvant: ['Sauvegarde automatique', () => '<p>' + esc(t('Après chaque journée enregistrée, {ton|votre} journal est mis à l\'abri.')) + '</p><ul class="nu-points">'
      + point('lock', 'Illisible pour les autres', t('Il est chiffré sur {ton|votre} téléphone avant de partir. Ni le serveur, ni la personne qui a fait l\'appli ne peut le lire.'))
      + point('clipboard', t('Un code, à garder {toi|vous}-même'), t('Sans lui et sans {ton|votre} téléphone, {ton|votre} journal est perdu : personne ne peut le retrouver.'))
      + point('trash', t('{Tu peux arrêter quand tu veux|Vous pouvez arrêter quand vous voulez}'), 'La copie en ligne est alors supprimée.') + '</ul>'
      + '<p class="muted">' + esc(t('Google, qui héberge la copie, voit seulement l\'heure et la taille des envois, et {ton|votre} adresse internet.')) + '</p>'
      + btn('btn-primary', 'nuage.creer', '', 'Créer mon code') + '<button type="button" class="btn-link btn-block mt-8" data-act="profil.page" data-arg="sauvegarde">Pas maintenant</button>'],
    nuageCode: ['Mon code', () => {
      const s = N.etat(); if (!s) return '';
      return '<p class="muted">' + esc(t('{Garde|Gardez}-le ailleurs que sur ce téléphone : dans Mots de passe, chez un proche ou sur papier. Qui a ce code peut lire {ton|votre} journal.')) + '</p>' + N.grille(s.code)
        + btn('btn-primary', 'nuage.partager', 'upload', 'Partager ou enregistrer') + btn('btn-secondary', 'nuage.copier', 'clipboard', 'Copier')
        + (s.on ? '<p class="muted mt-14">' + esc(t('Quelqu\'un l\'a vu ? {Arrête|Arrêtez} la sauvegarde, puis {réactive|réactivez}-la : un nouveau code remplace l\'ancien.')) + '</p>' : '<button type="button" class="btn-link btn-block mt-8" data-act="profil.page" data-arg="nuageVerif">C\'est fait, continuer' + App.icon('arrow-right') + '</button>');
    }],
    nuageVerif: ['Une dernière vérification', () => '<p>' + esc(t('{Recopie|Recopiez} les 4 derniers caractères de {ton|votre} code, depuis l\'endroit où {tu l\'as|vous l\'avez} gardé.')) + '</p>'
      + '<label for="nuFin">4 derniers caractères</label><input type="text" id="nuFin" class="nu-champ nu-fin" maxlength="6" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-describedby="nuErr"><p class="err" id="nuErr" role="alert"></p>'
      + btn('btn-primary', 'nuage.activer', 'check', 'Activer la sauvegarde') + '<button type="button" class="btn-link btn-block mt-8" data-act="profil.page" data-arg="nuageCode">Revoir mon code</button>'],
    nuageForcer: ['Remplacer la copie ?', () => '<p>' + esc(t('Les journées qui ne sont que dans la dernière copie en ligne seront perdues. {Ton|Votre} téléphone ne change pas.')) + '</p>'
      + btn('btn-secondary btn-danger', 'nuage.forcer', 'upload', 'Remplacer') + '<button type="button" class="btn-link btn-block mt-8" data-act="profil.page" data-arg="sauvegarde">Ne rien changer</button>'],
    nuageArret: ['Arrêter la sauvegarde ?', () => '<p>' + esc(t('Les copies en ligne seront supprimées et {ton|votre} code ne servira plus. {Ton|Votre} journal reste sur ce téléphone.')) + '</p><p class="err" id="nuErr" role="alert"></p>'
      + btn('btn-secondary btn-danger', 'nuage.arreter', 'trash', 'Arrêter et supprimer') + '<button type="button" class="btn-link btn-block mt-8" data-act="profil.page" data-arg="sauvegarde">Garder la sauvegarde</button>']
  });
  Object.assign(P.PARENT, { nuageAvant: 'sauvegarde', nuageCode: 'sauvegarde', nuageVerif: 'nuageCode', nuageForcer: 'sauvegarde', nuageArret: 'sauvegarde' });

  const err = (m) => { const e = document.getElementById('nuErr'); if (e) e.textContent = m; };
  /* Bloque le bouton pendant l'opération ; faux si la fenêtre a changé entre-temps. */
  const occupe = async (act, f) => {
    const b = document.querySelector('.sheet-panel [data-act="' + act + '"]'); if (!b || b.disabled) return;
    b.disabled = true; err('');
    try { await f(() => b.isConnected); } catch (e) { if (b.isConnected) err(e.nom === 'vide' ? t('Aucun journal avec ce code. {Vérifie|Vérifiez} chaque caractère.') : e.nom === 'abime' ? 'Les copies trouvées sont abîmées.' : e.nom === 'ancien' ? raison('ancien') : e.nom === 'reseau' ? t('Pas de connexion : {réessaie|réessayez} plus tard.') : t('Le serveur n\'a pas répondu correctement : {réessaie|réessayez} plus tard.')); } finally { b.disabled = false; }
  };
  App.actions['nuage.creer'] = () => { if (N.preparer()) P.open('nuageCode'); else App.ui.plein(); };
  App.actions['nuage.copier'] = async () => {
    try { await navigator.clipboard.writeText(N.joli(N.etat().code)); App.ui.toast('Code copié.'); } catch (e) { App.ui.toast(t('Copie impossible : {note|notez} le code à la main.')); }
  };
  App.actions['nuage.partager'] = async () => {
    if (!navigator.share) return App.actions['nuage.copier']();
    try { await navigator.share({ title: 'Code de récupération En soi', text: 'Code de récupération En soi : ' + N.joli(N.etat().code) }); } catch (e) { if (!e || e.name !== 'AbortError') App.actions['nuage.copier'](); }
  };
  App.actions['nuage.activer'] = () => {
    const s = N.etat(), v = N.propre(document.getElementById('nuFin').value);
    if (!s || v !== s.code.slice(-4)) { err(t('Ce ne sont pas les 4 derniers caractères. {Reprends|Reprenez} le code depuis l\'endroit où {tu l\'as|vous l\'avez} gardé.')); return; }
    if (!N.demarrer(s.code)) { App.ui.plein(); return; }
    N.envoyer().then((ok) => { if (ok) App.ui.toast('Journal à l\'abri.'); });
    P.open('sauvegarde');
  };
  App.actions['nuage.envoyer'] = () => N.envoyer().then((ok) => {
    const s = N.etat(); if (!s) return;
    App.ui.toast(ok ? 'Sauvegardé.' : s.conflit ? 'La copie en ligne est à vérifier.' : raison(s.erreur), ok ? undefined : 5000);
  });
  App.actions['nuage.forcer'] = () => { N.envoyer(true).then((ok) => { if (ok) App.ui.toast('Copie remplacée.'); }); P.open('sauvegarde'); };
  App.actions['nuage.reprendre'] = () => occupe('nuage.reprendre', async (la) => {
    let n; try { n = await N.reprendreManques(); } catch (e) { App.ui.toast(raison(e.nom), 5000); return; }
    if (n === -2) { App.ui.toast(t('Mémoire pleine : rien n\'a été changé.'), 6000); return; }
    App.ui.toast('Journal complété depuis la copie en ligne.');
    if (la()) P.refresh();
  });
  App.actions['nuage.arreter'] = () => occupe('nuage.arreter', async (la) => { await N.arreter(); App.ui.toast('Sauvegarde arrêtée, copies supprimées.'); if (la()) P.open('sauvegarde'); });
  App.actions['nuage.retrouver'] = () => N.retrouver();
  App.actions['nuage.dejaUne'] = () => App.ui.openSheet(App.ui.sheetHead(t('{Ta|Votre} sauvegarde')) + btn('btn-primary', 'nuage.retrouver', 'lock', t('Avec {ton|votre} code de récupération'))
    + '<label class="btn-secondary btn-block mt-14">' + App.icon('upload') + 'Avec un fichier<input type="file" id="pImport" class="file-in" accept=".json,application/json"></label>');
  App.actions['nuage.chercher'] = () => {
    const code = N.lireCode(document.getElementById('nuCode').value);
    if (!code) { err('Un code complet a 24 caractères.'); return; }
    return occupe('nuage.chercher', async (la) => {
      const copies = (await N.chercher(code)).filter((c, i, l) => l.findIndex((x) => x.le === c.le) === i);
      if (!la()) return;
      N.trouve = { code, copies }; N.choix = 0;
      document.getElementById('nuCode').blur(); document.getElementById('nuTrouve').innerHTML = N.trouveHtml();
    });
  };
  App.actions['nuage.choix'] = (i) => { N.choix = +i; document.getElementById('nuTrouve').innerHTML = N.trouveHtml(); };
  App.actions['nuage.recuperer'] = () => {
    const T = N.trouve; if (!T) return;
    P.page = 'sauvegarde';
    const n = App.db.fusion(T.copies[N.choix].data);
    // Le téléphone reprend le même code, sauf s'il a déjà sa propre sauvegarde.
    if (n >= 0 && !N.actif()) { if (N.demarrer(T.code)) N.noter(); else App.ui.plein(); }
    N.trouve = null; P.apresFusion(n, 'cette copie');
  };

  if (typeof document !== 'undefined') {
    // Le code corrigé après coup : l'ancien résultat ne vaut plus.
    document.addEventListener('input', (e) => { if (e.target && e.target.id === 'nuCode' && N.trouve) { N.trouve = null; document.getElementById('nuTrouve').innerHTML = btn('btn-primary', 'nuage.chercher', 'search', 'Chercher'); } });
    document.addEventListener('keydown', (e) => { const id = e.key === 'Enter' && e.target && e.target.id; if (id === 'nuCode' || id === 'nuFin') { e.preventDefault(); if (id === 'nuFin') App.actions['nuage.activer'](); else if (!N.trouve) App.actions['nuage.chercher'](); } });
    window.addEventListener('online', () => N.reprendre());
  }
})();
