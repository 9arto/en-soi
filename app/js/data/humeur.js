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
  label(id) {
    for (const g of this.EMOTIONS) for (const [k, l] of g.items) if (k === id) return App.voix.t(l);
    for (const g of this.ASPECTS) for (const [k, l] of g) if (k === id) return l;
    return id;
  },
  /* Famille d'une émotion : agreable / desagreable / neutre. */
  famille(id) { for (const g of this.EMOTIONS) if (g.items.some((x) => x[0] === id)) return g.id; return null; }
};
