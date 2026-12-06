/* En soi — Profil (fenêtre du bas, ouverte par l'icône en haut à droite) :
   prénom, accords, tutoiement/vouvoiement, ton, anniversaire, ville pour la météo, apparence, sauvegarde. */
window.App = window.App || {};
App.tabs = App.tabs || {};
(() => {
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const seg = (label, key, opts, cur) => '<div class="segmented" role="group" aria-label="' + label + '">'
    + Object.keys(opts).map((k) => '<button type="button" class="' + (k === cur ? 'active' : '') + '"' + (k === cur ? ' aria-pressed="true"' : ' aria-pressed="false"')
      + ' data-act="profil.set" data-arg="' + key + ':' + k + '">' + opts[k] + '</button>').join('') + '</div>';

  App.tabs.profil = {
    html() {
      const esc = App.ui.esc, p = App.db.data.profile, V = App.voix;
      const [am, ad] = p.anniv ? p.anniv.split('-').map(Number) : [0, 0];
      return App.ui.sheetHead('Profil')
        + '<label for="pName">Prénom</label><input type="text" id="pName" maxlength="40" autocomplete="given-name" value="' + esc(p.name) + '" placeholder="Votre prénom">'
        + '<div class="sheet-sec"><h3>Accords</h3>' + seg('Accords', 'accord', V.ACCORDS, p.accord) + '</div>'
        + '<div class="sheet-sec"><h3>Je préfère qu\'on me dise</h3>' + seg('Tutoiement ou vouvoiement', 'adresse', { vous: 'Vous', tu: 'Tu' }, p.adresse) + '</div>'
        + '<div class="sheet-sec"><h3>Ton de l\'appli</h3>' + seg('Ton', 'ton', V.TONS, p.ton)
        + '<p class="muted mt-8">' + esc(V.phrase('lead', App.ui.today(), p)) + '</p></div>'
        + '<div class="sheet-sec"><h3>Anniversaire</h3><div class="pair">'
        + '<select id="pAnnivJ" aria-label="Jour d\'anniversaire"><option value="0">Jour</option>' + Array.from({ length: 31 }, (_, i) => '<option value="' + (i + 1) + '"' + (ad === i + 1 ? ' selected' : '') + '>' + (i + 1) + '</option>').join('') + '</select>'
        + '<select id="pAnnivM" aria-label="Mois d\'anniversaire"><option value="0">Mois</option>' + MOIS.map((m, i) => '<option value="' + (i + 1) + '"' + (am === i + 1 ? ' selected' : '') + '>' + m + '</option>').join('') + '</select>'
        + '</div></div>'
        + '<div class="sheet-sec"><h3>Météo de l\'accueil</h3>'
        + (p.ville
          ? '<div class="pair-row">' + App.icon('map-pin') + '<span class="grow">' + esc(p.ville.name) + '</span><button type="button" class="btn-link" data-act="profil.villeOff">Retirer</button></div>'
          : '<div class="pair"><input type="text" id="pVille" placeholder="Votre ville" aria-label="Ville pour la météo"><button type="button" class="btn-secondary" data-act="profil.ville">Valider</button></div>'
            + '<p class="muted mt-8">Facultatif. Seule la ville est envoyée au service météo, jamais votre journal.</p>')
        + '</div>'
        + '<div class="sheet-sec"><h3>Apparence</h3>' + seg('Apparence', 'theme', App.theme.LABELS, App.theme.get()) + '</div>'
        + '<div class="sheet-sec"><h3>Sauvegarde</h3><p class="muted">Vos données restent sur ce téléphone. Exportez-les de temps en temps.</p>'
        + '<button type="button" class="btn-secondary btn-block" data-act="profil.export">' + App.icon('download') + 'Exporter mes données</button></div>'
        + '<div class="sheet-sec">' + App.soin.aideCard(true) + '</div>'
        + '<p class="muted center mt-20">En soi · version ' + App.VERSION + '<br>Météo : Open-Meteo.com (CC BY 4.0)</p>';
    },
    open() { App.ui.openSheet(this.html(), { tall: true }); },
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
      else { App.db.data.profile[k] = v; App.db.save(); }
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
      }).catch(() => App.ui.toast('Pas de connexion : réessayez plus tard.'));
    },
    exportData() {
      const blob = new Blob([App.db.exportJSON()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'en-soi-' + App.ui.today() + '.json'; a.click();
      App.db.data.lastExport = Date.now(); App.db.save();
    }
  };

  App.actions['profil.open'] = () => App.tabs.profil.open();
  App.actions['profil.set'] = (arg) => App.tabs.profil.set(arg);
  App.actions['profil.ville'] = () => App.tabs.profil.ville();
  App.actions['profil.villeOff'] = () => { App.db.data.profile.ville = null; App.db.save(); App.meteo.oublier(); App.tabs.profil.refresh(); };
  App.actions['profil.export'] = () => App.tabs.profil.exportData();

  if (typeof document !== 'undefined') document.addEventListener('change', (e) => {
    const id = e.target && e.target.id, p = App.db.data.profile;
    if (id === 'pName') { p.name = e.target.value.trim().slice(0, 40); App.db.save(); App.render(); }
    if (id === 'pAnnivJ' || id === 'pAnnivM') {
      const j = +document.getElementById('pAnnivJ').value, m = +document.getElementById('pAnnivM').value;
      p.anniv = j && m ? String(m).padStart(2, '0') + '-' + String(j).padStart(2, '0') : '';
      App.db.save(); App.render();
    }
  });
})();
