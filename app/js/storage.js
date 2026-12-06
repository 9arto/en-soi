/* En soi — données sur le téléphone (localStorage).
   RÈGLE N° 1 : ne jamais perdre ni modifier les données des personnes.
   Changer la forme des données = augmenter SCHEMA et convertir dans normalize() SANS rien supprimer,
   puis tester la conversion sur d'anciennes données (tests/).
   Forme (schéma 1) :
   { profile: { name, accord f|m|n, adresse vous|tu, ton chaleureux|apaisant|motivant, anniv 'MM-JJ', ville {name,lat,lon}|null },
     days: { 'AAAA-MM-JJ': { journal: { victoires[3], gratitude[3], moi, fun, demain, savedAt } } },
         + humeur: { niveau 1–10|null, emotions[ids], aspects[ids], sommeil 0–5, energie 0–5, savedAt } (0 = non renseigné)
     drafts: { 'AAAA-MM-JJ': { …même forme que journal, en cours de saisie } },
     moodDrafts: { 'AAAA-MM-JJ': { …même forme que humeur, en cours de saisie } },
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
    return o;
  };

  App.db = {
    KEY: 'en-soi_data',
    SCHEMA: 1,
    data: null,
    journal, humeur,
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
    save() { try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) { if (App.ui) App.ui.toast('Espace plein : exportez vos données.'); } },
    day(iso) { return this.data.days[iso] || null; },
    /* Enregistre le journal d'un jour (et efface son brouillon). */
    saveJournal(iso, j) {
      const d = this.data.days[iso] = Object.assign({}, this.data.days[iso]);
      d.journal = Object.assign(journal(j), { savedAt: Date.now() });
      delete this.data.drafts[iso];
      this.save();
    },
    /* Enregistre l'humeur d'un jour (niveau obligatoire) et efface son brouillon. */
    saveHumeur(iso, h) {
      h = humeur(h);
      if (!h.niveau) return false;
      const d = this.data.days[iso] = Object.assign({}, this.data.days[iso]);
      d.humeur = Object.assign(h, { savedAt: Date.now() });
      delete this.data.moodDrafts[iso];
      this.save();
      return true;
    },
    /* Une saisie compte si au moins un champ est rempli. */
    filled(j) { j = journal(j); return [...j.victoires, ...j.gratitude, j.moi, j.fun, j.demain].some((v) => v.trim()); },
    /* Export JSON (sauvegarde). Retirer ici toute clé API ou donnée intime. */
    exportJSON() { const d = Object.assign({}, this.data); delete d.apiKey; return JSON.stringify(d, null, 2); }
  };
})();
