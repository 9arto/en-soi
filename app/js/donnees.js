/* En soi — vie privée (v0.15.0) : sauvegarde protégée par mot de passe, effacement d'un jour ou de tout.
   Chiffrement fait par le téléphone (WebCrypto) : clé tirée du mot de passe (PBKDF2-SHA256), contenu en AES-256-GCM.
   Le mot de passe n'est jamais enregistré : oublié = fichier perdu. */
window.App = window.App || {};
(() => {
  const FORMAT = 'en-soi-chiffre', TOURS = 600000, C = () => window.crypto;
  const versTexte = (buf) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
  const versOctets = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  const cle = async (mdp, sel, tours) => {
    const base = await C().subtle.importKey('raw', new TextEncoder().encode(String(mdp).normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
    return C().subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: tours }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  };
  App.donnees = {
    MIN: 8, versTexte, versOctets,
    possible() { return !!(C() && C().subtle); },
    estChiffre(raw) { return !!raw && raw.format === FORMAT; },
    async chiffrer(json, mdp) {
      const sel = C().getRandomValues(new Uint8Array(16)), iv = C().getRandomValues(new Uint8Array(12));
      const contenu = await C().subtle.encrypt({ name: 'AES-GCM', iv }, await cle(mdp, sel, TOURS), new TextEncoder().encode(json));
      return JSON.stringify({ format: FORMAT, version: 1, tours: TOURS, sel: versTexte(sel), iv: versTexte(iv), contenu: versTexte(contenu) });
    },
    /* Les données, ou null si le mot de passe est faux ou le fichier abîmé. */
    async dechiffrer(raw, mdp) {
      try {
        if (!(raw.tours >= 1000 && raw.tours <= 5000000)) return null;
        const clair = await C().subtle.decrypt({ name: 'AES-GCM', iv: versOctets(raw.iv) }, await cle(mdp, versOctets(raw.sel), raw.tours), versOctets(raw.contenu));
        return JSON.parse(new TextDecoder().decode(clair));
      } catch (e) { return null; }
    },
    /* Lien discret en bas d'une journée enregistrée. */
    lien(day) {
      return App.db.day(day) ? '<button type="button" class="btn-link btn-block effacer" data-act="donnees.jour" data-arg="' + App.ui.esc(day) + '">' + App.icon('trash') + 'Effacer cette journée</button>' : '';
    }
  };

  App.actions['donnees.jour'] = (iso) => {
    const d = App.db.day(iso), t = (s) => App.voix.t(s);
    if (!d) return;
    const quoi = [d.journal && 'le journal', d.humeur && 'l\'humeur'].filter(Boolean).join(' et ');
    const date = new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    App.ui.openSheet(App.ui.sheetHead('Effacer cette journée ?') + '<p>' + App.ui.esc(date.replace(/^./, (c) => c.toUpperCase())) + (quoi ? ' : ' + quoi : '') + '.</p>'
      + '<p class="muted">' + App.ui.esc(t('C\'est définitif sur ce téléphone. Les sauvegardes déjà exportées ne changent pas : en restaurer une ferait revenir cette journée.')) + (App.nuage && App.nuage.actif() ? ' Elle sera aussi retirée des copies en ligne.' : '') + '</p>'
      + '<button type="button" class="btn-secondary btn-danger btn-block mt-14" data-act="donnees.jourOui" data-arg="' + App.ui.esc(iso) + '">' + App.icon('trash') + 'Effacer</button>'
      + '<button type="button" class="btn-link btn-block mt-8" data-act="ui.close">Garder</button>');
  };
  App.actions['donnees.jourOui'] = (iso) => {
    if (!App.db.effacerJour(iso)) { App.ui.toast('Rien n\'a été effacé : la mémoire est pleine.', 6000); return; }
    App.tabs.journal.editing = false; App.tabs.humeur.editing = false;
    App.ui.closeSheet(); App._entree = true; App.render(); window.scrollTo(0, 0);
    App.ui.toast('Journée effacée.');
  };
  App.actions['donnees.toutOui'] = async () => {
    const el = document.getElementById('effTxt');
    if (!el || el.value.trim().toLowerCase() !== 'effacer') return;
    const enLigne = document.getElementById('effNuage');
    if (enLigne && enLigne.checked) { // d'abord la copie en ligne : si elle échoue, rien n'est effacé
      const b = document.getElementById('effGo'); b.disabled = true;
      try { await App.nuage.arreter(); } catch (e) { b.disabled = false; App.ui.toast(App.voix.t('Copie en ligne non supprimée, donc rien n\'a été effacé. {Réessaie|Réessayez} avec du réseau, ou {décoche|décochez} la case.'), 7000); return; }
    }
    App.db.toutEffacer();
    location.reload(); // repart comme à la première ouverture
  };
  if (typeof document !== 'undefined') document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'effTxt') document.getElementById('effGo').disabled = e.target.value.trim().toLowerCase() !== 'effacer';
  });
})();
