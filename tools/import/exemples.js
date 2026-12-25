// Données FICTIVES aux formats réels (aucune donnée de Jérémy).
const page = (date, e, s) => '<html><body><div class="pageHeader">' + date + '</div><div class="assetGrid"><div class="gridItem assetType_stateOfMind"><img src="x.heic"><div class="gridItemOverlayHeader">' + e + '</div><div class="gridItemOverlayFooter">' + s + '</div></div><div class="gridItem assetType_photo"><div class="gridItemOverlayHeader">Sad</div></div></div><div class="title">Titre</div></body></html>';
const r = (id, start, kind, valence, labels, associations) => ({ id, start, end: start, kind, valence, labels, associations });
/* Trois mois d'humeurs inventées, suite fixe (toujours les mêmes). */
function longue() {
  let g = 7; const h = () => (g = (g * 16807) % 2147483647) / 2147483647, choix = (L) => L[Math.floor(h() * L.length)], L = [];
  const B = ['happy', 'calm', 'joyful', 'grateful', 'proud', 'relieved', 'peaceful'], K = ['stressed', 'worried', 'drained', 'annoyed', 'sad'], S = ['family', 'friends', 'work', 'fitness', 'hobbies', 'partner', 'self_care', 'weather'];
  for (let i = 0; i < 92; i++) {
    if (h() < 0.2) continue;
    const d = new Date(2026, 8, 1 + i, 21, 10), v = Math.max(-0.9, Math.min(0.95, 0.25 + (h() - 0.5) * 1.5)), P = v > 0 ? B : K;
    L.push(r('L' + i, d.toISOString(), 'daily_mood', +v.toFixed(2), [...new Set([choix(P), choix(P)])], [...new Set([choix(S), choix(S)])]));
  }
  return { data: { stateOfMind: L } };
}
module.exports = { page, r, longue };
