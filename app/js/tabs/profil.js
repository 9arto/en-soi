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
        + '<select id="pAnnivM" aria-label="Mois d\'anniversaire"><option value="0">Mois</option>' + MOIS.map((m, i) => '<option value="' + (i + 1) + '"' + (am === i + 1 ? ' selected' : '') + '>' + m + '</option>').join('') + '</select></div>';
    }],
    couleurs: ['Couleurs et thème', (p) => '<div class="sheet-sec"><h3>Ambiance</h3><div class="amb" role="group" aria-label="Ambiance de couleur">' + Object.keys(App.ambiance.LABELS).map((k) => '<button type="button" class="'
      + (p.ambiance === k ? 'active' : '') + '" aria-pressed="' + (p.ambiance === k) + '" data-act="profil.set" data-arg="ambiance:' + k + '"><span class="amb-dot amb-' + k + '" aria-hidden="true"></span>' + App.ambiance.LABELS[k] + '</button>').join('') + '</div></div>'
      + '<div class="sheet-sec"><h3>Thème</h3>' + seg('Thème', 'theme', App.theme.LABELS, App.theme.get()) + '<p class="muted mt-8">Auto suit le réglage de l\'iPhone.</p></div>'],
    meteo: ['Météo de l\'accueil', (p, esc, V) => (p.ville
      ? '<div class="pair-row">' + App.icon('map-pin') + '<span class="grow">' + esc(p.ville.name) + '</span><button type="button" class="btn-link" data-act="profil.villeOff">Retirer</button></div>'
      : '<div class="pair"><input type="text" id="pVille" placeholder="' + V.t('{Ta|Votre} ville') + '" aria-label="Ville pour la météo"><button type="button" class="btn-secondary" data-act="profil.ville">Valider</button></div>')
      + '<p class="muted mt-8">Seule la ville est envoyée au service météo, jamais ' + V.t('{ton|votre}') + ' journal.<br>Source : Open-Meteo.com (CC BY 4.0)</p>'],
    sante: ['Rappel et Santé', (p, esc, V) => '<div class="sheet-sec"><h3>Rappel du soir</h3><div class="pair"><input type="time" id="rapH" aria-label="Heure du rappel" value="' + App.rappel.HEURE + '">'
      + '<button type="button" class="btn-secondary" data-act="rappel.creer">' + App.icon('calendar') + 'Au calendrier</button></div>'
      + '<p class="muted mt-8">' + esc(V.t('{Ouvre|Ouvrez} le fichier, puis « Ajouter » : {ton|votre} iPhone préviendra chaque soir. Pour changer d\'heure, {supprime|supprimez} d\'abord l\'ancien événement « Un moment pour moi ».')) + '</p></div>'
      + '<div class="sheet-sec"><h3>Sommeil et pas</h3><p class="muted">' + esc(V.t('Facultatif : un Raccourci iPhone prépare {ton|votre} sommeil et {tes|vos} pas, à coller dans Humeur.')) + '</p>'
      + '<button type="button" class="btn-secondary btn-block mt-8" data-act="sante.guide">Installer le Raccourci</button></div>'
      + '<div class="sheet-sec"><h3>Bouton Santé dans Humeur</h3>' + seg('Bouton Santé dans Humeur', 'sante', { oui: 'Affiché', non: 'Masqué' }, p.sante ? 'oui' : 'non') + '</div>'],
    sauvegarde: ['Sauvegarde', (p, esc, V) => '<p class="muted">' + V.t('{Tes|Vos} données ne sont que sur ce téléphone. {Exporte|Exportez}-les de temps en temps.') + '</p><p class="mt-8">' + esc(App.tabs.profil.derniere()) + '</p>'
      + '<button type="button" class="btn-primary btn-block mt-14" data-act="profil.export">' + App.icon('download') + 'Exporter mes données</button>'
      + '<label class="btn-secondary btn-block mt-14">' + App.icon('upload') + 'Restaurer une sauvegarde<input type="file" id="pImport" class="file-in" accept=".json,application/json"></label>'
      + '<p class="muted mt-8">La restauration ajoute les journées du fichier sans rien effacer.</p>'],
    aide: ['Besoin de parler ?', () => App.soin.aideCard(true)]
  };

  App.tabs.profil = {
    page: null, PAGES,
    /* La liste : chaque ligne montre son réglage actuel. */
    html() {
      const esc = App.ui.esc, p = App.db.data.profile, V = App.voix, row = App.ui.row;
      const r = (ico, k, v, titre) => row(ico, titre || PAGES[k][0], v, 'profil.page', k);
      if (this.page) return App.ui.sheetHead(PAGES[this.page][0], 'profil.page', '') + '<div id="reglages">' + PAGES[this.page][1](p, esc, V) + '</div>';
      const [am, ad] = p.anniv ? p.anniv.split('-').map(Number) : [0, 0], j = App.db.data.lastExport ? Math.floor((Date.now() - App.db.data.lastExport) / 864e5) : -1;
      return App.ui.sheetHead('Réglages') + '<div id="reglages">'
        + '<h3 class="rangees-t">' + esc(V.t('{Toi|Vous}')) + '</h3><div class="rangees">' + r('user', 'vous', p.name || 'À remplir') + r('message', 'voix', (p.adresse === 'tu' ? 'Tu' : 'Vous') + ', ' + V.TONS[p.ton].toLowerCase())
        + r('gift', 'anniv', p.anniv ? ad + ' ' + MOIS[am - 1] : 'À remplir') + '</div>'
        + '<h3 class="rangees-t">L\'appli</h3><div class="rangees">' + r('palette', 'couleurs', App.ambiance.LABELS[p.ambiance] + ', ' + App.theme.LABELS[App.theme.get()].toLowerCase())
        + r('map-pin', 'meteo', p.ville ? p.ville.name : 'Sans') + r('moon', 'sante', '') + '</div>'
        + '<h3 class="rangees-t">' + esc(V.t('{Tes|Vos} données')) + '</h3><div class="rangees">' + r('download', 'sauvegarde', j < 0 ? 'Aucune' : j < 1 ? 'Aujourd\'hui' : j === 1 ? 'Hier' : 'Il y a ' + j + ' jours') + '</div>'
        + '<div class="rangees mt-14">' + r('phone', 'aide', '3114') + '</div>'
        + '<p class="muted center mt-14">En soi, version ' + App.VERSION + '</p></div>';
    },
    open(page) { this.page = PAGES[page] ? page : null; App.ui.openSheet(this.html(), { tall: true }); },
    /* Redessine la fenêtre sans la refermer ni perdre la position. */
    refresh() {
      const panel = document.querySelector('.sheet-panel'), top = panel.scrollTop;
      panel.innerHTML = '<div class="sheet-grip" aria-hidden="true"></div>' + this.html();
      panel.scrollTop = top;
      App.render();
    },
    set(arg) {
      const [k, v] = String(arg).split(':');
      if (k === 'theme') App.theme.set(v);
      else if (k === 'sante') { App.db.data.profile.sante = v === 'oui'; App.db.save(); }
      else { App.db.data.profile[k] = v; App.db.save(); if (k === 'ambiance') App.ambiance.apply(v); }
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
      const t = App.db.data.lastExport;
      if (!t) return 'Aucune sauvegarde pour l\'instant.';
      const j = Math.floor((Date.now() - t) / 864e5);
      return 'Dernière sauvegarde : ' + (j < 1 ? 'aujourd\'hui' : j === 1 ? 'hier' : 'il y a ' + j + ' jours') + '.';
    },
    /* iPhone : feuille de partage (« Enregistrer dans Fichiers ») ; sinon téléchargement. */
    async exportData() {
      const nom = 'en-soi-' + App.ui.today() + '.json', json = App.db.exportJSON();
      const fait = () => { App.db.data.lastExport = Date.now(); App.db.save(); App.ui.toast('Sauvegarde prête.'); if (document.querySelector('.sheet-backdrop.open #reglages')) this.refresh(); else App.render(); };
      try {
        const file = new File([json], nom, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Sauvegarde En soi' }); fait(); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = nom; a.click();
      fait();
    },
    importer(file) {
      if (!file) return;
      const r = new FileReader();
      r.onload = () => {
        let raw = null; try { raw = JSON.parse(r.result); } catch (e) {}
        const n = App.db.fusion(raw);
        if (n === -1) { App.ui.toast('Ce fichier n\'est pas une sauvegarde En soi.'); return; }
        if (n === -2) { App.ui.toast(App.voix.t('Mémoire pleine : rien n\'a été changé.'), 6000); return; }
        App.ambiance.apply(App.db.data.profile.ambiance);
        App.ui.toast(n ? n + (n > 1 ? ' journées ajoutées ou mises à jour.' : ' journée ajoutée ou mise à jour.') : 'Rien de nouveau dans ce fichier.');
        const B = App.bienvenue;
        if (B && B.actif) { // restauré depuis l'accueil : on entre directement dans l'appli (ou on demande juste le prénom)
          if (App.db.data.profile.name) App.actions['bienvenue.fin'](); else { B.etape = 1; App.render(); }
        } else this.refresh();
      };
      r.readAsText(file);
    }
  };

  App.actions['profil.open'] = () => App.tabs.profil.open();
  App.actions['profil.page'] = (k) => App.tabs.profil.open(k);
  App.actions['profil.set'] = (arg) => App.tabs.profil.set(arg);
  App.actions['profil.ville'] = () => App.tabs.profil.ville();
  App.actions['profil.villeOff'] = () => { App.db.data.profile.ville = null; App.db.save(); App.meteo.oublier(); App.tabs.profil.refresh(); };
  App.actions['profil.export'] = () => App.tabs.profil.exportData();

  if (typeof document !== 'undefined') document.addEventListener('change', (e) => {
    const id = e.target && e.target.id, p = App.db.data.profile;
    if (id === 'pImport') { App.tabs.profil.importer(e.target.files && e.target.files[0]); e.target.value = ''; }
    if (id === 'pName') { p.name = e.target.value.trim().slice(0, 40); App.db.save(); App.render(); }
    if (id === 'pAnnivJ' || id === 'pAnnivM') {
      const j = +document.getElementById('pAnnivJ').value, m = +document.getElementById('pAnnivM').value;
      p.anniv = j && m ? String(m).padStart(2, '0') + '-' + String(j).padStart(2, '0') : '';
      App.db.save(); App.render();
    }
  });
})();
