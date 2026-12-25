// Captures de la maquette de reprise, dans la vraie appli (mémoire d'un navigateur jetable, données fictives). Aucun fichier de l'appli n'est modifié.
// Lancer : node tools/import/apercu.js → app/_apercu/import/*.png (jamais publiés)
const { webkit } = require('/Users/jeremy/Documents/CLAUDE/Kinetiks/tools/audit/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../../app'), OUT = path.join(R, '_apercu/import/');
const M = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }, { longue } = require('./exemples.js');
const srv = http.createServer((q, r) => { const f = path.join(R, q.url.split('?')[0]); if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': M[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
const maquette = (json) => {
  const X = window.Reprise, H = App.HUMEUR, esc = App.ui.esc, V = App.voix, row = (k, v) => '<div class="rangee"><span class="rangee-l">' + k + '</span><span class="rangee-v">' + v + '</span></div>';
  // Les 25 émotions en plus : reconnues à l'affichage, sans allonger les listes de saisie.
  const plus = {}; Object.values(X.EMOTIONS).filter((e) => e[2]).forEach((e) => { plus[e[0]] = e; });
  const l0 = H.label.bind(H), f0 = H.famille.bind(H); H.label = (id) => plus[id] ? V.t(plus[id][2]) : l0(id); H.famille = (id) => plus[id] ? plus[id][1] : f0(id);
  const P = X.preparer(X.lireSante(json, {}), App.db.data.days, 'sante'), N = P.nouvelles, ks = Object.keys(N), hs = Object.values(N);
  const d = (k) => new Date(k + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }), nb = (c) => new Set(hs.flatMap((h) => h[c])).size;
  const ex = ks.filter((k) => N[k].emotions.length > 1 && N[k].aspects.length > 1 && N[k].niveau >= 7).pop(), e = N[ex];
  window._rep = { N, ex };
  return App.ui.sheetHead('Reprendre mes humeurs', 'profil.page', 'sante') + '<div id="reglages"><p class="muted">Rien n\'est encore ajouté. ' + esc(V.t('{Vérifie|Vérifiez}, puis {valide|validez}.')) + '</p>'
    + '<div class="rangees mt-14">' + row('Journées à ajouter', ks.length) + row('Du', d(ks[0])) + row('Au', d(ks[ks.length - 1])) + row('Émotions différentes', nb('emotions')) + row('Sujets différents', nb('aspects')) + row('Déjà notées, non touchées', P.gardees.length) + '</div>'
    + '<h3 class="rangees-t">Exemple : ' + esc(new Date(ex + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })) + '</h3>'
    + '<div class="gauge-info"><div class="sph lv-' + e.niveau + '" aria-hidden="true"></div><div><div class="gauge-t">' + esc(H.NIVEAUX[e.niveau][0]) + ', ' + e.niveau + ' sur 10</div></div></div>'
    + '<div class="tags tags-l">' + [...e.emotions, ...e.aspects].map((i) => '<span class="tag">' + esc(H.label(i)) + '</span>').join('') + '</div>'
    + '<p class="muted mt-14">Le sommeil, l\'énergie et le journal restent vides : Santé ne les donne pas avec l\'humeur.</p>'
    + '<button type="button" class="btn-primary btn-block mt-14">' + App.icon('download') + 'Ajouter ' + ks.length + ' journées</button><button type="button" class="btn-link btn-block mt-8">Annuler</button></div>';
};
(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const b = await webkit.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/index.html'; let ko = 0;
  await Promise.all(['light', 'dark'].map(async (theme) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: theme, serviceWorkers: 'block', locale: 'fr-FR', timezoneId: 'Europe/Paris' }), p = await c.newPage();
    p.on('pageerror', (e) => { ko++; console.log('ERREUR', e.message); }); await p.goto(url);
    await p.evaluate(() => localStorage.setItem('en-soi_data', JSON.stringify({ profile: { name: 'Essai', accord: 'm', adresse: 'vous', ton: 'chaleureux', onboarded: true }, lastExport: Date.now(), schemaVersion: 1,
      days: { '2026-10-14': { humeur: { niveau: 8, emotions: ['fier'], aspects: ['famille'], savedAt: 1 } }, '2026-11-20': { humeur: { niveau: 7, emotions: ['serein'], aspects: [], savedAt: 1 } } } })));
    await p.reload(); await p.waitForTimeout(500); await p.evaluate(fs.readFileSync(path.join(__dirname, 'convertir.js'), 'utf8'));
    const photo = async (n) => { await p.waitForTimeout(1500); await p.screenshot({ path: OUT + n + '-' + theme + '.png' }); };
    await p.evaluate('(' + maquette + ')(' + JSON.stringify(longue()) + ')').then((h) => p.evaluate((h) => App.ui.openSheet(h, { tall: true }), h)); await photo('1-verifier');
    const deb = await p.evaluate(() => { const s = document.querySelector('.sheet-panel'); return [s.scrollHeight, s.clientHeight, s.scrollWidth, s.clientWidth]; }); console.log(theme, 'fenêtre', deb);
    await p.evaluate(() => { const { N } = window._rep; App.ui.closeSheet(); Object.keys(N).forEach((k) => { App.db.data.days[k] = Object.assign({}, App.db.data.days[k], { humeur: N[k] }); }); App.db.save(); App.go('mois'); });
    await p.waitForTimeout(400); await p.evaluate(() => App.actions['mois.nav']('-1')); await photo('2-mois');
    await p.evaluate(() => { App.actions['mois.day'](window._rep.ex); }); await p.waitForTimeout(400);
    await p.evaluate(() => { App.go('humeur'); const f = [...document.querySelectorAll('.spec .tags')].pop(); f.insertAdjacentHTML('afterend', '<p class="muted center mt-14">Repris de Santé</p>'); }); await photo('3-journee');
    await c.close();
  }));
  // Planche : les 6 captures côte à côte
  const q = await b.newPage({ viewport: { width: 1230, height: 1740 } }), img = (t) => ['1-verifier', '2-mois', '3-journee'].map((n) => '<img width="390" src="data:image/png;base64,' + fs.readFileSync(OUT + n + '-' + t + '.png', 'base64') + '">').join('');
  await q.setContent('<body style="margin:10px;background:#777;display:grid;grid-template-columns:repeat(3,390px);gap:15px">' + img('light') + img('dark')); await q.waitForTimeout(300); await q.screenshot({ path: OUT + 'planche.png' });
  await b.close(); srv.close(); console.log(ko ? 'ERREURS ' + ko : 'captures dans ' + OUT);
})();
