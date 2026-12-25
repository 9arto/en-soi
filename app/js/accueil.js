/* En soi — phrase d'accueil selon la date, l'heure et la météo.
   Priorité : jour particulier > météo marquante > heure tardive > jour de la semaine > phrase du ton choisi.
   Textes avec {tu|vous} et [f|m|n] (voir js/voix.js). */
window.App = window.App || {};
(() => {
  // Jours particuliers (mois-jour).
  const FETES = {
    '01-01': 'Bonne année ! Une page blanche rien que pour {toi|vous}.',
    '02-14': 'Un jour pour l\'amour, à commencer par celui qu\'on se porte.',
    '03-20': 'Le printemps arrive : tout recommence doucement.',
    '05-01': 'Un brin de muguet et une pensée douce pour {toi|vous}.',
    '06-21': 'Le jour le plus long de l\'année : {profite|profitez} de la lumière.',
    '07-14': 'Jour de fête : que la soirée soit légère.',
    '09-22': 'L\'automne s\'installe, le moment de se recentrer.',
    '10-31': 'Soirée d\'Halloween : un peu de magie dans la journée ?',
    '12-21': 'L\'hiver commence : place aux soirées cocooning.',
    '12-24': 'Veille de Noël : que la soirée soit douce et chaleureuse.',
    '12-25': 'Joyeux Noël ! Un jour pour les gens qu\'on aime.',
    '12-31': 'Dernier soir de l\'année : {tu peux|vous pouvez} être [fière|fier|fier·e] du chemin.'
  };

  // Jour de la semaine (0 = dimanche), selon le moment de la journée.
  const SEMAINE = {
    1: { matin: 'Un lundi tout neuf commence.', soir: 'Le premier jour de la semaine est derrière {toi|vous}.' },
    3: { matin: 'Déjà le milieu de la semaine.', soir: 'Mi-semaine : {tu as|vous avez} fait la moitié du chemin.' },
    5: { matin: 'Vendredi ! Le week-end est tout proche.', soir: 'Vendredi soir : la semaine est bouclée, {souffle|soufflez}.' },
    6: { matin: 'Samedi matin, le temps est à {toi|vous}.', soir: 'Samedi soir, le moment de savourer.' },
    0: { matin: 'Un dimanche pour {te|vous} ressourcer.', soir: 'Dimanche soir : on prépare une semaine en douceur.' }
  };

  // Météo (codes WMO d'Open-Meteo) → famille → phrases.
  const famille = (code) => code === 0 || code === 1 ? 'soleil' : code <= 3 ? 'nuages' : code <= 48 ? 'brume'
    : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'neige' : code >= 95 ? 'orage' : 'pluie';
  const METEO = {
    soleil: { jour: 'Le soleil brille : une belle lumière pour {toi|vous}.', nuit: 'Ciel dégagé ce soir, les étoiles sont de sortie.' },
    nuages: { jour: 'Ciel voilé aujourd\'hui, mais la douceur est ici.', nuit: 'Une soirée sous les nuages, bien au chaud.' },
    brume: { jour: 'Un peu de brume : un temps pour aller doucement.', nuit: 'La brume est tombée, place au calme.' },
    pluie: { jour: 'Il pleut : un temps parfait pour un moment à {toi|vous}.', nuit: 'La pluie tombe dehors, {tu es|vous êtes} à l\'abri.' },
    neige: { jour: 'Il neige ! Le monde se fait plus doux.', nuit: 'Une soirée de neige, cocon assuré.' },
    orage: { jour: 'L\'orage gronde dehors, le calme est ici.', nuit: 'L\'orage passe, {tu es|vous êtes} à l\'abri.' }
  };

  const pad = (n) => String(n).padStart(2, '0');

  App.accueil = {
    FETES, SEMAINE, METEO, famille,
    /* Anniversaire aujourd'hui ? Né·e un 29 février : le 28 les années sans 29. */
    estAnniv(p, d) {
      const md = pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      return !!(p && p.anniv) && (p.anniv === md || (p.anniv === '02-29' && md === '02-28' && new Date(d.getFullYear(), 1, 29).getMonth() !== 1));
    },
    /* Liste des phrases possibles, la plus prioritaire en premier. */
    candidates(now, meteo, p) {
      const h = now.getHours(), iso = App.ui.jourDe(now), j = new Date(iso + 'T12:00:00'), md = iso.slice(5); // jour « En soi » : jusqu'à 4 h
      const out = [];
      if (p && p.anniv && App.accueil.estAnniv(p, j)) out.push('Joyeux anniversaire' + (p.name ? ' ' + p.name : '') + ' ! Que cette journée {te|vous} ressemble.');
      if (FETES[md]) out.push(FETES[md]);
      if (meteo && typeof meteo.code === 'number') {
        const f = famille(meteo.code), t = meteo.temp;
        if (typeof t === 'number' && t <= 2) out.push('Il fait ' + Math.round(t) + ' °C dehors : un moment au chaud s\'impose.');
        else if (typeof t === 'number' && t >= 29) out.push(Math.round(t) + ' °C aujourd\'hui : {pense|pensez} à {t\'hydrater|vous hydrater}.');
        else if (f !== 'nuages' || out.length === 0) out.push(METEO[f][meteo.jour === false || h >= 20 || h < 6 ? 'nuit' : 'jour']);
      }
      if (h >= 23 || h < 5) out.push('Il se fait tard : quelques mots, puis au lit.');
      const s = SEMAINE[j.getDay()];
      if (s) out.push(s[h >= App.ui.FIN_JOUR && h < 14 ? 'matin' : 'soir']);
      return out;
    },
    /* Phrase affichée sous la salutation. Jour particulier : toujours. Sinon on alterne avec la phrase du ton. */
    lead(now, meteo, p) {
      now = now || new Date(); p = p || App.voix.profile();
      const iso = App.ui.jourDe(now);
      const c = this.candidates(now, meteo, p);
      const special = this.estAnniv(p, new Date(iso + 'T12:00:00')) || FETES[iso.slice(5)];
      if (special) return App.voix.t(c[0], p);
      // Un jour sur trois, la phrase du ton choisi ; sinon la phrase de contexte.
      if (!c.length || App.voix.dayNum(iso) % 3 === 0) return App.voix.phrase('lead', iso, p);
      return App.voix.t(c[0], p);
    }
  };

  /* Météo : seulement si une ville est choisie dans le Profil. Service gratuit Open-Meteo (sans compte ni clé).
     Seules les coordonnées de la ville sont envoyées ; rien du journal ne quitte le téléphone. Gardée 1 h. */
  const MKEY = 'en-soi_meteo';
  App.meteo = {
    cached() { try { const m = JSON.parse(localStorage.getItem(MKEY) || 'null'); return m && Date.now() - m.at < 3 * 3600 * 1000 ? m : null; } catch (e) { return null; } },
    refresh(onChange) {
      const v = App.voix.profile().ville;
      if (!v || typeof v.lat !== 'number' || typeof fetch === 'undefined') return;
      const m = this.cached();
      if (m && Date.now() - m.at < 3600 * 1000 && m.lat === v.lat && m.lon === v.lon) return;
      fetch('https://api.open-meteo.com/v1/forecast?latitude=' + v.lat + '&longitude=' + v.lon + '&current=temperature_2m,weather_code,is_day&timezone=auto')
        .then((r) => r.json()).then((j) => {
          if (!j || !j.current) return;
          const n = { at: Date.now(), lat: v.lat, lon: v.lon, code: j.current.weather_code, temp: j.current.temperature_2m, jour: j.current.is_day === 1 };
          try { localStorage.setItem(MKEY, JSON.stringify(n)); } catch (e) {}
          if (onChange) onChange(n);
        }).catch(() => {});
    },
    /* Cherche une ville (nom → coordonnées). Renvoie une promesse. */
    chercher(nom) {
      return fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=fr&name=' + encodeURIComponent(nom))
        .then((r) => r.json()).then((j) => {
          const g = j && j.results && j.results[0];
          return g ? { name: g.name, lat: Math.round(g.latitude * 100) / 100, lon: Math.round(g.longitude * 100) / 100 } : null;
        });
    },
    oublier() { try { localStorage.removeItem(MKEY); } catch (e) {} }
  };
})();
