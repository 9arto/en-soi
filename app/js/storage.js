/* En soi — données sur le téléphone (localStorage).
   RÈGLE N° 1 : ne jamais perdre ni modifier les données des personnes.
   Changer la forme des données = augmenter SCHEMA et convertir dans normalize() SANS rien supprimer,
   puis tester la conversion sur d'anciennes données (tests/).
   Forme (schéma 1) :
   { profile: { name, accord f|m|n, adresse vous|tu, ton chaleureux|apaisant|motivant, anniv 'MM-JJ', ville {name,lat,lon}|null },
     days: { 'AAAA-MM-JJ': { journal: { victoires[3], gratitude[3], moi, fun, demain, savedAt } } },
         + humeur: { niveau 1–10|null, emotions[ids], aspects[ids], sommeil 0–5, energie 0–5, savedAt } (0 = non renseigné)
           + facultatifs : sommeilH (v0.7.0), pas (v0.7.0, plus affiché ni rempli depuis v0.18.0 mais toujours conservé),
             reprise { source } = humeur venue d'un historique (v0.18.0, voir js/historique.js)
     drafts: { 'AAAA-MM-JJ': { …même forme que journal, en cours de saisie } },
     moodDrafts: { 'AAAA-MM-JJ': { …même forme que humeur, en cours de saisie } },
     perso: { emotions: [{ id 'p…', label, famille }], aspects: [{ id 'p…', label }], masques: [ids] }  (ajouté v0.6.0),
     bienfait: { 'AAAA-MM-JJ': { id, r 'oui'|'non' } }, exportSnooze (ajoutés v0.6.0),
     perso.affirmations [{ id 'a…', txt, maj, sup? }], perso.favoris [{ cle, maj, sup? }],
     lettres [{ id 'l…', txt, ecrit, ouvre 'AAAA-MM-JJ', lue, maj, sup? }] (ajoutés v0.9.0, voir js/mots.js),
     lettreBrouillon { txt, mois, maj } (ajouté v0.14.0, absent si aucune lettre en cours),
     lettresMois { 'AAAA-MM': date de lecture } (ajouté v0.10.0, voir js/recul.js),
     profile.onboarded, profile.ambiance rose|peche|lavande (ajoutés v0.5.0 / v0.6.0),
     profile.texte normal|grand|tresgrand, profile.notes true|false = notes affichées dans le mois (ajoutés v0.15.0),
     lastExport, schemaVersion } */
