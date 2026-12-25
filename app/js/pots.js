/* En soi — les deux pots de l'onglet « Pour moi » (v0.12.0) :
   - bonheurs : victoires et gratitudes du journal ;
   - fun      : réponses à « Petit fun fact de cette journée ».
   Rien n'est enregistré en plus : les pots LISENT le journal (les anciennes journées y sont donc déjà).
   Seule trace, hors des données de la personne : le nombre déjà vu ('en-soi_pots'), pour faire tomber les nouveaux papiers une seule fois. */
window.App = window.App || {};
(() => {
  const VUS = 'en-soi_pots', PAGE = 60;
  const fmtDate = (s) => new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  // Place de chaque bille / papier dans le bocal (dessin 100 × 100), du fond vers le haut : [x, y, angle, couleur lv-N]
  const PLACES = [[31, 80, -14, 7], [47, 81, 10, 9], [63, 80, 28, 3], [71, 68, -10, 8], [38, 67, -30, 6], [55, 67, 14, 1], [30, 55, 22, 9], [46, 53, -12, 4], [63, 54, 30, 7], [38, 41, 12, 8], [55, 40, -24, 3], [68, 42, 16, 10]];
  // Le bocal se remplit vite au début, puis lentement : 1, 2, 3, 5, 8, 12… éléments gardés = une bille de plus.
  const PALIERS = [1, 2, 3, 5, 8, 12, 20, 35, 60, 100, 180, 300];

  App.pots = {
    KINDS: {
      bonheurs: { titre: 'Pot à bonheurs', vide: '{Tes|Vos} victoires et {tes|vos} gratitudes viendront remplir ce pot.', un: 'gardé', plus: 'gardés' },
      fun: { titre: 'Pot à fun facts', vide: '{Réponds|Répondez} à « Petit fun fact de cette journée » dans le Journal : il tombera ici.', un: 'gardé', plus: 'gardés' }
    },
    items(kind) {
      if (kind !== 'fun') return App.soin.pot(null);
      const days = App.db.data.days;
      return Object.keys(days).sort().map((k) => ({ iso: k, txt: String((days[k].journal && days[k].journal.fun) || '').trim() })).filter((x) => x.txt);
    },
    remplissage(n) { return PALIERS.filter((p) => n >= p).length; },
    dessin(kind, n, tombe) {
      const N = this.remplissage(n);
      const objet = ([x, y, a, c], i) => '<g class="lv-' + c + (tombe && i === N - 1 ? ' tombe' : '') + '">' + (kind === 'fun'
        ? '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ')"><rect class="pi" x="-8" y="-5.5" width="16" height="11" rx="2.5"/><path class="pi-pli" d="M-8 -3.5 0 1.5 8 -3.5"/></g>'
        : '<circle class="pi" cx="' + x + '" cy="' + y + '" r="7.6"/><circle class="pi-reflet" cx="' + (x - 2.4) + '" cy="' + (y - 2.8) + '" r="2.2"/>') + '</g>';
      return '<svg class="bocal" viewBox="16 8 68 84" aria-hidden="true"><path class="bocal-v" d="M28 24h44v5c8 3 11 9 11 17v33c0 7-4 11-11 11H28c-7 0-11-4-11-11V46c0-8 3-14 11-17z"/>'
        + PLACES.slice(0, N).map(objet).join('') + '<path class="bocal-r" d="M22.5 47v16"/><rect class="bocal-c" x="24" y="12" width="52" height="12" rx="6"/></svg>';
    },
    vus() { let v = null; try { v = JSON.parse(localStorage.getItem(VUS)); } catch (e) {} return v && typeof v === 'object' ? v : {}; },
    noter(kind, n) { const v = this.vus(); v[kind] = n; try { localStorage.setItem(VUS, JSON.stringify(v)); } catch (e) {} },
    /* Les deux bocaux côte à côte. */
    tuiles() {
      return '<div class="bocaux">' + Object.keys(this.KINDS).map((k) => {
        const n = this.items(k).length, K = this.KINDS[k], vu = this.vus()[k];
        const neuf = n > 0 && vu != null && n > vu; // première ouverture de l'onglet : rien ne tombe
        this.noter(k, n);
        return '<button type="button" class="card bocal-t" data-act="pots.ouvrir" data-arg="' + k + '">' + this.dessin(k, n, neuf) + '<b>' + K.titre + '</b><span class="muted">' + (n ? n + ' ' + (n > 1 ? K.plus : K.un) : 'Encore vide') + '</span></button>';
      }).join('') + '</div>';
    },
    dernier: {},
    /* Tire un papier au hasard, jamais deux fois de suite le même. */
    tirer(kind) {
      const P = this.items(kind);
      if (!P.length) return null;
      let i = Math.floor(Math.random() * P.length);
      if (P.length > 1 && P[i].iso + P[i].txt === this.dernier[kind]) i = (i + 1) % P.length;
      this.dernier[kind] = P[i].iso + P[i].txt;
      return P[i];
    },
    papier(b) {
      return '<div class="papier sort" id="papier"><p class="souv-txt">' + App.ui.esc(b.txt) + '</p><button type="button" class="btn-link papier-j" data-act="recul.jour" data-arg="' + b.iso + '">' + App.ui.esc(fmtDate(b.iso)) + '</button></div>';
    },
    ouvrir(kind) {
      const K = this.KINDS[kind], n = this.items(kind).length, b = this.tirer(kind);
      if (!K) return;
      App.ui.openSheet(App.ui.sheetHead(K.titre) + '<div class="bocal-g">' + this.dessin(kind, n) + '</div>'
        + (b ? this.papier(b) + (n > 1 ? '<button type="button" class="btn-primary btn-block mt-14" data-act="pots.autre" data-arg="' + kind + '">Piocher un autre</button>'
          + '<button type="button" class="btn-link btn-block mt-8" data-act="pots.tout" data-arg="' + kind + '">Tout voir</button>' : '')
          : '<p class="muted center">' + App.ui.esc(App.voix.t(K.vide)) + '</p>'), { tall: true });
    },
    autre(kind) { const el = document.getElementById('papier'), b = this.tirer(kind); if (el && b) el.outerHTML = this.papier(b); },
    /* Liste complète, du plus récent au plus ancien, 60 à la fois. */
    tout(kind, combien) {
      const P = this.items(kind).reverse(), max = combien || PAGE;
      App.ui.openSheet(App.ui.sheetHead(this.KINDS[kind].titre, 'pots.ouvrir', kind) + P.slice(0, max).map((b) => '<button type="button" class="ch-r" data-act="recul.jour" data-arg="' + b.iso + '"><span class="ch-d">'
        + App.ui.esc(fmtDate(b.iso)) + '</span><span class="ch-t">' + App.ui.esc(b.txt) + '</span></button>').join('')
        + (P.length > max ? '<button type="button" class="btn-secondary btn-block mt-14" data-act="pots.plus" data-arg="' + kind + ':' + (max + PAGE) + '">Voir les plus anciens</button>' : ''), { tall: true });
    }
  };

  App.actions['pots.ouvrir'] = (k) => App.pots.ouvrir(k);
  App.actions['pots.autre'] = (k) => App.pots.autre(k);
  App.actions['pots.tout'] = (k) => App.pots.tout(k);
  App.actions['pots.plus'] = (arg) => {
    const [k, n] = arg.split(':'), p = document.querySelector('.sheet-panel'), top = p.scrollTop;
    App.pots.tout(k, +n); p.scrollTop = top;
  };
})();
