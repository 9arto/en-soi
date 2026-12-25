/* En soi — mise à jour de l'appli.
   Quand une nouvelle version est publiée, le téléphone la télécharge en arrière-plan,
   puis un bandeau « Nouvelle version · Installer » propose de l'installer d'un geste.
   Pas de mise à jour forcée : on ne recharge jamais la page pendant que la personne fait quelque chose. */
window.App = window.App || {};
App.update = {
  reg: null,
  /* À adapter : renvoyer true si une activité est en cours (séance, saisie…) pour rassurer dans le bandeau. */
  busy() { return !!document.querySelector('#journalForm, [data-act="humeur.save"]'); },
  init() {
    if (!('serviceWorker' in navigator)) return;
    const sw = navigator.serviceWorker;
    const hadController = !!sw.controller;
    let reloaded = false;
    // La nouvelle version a pris la main (après « Installer ») : on recharge une fois.
    sw.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      location.reload();
    });
    sw.register('sw.js').then((reg) => {
      this.reg = reg;
      if (reg.waiting && sw.controller) this.show();
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', () => { if (w.state === 'installed' && sw.controller) this.show(); });
      });
      // Vérifie s'il y a du nouveau au retour dans l'appli et toutes les 30 min.
      const check = () => reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      setInterval(check, 30 * 60 * 1000);
    }).catch(() => {});
  },
  show() {
    if (document.getElementById('updateBar')) return;
    const bar = document.createElement('div');
    bar.id = 'updateBar';
    bar.className = 'update-bar';
    bar.setAttribute('role', 'status');
    bar.innerHTML = App.icon('download')
      + '<div class="update-txt"><b>Nouvelle version</b>'
      + (this.busy() ? '<span>' + App.voix.t('Ce que {tu écris|vous écrivez} est gardé.') + '</span>' : '') + '</div>'
      + '<button type="button" class="btn-primary update-btn" data-act="update.apply">Installer</button>'
      + '<button type="button" class="btn-icon" aria-label="Plus tard" data-act="update.later">' + App.icon('x') + '</button>';
    document.body.appendChild(bar);
    document.body.classList.add('has-update'); // marge en bas : le bandeau ne cache pas la fin des pages
    requestAnimationFrame(() => bar.classList.add('show'));
  },
  apply() {
    const btn = document.querySelector('#updateBar .update-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Installation…'; }
    const w = this.reg && this.reg.waiting;
    if (w) w.postMessage('SKIP_WAITING');
    else location.reload();
    setTimeout(() => location.reload(), 4000); // filet de sécurité
  },
  later() {
    const bar = document.getElementById('updateBar');
    if (bar) bar.remove(); // reviendra au prochain retour dans l'appli
    document.body.classList.remove('has-update');
  }
};
App.actions['update.apply'] = () => App.update.apply();
App.actions['update.later'] = () => App.update.later();
