/* En soi — reprise d'un historique d'humeurs d'avant l'appli (v0.18.0).
   Le fichier est personnel : il ne fait PAS partie de l'appli, on l'ouvre avec « Restaurer une sauvegarde ».
   Forme : { format: 'en-soi-historique', version: 1, source: 'Santé', jours: { 'AAAA-MM-JJ': niveau 1–10 } }.
   Une journée qui a déjà une humeur (ou une saisie en cours) n'est JAMAIS touchée. Chaque humeur ajoutée porte
   reprise: { source } : c'est ce qui permet de tout retirer. La marque tombe dès que la personne modifie l'humeur. */
window.App = window.App || {};
(() => {
  const FORMAT = 'en-soi-historique', ISO = /^\d{4}-\d{2}-\d{2}$/;
  const pad = (n) => String(n).padStart(2, '0');
  const aLe = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const soir = (iso) => { const [a, m, j] = iso.split('-').map(Number), d = new Date(a, m - 1, j, 21); return d.getMonth() === m - 1 && d.getDate() === j ? d.getTime() : 0; };
  const saisie = (b) => !!b && !!(b.niveau || b.emotions.length || b.aspects.length || b.sommeil || b.energie);
  const jourMois = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er ');
  const pl = (n, un, des) => n.toLocaleString('fr-FR') + ' ' + (n > 1 ? des : un);

  const X = App.historique = {
    prepare: null, // fichier lu, en attente de confirmation
    est(raw) { return !!raw && typeof raw === 'object' && raw.format === FORMAT; },
    /* Ce que le fichier ajouterait, sans rien changer. null si le fichier est abîmé : on n'en prend jamais une partie seulement. */
    lire(raw) {
      if (!this.est(raw) || raw.version !== 1 || !raw.jours || typeof raw.jours !== 'object' || Array.isArray(raw.jours)) return null;
      const D = App.db.data, K = Object.keys(raw.jours).sort(), auj = App.ui.today(), nouvelles = {};
      let gardees = 0;
      if (!K.length || !K.every((k) => ISO.test(k) && soir(k) && k <= auj && Number.isInteger(raw.jours[k]) && raw.jours[k] >= 1 && raw.jours[k] <= 10)) return null;
      const source = (typeof raw.source === 'string' ? raw.source.trim() : '').slice(0, 20) || 'un historique';
      K.forEach((k) => {
        if ((aLe(D.days, k) && D.days[k].humeur) || (aLe(D.moodDrafts, k) && saisie(D.moodDrafts[k]))) { gardees++; return; }
        nouvelles[k] = Object.assign(App.db.humeur({ niveau: raw.jours[k] }), { savedAt: soir(k), reprise: { source } });
      });
      const N = Object.keys(nouvelles);
      return { nouvelles, n: N.length, gardees, source, du: N[0], au: N[N.length - 1] };
    },
    /* Ajoute les humeurs manquantes. Nombre ajouté, ou -2 si la mémoire est pleine (rien n'est alors changé). */
    ajouter(raw) {
      const r = this.lire(raw), D = App.db.data;
      if (!r) return -1;
      const K = Object.keys(r.nouvelles), avant = K.map((k) => D.days[k]);
      K.forEach((k) => { D.days[k] = Object.assign({}, D.days[k], { humeur: r.nouvelles[k] }); });
      if (!App.db.save(true)) { K.forEach((k, i) => { if (avant[i]) D.days[k] = avant[i]; else delete D.days[k]; }); return -2; }
      if (K.length && App.nuage) App.nuage.noter();
      return K.length;
    },
    /* Journées dont l'humeur vient d'un historique (et n'a pas été modifiée depuis). */
    reprises() { const J = App.db.data.days; return Object.keys(J).filter((k) => J[k].humeur && J[k].humeur.reprise); },
    /* Enlève les humeurs reprises d'un jeu de données ; le journal du même jour reste. */
    enlever(data) {
      const J = data && data.days;
      if (J && typeof J === 'object') Object.keys(J).forEach((k) => {
        if (!(J[k] && J[k].humeur && J[k].humeur.reprise)) return;
        const o = Object.assign({}, J[k]); delete o.humeur;
        if (Object.keys(o).length) J[k] = o; else delete J[k];
      });
      return data;
    },
    /* Annule la reprise. Nombre retiré, ou -2 si l'écriture échoue (rien n'est alors changé). */
    retirer() {
      const D = App.db.data, avant = D.days, n = this.reprises().length;
      if (!n) return 0;
      D.days = Object.assign({}, avant); this.enlever(D);
      if (!App.db.save(true)) { D.days = avant; return -2; }
      const copie = App.db.KEY + '_avant_import';
      try { const c = JSON.parse(localStorage.getItem(copie) || 'null'); if (c) localStorage.setItem(copie, JSON.stringify(this.enlever(c))); } catch (e) {}
      if (App.nuage) App.nuage.retirer('reprise');
      return n;
    },

    /* ---------- Écrans ---------- */
    demander(raw) {
      const esc = App.ui.esc, t = (s) => App.voix.t(s), r = this.lire(raw);
      if (!r) { App.ui.toast('Ce fichier d\'historique est abîmé : rien n\'a été ajouté.', 6000); return; }
      if (!r.n) { App.ui.toast('Rien à ajouter : toutes ces journées ont déjà une humeur.', 5000); return; }
      this.prepare = raw;
      App.ui.openSheet(App.ui.sheetHead('Reprendre l\'historique ?')
        + '<p>' + esc(pl(r.n, 'humeur', 'humeurs') + ' de ' + r.source + (r.n > 1 ? ', du ' + jourMois(r.du) + ' au ' + jourMois(r.au) : ', le ' + jourMois(r.du)) + '.') + '</p>'
        + (r.gardees ? '<p>' + esc(pl(r.gardees, 'journée déjà remplie reste telle quelle.', 'journées déjà remplies restent telles quelles.')) + '</p>' : '')
        + '<p class="muted">' + esc(t('Seule la note est reprise. {Tu pourras|Vous pourrez} tout retirer plus tard dans Réglages › Sauvegarde.')) + '</p>'
        + '<button type="button" class="btn-primary btn-block mt-14" data-act="historique.oui">' + App.icon('check') + 'Ajouter à mon calendrier</button>'
        + '<button type="button" class="btn-link btn-block mt-8" data-act="ui.close">Annuler</button>');
    },
    /* Dans Réglages › Sauvegarde, seulement s'il y a quelque chose à retirer. */
    lien() { return this.reprises().length ? '<button type="button" class="btn-link btn-block mt-14" data-act="profil.page" data-arg="historique">' + App.icon('calendar') + 'Retirer l\'historique repris</button>' : ''; },
    page() {
      const n = this.reprises().length;
      return '<p>' + App.ui.esc(pl(n, 'humeur reprise sera retirée', 'humeurs reprises seront retirées') + ' du calendrier.') + '</p>'
        + '<p class="muted">' + App.ui.esc(App.voix.t('{Ton|Votre} journal et les humeurs notées ou modifiées dans l\'appli ne bougent pas. Le fichier d\'historique permet de tout remettre.')) + '</p>'
        + '<button type="button" class="btn-secondary btn-danger btn-block mt-14" data-act="historique.retirer"' + (n ? '' : ' disabled') + '>' + App.icon('trash') + 'Retirer</button>';
    }
  };

  App.actions['historique.oui'] = () => {
    const n = X.ajouter(X.prepare);
    X.prepare = null;
    if (n < 0) { App.ui.closeSheet(); App.ui.toast(n === -2 ? 'Mémoire pleine : rien n\'a été changé.' : 'Rien n\'a été ajouté.', 6000); return; }
    App.ui.closeSheet(); App.render();
    App.ui.toast(pl(n, 'humeur ajoutée.', 'humeurs ajoutées.'));
  };
  App.actions['historique.retirer'] = () => {
    const n = X.retirer();
    if (n < 0) { App.ui.toast('Rien n\'a été retiré : la mémoire est pleine.', 6000); return; }
    App.tabs.profil.open('sauvegarde'); App.render();
    App.ui.toast(pl(n, 'humeur retirée.', 'humeurs retirées.'));
  };
})();
