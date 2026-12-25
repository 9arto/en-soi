/* En soi — listes de l'onglet Humeur. Chaque choix a un identifiant stable (jamais le changer : il est
   enregistré dans les données) et un libellé avec accords [f|m|n]. Ajouter = nouvel identifiant à la fin. */
window.App = window.App || {};
App.HUMEUR = {
  EMOTIONS: [
    { id: 'agreable', titre: 'Agréables', items: [
      ['amuse', '[Amusée|Amusé|Amusé·e]'], ['curieux', '[Curieuse|Curieux|Curieux·se]'], ['enthousiaste', 'Enthousiaste'],
      ['fier', '[Fière|Fier|Fier·e]'], ['inspire', '[Inspirée|Inspiré|Inspiré·e]'], ['reconnaissant', '[Reconnaissante|Reconnaissant|Reconnaissant·e]'],
      ['attendri', '[Attendrie|Attendri|Attendri·e]'], ['serein', '[Sereine|Serein|Serein·e]'] ] },
    { id: 'desagreable', titre: 'Désagréables', items: [
      ['agace', '[Agacée|Agacé|Agacé·e]'], ['frustre', '[Frustrée|Frustré|Frustré·e]'], ['irrite', '[Irritée|Irrité|Irrité·e]'],
      ['colere', 'En colère'], ['anxieux', '[Anxieuse|Anxieux|Anxieux·se]'], ['triste', 'Triste'],
      ['decu', '[Déçue|Déçu|Déçu·e]'], ['deborde', '[Débordée|Débordé|Débordé·e]'] ] },
    { id: 'neutre', titre: 'Neutres ou ambivalentes', items: [
      ['nostalgique', 'Nostalgique'], ['melancolique', 'Mélancolique'], ['perplexe', 'Perplexe'], ['ennuye', '[Ennuyée|Ennuyé|Ennuyé·e]'] ] }
  ],
  ASPECTS: [
    [['sante', 'Santé'], ['sport', 'Activité physique'], ['soin', 'Soin de soi'], ['passetemps', 'Passe-temps'], ['identite', 'Identité'], ['spiritualite', 'Spiritualité']],
    [['communaute', 'Communauté'], ['famille', 'Famille'], ['amis', 'Amis'], ['partenaire', 'Partenaire'], ['rencontres', 'Rencontres amoureuses']],
    [['taches', 'Tâches'], ['travail', 'Travail'], ['etudes', 'Enseignement'], ['voyages', 'Voyages'], ['meteo', 'Météo'], ['actualite', 'Actualité'], ['finances', 'Finances']]
  ],
  /* Les 10 niveaux (textes de la note de Jérémy, 06/12/2026). */
  NIVEAUX: [null,
    ['Une journée vraiment difficile', 'J\'aurais préféré qu\'elle ne se passe pas comme ça.'],
    ['Une journée éprouvante', 'Beaucoup de choses négatives, peu de positif.'],
    ['Une journée bof', 'Pas terrible, avec quelques petits moments agréables.'],
    ['Une journée plutôt mitigée', 'Du bon et du moins bon, sans véritable équilibre.'],
    ['Une journée ordinaire', 'Rien de particulier, une journée comme une autre.'],
    ['Une journée plutôt sympa', 'Quelques bons moments, je me suis [sentie|senti|senti·e] bien.'],
    ['Une bonne journée', 'J\'ai passé une journée agréable et positive.'],
    ['Une très belle journée', 'Beaucoup de positif, je me suis vraiment [sentie|senti|senti·e] bien.'],
    ['Une journée exceptionnelle', 'Une journée que j\'aimerais revivre !'],
    ['La journée parfaite', 'Elle existe peut-être finalement !']
  ],
  SOMMEIL: ['Très mal dormi', 'Mal dormi', 'Moyen', 'Bien dormi', 'Très bien dormi'],
  ENERGIE: ['À plat', 'Fatigue', 'Correcte', 'En forme', 'Pleine forme'],
  /* Libellé d'un identifiant (émotion ou sujet), accordé. */
  perso() { return (App.db && App.db.data && App.db.data.perso) || { emotions: [], aspects: [], masques: [] }; },
  label(id) {
    for (const g of this.EMOTIONS) for (const [k, l] of g.items) if (k === id) return App.voix.t(l);
    for (const g of this.ASPECTS) for (const [k, l] of g) if (k === id) return l;
    const p = this.perso(), x = p.emotions.find((e) => e.id === id) || p.aspects.find((e) => e.id === id);
    return x ? x.label : id; // texte de la personne : jamais passé par t() (il peut contenir { } [ ])
  },
  /* Famille d'une émotion : agreable / desagreable / neutre. */
  famille(id) {
    for (const g of this.EMOTIONS) if (g.items.some((x) => x[0] === id)) return g.id;
    const x = this.perso().emotions.find((e) => e.id === id);
    return x ? x.famille : null;
  },
  estEmotion(id) { return !!this.famille(id); },
  /* Nombre d'utilisations de chaque choix (journées enregistrées) : sert à trier. */
  usages() {
    const c = {}, days = (App.db && App.db.data && App.db.data.days) || {};
    Object.keys(days).forEach((k) => { const h = days[k].humeur; if (h) [...(h.emotions || []), ...(h.aspects || [])].forEach((id) => { c[id] = (c[id] || 0) + 1; }); });
    return c;
  },
  /* Sujets proposés d'abord tant que la personne n'a pas ses habitudes. */
  COURANTS: ['famille', 'travail', 'amis', 'sport', 'sante', 'partenaire', 'passetemps', 'soin'],
  QUOTAS: { agreable: 3, desagreable: 3, neutre: 2 },
  /* Vue courte : 8 choix, les plus utilisés d'abord (émotions : toujours les 3 familles, pour ne pas orienter la réponse),
     plus tout ce qui est coché. Rend [[id, libellé]]. */
  rapides(type, coches) {
    const keep = coches || [], G = this.groupes(type, keep);
    let L;
    if (type === 'emotions') L = G.flatMap((g) => g.items.slice(0, this.QUOTAS[g.id]));
    else {
      const u = this.usages(), rang = (id) => { const i = this.COURANTS.indexOf(id); return i < 0 ? 99 : i; };
      L = G.flatMap((g) => g.items).map((x, i) => [x, i]).sort((a, b) => (u[b[0][0]] || 0) - (u[a[0][0]] || 0) || rang(a[0][0]) - rang(b[0][0]) || a[1] - b[1]).slice(0, 8).map((x) => x[0]);
    }
    const la = L.map((x) => x[0]);
    return [...L, ...G.flatMap((g) => g.items).filter((x) => keep.includes(x[0]) && !la.includes(x[0]))];
  },
  /* Listes affichées : choix de base + ajoutés, triés par usage (les plus utilisés d'abord), sans les masqués
     (sauf s'ils sont cochés dans `garder`). tous = true : tout, masqués compris (écran « Gérer »).
     Rend [{ id, titre, items: [[id, libellé déjà accordé]] }]. */
  groupes(type, garder, tous) {
    const p = this.perso(), u = this.usages(), keep = garder || [];
    const prep = (items) => items.map((x, i) => [x[0], x[1], i]).filter((x) => tous || !p.masques.includes(x[0]) || keep.includes(x[0]))
      .sort((a, b) => (u[b[0]] || 0) - (u[a[0]] || 0) || a[2] - b[2]).map((x) => [x[0], x[1]]);
    if (type === 'emotions') return this.EMOTIONS.map((g) => ({ id: g.id, titre: g.titre,
      items: prep([...g.items.map(([k, l]) => [k, App.voix.t(l)]), ...p.emotions.filter((e) => e.famille === g.id).map((e) => [e.id, e.label])]) }));
    const gs = this.ASPECTS.map((g, i) => ({ id: 'a' + i, titre: '', items: prep(g) }));
    if (p.aspects.length) gs.push({ id: 'perso', titre: 'Mes sujets', items: prep(p.aspects.map((e) => [e.id, e.label])) });
    return gs;
  }
};
