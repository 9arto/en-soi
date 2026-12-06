/* En soi — statistiques d'un mois (calculs seulement, testés dans tests/mois_test.js).
   Pourcentages des sujets = part des jours notés où le sujet a été choisi.
   Liens « les jours où… » : seulement avec assez de jours (MIN) pour ne pas tirer de conclusion d'un hasard. */
window.App = window.App || {};
App.stats = {
  MIN: 3,
  /* Jours notés (avec un niveau) d'un mois : [{ iso, h }]. mois = 0–11. */
  jours(days, annee, mois) {
    const pre = annee + '-' + String(mois + 1).padStart(2, '0') + '-';
    return Object.keys(days).filter((k) => k.startsWith(pre) && days[k].humeur && days[k].humeur.niveau).sort().map((iso) => ({ iso, h: days[iso].humeur }));
  },
  /* Sujets associés à de meilleures journées sur les `jours` derniers jours jusqu'à `fin` :
     ≥ 3 jours avec ET ≥ 3 jours sans, écart ≥ 1 point. Trié du plus fort au plus faible. */
  bienfaits(days, fin, jours) {
    const d = new Date(fin + 'T12:00:00'), J = [];
    for (let i = 0; i < (jours || 60); i++) {
      const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), h = days[k] && days[k].humeur;
      if (h && h.niveau) J.push(h);
      d.setDate(d.getDate() - 1);
    }
    const ids = new Set(); J.forEach((h) => h.aspects.forEach((a) => ids.add(a)));
    return [...ids].map((id) => {
      const avec = J.filter((h) => h.aspects.includes(id)).map((h) => h.niveau), sans = J.filter((h) => !h.aspects.includes(id)).map((h) => h.niveau);
      if (avec.length < this.MIN || sans.length < this.MIN) return null;
      const a = this.moy(avec), s = this.moy(sans);
      return a - s >= 1 ? { id, avec: a, sans: s, ecart: a - s, jours: avec.length } : null;
    }).filter(Boolean).sort((x, y) => y.ecart - x.ecart || x.id.localeCompare(y.id));
  },
  moy(arr) { return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null; },
  month(days, annee, mois) {
    const J = this.jours(days, annee, mois), n = J.length;
    const res = { n, moyenne: this.moy(J.map((j) => j.h.niveau)), courbe: J.map((j) => [+j.iso.slice(8), j.h.niveau]), aspects: [], emotions: { agreable: 0, desagreable: 0, neutre: 0, total: 0 }, topEmotions: [], liens: [], sommeil: null, pas: null };
    if (!n) return res;
    // Sujets : part des jours
    const cpt = {};
    J.forEach((j) => j.h.aspects.forEach((a) => { cpt[a] = (cpt[a] || 0) + 1; }));
    res.aspects = Object.keys(cpt).map((id) => ({ id, jours: cpt[id], pct: Math.round(cpt[id] / n * 100) })).sort((a, b) => b.jours - a.jours || a.id.localeCompare(b.id)).slice(0, 3);
    // Émotions : répartition par famille + les plus fréquentes
    const ce = {};
    J.forEach((j) => j.h.emotions.forEach((e) => { const f = App.HUMEUR.famille(e); if (!f) return; res.emotions[f]++; res.emotions.total++; ce[e] = (ce[e] || 0) + 1; }));
    res.topEmotions = Object.keys(ce).map((id) => ({ id, fois: ce[id] })).sort((a, b) => b.fois - a.fois || a.id.localeCompare(b.id)).slice(0, 3);
    // Liens : humeur moyenne les jours avec un sujet, comparée à la moyenne du mois
    Object.keys(cpt).forEach((id) => {
      if (cpt[id] < this.MIN || cpt[id] === n) return;
      const m = this.moy(J.filter((j) => j.h.aspects.includes(id)).map((j) => j.h.niveau));
      res.liens.push({ id, jours: cpt[id], moyenne: m, ecart: m - res.moyenne });
    });
    res.liens.sort((a, b) => Math.abs(b.ecart) - Math.abs(a.ecart));
    res.liens = res.liens.filter((l) => Math.abs(l.ecart) >= 0.5).slice(0, 2);
    // Sommeil : humeur après une bonne nuit (4–5) / une mauvaise nuit (1–2)
    const bon = J.filter((j) => j.h.sommeil >= 4).map((j) => j.h.niveau), mal = J.filter((j) => j.h.sommeil && j.h.sommeil <= 2).map((j) => j.h.niveau);
    if (bon.length >= 2 && mal.length >= 2) res.sommeil = { bon: this.moy(bon), mal: this.moy(mal) };
    // Pas : moitié la plus active du mois contre la moins active (≥ 4 jours avec des pas, écart ≥ 0,5)
    const P = J.filter((j) => typeof j.h.pas === 'number').sort((a, b) => a.h.pas - b.h.pas);
    if (P.length >= 4) {
      const k = Math.floor(P.length / 2), bas = this.moy(P.slice(0, k).map((j) => j.h.niveau)), haut = this.moy(P.slice(P.length - k).map((j) => j.h.niveau));
      if (Math.abs(haut - bas) >= 0.5) res.pas = { haut, bas, seuil: P[P.length - k].h.pas };
    }
    return res;
  }
};
