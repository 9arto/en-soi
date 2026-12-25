/* En soi — accueil guidé à la première ouverture : prénom, accords, tu/vous et ton.
   Affiché seulement si le profil n'a ni prénom ni accueil terminé. Ne touche qu'au profil, jamais aux journées. */
window.App = window.App || {};
(() => {
  const N = 4; // étapes 0 à 4
  App.bienvenue = {
    actif: false, etape: 0,
    /* Décidé une seule fois au démarrage (le prénom tapé à l'étape 1 ne doit pas interrompre l'accueil). */
    init() { const p = App.db.data.profile; this.actif = !p.onboarded && !p.name; this.etape = 0; },
    render() {
      const esc = App.ui.esc, p = App.db.data.profile, V = App.voix, t = (s) => V.t(s, p), e = this.etape;
      const seg = (label, key, opts) => '<div class="segmented" role="group" aria-label="' + label + '">' + Object.keys(opts).map((k) => '<button type="button" class="'
        + (p[key] === k ? 'active' : '') + '" aria-pressed="' + (p[key] === k) + '" data-act="bienvenue.set" data-arg="' + key + ':' + k + '">' + opts[k] + '</button>').join('') + '</div>';
      const dots = '<div class="onb-dots" aria-label="Étape ' + (e + 1) + ' sur ' + (N + 1) + '">' + Array.from({ length: N + 1 }, (_, i) => '<span class="' + (i === e ? 'on' : '') + '"></span>').join('') + '</div>';
      const suite = (txt) => '<button type="button" class="btn-primary btn-block" data-act="bienvenue.suite">' + txt + App.icon('arrow-right') + '</button>';
      const retour = e > 0 ? '<button type="button" class="btn-round" aria-label="Étape précédente" data-act="bienvenue.retour">' + App.icon('chevron-left') + '</button>' : '<span></span>';
      let h = '<div class="onb"><div class="onb-top">' + retour + dots + '<span class="onb-pad"></span></div><div class="onb-body">';
      if (e === 0) h += '<img class="onb-logo" src="icons/icon.svg" alt=""><h1 class="hello onb-t">En soi</h1>'
        + '<p class="lead onb-l">Un journal de gratitude et d\'humeur, pour prendre soin de soi un soir après l\'autre.</p>'
        + '<p class="muted onb-l">Tout ce que vous écrivez reste sur ce téléphone' + (App.nuage && App.nuage.possible() ? ', sauf si vous choisissez de le sauvegarder en ligne, chiffré' : '') + '.</p></div>' + suite('Commencer')
        + (App.nuage && App.nuage.possible() ? '<button type="button" class="btn-link btn-block mt-8" data-act="nuage.dejaUne">J\'ai déjà une sauvegarde</button>' : '<label class="btn-link btn-block mt-8">J\'ai déjà une sauvegarde<input type="file" id="pImport" class="file-in" accept=".json,application/json"></label>');
      else if (e === 1) h += '<h1 class="hello onb-t">Comment vous appelez-vous ?</h1><p class="lead onb-l">Votre prénom apparaîtra dans l\'accueil.</p>'
        + '<input type="text" id="onbName" class="onb-input" maxlength="40" autocomplete="given-name" enterkeyhint="next" aria-label="Prénom" placeholder="Votre prénom" value="' + esc(p.name) + '"></div>'
        + suite('Continuer');
      else if (e === 2) h += '<h1 class="hello onb-t">' + esc(p.name ? p.name + ', comment' : 'Comment') + ' accorder les textes ?</h1>'
        + '<p class="lead onb-l">Les questions et les phrases s\'accordent pour vous.</p>' + seg('Accords', 'accord', V.ACCORDS)
        + '<div class="card onb-ex"><div class="kicker">Exemple</div><p class="aff-txt">« ' + esc(t('Je suis [fière|fier|fier·e] de ce que j\'ai fait aujourd\'hui.')) + ' »</p></div></div>'
        + suite('Continuer');
      else if (e === 3) h += '<h1 class="hello onb-t">Tu ou vous ?</h1><p class="lead onb-l">' + esc(t('{Choisis|Choisissez} comment l\'appli {te|vous} parle, et sur quel ton.')) + '</p>'
        + seg('Tutoiement ou vouvoiement', 'adresse', { vous: 'Vous', tu: 'Tu' }) + '<div class="mt-14"></div>' + seg('Ton', 'ton', V.TONS)
        + '<div class="card onb-ex"><div class="kicker">Exemple</div><p class="aff-txt">' + esc(V.phrase('lead', App.ui.today(), p)) + '</p></div></div>'
        + suite('Continuer');
      else h += '<img class="onb-logo" src="icons/icon.svg" alt=""><h1 class="hello onb-t">' + esc(t('C\'est prêt' + (p.name ? ', ' + p.name : '') + '.')) + '</h1>'
        + '<ul class="onb-list">'
        + '<li>' + App.icon('feather') + '<span><b>Journal</b> : 5 questions le soir, puis le mémo de la journée.</span></li>'
        + '<li>' + App.icon('sun') + '<span><b>Humeur</b> : ' + esc(t('{tes|vos} émotions et la couleur de {ta|votre} journée.')) + '</span></li>'
        + '<li>' + App.icon('calendar') + '<span><b>Mois</b> : ' + esc(t('{ton|votre} mois en couleurs et ce qui {te|vous} fait du bien.')) + '</span></li>'
        + '<li>' + App.icon('heart') + '<span><b>Pour moi</b> : ' + esc(t('{tes|vos} lettres, {tes|vos} pots et une minute pour respirer.')) + '</span></li></ul>'
        + '<p class="muted onb-l">Tout reste modifiable dans les Réglages, en haut à droite.</p></div>'
        + '<button type="button" class="btn-primary btn-block" data-act="bienvenue.fin">' + App.icon('feather') + 'Écrire ma première journée</button>';
      return h + '</div>';
    },
    lireNom() { const el = document.getElementById('onbName'); if (el) { App.db.data.profile.name = el.value.trim().slice(0, 40); App.db.save(); } }
  };

  const go = (n) => { const b = App.bienvenue; b.lireNom(); b.etape = Math.max(0, Math.min(N, n)); App._entree = 'cascade'; App.render(); window.scrollTo(0, 0); };
  App.actions['bienvenue.suite'] = () => go(App.bienvenue.etape + 1);
  App.actions['bienvenue.retour'] = () => go(App.bienvenue.etape - 1);
  App.actions['bienvenue.set'] = (arg) => { const [k, v] = arg.split(':'); App.db.data.profile[k] = v; App.db.save(); App.render(); };
  App.actions['bienvenue.fin'] = () => {
    const b = App.bienvenue; App.db.data.profile.onboarded = true; App.db.save();
    b.actif = false; App.current = 'journal'; App._entree = 'cascade'; App.render(); window.scrollTo(0, 0);
  };
  if (typeof document !== 'undefined') document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target && e.target.id === 'onbName') { e.preventDefault(); App.actions['bienvenue.suite'](); }
  });
})();
