/* ============================================================================
   En soi — APPARENCE : Auto (suit le téléphone) · Sombre · Clair
   Chargé dans <head> juste après style.css (pas de flash au démarrage).
   Les couleurs restent dans style.css (@media prefers-color-scheme) : ici on
   active ou désactive ces blocs selon le choix, sans dupliquer de CSS.
   ============================================================================ */
window.App = window.App || {};
(() => {
  const KEY = 'en-soi_theme';
  let blocks = null; // [{ rule, light, orig }]
  const find = () => {
    if (blocks) return blocks;
    blocks = [];
    for (const sh of Array.from(document.styleSheets)) {
      let rules; try { rules = sh.cssRules; } catch (e) { continue; }
      for (const r of Array.from(rules || [])) {
        const t = r.media && r.media.mediaText;
        if (t && /prefers-color-scheme/.test(t)) blocks.push({ rule: r, light: /light/.test(t), orig: t });
      }
    }
    return blocks;
  };
  App.theme = {
    LABELS: { auto: 'Auto', dark: 'Sombre', light: 'Clair' },
    get() { let v = null; try { v = localStorage.getItem(KEY); } catch (e) {} return v === 'dark' || v === 'light' ? v : 'auto'; },
    set(mode) {
      try { if (mode === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, mode); } catch (e) {}
      this.apply();
    },
    apply() {
      const mode = this.get();
      find().forEach((b) => { b.rule.media.mediaText = mode === 'auto' ? b.orig : ((mode === 'light') === b.light ? 'all' : 'not all'); });
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
        if (!m.dataset.media) m.dataset.media = m.getAttribute('media') || '';
        const light = /light/.test(m.dataset.media);
        m.setAttribute('media', mode === 'auto' ? m.dataset.media : ((mode === 'light') === light ? 'all' : 'not all'));
      });
      const cs = document.querySelector('meta[name="color-scheme"]');
      if (cs) cs.setAttribute('content', mode === 'auto' ? 'dark light' : mode);
      document.documentElement.dataset.theme = mode;
    }
  };
  App.theme.apply();
  /* Ambiance de couleur (rose / pêche / lavande), lue dans le profil enregistré. */
  App.ambiance = {
    LABELS: { rose: 'Rose', peche: 'Pêche', lavande: 'Lavande' },
    apply(v) {
      if (!v) { try { v = (JSON.parse(localStorage.getItem('en-soi_data') || '{}').profile || {}).ambiance; } catch (e) {} }
      document.documentElement.dataset.ambiance = ['peche', 'lavande'].includes(v) ? v : 'rose';
    }
  };
  App.ambiance.apply();
  /* Taille du texte (Normal / Grand / Très grand), lue dans le profil enregistré. */
  App.texte = {
    LABELS: { normal: 'Normal', grand: 'Grand', tresgrand: 'Très grand' },
    apply(v) {
      if (!v) { try { v = (JSON.parse(localStorage.getItem('en-soi_data') || '{}').profile || {}).texte; } catch (e) {} }
      document.documentElement.dataset.texte = ['grand', 'tresgrand'].includes(v) ? v : 'normal';
    }
  };
  App.texte.apply();
})();
