// Attaque les règles du VRAI serveur (seulement des casiers d'essai créés ici, supprimés à la fin). Jamais publié.
// Lancer : node tools/nuage/attaque.js
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const U=fs.readFileSync(path.join(__dirname,'../../app/js/nuage.js'),'utf8').match(/URL: '([^']+)'/)[1];
const id=crypto.randomBytes(32).toString('hex'),id2=crypto.randomBytes(32).toString('hex'),bon='ES1z.'+crypto.randomBytes(12).toString('base64')+'.'+crypto.randomBytes(300).toString('base64');
let ko=0;const q=async(m,p,b,h)=>{const r=await fetch(U+p,{method:m,headers:h,body:b===undefined?undefined:typeof b==='string'?b:JSON.stringify(b)});return {s:r.status,t:(await r.text()).slice(0,200)}};
const J=JSON.stringify,dit=(v,n,r)=>{if(!v)ko++;console.log((v?'ok   ':'FAILLE ')+n+(v?'':' → '+r.s+' '+r.t))};
const refuse=async(n,...a)=>{const r=await q(...a);dit(r.s>=400,'refusé  : '+n,r)},accepte=async(n,...a)=>{const r=await q(...a);dit(r.s<300,'accepté : '+n,r)};
(async()=>{const C='/journaux/'+id;
await accepte('déposer une copie','PUT',C+'/jour.json',J(bon));
// Lire
for(const [n,p] of [['racine','/.json'],['racine, noms seulement','/.json?shallow=true'],['liste des casiers','/journaux.json'],['liste, noms seulement','/journaux.json?shallow=true'],['liste triée','/journaux.json?orderBy=%22$key%22&limitToFirst=1'],['recherche par début d’adresse','/journaux.json?orderBy=%22$key%22&startAt=%22'+id.slice(0,8)+'%22'],['export','/.json?format=export'],['règles du serveur','/.settings/rules.json'],['faux jeton','/.json?auth=abc'],['faux jeton propriétaire','/.json?access_token=owner'],['adresse tronquée','/journaux/'+id.slice(0,63)+'.json'],['adresse en majuscules','/journaux/'+id.toUpperCase().replace(/^./,'A')+'.json'],['adresse + saut de ligne','/journaux/'+id+'%0A.json'],['remonter d’un dossier',C+'%2F..json'],['autre branche','/autre.json']])await refuse('lire, '+n,'GET',p);
await refuse('lire, en-tête « owner »','GET','/.json',undefined,{Authorization:'Bearer owner'});
// Écrire
const P=C+'/jour.json';
for(const [n,m,p,b] of [['racine','PUT','/.json',{a:1}],['effacer toute la base','DELETE','/.json'],['effacer tous les casiers','DELETE','/journaux.json'],['casier entier d’un coup','PUT',C+'.json',{jour:bon,pirate:'x'}],['copie inconnue','PUT',C+'/pirate.json','"x"'],['copie « jour » + saut de ligne','PUT',C+'/jour%0A.json',J(bon)],['nombre','PUT',P,'1'],['vrai/faux','PUT',P,'true'],['objet','PUT',P,{a:bon}],['liste','PUT',P,[bon]],['heure du serveur','PUT',P,{'.sv':'timestamp'}],['compteur','PUT',P,{'.sv':{increment:1}}],['sous une copie','PUT',C+'/jour/x.json',J(bon)],['ajout automatique','POST',C+'.json',J(bon)],['ajout sous une copie','POST',P,J(bon)],['lot mêlant bon et mauvais','PATCH','/.json',{['journaux/'+id+'/jour']:bon,'pirate':'x'}],['trop gros','PUT',P,J('ES1z.'+'A'.repeat(16)+'.'+'A'.repeat(2e6))],
 ['texte quelconque','PUT',P,'"bonjour"'],['page web','PUT',P,J('<script>alert(1)</script>')],['chaîne vide','PUT',P,'""'],['emojis (3 à 4 fois plus lourds)','PUT',P,J('😀'.repeat(1000))],['bonne forme + texte ajouté','PUT',P,J(bon+'\n<b>x</b>')],['étiquette de priorité','PUT',P,{'.value':bon,'.priority':'texte libre '.repeat(20)}]])await refuse('écrire, '+n,m,p,b);
const r=await q('GET',P);dit(r.t.startsWith(J(bon).slice(0,150)),'la copie est intacte après toutes les attaques',r);
const v=await q('GET',C+'.json');dit(Object.keys(JSON.parse((await(await fetch(U+C+'.json')).text()))).join()==='jour','rien d’autre n’est entré dans le casier',v);
await accepte('lire un casier inconnu (vide, rien de révélé)','GET','/journaux/'+id2+'.json');
// Tailles et formats réellement utilisés par l'appli
await accepte('la plus grosse copie permise','PUT',C+'/mois.json',J('ES1z.'+'A'.repeat(16)+'.'+'A'.repeat(1998900)));await accepte('copie non compressée','PUT',C+'/semaine.json',J(bon.replace('ES1z','ES1n')));
}  )().catch(e=>{ko++;console.log('ARRÊT',e.message)}).finally(async()=>{for(const c of ['jour','semaine','mois'])await q('DELETE','/journaux/'+id+'/'+c+'.json');const f=await q('GET','/journaux/'+id+'.json');dit(f.t.trim()==='null','casier d’essai supprimé',f);console.log(ko?ko+' point(s) à corriger':'règles : tout est bon')});
