/* Reprise des humeurs lues sur la vidéo du calendrier de Santé : passe par le même convertisseur, n'écrit rien dans l'appli. */
const fs = require('fs'), path = require('path');
const { Reprise } = { Reprise: require('./convertir.js') };
const ici = path.join(__dirname, '../../prive/'), lu = JSON.parse(fs.readFileSync(ici + 'humeurs_sante.json', 'utf8'));
const moments = Object.entries(lu.valeurs).map(([jour, v]) => ({ jour, genre: 'jour', v, t: new Date(jour + 'T21:00:00').getTime(), emotions: [], aspects: [] }));
const { nouvelles } = Reprise.preparer({ moments, ignores: 0 }, {}, 'Santé');
const K = Object.keys(nouvelles), n = {}, parMois = {};
K.forEach((k) => { const x = nouvelles[k].niveau; n[x] = (n[x] || 0) + 1; (parMois[k.slice(0, 7)] = parMois[k.slice(0, 7)] || []).push(x); });
if (K.length !== moments.length || K.some((k) => !(Number.isInteger(nouvelles[k].niveau) && nouvelles[k].niveau >= 1 && nouvelles[k].niveau <= 10))) throw new Error('note hors échelle');
console.log(K.length, 'journées, du', K[0], 'au', K[K.length - 1], '\nnotes', n);
console.log(Object.entries(parMois).map(([m, L]) => m + ' : ' + L.length + ' j, moy ' + (L.reduce((a, b) => a + b) / L.length).toFixed(1)).join('\n'));
const fichier = { format: 'en-soi-historique', version: 1, source: 'Santé', jours: Object.fromEntries(K.sort().map((k) => [k, nouvelles[k].niveau])) };
fs.writeFileSync(ici + 'en-soi-historique.json', JSON.stringify(fichier, null, 1)); // à ouvrir dans l'appli, voir app/js/historique.js
