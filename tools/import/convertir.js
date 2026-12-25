/* PROTOTYPE (pas dans l'appli, jamais publié) : reprise des humeurs d'avant En soi.
   A = fichier JSON de l'appli Health Auto Export (humeurs de Santé : note, émotions, sujets, heure).
   B = pages HTML de l'export de l'appli Journal d'Apple (émotions et sujets, SANS note).
   Rien n'est deviné : ce qui manque reste vide, un mot inconnu est signalé, une journée qui a déjà une humeur n'est jamais touchée. */
(function (racine) {
  /* Mot d'Apple → [identifiant En soi, famille, libellé si l'émotion n'existe pas encore dans En soi]. */
  const EMOTIONS = {
    amused: ['amuse'], excited: ['enthousiaste'], proud: ['fier'], grateful: ['reconnaissant'], peaceful: ['serein'],
    annoyed: ['agace'], frustrated: ['frustre'], irritated: ['irrite'], angry: ['colere'], anxious: ['anxieux'], sad: ['triste'],
    disappointed: ['decu'], overwhelmed: ['deborde'],
    amazed: ['emerveille', 'agreable', '[Émerveillée|Émerveillé|Émerveillé·e]'], brave: ['courageux', 'agreable', '[Courageuse|Courageux|Courageux·se]'],
    calm: ['calme', 'agreable', 'Calme'], confident: ['confiant', 'agreable', '[Confiante|Confiant|Confiant·e]'],
    content: ['content', 'agreable', '[Contente|Content|Content·e]'], happy: ['heureux', 'agreable', '[Heureuse|Heureux|Heureux·se]'],
    hopeful: ['espoir', 'agreable', 'Plein[e||·e] d\'espoir'], joyful: ['joyeux', 'agreable', '[Joyeuse|Joyeux|Joyeux·se]'],
    passionate: ['passionne', 'agreable', '[Passionnée|Passionné|Passionné·e]'], relieved: ['soulage', 'agreable', '[Soulagée|Soulagé|Soulagé·e]'],
    satisfied: ['satisfait', 'agreable', '[Satisfaite|Satisfait|Satisfait·e]'],
    ashamed: ['honteux', 'desagreable', '[Honteuse|Honteux|Honteux·se]'], discouraged: ['decourage', 'desagreable', '[Découragée|Découragé|Découragé·e]'],
    disgusted: ['degoute', 'desagreable', '[Dégoûtée|Dégoûté|Dégoûté·e]'], drained: ['epuise', 'desagreable', '[Épuisée|Épuisé|Épuisé·e]'],
    embarrassed: ['gene', 'desagreable', '[Gênée|Gêné|Gêné·e]'], guilty: ['coupable', 'desagreable', 'Coupable'],
    hopeless: ['desespere', 'desagreable', '[Désespérée|Désespéré|Désespéré·e]'], jealous: ['jaloux', 'desagreable', '[Jalouse|Jaloux|Jaloux·se]'],
    lonely: ['seul', 'desagreable', '[Seule|Seul|Seul·e]'], scared: ['effraye', 'desagreable', '[Effrayée|Effrayé|Effrayé·e]'],
    stressed: ['stresse', 'desagreable', '[Stressée|Stressé|Stressé·e]'], worried: ['inquiet', 'desagreable', '[Inquiète|Inquiet|Inquiet·ète]'],
    indifferent: ['indifferent', 'neutre', '[Indifférente|Indifférent|Indifférent·e]'], surprised: ['surpris', 'neutre', '[Surprise|Surpris|Surpris·e]']
  };
  const SUJETS = { health: 'sante', fitness: 'sport', selfcare: 'soin', hobbies: 'passetemps', identity: 'identite', spirituality: 'spiritualite', community: 'communaute',
    family: 'famille', friends: 'amis', partner: 'partenaire', dating: 'rencontres', tasks: 'taches', work: 'travail', education: 'etudes', travel: 'voyages',
    weather: 'meteo', currentevents: 'actualite', money: 'finances' };
  const cle = (s) => String(s).toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
  const possede = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  /* Mots français (Journal en français) : tirés de nos libellés, plus quelques variantes. À CONFIRMER sur un vrai fichier. */
  const FR = {}, FRS = {};
  const variantes = (l) => { const m = l.match(/^(.*)\[([^|]*)\|([^|]*)\|([^\]]*)\](.*)$/); return m ? [2, 3, 4].map((i) => m[1] + m[i] + m[5]) : [l]; };
  const DEJA = { amuse: 'Amus[ée|é|é·e]', enthousiaste: 'Enthousiaste', fier: 'Fi[ère|er|er·e]', reconnaissant: 'Reconnaissant[e||·e]', serein: 'Serein[e||·e]', agace: 'Agac[ée|é|é·e]',
    frustre: 'Frustr[ée|é|é·e]', irrite: 'Irrit[ée|é|é·e]', colere: 'En colère', anxieux: 'Anxieu[se|x|x·se]', triste: 'Triste', decu: 'Déç[ue|u|u·e]', deborde: 'Débord[ée|é|é·e]' };
  Object.keys(EMOTIONS).forEach((k) => variantes(EMOTIONS[k][2] || DEJA[EMOTIONS[k][0]]).forEach((v) => { FR[cle(v)] = k; }));
  Object.assign(FR, { depasse: 'overwhelmed', depassee: 'overwhelmed', paisible: 'peaceful', excite: 'excited', excitee: 'excited' });
  [['Santé', 'health'], ['Activité physique', 'fitness'], ['Forme', 'fitness'], ['Soin de soi', 'selfcare'], ['Prendre soin de soi', 'selfcare'], ['Passe-temps', 'hobbies'], ['Loisirs', 'hobbies'], ['Identité', 'identity'],
    ['Spiritualité', 'spirituality'], ['Communauté', 'community'], ['Famille', 'family'], ['Amis', 'friends'], ['Partenaire', 'partner'], ['Rencontres amoureuses', 'dating'], ['Tâches', 'tasks'], ['Travail', 'work'],
    ['Enseignement', 'education'], ['Éducation', 'education'], ['Voyages', 'travel'], ['Voyage', 'travel'], ['Météo', 'weather'], ['Actualité', 'currentevents'], ['Argent', 'money'], ['Finances', 'money']].forEach(([f, k]) => { FRS[cle(f)] = k; });

  const pad = (n) => String(n).padStart(2, '0');
  const jourLocal = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  /* Agrément d'Apple (-1 à 1) → note d'En soi. Le milieu d'Apple (0, « neutre ») tombe sur 5, « une journée ordinaire ». */
  const enNote = (v) => Math.round(5 + 4 * v); // 1 à 9 ; 10 reste une note donnée à la main
  const union = (L) => [...new Set(L)];

  function trier(mots, type, inconnus) {
    const r = [];
    (Array.isArray(mots) ? mots : []).forEach((m) => {
      let k = cle(m); if (!k) return;
      const [T, F] = type === 'e' ? [EMOTIONS, FR] : [SUJETS, FRS];
      if (!possede(T, k) && possede(F, k)) k = F[k];
      if (possede(T, k)) r.push(type === 'e' ? T[k][0] : T[k]); else { const n = String(m).trim().slice(0, 40); inconnus[n] = (inconnus[n] || 0) + 1; }
    });
    return union(r);
  }

  /* A : rend la liste des moments { jour, t, genre, v, emotions, aspects }. */
  function lireSante(json, inconnus) {
    const L = json && json.data && json.data.stateOfMind; if (!Array.isArray(L)) return null;
    const vus = new Set(), r = [];
    let ignores = 0;
    L.forEach((x) => {
      const d = x && new Date(x.start), v = x && x.valence;
      if (!d || isNaN(d) || typeof v !== 'number' || !(v >= -1 && v <= 1)) { ignores++; return; }
      const id = x.id || x.start + x.kind; if (vus.has(id)) return; vus.add(id); // même relevé présent deux fois
      r.push({ jour: jourLocal(d), t: d.getTime(), genre: x.kind === 'daily_mood' ? 'jour' : 'moment', v, emotions: trier(x.labels, 'e', inconnus), aspects: trier(x.associations, 's', inconnus) });
    });
    return { moments: r, ignores };
  }

  /* B : une page HTML du Journal. */
  const MOISN = { janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12,
    january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
  const texte = (h) => h.replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&#x27;|&#39;|&rsquo;/g, '\'').replace(/&eacute;/g, 'é').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  function dateDe(s) {
    const a = (s.match(/\b(20\d\d)\b/) || [])[1], j = (s.replace(/\b20\d\d\b/, '').match(/\b(\d{1,2})(?:er|st|nd|rd|th)?\b/) || [])[1];
    const m = s.split(/[\s,]+/).map(cle).find((w) => possede(MOISN, w));
    if (!a || !j || !m) return null;
    const d = new Date(+a, MOISN[m] - 1, +j, 12); return d.getDate() === +j ? jourLocal(d) : null;
  }
  function lireJournal(pages, inconnus) {
    const r = []; let ignores = 0;
    pages.forEach((h) => {
      const blocs = h.split(/<div class="[^"]*assetType_/).slice(1).filter((b) => b.startsWith('stateOfMind'));
      if (!blocs.length) return;
      const tete = h.match(/class="pageHeader"[^>]*>([\s\S]*?)<\/div>/), jour = tete && dateDe(texte(tete[1]));
      if (!jour) { ignores += blocs.length; return; }
      blocs.forEach((b) => {
        const lire = (c) => { const m = b.match(new RegExp('class="' + c + '"[^>]*>([\\s\\S]*?)</div>')); return m ? texte(m[1]).split(',') : []; };
        r.push({ jour, t: 0, genre: 'moment', v: null, emotions: trier(lire('gridItemOverlayHeader'), 'e', inconnus), aspects: trier(lire('gridItemOverlayFooter'), 's', inconnus) });
      });
    });
    return { moments: r, ignores };
  }

  /* Moments → journées prêtes à ajouter. `jours` = les journées actuelles de la personne, lues mais jamais modifiées. */
  function preparer(lu, jours, source) {
    const par = {}, nouvelles = {}, gardees = [];
    lu.moments.forEach((m) => { (par[m.jour] = par[m.jour] || []).push(m); });
    Object.keys(par).sort().forEach((k) => {
      if (jours[k] && jours[k].humeur) { gardees.push(k); return; }
      const M = par[k].sort((a, b) => a.t - b.t), jour = M.filter((m) => m.genre === 'jour' && m.v !== null).pop(), notes = M.filter((m) => m.v !== null);
      const v = jour ? jour.v : notes.length ? notes.reduce((s, m) => s + m.v, 0) / notes.length : null;
      nouvelles[k] = { niveau: v === null ? null : enNote(v), emotions: union(M.flatMap((m) => m.emotions)), aspects: union(M.flatMap((m) => m.aspects)), sommeil: 0, energie: 0,
        // date du relevé d'origine : une humeur écrite à la main reste toujours « plus récente » lors d'une restauration
        savedAt: M[M.length - 1].t || new Date(k + 'T12:00:00').getTime(),
        reprise: { source, note: jour ? 'jour' : v === null ? 'aucune' : 'moyenne', moments: M.map((m) => ({ t: m.t, genre: m.genre, v: m.v, emotions: m.emotions, aspects: m.aspects })) } };
    });
    return { nouvelles, gardees, ignores: lu.ignores };
  }
  racine.Reprise = { EMOTIONS, SUJETS, enNote, lireSante, lireJournal, preparer, dateDe };
  if (typeof module !== 'undefined') module.exports = racine.Reprise;
})(typeof window !== 'undefined' ? window : {});