window.App = window.App || {};
(() => {
  const str = (v) => (typeof v === 'string' ? v : '');
  const list = (v, n) => { const a = Array.isArray(v) ? v.map(str) : []; while (a.length < n) a.push(''); return a; };
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  /* Une saisie de journal propre. Garde les champs inconnus. */
  const journal = (j) => {
    const o = j && typeof j === 'object' ? Object.assign({}, j) : {};
    o.victoires = list(o.victoires, 3); o.gratitude = list(o.gratitude, 3);
    o.moi = str(o.moi); o.fun = str(o.fun); o.demain = str(o.demain);
    return o;
  };

  const ids = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
  const note = (v, max) => (Number.isInteger(v) && v >= 1 && v <= max ? v : 0);
  /* Une humeur propre. Garde les champs inconnus. */
  const humeur = (h) => {
    const o = h && typeof h === 'object' ? Object.assign({}, h) : {};
    o.niveau = note(o.niveau, 10) || null;
    o.emotions = ids(o.emotions); o.aspects = ids(o.aspects);
    o.sommeil = note(o.sommeil, 5); o.energie = note(o.energie, 5);
    // Venus de Santé (v0.7.0) : heures de sommeil et nombre de pas, ou absents.
    if (!(typeof o.sommeilH === 'number' && o.sommeilH > 0 && o.sommeilH <= 24)) delete o.sommeilH;
    if (!(Number.isInteger(o.pas) && o.pas >= 0 && o.pas <= 200000)) delete o.pas;
    return o;
  };

  /* Âge d'une partie, pour savoir laquelle garder. Une humeur reprise d'un historique passe après toute humeur notée à la main. */
  const age = (x) => (x.reprise ? -1 : x.savedAt || 0);

  App.db = {
    KEY: 'en-soi_data',
    SCHEMA: 1,
    data: null,
    journal, humeur, age,
    /* Nettoie / convertit des données lues (anciennes versions, import). Garde tout ce qu'elle ne connaît pas. */
    normalize(raw) {
      const d = raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.assign({}, raw) : {};
      const p = d.profile && typeof d.profile === 'object' ? Object.assign({}, d.profile) : {};
      p.name = str(p.name).slice(0, 40);
      p.accord = ['f', 'm', 'n'].includes(p.accord) ? p.accord : 'f';
      p.adresse = p.adresse === 'tu' ? 'tu' : 'vous';
      p.ton = ['chaleureux', 'apaisant', 'motivant'].includes(p.ton) ? p.ton : 'chaleureux';
      p.anniv = /^\d{2}-\d{2}$/.test(p.anniv) ? p.anniv : '';
      p.ville = p.ville && typeof p.ville.lat === 'number' && typeof p.ville.lon === 'number' ? p.ville : null;
      p.ambiance = ['rose', 'peche', 'lavande'].includes(p.ambiance) ? p.ambiance : 'rose';
      p.texte = ['normal', 'grand', 'tresgrand'].includes(p.texte) ? p.texte : 'normal';
      p.notes = p.notes === true;
      d.profile = p;
      const days = {};
      if (d.days && typeof d.days === 'object') for (const k of Object.keys(d.days)) {
        if (!ISO.test(k) || !d.days[k] || typeof d.days[k] !== 'object') continue;
        days[k] = Object.assign({}, d.days[k]);
        if (days[k].journal) days[k].journal = journal(days[k].journal);
        if (days[k].humeur) days[k].humeur = humeur(days[k].humeur);
      }
      d.days = days;
      const drafts = {};
      if (d.drafts && typeof d.drafts === 'object') for (const k of Object.keys(d.drafts)) if (ISO.test(k)) drafts[k] = journal(d.drafts[k]);
      d.drafts = drafts;
      const md = {};
      if (d.moodDrafts && typeof d.moodDrafts === 'object') for (const k of Object.keys(d.moodDrafts)) if (ISO.test(k)) md[k] = humeur(d.moodDrafts[k]);
      d.moodDrafts = md;
      d.lastExport = typeof d.lastExport === 'number' ? d.lastExport : 0;
      d.exportSnooze = typeof d.exportSnooze === 'number' ? d.exportSnooze : 0;
      // Émotions et sujets ajoutés par la personne (jamais supprimés : seulement masqués).
      const ps = d.perso && typeof d.perso === 'object' ? Object.assign({}, d.perso) : {};
      const item = (x) => x && typeof x === 'object' && /^p[a-z0-9]+$/.test(x.id) && str(x.label).trim();
      ps.emotions = (Array.isArray(ps.emotions) ? ps.emotions : []).filter((x) => item(x) && ['agreable', 'desagreable', 'neutre'].includes(x.famille));
      ps.aspects = (Array.isArray(ps.aspects) ? ps.aspects : []).filter(item);
      ps.masques = ids(ps.masques);
      // Lot 7 : une suppression est gardée comme marque « sup » (pour qu'une restauration ne la fasse pas revenir).
      const num = (v) => (typeof v === 'number' && v >= 0 ? v : 0);
      const obj = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
      ps.affirmations = obj(ps.affirmations).filter((x) => /^a[a-z0-9]+$/.test(x.id) && (x.sup || str(x.txt).trim())).map((x) => Object.assign({}, x, { maj: num(x.maj) }));
      ps.favoris = obj(ps.favoris).filter((x) => str(x.cle)).map((x) => Object.assign({}, x, { maj: num(x.maj) }));
      d.perso = ps;
      const lm = {};
      if (d.lettresMois && typeof d.lettresMois === 'object') for (const k of Object.keys(d.lettresMois)) if (/^\d{4}-\d{2}$/.test(k)) lm[k] = num(d.lettresMois[k]);
      d.lettresMois = lm;
      d.lettres = obj(d.lettres).filter((x) => /^l[a-z0-9]+$/.test(x.id) && ISO.test(x.ouvre) && (x.sup || str(x.txt).trim()))
        .map((x) => Object.assign({}, x, { ecrit: num(x.ecrit), lue: num(x.lue), maj: num(x.maj) }));
      // Lettre en cours d'écriture (v0.14.0) : { txt, mois, maj }.
      const lb = d.lettreBrouillon;
      if (lb && typeof lb === 'object' && str(lb.txt).trim()) d.lettreBrouillon = Object.assign({}, lb, { mois: [1, 3, 6, 12].includes(lb.mois) ? lb.mois : 3, maj: num(lb.maj) });
      else delete d.lettreBrouillon;
      const bf = {};
      if (d.bienfait && typeof d.bienfait === 'object') for (const k of Object.keys(d.bienfait)) if (ISO.test(k) && d.bienfait[k] && typeof d.bienfait[k] === 'object') bf[k] = d.bienfait[k];
      d.bienfait = bf;
      d.schemaVersion = App.db.SCHEMA;
      return d;
    },
    load() {
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem(this.KEY) || 'null'); } catch (e) {
        // Données illisibles : on les garde de côté au lieu de les écraser.
        try { localStorage.setItem(this.KEY + '_illisible_' + Date.now(), localStorage.getItem(this.KEY)); } catch (e2) {}
      }
      this.data = this.normalize(raw);
      // Demande au navigateur de ne pas effacer les données (Safari peut le faire sinon).
      if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      return this.data;
    },
    /* true si c'est vraiment écrit. muet : l'appelant prévient lui-même. Sinon, message au plus toutes les 20 s
       (un brouillon s'enregistre à chaque lettre). */
    save(muet) {
      try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); return true; } catch (e) {
        if (!muet && App.ui && App.ui.plein && Date.now() - (this._plein || 0) > 20000) { this._plein = Date.now(); App.ui.plein(); }
        return false;
      }
    },
    /* Garde une partie (journal ou humeur) d'un jour et efface son brouillon ; si l'écriture échoue, tout redevient comme avant. */
    _garder(iso, partie, valeur, brouillons) {
      const D = this.data, avant = D.days[iso], br = D[brouillons][iso];
      D.days[iso] = Object.assign({}, avant, { [partie]: valeur });
      delete D[brouillons][iso];
      if (this.save(true)) { if (App.nuage) App.nuage.noter(); return true; }
      if (avant) D.days[iso] = avant; else delete D.days[iso];
      D[brouillons][iso] = br || valeur;
      return false;
    },
    day(iso) { return this.data.days[iso] || null; },
    /* Enregistre le journal d'un jour (et efface son brouillon). false si la mémoire est pleine. */
    saveJournal(iso, j) {
      return this._garder(iso, 'journal', Object.assign(journal(j), { savedAt: Date.now() }), 'drafts');
    },
    /* Enregistre l'humeur d'un jour (niveau obligatoire) et efface son brouillon. */
    saveHumeur(iso, h) {
      h = humeur(h);
      if (!h.niveau) return false;
      delete h.reprise; // notée ou relue par la personne : elle n'appartient plus à l'historique
      return this._garder(iso, 'humeur', Object.assign(h, { savedAt: Date.now() }), 'moodDrafts');
    },
    /* Efface une journée entière (demandé et confirmé par la personne). La copie d'avant restauration est nettoyée aussi.
       false si l'écriture échoue : rien n'est alors changé. */
    effacerJour(iso) {
      const D = this.data, P = ['days', 'drafts', 'moodDrafts', 'bienfait'], avant = P.map((k) => D[k][iso]);
      P.forEach((k) => { delete D[k][iso]; });
      if (!this.save(true)) { P.forEach((k, i) => { if (avant[i] !== undefined) D[k][iso] = avant[i]; }); return false; }
      const copie = this.KEY + '_avant_import';
      try { const c = JSON.parse(localStorage.getItem(copie) || 'null'); if (c) { P.forEach((k) => { if (c[k]) delete c[k][iso]; }); localStorage.setItem(copie, JSON.stringify(c)); } } catch (e) {}
      if (App.nuage) App.nuage.retirer(iso);
      return true;
    },
    /* Efface tout ce qu'En soi garde sur ce téléphone, et rien d'autre : les autres applis du site ont leurs propres clés. */
    toutEffacer() {
      Object.keys(localStorage).filter((k) => k.startsWith('en-soi_')).forEach((k) => localStorage.removeItem(k));
      this.data = this.normalize(null);
    },
    /* Une saisie compte si au moins un champ est rempli. */
    filled(j) { j = journal(j); return [...j.victoires, ...j.gratitude, j.moi, j.fun, j.demain].some((v) => v.trim()); },
    /* Restaure une sauvegarde EN AJOUTANT : rien n'est supprimé. Pour un même jour, la version la plus récente
       (savedAt) de chaque partie gagne. Une copie des données d'avant est gardée (clé KEY_avant_import).
       Téléphone neuf (aucune journée) : tous les réglages du fichier sont repris. Sinon, seuls les réglages vides sont complétés.
       Renvoie -2 si la mémoire est pleine (rien n'est changé), le nombre de journées ajoutées ou mises à jour, ou -1 si le fichier n'est pas une sauvegarde En soi. */
    fusion(raw) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !(raw.days || raw.profile)) return -1;
      const avant = JSON.stringify(this.data), copie = this.KEY + '_avant_import';
      try { localStorage.setItem(copie, avant); } catch (e) {}
      const inc = this.normalize(raw), d = this.data, neuf = !Object.values(d.days).some((x) => !x.humeur || !x.humeur.reprise || x.journal);
      let n = 0;
      for (const k of Object.keys(inc.days)) {
        const a = d.days[k] || {}, b = inc.days[k], out = Object.assign({}, b, a);
        let ch = false;
        for (const s of ['journal', 'humeur']) if (b[s] && (!a[s] || age(b[s]) > age(a[s]))) { out[s] = b[s]; ch = true; }
        if (ch) { d.days[k] = out; n++; }
      }
      if (raw.profile && (neuf || !d.profile.name) && (inc.profile.name || d.profile.name)) d.profile = Object.assign({}, inc.profile, { name: d.profile.name || inc.profile.name, onboarded: true });
      else for (const k of ['anniv', 'ville']) if (!d.profile[k] && inc.profile[k]) d.profile[k] = inc.profile[k];
      if (neuf) d.perso.masques = [...new Set([...d.perso.masques, ...inc.perso.masques])];
      // Saisies en cours : reprises seulement là où le téléphone n'a rien.
      for (const [br, partie] of [['drafts', 'journal'], ['moodDrafts', 'humeur']]) for (const k of Object.keys(inc[br])) if (!d[br][k] && !(d.days[k] && d.days[k][partie])) d[br][k] = inc[br][k];
      if (!d.lettreBrouillon && inc.lettreBrouillon) d.lettreBrouillon = inc.lettreBrouillon;
      for (const f of ['emotions', 'aspects']) inc.perso[f].forEach((x) => { if (!d.perso[f].some((y) => y.id === x.id)) d.perso[f].push(x); });
      // Affirmations, favorites, lettres : par identifiant, la plus récente (maj) gagne ; une lettre lue d'un côté reste lue.
      const mele = (A, B, cle) => B.forEach((x) => {
        const i = A.findIndex((y) => y[cle] === x[cle]);
        if (i < 0) A.push(x);
        else { const lue = Math.max(A[i].lue || 0, x.lue || 0); if (x.maj > A[i].maj) A[i] = x; if (lue) A[i].lue = lue; }
      });
      for (const k of Object.keys(inc.lettresMois)) d.lettresMois[k] = Math.max(d.lettresMois[k] || 0, inc.lettresMois[k]);
      mele(d.perso.affirmations, inc.perso.affirmations, 'id'); mele(d.perso.favoris, inc.perso.favoris, 'cle'); mele(d.lettres, inc.lettres, 'id');
      if (this.save(true)) return n;
      // La copie de secours prend de la place : elle est identique aux données en mémoire du téléphone, on l'enlève et on réessaie.
      try { localStorage.removeItem(copie); } catch (e) {}
      if (this.save(true)) return n;
      this.data = this.normalize(JSON.parse(avant));
      return -2;
    },
    /* Export JSON (sauvegarde). Retirer ici toute clé API ou donnée intime. */
    exportJSON() { const d = Object.assign({}, this.data); delete d.apiKey; return JSON.stringify(d, null, 2); }
  };
})();
