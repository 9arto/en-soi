/* En soi — Réglages (fenêtre du bas, ouverte par l'icône en haut à droite) : une liste courte, une page par ligne.
   Contient : prénom, accords, tutoiement/vouvoiement, ton, anniversaire, ville pour la météo, apparence, sauvegarde. */
window.App = window.App || {};
App.tabs = App.tabs || {};
(() => {
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const seg = (label, key, opts, cur) => '<div class="segmented" role="group" aria-label="' + label + '">'
    + Object.keys(opts).map((k) => '<button type="button" class="' + (k === cur ? 'active' : '') + '"' + (k === cur ? ' aria-pressed="true"' : ' aria-pressed="false"')
      + ' data-act="profil.set" data-arg="' + key + ':' + k + '">' + opts[k] + '</button>').join('') + '</div>';


  /* Pages des réglages : la liste (null), puis une page par ligne. */
  const PAGES = {
    vous: ['Prénom et accords', (p, esc, V) => '<label for="pName">Prénom</label><input type="text" id="pName" maxlength="40" autocomplete="given-name" value="' + esc(p.name) + '" placeholder="' + V.t('{Ton|Votre} prénom') + '">'
      + '<div class="sheet-sec"><h3>Accords</h3>' + seg('Accords', 'accord', V.ACCORDS, p.accord) + '<p class="muted mt-8">Exemple : « ' + esc(V.t('Je suis [fière|fier|fier·e] de moi.', p)) + ' »</p></div>'],
    voix: ['L\'appli me parle', (p, esc, V) => '<div class="sheet-sec"><h3>On me dit</h3>' + seg('Tutoiement ou vouvoiement', 'adresse', { vous: 'Vous', tu: 'Tu' }, p.adresse) + '</div>'
      + '<div class="sheet-sec"><h3>Ton</h3>' + seg('Ton', 'ton', V.TONS, p.ton) + '<p class="muted mt-8">Exemple : « ' + esc(V.phrase('lead', App.ui.today(), p)) + ' »</p></div>'],
    anniv: ['Anniversaire', (p) => {
      const [am, ad] = p.anniv ? p.anniv.split('-').map(Number) : [0, 0];
      return '<div class="pair">'
        + '<select id="pAnnivJ" aria-label="Jour d\'anniversaire"><option value="0">Jour</option>' + Array.from({ length: 31 }, (_, i) => '<option value="' + (i + 1) + '"' + (ad === i + 1 ? ' selected' : '') + '>' + (i + 1) + '</option>').join('') + '</select>'
        + '<select id="pAnnivM" aria-label="Mois d\'anniversaire"><option value="0">Mois</option>' + MOIS.map((m, i) => '<option value="' + (i + 1) + '"' + (am === i + 1 ? ' selected' : '') + '>' + m + '</option>').join('') + '</select></div><p class="muted mt-8">' + App.voix.t('Ce jour-là, l\'accueil {te|vous} le souhaite et {te|vous} propose d\'écrire une lettre à {toi|vous}-même.') + '</p>';
    }],
    couleurs: ['Couleurs et thème', (p) => '<div class="sheet-sec"><h3>Ambiance</h3><div class="amb" role="group" aria-label="Ambiance de couleur">' + Object.keys(App.ambiance.LABELS).map((k) => '<button type="button" class="'
      + (p.ambiance === k ? 'active' : '') + '" aria-pressed="' + (p.ambiance === k) + '" data-act="profil.set" data-arg="ambiance:' + k + '"><span class="amb-dot amb-' + k + '" aria-hidden="true"></span>' + App.ambiance.LABELS[k] + '</button>').join('') + '</div></div>'
      + '<div class="sheet-sec"><h3>Thème</h3>' + seg('Thème', 'theme', App.theme.LABELS, App.theme.get()) + '<p class="muted mt-8">Auto suit le réglage de l\'iPhone.</p></div>'
      + '<div class="sheet-sec"><h3>Taille du texte</h3>' + seg('Taille du texte', 'texte', App.texte.LABELS, p.texte) + '</div>'],
    meteo: ['Météo de l\'accueil', (p, esc, V) => (p.ville
      ? '<div class="pair-row">' + App.icon('map-pin') + '<span class="grow">' + esc(p.ville.name) + '</span><button type="button" class="btn-link" data-act="profil.villeOff">Retirer</button></div>'
      : '<div class="pair"><input type="text" id="pVille" placeholder="' + V.t('{Ta|Votre} ville') + '" aria-label="Ville pour la météo"><button type="button" class="btn-secondary" data-act="profil.ville">Valider</button></div>')
      + '<p class="muted mt-8">Seule la ville est envoyée au service météo, jamais ' + V.t('{ton|votre}') + ' journal.<br>Source : Open-Meteo.com (CC BY 4.0)</p>'],
    sante: ['Rappel et Santé', (p, esc, V) => '<div class="sheet-sec"><h3>Rappel du soir</h3><div class="pair"><input type="time" id="rapH" aria-label="Heure du rappel" value="' + App.rappel.HEURE + '">'
      + '<button type="button" class="btn-secondary" data-act="rappel.creer">' + App.icon('calendar') + 'Au calendrier</button></div>'
      + '<p class="muted mt-8">' + esc(V.t('{Ouvre|Ouvrez} le fichier, puis « Ajouter » : {ton|votre} iPhone préviendra chaque soir. Pour changer d\'heure, {supprime|supprimez} d\'abord l\'ancien événement « Un moment pour moi ».')) + '</p></div>'
      + '<div class="sheet-sec"><h3>Sommeil</h3><p class="muted">' + esc(V.t('Facultatif : un Raccourci iPhone prépare {ton|votre} sommeil, à coller dans Humeur.')) + '</p>'
      + '<button type="button" class="btn-secondary btn-block mt-8" data-act="sante.guide">Installer le Raccourci</button></div>'
      + '<div class="sheet-sec"><h3>Bouton Santé dans Humeur</h3>' + seg('Bouton Santé dans Humeur', 'sante', { oui: 'Affiché', non: 'Masqué' }, p.sante ? 'oui' : 'non') + '</div>'],
    sauvegarde: ['Sauvegarde', (p, esc, V) => (App.nuage ? App.nuage.section() : '') + '<p class="muted">' + V.t(App.nuage && App.nuage.actif() ? 'Un fichier de temps en temps reste une bonne sécurité de plus.' : '{Tes|Vos} données ne sont que sur ce téléphone. {Exporte|Exportez}-les de temps en temps.') + '</p><p class="mt-8">' + esc(App.tabs.profil.derniere()) + '</p>'
      + '<button type="button" class="' + (App.nuage && App.nuage.possible() ? 'btn-secondary' : 'btn-primary') + ' btn-block mt-14" data-act="profil.export">' + App.icon('download') + 'Exporter mes données</button>'
      + (App.donnees.possible() ? '<button type="button" class="btn-secondary btn-block mt-14" data-act="profil.page" data-arg="chiffrer">' + App.icon('lock') + 'Exporter avec un mot de passe</button>' : '')
      + '<label class="btn-secondary btn-block mt-14">' + App.icon('upload') + 'Restaurer une sauvegarde<input type="file" id="pImport" class="file-in" accept=".json,application/json"></label>'
      + '<p class="muted mt-8">La restauration ajoute les journées du fichier sans rien effacer.</p>' + App.historique.lien()
      + '<button type="button" class="btn-link btn-block effacer mt-14" data-act="profil.page" data-arg="effacer">' + App.icon('trash') + 'Effacer toutes mes données</button>'],
    chiffrer: ['Avec un mot de passe', (p, esc, V) => (App.tabs.profil.pret
      ? '<p>Le fichier protégé est prêt.</p><button type="button" class="btn-primary btn-block mt-14" data-act="profil.pret">' + App.icon('download') + 'Enregistrer le fichier</button>'
      : '<p class="muted">Sans ce mot de passe, personne ne peut lire le fichier.</p>'
        + '<label for="mdp1">Mot de passe (' + App.donnees.MIN + ' caractères au moins)</label><input type="password" id="mdp1" autocomplete="new-password">'
        + '<label for="mdp2">Le même, encore une fois</label><input type="password" id="mdp2" autocomplete="new-password">'
        + '<p class="err" id="mdpErr" role="alert"></p>'
        + '<p>' + esc(V.t('{Garde|Gardez}-le bien : s\'il est oublié, le fichier est perdu et personne ne peut le retrouver.')) + '</p>'
        + '<button type="button" class="btn-primary btn-block mt-14" data-act="profil.chiffrer">' + App.icon('lock') + 'Exporter</button>')],
    effacer: ['Tout effacer', (p, esc, V) => '<p>' + esc(V.t('{Tes|Vos} journées, {tes|vos} humeurs, {tes|vos} lettres et {tes|vos} réglages seront effacés de ce téléphone. C\'est définitif.')) + '</p>'
      + '<p class="muted">' + esc(App.tabs.profil.derniere()) + ' Les fichiers déjà exportés ne sont pas touchés.</p>'
      + '<button type="button" class="btn-secondary btn-block" data-act="profil.export">' + App.icon('download') + 'Exporter d\'abord</button>'
      + '<label for="effTxt">' + esc(V.t('Pour confirmer, {écris|écrivez} : effacer')) + '</label><input type="text" id="effTxt" autocomplete="off" autocapitalize="none" autocorrect="off">'
      + (App.nuage && App.nuage.actif() ? '<label class="coche"><input type="checkbox" id="effNuage" checked><span>' + esc(V.t('Supprimer aussi la copie en ligne. {Décoche|Décochez} pour pouvoir tout retrouver avec {ton|votre} code.')) + '</span></label>' : '')
      + '<button type="button" class="btn-secondary btn-danger btn-block mt-14" id="effGo" data-act="donnees.toutOui" disabled>' + App.icon('trash') + 'Effacer définitivement</button>'],
    historique: ['Retirer l\'historique', () => App.historique.page()],
    aide: ['Besoin de parler ?', () => App.soin.aideCard(true)]
  };

  const PARENT = { chiffrer: 'sauvegarde', effacer: 'sauvegarde', historique: 'sauvegarde' };
  App.tabs.profil = {
    page: null, pret: null, PAGES, PARENT,
    /* La liste : chaque ligne montre son réglage actuel. */
    html() {
      const esc = App.ui.esc, p = App.db.data.profile, V = App.voix, row = App.ui.row;
      const r = (ico, k, v, titre) => row(ico, titre || PAGES[k][0], v, 'profil.page', k);
      if (this.page) return App.ui.sheetHead(PAGES[this.page][0], 'profil.page', PARENT[this.page]) + '<div id="reglages">' + PAGES[this.page][1](p, esc, V) + '</div>';
      const [am, ad] = p.anniv ? p.anniv.split('-').map(Number) : [0, 0], j = App.db.data.lastExport ? Math.floor((Date.now() - App.db.data.lastExport) / 864e5) : -1;
      return App.ui.sheetHead('Réglages') + '<div id="reglages">'
        + '<h3 class="rangees-t">' + esc(V.t('{Toi|Vous}')) + '</h3><div class="rangees">' + r('user', 'vous', p.name || 'À remplir') + r('message', 'voix', (p.adresse === 'tu' ? 'Tu' : 'Vous') + ', ' + V.TONS[p.ton].toLowerCase())
        + r('gift', 'anniv', p.anniv ? ad + ' ' + MOIS[am - 1] : 'À remplir') + '</div>'
        + '<h3 class="rangees-t">L\'appli</h3><div class="rangees">' + r('palette', 'couleurs', App.ambiance.LABELS[p.ambiance] + ', ' + App.theme.LABELS[App.theme.get()].toLowerCase())
        + r('map-pin', 'meteo', p.ville ? p.ville.name : 'Sans') + r('moon', 'sante', '') + '</div>'
        + '<h3 class="rangees-t">' + esc(V.t('{Tes|Vos} données')) + '</h3><div class="rangees">' + r('download', 'sauvegarde', App.nuage && App.nuage.actif() ? App.nuage.mot() : j < 0 ? 'Aucune' : j < 1 ? 'Aujourd\'hui' : j === 1 ? 'Hier' : 'Il y a ' + j + ' jours') + '</div>'
        + '<div class="rangees mt-14">' + r('phone', 'aide', '3114') + '</div>'
        + '<p class="muted center mt-14">En soi, version ' + App.VERSION + '</p></div>';
    },
    open(page) { this.pret = null; this.page = PAGES[page] ? page : null; App.ui.openSheet(this.html(), { tall: true }); },
    /* Redessine la fenêtre sans la refermer ni perdre la position. */
    refresh() {
      const panel = document.querySelector('.sheet-panel'), top = panel.scrollTop;
      panel.innerHTML = '<div class="sheet-grip" aria-hidden="true"></div>' + this.html();
      panel.scrollTop = top;
      App.ui._nommer(panel);
      if (!App.ui._viser(panel, App.ui._dernier)) panel.focus({ preventScroll: true });
      App.render();
    },
    set(arg) {
      const [k, v] = String(arg).split(':');
      if (k === 'theme') App.theme.set(v);
      else if (k === 'sante') { App.db.data.profile.sante = v === 'oui'; App.db.save(); }
      else { App.db.data.profile[k] = v; App.db.save(); if (k === 'ambiance') App.ambiance.apply(v); if (k === 'texte') App.texte.apply(v); }
      this.refresh();
    },
    ville() {
      const el = document.getElementById('pVille'), nom = el && el.value.trim();
      if (!nom) return;
      App.meteo.chercher(nom).then((v) => {
        if (!v) { App.ui.toast('Ville introuvable.'); return; }
        App.db.data.profile.ville = v; App.db.save(); App.meteo.oublier();
        App.meteo.refresh(() => App.render());
        this.refresh();
      }).catch(() => App.ui.toast(App.voix.t('Pas de connexion : {réessaie|réessayez} plus tard.')));
    },
    derniere() {
      const t = App.db.data.lastExport, enLigne = App.nuage && App.nuage.possible(); // deux sortes de sauvegarde : dire laquelle
      if (!t) return enLigne ? 'Aucun fichier exporté pour l\'instant.' : 'Aucune sauvegarde pour l\'instant.';
      const j = Math.floor((Date.now() - t) / 864e5);
      return (enLigne ? 'Dernier fichier : ' : 'Dernière sauvegarde : ') + (j < 1 ? 'aujourd\'hui' : j === 1 ? 'hier' : 'il y a ' + j + ' jours') + '.';
    },
    /* iPhone : feuille de partage (« Enregistrer dans Fichiers ») ; sinon téléchargement. */
    exportData() { return this.partager(App.db.exportJSON(), 'en-soi-' + App.ui.today() + '.json'); },
    async exporterChiffre() {
      const a = document.getElementById('mdp1').value, b = document.getElementById('mdp2').value, err = document.getElementById('mdpErr'), btn = document.querySelector('[data-act="profil.chiffrer"]');
      err.textContent = a.length < App.donnees.MIN ? 'Il faut au moins ' + App.donnees.MIN + ' caractères.' : a !== b ? 'Les deux mots de passe sont différents.' : '';
      if (err.textContent) return;
      btn.disabled = true;
      let json;
      try { json = await App.donnees.chiffrer(App.db.exportJSON(), a); } catch (e) { btn.disabled = false; err.textContent = 'La protection a échoué. Rien n\'a été exporté.'; return; }
      if (!btn.isConnected) return; // fenêtre fermée entre-temps
      btn.disabled = false;
      await this.partager(json, 'en-soi-' + App.ui.today() + '-protege.json');
    },
    async partager(json, nom) {
      const fait = () => { App.db.data.lastExport = Date.now(); App.db.save(); App.ui.toast('Sauvegarde prête.'); if (document.querySelector('.sheet-backdrop.open #reglages')) this.refresh(); else App.render(); };
      try {
        const file = new File([json], nom, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Sauvegarde En soi' }); this.pret = null; fait(); return; }
      } catch (e) {
        if (e && e.name === 'AbortError') return;
        // L'iPhone exige un toucher tout frais pour partager : on garde le fichier prêt et on redemande un toucher.
        if (e && e.name === 'NotAllowedError' && this.page === 'chiffrer' && !this.pret) { this.pret = [json, nom]; this.refresh(); return; }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = nom; a.click();
      this.pret = null; fait();
    },
    importer(file) {
      if (!file) return;
      const r = new FileReader();
      r.onload = () => {
        let raw = null; try { raw = JSON.parse(r.result); } catch (e) {}
        if (App.donnees.estChiffre(raw)) this.demanderMdp(raw); else if (App.historique.est(raw)) App.historique.demander(raw); else this.fusionner(raw);
      };
      r.readAsText(file);
    },
    demanderMdp(raw) {
      if (!App.donnees.possible()) { App.ui.toast('Ce fichier est protégé et ce navigateur ne sait pas l\'ouvrir.'); return; }
      this._raw = raw; this.page = 'sauvegarde';
      App.ui.openSheet(App.ui.sheetHead('Sauvegarde protégée') + '<label for="mdpO">Mot de passe du fichier</label><input type="password" id="mdpO" autocomplete="current-password">'
        + '<p class="err" id="mdpErr" role="alert"></p><button type="button" class="btn-primary btn-block" data-act="profil.dechiffrer">' + App.icon('lock') + 'Ouvrir</button>', { tall: true });
    },
    async ouvrirChiffre() {
      const btn = document.querySelector('[data-act="profil.dechiffrer"]'), err = document.getElementById('mdpErr');
      err.textContent = ''; btn.disabled = true;
      const d = await App.donnees.dechiffrer(this._raw, document.getElementById('mdpO').value);
      if (!btn.isConnected) return;
      btn.disabled = false;
      if (!d) { err.textContent = 'Mot de passe incorrect, ou fichier abîmé.'; return; }
      this._raw = null; this.fusionner(d);
    },
    fusionner(raw) {
      const n = App.db.fusion(raw);
      if (n >= 0 && App.nuage) App.nuage.noter();
      this.apresFusion(n, 'ce fichier');
    },
    /* Message et écran après une restauration (fichier ou copie en ligne). */
    apresFusion(n, source) {
        const B = App.bienvenue;
        if (n === -1) { App.ui.toast('Ce fichier n\'est pas une sauvegarde En soi.'); return; }
        if (n === -2) { App.ui.toast(App.voix.t('Mémoire pleine : rien n\'a été changé.'), 6000); return; }
        App.ambiance.apply(App.db.data.profile.ambiance); App.texte.apply(App.db.data.profile.texte);
        App.ui.toast(n ? n + (n > 1 ? ' journées ajoutées ou mises à jour.' : ' journée ajoutée ou mise à jour.') : 'Rien de nouveau dans ' + source + '.');
        if (B && B.actif) { // restauré depuis l'accueil : on entre directement dans l'appli (ou on demande juste le prénom)
          App.ui.closeSheet();
          if (App.db.data.profile.name) App.actions['bienvenue.fin'](); else { B.etape = 1; App.render(); }
        } else this.refresh();
    }
  };

  App.actions['profil.open'] = () => App.tabs.profil.open();
  App.actions['profil.page'] = (k) => App.tabs.profil.open(k);
  App.actions['profil.set'] = (arg) => App.tabs.profil.set(arg);
  App.actions['profil.ville'] = () => App.tabs.profil.ville();
  App.actions['profil.villeOff'] = () => { App.db.data.profile.ville = null; App.db.save(); App.meteo.oublier(); App.tabs.profil.refresh(); };
  App.actions['profil.chiffrer'] = () => App.tabs.profil.exporterChiffre();
  App.actions['profil.dechiffrer'] = () => App.tabs.profil.ouvrirChiffre();
  App.actions['profil.pret'] = () => App.tabs.profil.partager(...App.tabs.profil.pret);
  App.actions['profil.export'] = () => App.tabs.profil.exportData();

  if (typeof document !== 'undefined') document.addEventListener('change', (e) => {
    const id = e.target && e.target.id, p = App.db.data.profile;
    if (id === 'pImport') { App.tabs.profil.importer(e.target.files && e.target.files[0]); e.target.value = ''; }
    if (id === 'pName') { p.name = e.target.value.trim().slice(0, 40); App.db.save(); App.render(); }
    if (id === 'pAnnivJ' || id === 'pAnnivM') {
      const j = +document.getElementById('pAnnivJ').value, m = +document.getElementById('pAnnivM').value;
      if (j && m && j > new Date(2028, m, 0).getDate()) { App.ui.toast('Cette date n\'existe pas.'); return; }
      const avant = p.anniv;
      p.anniv = j && m ? String(m).padStart(2, '0') + '-' + String(j).padStart(2, '0') : '';
      const ok = App.db.save(); App.render();
      if (ok && p.anniv !== avant) App.ui.toast(p.anniv ? 'Anniversaire gardé : ' + j + ' ' + MOIS[m - 1] + '.' : 'Anniversaire retiré.');
    }
  });
})();
