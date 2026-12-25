/* Ce que gestes.js doit toucher dans « En soi ». Nouvelle animation ou nouveau geste = une ligne dans « gestes ». */
function donnees() {
  const days = {}, n = new Date();
  for (let i = 0; i < 120; i++) {
    if (i % 9 === 7) continue;
    const d = new Date(n); d.setDate(d.getDate() - i);
    const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    days[k] = { journal: { victoires: ['Rangé le garage', 'Fini mon livre', ''], gratitude: ['Un café au soleil', 'Appelé mamie', ''], moi: 'En cuisinant', fun: 'Le chat a dormi dans la valise', demain: 'Je vois des amis', savedAt: Date.now() - i * 864e5 },
      humeur: { niveau: 1 + ((i * 7 + 3) % 6) + 3, emotions: ['joie'], aspects: [], sommeil: 1 + i % 5, energie: 1 + (i + 2) % 5, savedAt: Date.now() } };
  }
  return { 'en-soi_data': JSON.stringify({ profile: { name: 'Essai', accord: 'f', adresse: 'vous', ton: 'chaleureux', onboarded: true }, days, lastExport: Date.now(), schemaVersion: 1 }) };
}
const onglet = (k) => '.tabbar [data-arg="' + k + '"]';
const aller = (k) => 'App.ui.closeSheet(); App.go("' + k + '")';
const humeur = 'App.ui.closeSheet(); App.tabs.humeur.editing = true; App.go("humeur"); (() => { const m = App.tabs.humeur.draft(); m.sommeil = 2; m.energie = 2; m.niveau = 5; App.render(); })()';
module.exports = {
  donnees,
  pret: () => window.App && App.go && document.querySelector('.tabbar button'),
  barre: '.tabbar', page: '#main', onglets: '.tabbar [data-act="go"]', ecrans: 'AUDIT_SCREENS',
  ouvertureMs: 2200, maxMs: 700,
  gestes: [
    { nom: 'Pastille, vers la droite', avant: aller('journal'), toucher: onglet('mois'), mobile: '.tabbar .lens', cible: onglet('mois'), cadre: '.tabbar', barre: true, min: 60 },
    { nom: 'Pastille, jusqu\'au bout', avant: aller('journal'), toucher: onglet('moi'), mobile: '.tabbar .lens', cible: onglet('moi'), cadre: '.tabbar', barre: true, min: 60 },
    { nom: 'Pastille, retour', avant: aller('moi'), toucher: onglet('journal'), mobile: '.tabbar .lens', cible: onglet('journal'), cadre: '.tabbar', barre: true, min: 60 },
    { nom: 'Écran suivant', avant: aller('journal'), toucher: onglet('humeur'), mobile: '#main', min: 40, sens: 1, max: 1500 },
    { nom: 'Écran précédent', avant: aller('mois'), toucher: onglet('journal'), mobile: '#main', min: 40, sens: -1, max: 1500 },
    { nom: 'Fenêtre qui s\'ouvre', avant: aller('journal'), toucher: '[data-act="profil.open"]', mobile: '.sheet-panel', axe: 'y', min: 100, bas: true },
    { nom: 'Fenêtre qui se ferme', avant: 'App.go("journal"); App.tabs.profil.open()', toucher: '.sheet-panel [data-act="ui.close"]', mobile: '.sheet-panel', axe: 'y', min: 100 },
    { nom: 'Mois / Année', avant: 'App.ui.closeSheet(); App.tabs.mois.vue = "mois"; App.go("mois")', toucher: '[data-act="mois.vue"][data-arg="annee"]', mobile: '.gliss', cible: '[data-act="mois.vue"][data-arg="annee"]', cadre: '.vue-seg', min: 60, max: 1500 },
    { nom: 'Sommeil', avant: humeur, toucher: '[data-arg="sommeil:5"]', mobile: '.gliss', cible: '[data-arg="sommeil:5"]', min: 60 },
    { nom: 'Énergie', avant: humeur, toucher: '[data-arg="energie:1"]', mobile: '.gliss', cible: '[data-arg="energie:1"]', min: 40 },
    { nom: 'Note de la journée', avant: humeur, toucher: '[data-act="humeur.niveau"][data-arg="9"]' },
    { nom: 'Lettre scellée', avant: 'App.go("moi"); App.mots.lettresSheet(); document.getElementById("lettreTxt").value = "Bonjour"', toucher: '#lettreGo', max: 2600 }
  ],
  /* Animations décoratives qui ont le droit d'être plus longues : elles ne cachent rien d'utile. */
  exceptions: [
    { nom: /^(trace|barre|apparait)$/, max: 1600 }, // courbe et barres du mois, qui se dessinent
    { nom: /^(tombe|paillette|mot)$/, max: 3200 }   // papier dans le pot, fête, affirmation mot à mot
  ],
  /* Faux défauts : « gestes.js --epreuve » doit tous les voir. */
  epreuves: [
    { nom: 'voile opaque sous la barre', controle: 'verre', attendu: 'voile', css: 'body::after{content:"";position:fixed;left:0;right:0;bottom:0;height:110px;z-index:20;background:linear-gradient(transparent,var(--bg) 40%)}' },
    { nom: 'barre opaque', controle: 'verre', attendu: 'verre', css: '.tabbar{background:var(--sheet)!important}' },
    { nom: 'barre sans flou', controle: 'verre', attendu: 'flou', css: '.tabbar{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}' },
    { nom: 'pastille qui saute', controle: 'gestes', attendu: 'glisse', seuls: ['Pastille, vers la droite'], css: '.lens{transition:none!important;animation:none!important}' },
    { nom: 'barre reconstruite', controle: 'gestes', attendu: 'recree', seuls: ['Pastille, vers la droite'], js: '(() => { const g = App.go; App.go = (t) => { document.getElementById("tabbar").innerHTML = ""; g(t); }; })()' },
    { nom: 'rebond qui sort du cadre', controle: 'gestes', attendu: 'cadre', seuls: ['Pastille, jusqu\'au bout'], css: '.lens.pret{transition:transform .5s cubic-bezier(.3,2.2,.5,1)!important}' },
    { nom: 'animation trop longue', controle: 'gestes', attendu: 'long', seuls: ['Fenêtre qui s\'ouvre'], css: '.sheet-backdrop.open .sheet-panel{transition:transform 1.4s!important}' },
    { nom: 'animation lourde (hauteur)', controle: 'gestes', attendu: 'lourd', seuls: ['Note de la journée'], css: '@keyframes lourde{from{margin-top:20px}} .g.on{animation:lourde .3s!important}' },
    { nom: 'contenu resté invisible', controle: 'gestes', attendu: 'invisible', seuls: ['Écran suivant'], css: '#main > :nth-child(2){opacity:0!important;animation:none!important}' },
    { nom: 'vide sous la fenêtre', controle: 'gestes', attendu: 'vide', seuls: ['Fenêtre qui s\'ouvre'], css: '.sheet-panel{box-shadow:none!important} .sheet-backdrop.open .sheet-panel{transition:transform .46s cubic-bezier(.3,1.8,.5,1)!important}' },
    { nom: 'bouge malgré « Réduire les animations »', controle: 'calme', attendu: 'calme', css: '@keyframes encore{from{opacity:.5}} html body .tabbar button.active{animation:encore .4s!important}' },
    { nom: 'ancien écran jamais retiré', controle: 'presse', attendu: 'presse', js: '(() => { const g = App.go; App.go = (t) => { g(t); document.body.appendChild(document.createElement("div")); }; })()' },
    { nom: 'bouton muet sous le doigt', controle: 'appuis', attendu: 'appui', css: '.btn-round:active{transform:none!important}' },
    { nom: 'bas de page caché par la barre', controle: 'appuis', attendu: 'dessous', css: '#main{padding-bottom:0!important}' },
    { nom: 'bouton recouvert', controle: 'appuis', attendu: 'couvert', css: 'body::after{content:"";position:fixed;inset:0;z-index:20}' }
  ]
};
