/* En soi — la « voix » de l'appli : tutoiement / vouvoiement, ton, accords.
   Réglée dans le Profil. Syntaxe des textes :
   - {tu|vous}     → selon le tutoiement ou le vouvoiement ;
   - [f|m|n]       → selon l'accord (féminin, masculin, neutre) ; [f|m] seul → neutre = m + « ·e ».
   Les phrases varient selon le ton choisi (chaleureux, apaisant, motivant). */
window.App = window.App || {};
(() => {
  const TONS = { chaleureux: 'Chaleureux', apaisant: 'Apaisant', motivant: 'Motivant' };
  const ADRESSES = { vous: 'Vouvoiement', tu: 'Tutoiement' };
  const ACCORDS = { f: 'Féminin', m: 'Masculin', n: 'Neutre' };

  // Phrases selon le ton. Plusieurs variantes : une par jour, en tournant.
  const PH = {
    lead: {
      chaleureux: ['{Prends|Prenez} deux minutes pour {toi|vous}.', 'Un petit moment rien que pour {toi|vous}.', '{Raconte|Racontez}-moi {ta|votre} journée.'],
      apaisant: ['{Respire|Respirez}, la journée est derrière {toi|vous}.', 'Doucement, un mot après l\'autre.', 'Rien à réussir ici, juste à noter.'],
      motivant: ['Deux minutes, et la journée est gravée.', 'On fait le point, et on avance.', '{Note|Notez} ce qui a marché aujourd\'hui.']
    },
    saved: {
      chaleureux: ['Merci d\'avoir pris ce moment pour {toi|vous}.', 'Belle trace de {ta|votre} journée.'],
      apaisant: ['C\'est noté. {Tu peux|Vous pouvez} poser la journée.', 'Tout est gardé, en douceur.'],
      motivant: ['Journée enregistrée. Bravo !', 'Une journée de plus au compteur.']
    },
    catchup: {
      chaleureux: ['Hier n\'a pas été noté. {Veux-tu|Voulez-vous} le faire ?'],
      apaisant: ['Hier est resté en blanc. Si {tu en as|vous en avez} envie…'],
      motivant: ['Hier manque encore. On le rattrape ?']
    }
  };

  // Jour de l'année (sert à faire tourner les variantes).
  const dayNum = (iso) => Math.floor(Date.parse((iso || App.ui.today()) + 'T12:00:00Z') / 86400000);

  App.voix = {
    TONS, ADRESSES, ACCORDS,
    profile() { return (App.db && App.db.data && App.db.data.profile) || { name: '', accord: 'f', adresse: 'vous', ton: 'chaleureux' }; },
    /* Applique tu/vous et les accords à un texte. */
    t(s, p) {
      p = p || this.profile();
      const vous = p.adresse !== 'tu';
      return String(s)
        .replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, tu, vs) => (vous ? vs : tu))
        .replace(/\[([^[\]|]*)\|([^[\]|]*)(?:\|([^[\]|]*))?\]/g, (_, f, m, n) => (p.accord === 'm' ? m : p.accord === 'n' ? (n != null ? n : m + '·e') : f));
    },
    /* Une phrase du ton choisi, qui change chaque jour. */
    phrase(kind, iso, p) {
      p = p || this.profile();
      const set = PH[kind] && (PH[kind][p.ton] || PH[kind].chaleureux);
      if (!set) return '';
      return this.t(set[((dayNum(iso) % set.length) + set.length) % set.length], p);
    },
    /* Salutation selon l'heure, avec le prénom s'il est connu. */
    hello(date, p) {
      p = p || this.profile();
      const h = (date || new Date()).getHours();
      const w = h >= 5 && h < 12 ? 'Bonjour' : h >= 12 && h < 18 ? 'Bon après-midi' : 'Bonsoir';
      return p.name ? w + ' ' + p.name : w;
    },
    dayNum
  };
})();
