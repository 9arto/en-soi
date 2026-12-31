/* Audit rapide de l'interface (outil local, jamais publié), commun à toutes les applis.
   Lance 4 passes EN MÊME TEMPS dans un navigateur invisible au moteur de Safari (WebKit) :
   sombre/clair × 390×844 et 375×667, avec les données d'essai de tools/gestes/config.js (aucune donnée perso).
   Utilise app/_apercu/audit.js. Vérifie d'abord que l'outil détecte bien un texte illisible (contrôle),
   puis rapporte les alertes, les écrans vides et les erreurs JS.
   Lancer :  node tools/audit/run.js            (captures des écrans avec alerte)
             node tools/audit/run.js --shots    (captures de tous les écrans)
             node tools/audit/run.js --only=dark-390   (une seule passe)
   Propre à chaque appli, dans tools/gestes/config.js : donnees, pret, preparer, et « theme » si ce n'est pas App.theme.set.
   Résultats : app/_apercu/audit_out/ (rapport.txt, rapport.json, captures). */
const http = require('http'), fs = require('fs'), path = require('path');
const C = require('../gestes/config.js');
const pw = ['node_modules', '../../node_modules'].map((d) => path.join(__dirname, d, 'playwright')).concat(path.join(process.env.HOME, 'Documents/CLAUDE/Kinetiks/tools/audit/node_modules/playwright')).find((p) => fs.existsSync(p));
if (!pw) { console.error('Playwright introuvable (voir outils/audit_rapide/LISEZMOI.md du skill appli-iphone).'); process.exit(2); }
const { webkit } = require(pw);
const ROOT = path.resolve(__dirname, '../../app');
const OUT = path.join(ROOT, '_apercu/audit_out');
const args = process.argv.slice(2);
const SHOTS_ALL = args.includes('--shots');
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').slice(7);
const F = ['contrast', 'small', 'inputs', 'targets', 'overflow', 'noname'];
const PASSES = [
  { id: 'dark-390', theme: 'dark', w: 390, h: 844 },
  { id: 'light-390', theme: 'light', w: 390, h: 844 },
  { id: 'dark-375', theme: 'dark', w: 375, h: 667 },
  { id: 'light-375', theme: 'light', w: 375, h: 667 },
].filter((p) => !ONLY || ONLY.split(',').includes(p.id));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };

function serve() {
  return new Promise((ok) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(res);
    }).listen(0, '127.0.0.1', () => ok(srv));
  });
}
const safe = (s) => s.replace(/[^\wÀ-ÿ'-]+/g, '_').slice(0, 60);

async function pass(browser, base, P) {
  const t0 = Date.now();
  const dir = path.join(OUT, P.id);
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: P.w, height: P.h }, deviceScaleFactor: 2, colorScheme: P.theme, serviceWorkers: 'block', locale: 'fr-FR' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  await page.exposeFunction('kShot', async (n, label) => { await page.screenshot({ path: path.join(dir, String(n).padStart(3, '0') + '_' + safe(label) + '.png') }); });
  await page.addInitScript((d) => { for (const k in d) if (!localStorage.getItem(k)) localStorage.setItem(k, d[k]); }, C.donnees ? C.donnees() : {});
  await page.goto(base + '/index.html');
  await page.waitForFunction(C.pret, null, { timeout: 20000 });
  if (C.preparer) await page.evaluate(C.preparer);
  await page.waitForTimeout(C.ouvertureMs || 1500);
  await page.addScriptTag({ url: base + '/_apercu/audit.js' });
  // Contrôle : l'outil doit voir un texte illisible avant qu'on se fie à « 0 alerte ».
  const control = await page.evaluate(() => { const d = document.createElement('p'); d.textContent = 'Texte test illisible'; d.style.cssText = 'color:#ddd;background:#fff;font-size:15px';
    document.body.prepend(d); const r = kAudit('contrôle'); d.remove(); return r.contrast.some((x) => /illisible/.test(x.t)); });
  await page.evaluate(C.theme || ((t) => App.theme.set(t)), P.theme);
  await page.waitForTimeout(400);
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  if (SHOTS_ALL) await page.evaluate(() => { window.kShotAll = true; });
  const res = await page.evaluate(() => kRunAll());
  const bad = res.filter((x) => x.error || F.some((k) => x[k] && x[k].length)).map((x) => { const o = { screen: x.screen }; if (x.error) o.error = x.error; F.forEach((k) => { if (x[k] && x[k].length) o[k] = x[k].slice(0, 3); }); return o; });
  await ctx.close();
  return { id: P.id, screens: res.length, control, bg, bad, errors: [...new Set(errors)], sec: Math.round((Date.now() - t0) / 1000) };
}

(async () => {
  const t0 = Date.now();
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await webkit.launch();
  const out = await Promise.all(PASSES.map((P) => pass(browser, base, P).catch((e) => ({ id: P.id, crash: String(e).slice(0, 300) }))));
  await browser.close(); srv.close();
  const lines = [];
  let alerts = 0;
  for (const r of out) {
    if (r.crash) { lines.push('✗ ' + r.id + ' : PLANTAGE ' + r.crash); alerts++; continue; }
    lines.push((r.bad.length || r.errors.length || !r.control ? '✗ ' : '✓ ') + r.id + ' : ' + r.screens + ' écrans, ' + r.bad.length + ' avec alerte, contrôle ' + (r.control ? 'OK' : 'ÉCHEC') + ', fond ' + r.bg + ', ' + r.sec + ' s');
    if (!r.control) alerts++;
    for (const b of r.bad) { alerts++; lines.push('   - ' + b.screen + ' : ' + JSON.stringify(Object.fromEntries(Object.entries(b).filter(([k]) => k !== 'screen'))).slice(0, 400)); }
    for (const e of r.errors) { alerts++; lines.push('   ! erreur JS : ' + e); }
  }
  lines.push((alerts ? alerts + ' problème(s)' : 'Aucune alerte') + ' — ' + Math.round((Date.now() - t0) / 1000) + ' s au total. Captures : ' + path.relative(process.cwd(), OUT));
  fs.writeFileSync(path.join(OUT, 'rapport.json'), JSON.stringify(out, null, 1));
  fs.writeFileSync(path.join(OUT, 'rapport.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  process.exit(alerts ? 1 : 0);
})();
