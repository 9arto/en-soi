// Examine tout ce qui part vraiment vers le serveur (trafic WebKit capturé), puis rouvre la copie avec un autre programme que l'appli.
// Vrai serveur, journées inventées, casier supprimé à la fin. Jamais publié. Lancer : node tools/nuage/lisible.js
const {webkit}=require('/Users/jeremy/Documents/CLAUDE/Kinetiks/tools/audit/node_modules/playwright');const G=require('../gestes/config.js');
const http=require('http'),fs=require('fs'),path=require('path'),X=require('crypto'),zlib=require('zlib'),R=path.join(__dirname,'../../app'),M={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
let ko=0;const ok=(n,v,x)=>{if(!v)ko++;console.log((v?'ok   ':'KO   ')+n+(v||x===undefined?'':' → '+JSON.stringify(x)))};
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(R,q.url.split('?')[0]);if(!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,'127.0.0.1');await new Promise(r=>s.on('listening',r));
const b=await webkit.launch(),p=await(await b.newContext({serviceWorkers:'block',locale:'fr-FR'})).newPage(),traf=[],cons=[],ici='http://127.0.0.1:'+s.address().port;
p.on('request',async r=>{if(!r.url().startsWith(ici))traf.push({m:r.method(),u:r.url(),h:await r.allHeaders().catch(()=>r.headers()),b:r.postData()||''})});p.on('console',m=>cons.push(m.text()));
await p.goto(ici+'/index.html');await p.evaluate(d=>{for(const k in d)localStorage.setItem(k,d[k])},G.donnees());await p.reload();await p.waitForTimeout(300);
const r=await p.evaluate(async()=>{const N=App.nuage;N.demarrer(N.preparer());const a=await N.envoyer(),c=await N.envoyer();const x=await N.cles(N.etat().code);return {ok:a&&c,etat:N.etat(),id:x.id,clair:JSON.stringify(App.db.data)}});
try{ok('deux envois réussis',r.ok);const code=r.etat.code,tout=JSON.stringify(traf);
ok('un seul site contacté, en https',traf.length>5&&traf.every(t=>/^https:\/\/en-soi-default-rtdb\.europe-west1\.firebasedatabase\.app\/journaux\/[0-9a-f]{64}(\/(jour|semaine|mois))?\.json(\?print=silent)?$/.test(t.u)),traf.map(t=>t.u));
ok('ni code, ni morceau de code, ni identifiant de téléphone envoyés',!tout.toUpperCase().includes(code)&&!code.match(/.{6}/g).some(g=>tout.toUpperCase().includes(g))&&!tout.includes(r.etat.tel));
const mots=[...new Set(r.clair.match(/[A-Za-zÀ-ÿ]{6,}/g))];ok('aucun des '+mots.length+' mots du journal ou noms de champs dans le trafic',!traf.some(t=>mots.some(m=>(t.b+t.u).includes(m))));
const suspects=[...new Set(traf.flatMap(t=>Object.keys(t.h)))].filter(h=>/cookie|authorization|referer/i.test(h));ok('ni cookie, ni jeton, ni page d’origine détaillée',!suspects.length,suspects);console.log('     en-têtes : '+[...new Set(traf.flatMap(t=>Object.keys(t.h)))].join(', '));
ok('rien dans la console du téléphone',!cons.some(c=>c.includes(code)||c.includes(r.id)),cons);
const envois=traf.filter(t=>t.m==='PUT').map(t=>JSON.parse(t.b)),oct=envois.map(e=>Buffer.from(e.split('.')[2],'base64'));
ok('chaque envoi a son propre tirage (IV)',new Set(envois.map(e=>e.split('.')[1])).size===envois.length);
const o=Buffer.concat(oct),f=Array(256).fill(0);o.forEach(x=>f[x]++);const chi=f.reduce((a,n)=>a+(n-o.length/256)**2/(o.length/256),0);ok('octets indiscernables du hasard (khi² '+chi.toFixed(0)+' pour 255 ± 23, '+o.length+' octets)',chi>165&&chi<360);
let comp=zlib.deflateSync(o,{level:9}).length;ok('incompressible : aucune régularité',comp>=o.length);
const rep=(x,y)=>{let n=0;const h=new Set();for(let i=0;i+6<=x.length;i++)h.add(x.toString('hex',i,i+6));for(let i=0;i+6<=y.length;i++)if(h.has(y.toString('hex',i,i+6)))n++;return n};ok('même journal envoyé deux fois : rien de commun',rep(oct[0],oct[oct.length-1])===0);
// Autre programme : bibliothèque de Node (OpenSSL), sans rien reprendre du code de l'appli
const hk=(c,i)=>Buffer.from(X.hkdfSync('sha256',Buffer.from(c),Buffer.from('en-soi/sauvegarde/1'),Buffer.from(i),32));
const ouvre=(e,cle,cop)=>{const [t,iv,c]=e.split('.'),d=Buffer.from(c,'base64'),x=X.createDecipheriv('aes-256-gcm',cle,Buffer.from(iv,'base64'));x.setAAD(Buffer.from(t+'/'+cop));x.setAuthTag(d.subarray(-16));return JSON.parse(zlib.inflateRawSync(Buffer.concat([x.update(d.subarray(0,-16)),x.final()])))};
const rate=f=>{try{f();return false}catch(e){return true}};
ok('OpenSSL rouvre la copie avec le code : vrai AES-256-GCM',JSON.stringify(ouvre(envois[0],hk(code,'cle'),'jour').data)===r.clair&&hk(code,'adresse').toString('hex')===r.id);
ok('l’adresse ne sert à rien pour lire',rate(()=>ouvre(envois[0],Buffer.from(r.id,'hex'),'jour'))&&rate(()=>ouvre(envois[0],hk(r.id,'cle'),'jour')));
const voisin=code.slice(0,-1)+(code.endsWith('A')?'B':'A');ok('code faux d’un seul caractère : autre adresse, illisible',hk(voisin,'adresse').toString('hex')!==r.id&&rate(()=>ouvre(envois[0],hk(voisin,'cle'),'jour')));
let faux=0;const cle=hk(code,'cle');for(let i=0;i<400;i++){const e=envois[0].split('.'),d=Buffer.from(e[2],'base64');d[X.randomInt(d.length)]^=1<<X.randomInt(8);e[2]=d.toString('base64');if(!rate(()=>ouvre(e.join('.'),cle,'jour')))faux++}ok('400 falsifications d’un seul bit : toutes refusées',faux===0,faux);
}finally{const v=await p.evaluate(async()=>{const N=App.nuage;await N.arreter();return !N.etat()&&!Object.values(localStorage).some(x=>/ES1z/.test(x))});ok('casier d’essai supprimé',v);await b.close();s.close()}
console.log(ko?ko+' échec(s)':'contenu : tout est bon')})().catch(e=>{console.log('ARRÊT',e.message);process.exit(1)});
