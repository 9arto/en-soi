/* Image de relecture : calendrier des notes reprises (reste dans prive/). */
const { webkit } = require('/Users/jeremy/Documents/CLAUDE/Kinetiks/tools/audit/node_modules/playwright');
const fs = require('fs'), path = require('path'), P = path.join(__dirname, '../../prive/');
const { valeurs } = JSON.parse(fs.readFileSync(P + 'humeurs_sante.json', 'utf8'));
const note = (v) => Math.round(5 + 4 * v); // 1 à 9 : le 10 « parfaite » reste un choix fait à la main
const C = [, '#5b4a8a', '#6d62a8', '#7f86c4', '#9db4dc', '#cfdde6', '#f3dfe2', '#f2bccb', '#e88fab', '#d45f87'], F = (n) => (n <= 3 || n >= 8 ? '#fff' : '#4a3540');
let h = '', n = {};
for (let y = 2024, m = 9; y < 2026 || m < 12; m++) {
  if (m === 12) { m = 0; y++; }
  const nb = new Date(y, m + 1, 0).getDate(), d0 = (new Date(y, m, 1).getDay() + 6) % 7; let c = '<i></i>'.repeat(d0);
  for (let d = 1; d <= nb; d++) { const k = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, v = valeurs[k];
    if (v === undefined) c += `<b class="v"><s>${d}</s></b>`; else { const x = note(v); n[x] = (n[x] || 0) + 1; c += `<b style="background:${C[x]};color:${F(x)}"><s>${d}</s>${x}</b>`; } }
  h += `<section><h2>${new Date(y, m, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</h2><div>${c}</div></section>`;
}
const T = Object.values(n).reduce((a, b) => a + b, 0);
const page = `<meta charset="utf-8"><style>body{margin:0;padding:36px;background:#fdf6f7;color:#4a3540;font:15px -apple-system;width:1500px}h1{font-size:30px;margin:0 0 6px}p{margin:0 0 24px;font-size:17px}main{display:grid;grid-template-columns:repeat(5,1fr);gap:26px 24px}h2{font-size:17px;margin:0 0 8px}h2::first-letter{text-transform:uppercase}div{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}b{height:42px;border-radius:9px;display:flex;align-items:flex-end;justify-content:center;font-size:17px;position:relative;padding-bottom:3px;box-sizing:border-box}s{position:absolute;top:2px;left:5px;font-size:10px;text-decoration:none;font-weight:500}.v{border:1px solid #e6d3d7;color:#8a727a}</style><h1>Humeurs reprises de Santé : ${T} journées</h1><p>Petit chiffre : le jour. Grand chiffre : la note proposée, de 1 à 9. Case blanche : aucune humeur du jour dans Santé.</p><main>${h}</main>`;
(async () => { const b = await webkit.launch(), p = await b.newPage({ viewport: { width: 1572, height: 900 }, deviceScaleFactor: 1.5 }); await p.setContent(page); await p.screenshot({ path: P + 'relecture.png', fullPage: true }); await b.close(); console.log(T, n); })();
