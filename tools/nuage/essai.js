// Sauvegarde en ligne : faux serveur Firebase (mêmes règles que serveur/regles.json) + parcours réel dans WebKit. Jamais publié.
// Lancer : node tools/nuage/essai.js (captures dans le dossier temporaire du Mac)
const {webkit}=require('/Users/jeremy/Documents/CLAUDE/Kinetiks/tools/audit/node_modules/playwright');const G=require('../gestes/config.js');
const http=require('http'),fs=require('fs'),path=require('path'),R=path.join(__dirname,'../../app'),M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
const base={};let mode='',journal=[],corps=[];const OUT=fs.mkdtempSync(path.join(require('os').tmpdir(),'en-soi-nuage-'))+'/';
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];
 if(u.startsWith('/journaux/')){const [,,id,c]=u.replace('.json','').split('/');let b='';q.on('data',x=>b+=x);q.on('end',()=>{journal.push(q.method+' '+(c||'*'));if(b)corps.push(b);
  if(mode==='coupe')return q.socket.destroy();if(mode==='plein'){r.writeHead(402);return r.end('{}')}
  if(mode==='menteur'&&q.method==='GET'&&c){r.writeHead(200);return r.end('"ES1z.AAAA.BBBB"')}
  const okId=/^[0-9a-f]{64}$/.test(id);
  if(q.method==='GET'){if(!okId){r.writeHead(401);return r.end()}const d=base[id];r.writeHead(200,{'Content-Type':'application/json'});return r.end(JSON.stringify(c?(d&&d[c])||null:d||null))}
  if(!okId||!/^(jour|semaine|mois)$/.test(c||'')){r.writeHead(401);return r.end()}
  if(q.method==='PUT'){const v=JSON.parse(b);if(typeof v!=='string'||v.length>=2e6||!/^ES[1-9][nz]\.[A-Za-z0-9+\/]{16}\.[A-Za-z0-9+\/=]+$/.test(v)){r.writeHead(401);return r.end()}(base[id]=base[id]||{})[c]=v}
  if(q.method==='DELETE'&&base[id]){delete base[id][c];if(!Object.keys(base[id]).length)delete base[id]}
  r.writeHead(204);r.end()});return}
 const f=path.join(R,u);if(!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);return r.end()}
 r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});let t=fs.readFileSync(f);if(u.endsWith('/js/nuage.js')){const n=String(t).replace(/URL: '[^']*'/,"URL: location.origin");if(n===String(t))throw new Error('adresse du serveur introuvable');t=n};r.end(t)});
let enPhoto=0,ko=0,nb=0;const ok=(n,v,x)=>{nb++;if(!v)ko++;console.log((v?'ok   ':'KO   ')+n+(v||x===undefined?'':' → '+JSON.stringify(x)))};
(async()=>{await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+srv.address().port+'/index.html';const b=await webkit.launch();
const tel=async(d,theme)=>{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,colorScheme:theme||'light',serviceWorkers:'block',locale:'fr-FR'});const p=await c.newPage();p.on('pageerror',e=>{ko++;console.log('ERREUR PAGE',e.message)});p.on('console',m=>/Content Security|Refused/i.test(m.text())&&!enPhoto&&(ko++,console.log('CSP',m.text())));await p.goto(url);if(d){await p.evaluate(d=>{for(const k in d)localStorage.setItem(k,d[k])},d);await p.reload()}await p.waitForTimeout(500);return p};
const act=(p,a,g)=>p.click(`[data-act="${a}"]${g?`[data-arg="${g}"]`:''}`);const st=p=>p.evaluate(()=>App.nuage.etat());
const calme=async p=>{for(let i=0;i<80;i++){await p.waitForTimeout(150);const s=await p.evaluate(()=>({e:App.nuage.encours,s:App.nuage.etat()}));if(!s.e&&(!s.s||!s.s.attente||s.s.erreur||s.s.conflit))return s.s}return st(p)};
const texte=p=>p.evaluate(()=>document.querySelector('.sheet-panel').innerText);
const photo=async(p,n)=>{await p.waitForTimeout(650);enPhoto=1;await p.screenshot({path:OUT+n+'.png'});await p.waitForTimeout(60);enPhoto=0};
// 1. Activation
const A=await tel(G.donnees());const avant=await A.evaluate(()=>JSON.stringify(App.db.data.days));const N0=Object.keys(JSON.parse(avant)).length;
await A.evaluate(()=>App.tabs.profil.open('sauvegarde'));await photo(A,'1');ok('éteinte : aucun appel au serveur',journal.length===0,journal);
await act(A,'profil.page','nuageAvant');await photo(A,'2');await act(A,'nuage.creer');await photo(A,'3');const code=(await st(A)).code;
ok('code de 24 caractères sans ambiguïté',/^[0-9A-HJKMNP-TV-Z]{24}$/.test(code),code);
await A.reload();await A.waitForTimeout(400);ok('même code après fermeture en pleine activation',(await st(A)).code===code);ok('rien envoyé avant confirmation',journal.length===0);
await A.evaluate(()=>App.tabs.profil.open('nuageVerif'));await A.fill('#nuFin','ZZZZ');await act(A,'nuage.activer');ok('mauvais dernier groupe refusé',!(await st(A)).on);await photo(A,'4');
await A.fill('#nuFin',code.slice(-4).toLowerCase());await act(A,'nuage.activer');let s=await calme(A);ok('activée, confirmée',s.on&&s.ok&&!s.attente&&s.n===N0,s);await photo(A,'5');
const id=Object.keys(base)[0];ok('trois copies',base[id]&&Object.keys(base[id]).sort().join()==='jour,mois,semaine',base[id]&&Object.keys(base[id]));
const brut=JSON.stringify(base)+corps.join('');ok('contenu illisible, code absent du serveur',!/garage|mamie|Essai|savedAt|humeur/.test(brut)&&!brut.includes(code)&&!brut.includes(code.slice(0,8)));
console.log('     taille d’une copie',base[id].jour.length,'pour',avant.length);
ok('journées inchangées',await A.evaluate(()=>JSON.stringify(App.db.data.days))===avant);ok('code absent du fichier exporté',!(await A.evaluate(()=>App.db.exportJSON())).includes(code));
const x1=base[id].jour;journal=[];await A.reload();await A.waitForTimeout(1200);ok('rien de changé : aucun envoi',journal.length===0,journal);
// 2. Journée enregistrée
const ajout=(p,k,t)=>p.evaluate(([k,t])=>App.db.saveJournal(k,{victoires:[t,'',''],gratitude:['','',''],moi:'',fun:'',demain:''}),[k,t]);
await ajout(A,'2024-01-05','un');s=await calme(A);ok('envoi après une journée',s.n===N0+1&&base[id].jour!==x1);ok('semaine et mois non refaits',journal.filter(x=>x.startsWith('PUT')).join()==='PUT jour',journal);
// 3. Hors réseau puis reprise
mode='coupe';await ajout(A,'2024-01-06','deux');s=await calme(A);ok('sans réseau : en attente',s.attente&&s.erreur==='reseau',s);await A.evaluate(()=>App.tabs.profil.open('sauvegarde'));await photo(A,'7');
mode='plein';await A.evaluate(()=>App.nuage.envoyer());ok('serveur plein signalé',(await st(A)).erreur==='plein');
mode='menteur';await A.evaluate(()=>App.nuage.envoyer());ok('relecture différente : pas « à l’abri »',(await st(A)).attente);
mode='';await A.evaluate(()=>window.dispatchEvent(new Event('online')));await A.waitForTimeout(300);s=await calme(A);ok('reprise au retour du réseau',!s.attente&&s.n===N0+2,s);
// 4. Restauration
const B=await tel();await photo(B,'8');await act(B,'nuage.dejaUne');await photo(B,'9');await act(B,'nuage.retrouver');
await B.fill('#nuCode','abc');await act(B,'nuage.chercher');ok('code incomplet',/24 caractères/.test(await texte(B)));
await B.fill('#nuCode','7KQM-X4TD-9HRA-2WVE-PN63-JCY8');await act(B,'nuage.chercher');await B.waitForTimeout(500);ok('code faux',/Aucun journal/.test(await texte(B)),await texte(B));
mode='coupe';await act(B,'nuage.chercher');await B.waitForTimeout(500);ok('récupération sans réseau',/Pas de connexion/.test(await texte(B)));mode='';
await B.fill('#nuCode',code.toLowerCase().replace(/(.{4})/g,'$1 '));await act(B,'nuage.chercher');await B.waitForTimeout(600);ok('journal trouvé',(await texte(B)).includes('Journal trouvé'));await photo(B,'10');
await act(B,'nuage.recuperer');s=await calme(B);const [da,db]=await Promise.all([A,B].map(p=>p.evaluate(()=>JSON.stringify([App.db.data.days,App.db.data.profile,App.db.data.lettres]))));ok('téléphone neuf : tout identique',da===db);ok('la sauvegarde continue avec le même code',s.on&&s.code===code&&!s.attente&&!s.conflit,s);ok('entré dans l’appli',!(await B.evaluate(()=>App.bienvenue.actif)));
// 5. Garde-fou
await ajout(B,'2024-01-07','trois');await calme(B);const bon=base[id].jour;await ajout(A,'2024-01-08','quatre');s=await calme(A);ok('journée absente ici : rien remplacé',s.conflit&&s.conflit.j===1&&base[id].jour===bon,s);
await A.evaluate(()=>App.tabs.profil.open('sauvegarde'));await photo(A,'11');await act(A,'nuage.reprendre');await A.waitForTimeout(400);s=await calme(A);ok('récupérée puis tout envoyé',!s.conflit&&s.n===N0+4,s);
await A.evaluate(()=>{localStorage.setItem('en-soi_data','{"cassé')});await A.reload();await A.waitForTimeout(800);s=await calme(A);ok('données du téléphone abîmées : copie intacte',s.conflit&&s.conflit.j===N0+4,s);
await A.evaluate(()=>App.tabs.profil.open('sauvegarde'));await act(A,'nuage.reprendre');await A.waitForTimeout(400);s=await calme(A);ok('… et tout revient',s.n===N0+4&&!s.conflit,s);
// 6. Effacement
const lit=(p,c)=>p.evaluate(async c=>(await App.nuage.chercher(App.nuage.etat().code)).find(x=>x.copie===c),c);
await A.evaluate(()=>{App.mots.ecrire('secret lettre',3)});await calme(A);await A.evaluate(()=>{const e=App.nuage.etat();e.sem='';e.mois='';localStorage.setItem('en-soi_nuage',JSON.stringify(e));return App.nuage.envoyer()});
const k0=Object.keys(JSON.parse(avant))[3];ok('la journée est dans les 3 copies',(await Promise.all(['jour','semaine','mois'].map(c=>lit(A,c)))).every(x=>x.data.days[k0]));
mode='coupe';await A.evaluate(k=>App.db.effacerJour(k),k0);await A.evaluate(()=>App.mots.jeter(App.mots.lettres()[0].id));await calme(A);mode='';await A.reload();await A.waitForTimeout(600);s=await calme(A);
const c3=await Promise.all(['jour','semaine','mois'].map(c=>lit(A,c)));ok('effacée sans réseau : partie des 3 copies ensuite',c3.every(x=>!x.data.days[k0])&&!s.conflit&&!s.retraits.length,s);ok('lettre jetée : partie des 3 copies',!JSON.stringify(c3).includes('secret lettre'));
// 7. Écriture pendant l'envoi
await A.evaluate(async()=>{const p=App.nuage.envoyer();setTimeout(()=>App.db.saveHumeur('2024-01-09',{niveau:7}),5);await p});await A.waitForTimeout(300);s=await calme(A);ok('écrit pendant l’envoi : envoyé aussi',(await lit(A,'jour')).data.days['2024-01-09'],s);
// 8. Arrêt
await A.evaluate(()=>App.tabs.profil.open('nuageArret'));await photo(A,'12');mode='coupe';await act(A,'nuage.arreter');await A.waitForTimeout(400);ok('arrêt sans réseau : rien oublié, message',(await st(A))&&/Pas de connexion/.test(await texte(A)));mode='';
await A.evaluate(()=>App.tabs.profil.open('effacer'));await photo(A,'13');mode='coupe';await A.fill('#effTxt','effacer');await act(A,'donnees.toutOui');await A.waitForTimeout(400);ok('tout effacer sans réseau : rien effacé',await A.evaluate(()=>Object.keys(App.db.data.days).length)>100);mode='';
await A.evaluate(()=>App.tabs.profil.open('nuageArret'));await act(A,'nuage.arreter');await A.waitForTimeout(600);ok('arrêt : serveur vide, code oublié, journal gardé',!base[id]&&!(await st(A))&&await A.evaluate(()=>Object.keys(App.db.data.days).length)>100);
await A.waitForTimeout(2000);ok('un envoi en retard ne ranime rien',!base[id]&&!(await st(A)));
// 9. Tout effacer avec la copie
await B.evaluate(()=>App.nuage.envoyer(true));ok('casier recréé',!!base[id]);await B.evaluate(()=>App.tabs.profil.open('effacer'));await B.fill('#effTxt','effacer');await Promise.all([B.waitForNavigation(),act(B,'donnees.toutOui')]);await B.waitForTimeout(500);ok('tout effacer : téléphone et serveur vides',!base[id]&&await B.evaluate(()=>!localStorage.getItem('en-soi_nuage')&&!Object.keys(App.db.data.days).length));
// 10. Captures sombres
const D=await tel(G.donnees(),'dark');await D.evaluate(()=>App.nuage.preparer()&&App.nuage.demarrer(App.nuage.etat().code)&&App.nuage.envoyer());for(const [n,pg] of [['d1','nuageAvant'],['d2','nuageCode'],['d3','sauvegarde']]){await D.evaluate(x=>App.tabs.profil.open(x),pg);await photo(D,n)}
console.log(nb+' contrôles, '+ko+' échec(s)');await b.close();srv.close()})().catch(e=>{console.log('ARRÊT',e.message);process.exit(1)});
