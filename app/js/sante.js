/* En soi — sommeil et pas venant de Santé, via le Raccourci iOS « En soi ».
   Un Raccourci ne peut pas ouvrir l'appli installée avec des données (il ouvrirait Safari, qui n'a pas les mêmes
   données) : le Raccourci COPIE un texte « EN SOI;sommeil=7,4;pas=8123 », l'appli le COLLE (bouton dans Humeur).
   Rien ne quitte le téléphone. Guide pas à pas : App.sante.guide() (Réglages › Rappel et Santé). */
window.App = window.App || {};
(() => {
  const nombre = (s) => { const n = parseFloat(String(s).replace(/[\s  ]/g, '').replace(',', '.')); return isFinite(n) ? n : null; };

  App.sante = {
    /* Lit le texte copié par le Raccourci. Sommeil en heures (accepte aussi minutes ou secondes). null si ce n'est pas ce texte. */
    lire(txt) {
      const s = String(txt || '');
      if (!/en\s*soi/i.test(s)) return null;
      const val = (k) => { const m = s.match(new RegExp(k + '\\s*[=:]\\s*([0-9][0-9\\s  .,]*)', 'i')); return m ? nombre(m[1]) : null; };
      let h = val('sommeil'), pas = val('pas');
      const hm = s.match(/sommeil\s*[=:]\s*(\d{1,2}):(\d{2})/i); // « 7:24 » (heures:minutes)
      if (hm) h = +hm[1] + +hm[2] / 60;
      if (h != null) { if (h > 1440) h = h / 3600; else if (h > 24) h = h / 60; if (h <= 0 || h > 24) h = null; else h = Math.round(h * 100) / 100; }
      if (pas != null) { pas = Math.round(pas); if (pas < 0 || pas > 200000) pas = null; }
      return h == null && pas == null ? null : { sommeilH: h, pas };
    },
    /* Durée de sommeil → note 1–5 proposée (modifiable). */
    note(h) { return h < 5 ? 1 : h < 6 ? 2 : h < 7 ? 3 : h < 8 ? 4 : 5; },
    heures(h) { const m = Math.round(h * 60); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); },
    pas(n) { return n.toLocaleString('fr-FR').replace(/\s/g, ' ') + ' pas'; },
    actif() { return !!(App.db.data.profile.sante); },
    /* Applique les valeurs au brouillon d'humeur du jour affiché. */
    appliquer(v) {
      const m = App.tabs.humeur.draft();
      if (v.sommeilH != null) { m.sommeilH = v.sommeilH; if (!m.sommeil) m.sommeil = this.note(v.sommeilH); }
      if (v.pas != null) m.pas = v.pas;
      if (!App.db.data.profile.sante) App.db.data.profile.sante = true;
      App.db.save(); App.render();
      App.ui.toast('Santé : ' + [v.sommeilH != null ? this.heures(v.sommeilH) + ' de sommeil' : '', v.pas != null ? this.pas(v.pas) : ''].filter(Boolean).join(' · '));
    },
    /* Bouton « Coller depuis Santé » : presse-papiers si iOS l'autorise, sinon champ où coller à la main. */
    async coller() {
      let txt = null;
      try { if (navigator.clipboard && navigator.clipboard.readText) txt = await navigator.clipboard.readText(); } catch (e) { txt = null; }
      const v = this.lire(txt);
      if (v) { this.appliquer(v); return; }
      App.ui.openSheet(App.ui.sheetHead('Coller depuis Santé')
        + '<p class="muted">' + (txt == null ? App.voix.t('{Touche|Touchez} le champ, puis « Coller ».') : App.voix.t('Le texte copié ne vient pas du Raccourci « En soi ». {Lance-le, puis colle|Lancez-le, puis collez} ici.')) + '</p>'
        + '<label for="santeTxt">Texte du Raccourci</label><textarea id="santeTxt" rows="2" placeholder="EN SOI;sommeil=7,4;pas=8123"></textarea>'
        + '<button type="button" class="btn-primary btn-block mt-14" data-act="sante.valider">' + App.icon('check') + 'Utiliser</button>', { tall: true });
    },
    /* Guide du Raccourci (aussi dans docs/RACCOURCI.md). */
    guide() {
      const li = (a) => '<li>' + a + '</li>';
      App.ui.openSheet(App.ui.sheetHead('Installer le Raccourci', 'profil.page', 'sante') + App.voix.t('<p class="muted">Un Raccourci iPhone, une fois pour toutes : chaque soir il {te rappelle ton|vous rappelle votre} journal et prépare {ton|votre} sommeil et {tes|vos} pas. {Compte|Comptez} 10 minutes.</p>'
        + '<div class="sheet-sec"><h3>1. Créer le Raccourci</h3><p class="muted">App Raccourcis › onglet Raccourcis › « + ». {Nomme|Nommez}-le <b>En soi</b>. {Ajoute|Ajoutez} dans l\'ordre :</p><ol class="guide">'
        + li('<b>Rechercher des échantillons de santé</b> : type <b>Nombre de pas</b>, date de début <b>est aujourd\'hui</b>.')
        + li('<b>Calculer des statistiques</b> : <b>Somme</b> des échantillons. {Touche|Touchez} le résultat › Renommer : <b>Pas</b>.')
        + li('<b>Rechercher des échantillons de santé</b> : type <b>Analyse du sommeil</b>, date de début <b>est dans les dernières 18 heures</b>, et filtre <b>Valeur n\'est pas Au lit</b>, <b>Valeur n\'est pas Éveillé</b>.')
        + li('<b>Obtenir les détails des échantillons de santé</b> : <b>Durée</b>.')
        + li('<b>Calculer des statistiques</b> : <b>Somme</b>. Renommer : <b>Sommeil</b>.')
        + li('<b>Texte</b> : {écris|écrivez} <code>EN SOI;sommeil=</code> puis la variable <b>Sommeil</b>, puis <code>;pas=</code> puis la variable <b>Pas</b>.')
        + li('<b>Copier dans le presse-papiers</b> : le Texte.')
        + li('<b>Afficher une notification</b> : « Mon journal m\'attend ».') + '</ol>'
        + '<p class="muted">Au premier lancement, {autorise|autorisez} l\'accès à Santé (pas et sommeil).</p></div>'
        + '<div class="sheet-sec"><h3>2. Le lancer chaque soir</h3><ol class="guide">'
        + li('Raccourcis › onglet <b>Automatisation</b> › « + » › <b>Heure de la journée</b> : 21 h, chaque jour.')
        + li('{Choisis|Choisissez} <b>Exécuter immédiatement</b>, puis le Raccourci <b>En soi</b>.') + '</ol></div>'
        + '<div class="sheet-sec"><h3>3. Dans En soi</h3><p class="muted">Après la notification, {ouvre|ouvrez} En soi depuis son icône. Onglet Humeur › <b>Coller depuis Santé</b> : '
        + 'le sommeil et les pas se remplissent (la note de sommeil reste modifiable).</p></div>'
        + '<p class="muted mt-14">Si un intitulé diffère sur {ton|votre} iPhone, {prends|prenez} l\'action qui s\'en rapproche le plus.</p>'), { tall: true });
    }
  };

  App.actions['sante.coller'] = () => App.sante.coller();
  App.actions['sante.guide'] = () => App.sante.guide();
  App.actions['sante.valider'] = () => {
    const el = document.getElementById('santeTxt'), v = App.sante.lire(el && el.value);
    if (!v) { App.ui.toast('Ce texte ne vient pas du Raccourci « En soi ».'); return; }
    App.ui.closeSheet(); App.sante.appliquer(v);
  };
})();
