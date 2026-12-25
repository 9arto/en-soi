/* En soi — sauvegarde chiffrée en ligne (v0.17.0). Facultative, éteinte par défaut. Cachée tant que URL est vide.
   Un code de récupération (120 bits au hasard) donne deux valeurs indépendantes : l'adresse du casier et la clé de chiffrement.
   Le serveur ne reçoit que l'adresse et du texte illisible. Le code ne quitte jamais le téléphone, sauf si la personne le partage.
   Un code = un téléphone à la fois : ce n'est pas une synchronisation. Règles du serveur : serveur/regles.json. Plan : docs/PLAN_SAUVEGARDE.md.

   État, dans une clé à part (jamais exportée ni envoyée) : en-soi_nuage
     { code, on, tel, depuis ms, ok ms (dernière réussite), n (journées), emp (empreinte du dernier envoi), attente, erreur,
       conflit { j, l }, retraits ['AAAA-MM-JJ' | id de lettre ou d'affirmation | 'reprise' = l'historique repris] (à enlever aussi des anciennes copies), sem, mois }
   Contenu d'une copie, avant chiffrement : { v, tel, le ms, n, data } */
window.App = window.App || {};
(() => {
  const KEY = 'en-soi_nuage', ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', LONG = 24, COPIES = ['jour', 'semaine', 'mois'], FORMAT = 1, MAX = 1999000, DELAI = 25000;
  const ISO = /^\d{4}-\d{2}-\d{2}$/, PARTIES = ['days', 'drafts', 'moodDrafts', 'bienfait'];
  const C = () => window.crypto.subtle, txt = (s) => new TextEncoder().encode(s), objet = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const erreur = (nom) => { const e = new Error(nom); e.nom = nom; return e; };
  const hex = (u) => Array.from(u, (b) => b.toString(16).padStart(2, '0')).join('');
  /* Empreinte courte (FNV-1a) : sert seulement à savoir si les données ont changé depuis le dernier envoi. */
  const empreinte = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + '.' + s.length; };
  const flux = async (octets, f) => new Uint8Array(await new Response(new Blob([octets]).stream().pipeThrough(f)).arrayBuffer());

  /* ---------- État ---------- */
  const lire = () => { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return objet(s) && N.lireCode(s.code) ? s : null; } catch (e) { return null; } };
  const ecrire = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } };
  /* Change l'état seulement si la sauvegarde existe encore avec ce code : un envoi qui se termine ne ranime jamais une sauvegarde arrêtée. */
  const maj = (code, patch) => { const s = lire(); if (!s || s.code !== code) return false; return ecrire(Object.assign(s, patch)); };

  /* ---------- Serveur ---------- */
  const requete = async (methode, chemin, corps) => {
    const ac = new AbortController(), minuteur = setTimeout(() => ac.abort(), DELAI);
    let r, t;
    try {
      r = await fetch(N.URL + '/journaux/' + chemin + '.json' + (methode === 'GET' ? '' : '?print=silent'),
        { method: methode, body: corps === undefined ? undefined : JSON.stringify(corps), cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ac.signal });
      t = methode === 'GET' ? await r.text() : '';
    } catch (e) { throw erreur('reseau'); } finally { clearTimeout(minuteur); }
    if (!r.ok) throw erreur(r.status === 401 || r.status === 403 ? 'refus' : r.status === 402 || r.status === 429 || r.status === 503 ? 'plein' : 'serveur');
    if (methode !== 'GET') return null;
    try { return JSON.parse(t); } catch (e) { throw erreur('serveur'); }
  };
  /* Écrit une copie puis la relit : « sauvegardé » veut dire que le serveur rend exactement ce qui a été envoyé. */
  const deposer = async (id, copie, bloc) => {
    if (bloc.length > MAX) throw erreur('gros');
    await requete('PUT', id + '/' + copie, bloc);
    if (await requete('GET', id + '/' + copie) !== bloc) throw erreur('serveur');
  };

  /* ---------- Comparer, nettoyer ---------- */
  /* Ce que la copie en ligne a et que le téléphone n'a pas (ou a en plus ancien), sauf ce que la personne a effacé elle-même. */
  const manques = (loin, ici, retraits) => {
    const j = Object.keys(loin.days || {}).filter((k) => ISO.test(k) && !retraits.includes(k) && ['journal', 'humeur'].some((p) => {
      const a = loin.days[k] && loin.days[k][p], b = ici.days[k] && ici.days[k][p];
      if (a && a.reprise && retraits.includes('reprise')) return false; // historique retiré par la personne
      return a && (!b || App.db.age(a) > App.db.age(b));
    })).length;
    const l = (Array.isArray(loin.lettres) ? loin.lettres : []).filter((x) => objet(x) && !x.sup && !retraits.includes(x.id) && !ici.lettres.some((y) => y.id === x.id)).length;
    return { j, l };
  };
  const nettoyer = (data, retraits) => {
    retraits.forEach((r) => {
      if (r === 'reprise') App.historique.enlever(data);
      else if (ISO.test(r)) PARTIES.forEach((p) => { if (objet(data[p])) delete data[p][r]; });
      else for (const L of [data.lettres, data.perso && data.perso.affirmations]) if (Array.isArray(L)) L.forEach((l) => { if (l && l.id === r) { l.sup = true; l.maj = Date.now(); delete l.txt; } });
    });
    return data;
  };
  const semaine = (d) => { const j = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); j.setDate(j.getDate() - (j.getDay() + 6) % 7); return j.getFullYear() + '-' + (j.getMonth() + 1) + '-' + j.getDate(); }; // le lundi

  /* Une seule opération à la fois (envoi, arrêt, récupération) : jamais deux écritures croisées. */
  let file = Promise.resolve(), minuterie = 0;
  const alaSuite = (f) => { const p = file.then(f); file = p.catch(() => {}); return p; };

  const N = App.nuage = {
    /* Adresse de la base Firebase, sans barre à la fin. À recopier aussi dans connect-src (index.html). Vide = option cachée. */
    URL: 'https://en-soi-default-rtdb.europe-west1.firebasedatabase.app',
    COPIES, KEY, encours: false,
    possible() { return !!(this.URL && App.donnees.possible()); },
    etat: lire,
    actif() { const s = this.possible() && lire(); return !!(s && s.on); },

    /* ---------- Code de récupération ---------- */
    /* 15 octets au hasard = 24 caractères de 5 bits. Ni I, L, O, U : aucune confusion à la lecture. */
    nouveauCode() {
      const o = window.crypto.getRandomValues(new Uint8Array(15));
      let s = '', v = 0, bits = 0;
      o.forEach((b) => { v = (v << 8) | b; bits += 8; while (bits >= 5) { bits -= 5; s += ABC[(v >> bits) & 31]; } v &= (1 << bits) - 1; });
      return s;
    },
    propre(t) { return String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V'); },
    /* Accepte minuscules, espaces, tirets et les confusions courantes. '' si ce n'est pas un code entier. */
    lireCode(t) {
      const s = this.propre(t);
      return s.length === LONG ? s : '';
    },
    groupes: (code) => code.match(/.{4}/g),
    joli(code) { return this.groupes(code).join('-'); },
    async cles(code) {
      const base = await C().importKey('raw', txt(code), 'HKDF', false, ['deriveBits']);
      const tire = (info) => C().deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: txt('en-soi/sauvegarde/1'), info: txt(info) }, base, 256);
      return { id: hex(new Uint8Array(await tire('adresse'))), cle: await C().importKey('raw', await tire('cle'), 'AES-GCM', false, ['encrypt', 'decrypt']) };
    },

    /* ---------- Chiffrement : « ES1z.iv.contenu » (z = compressé, n = non). Le nom de la copie est scellé avec. ---------- */
    async sceller(contenu, cle, copie) {
      let o = txt(JSON.stringify(contenu)), t = 'ES1n';
      if (typeof CompressionStream !== 'undefined') { o = await flux(o, new CompressionStream('deflate-raw')); t = 'ES1z'; }
      const iv = window.crypto.getRandomValues(new Uint8Array(12)), D = App.donnees;
      return t + '.' + D.versTexte(iv) + '.' + D.versTexte(await C().encrypt({ name: 'AES-GCM', iv, additionalData: txt(t + '/' + copie) }, cle, o));
    },
    /* Le contenu, ou null si la copie est absente, abîmée ou d'un autre code. Erreur « ancien » si l'appli ne sait pas encore la lire. */
    async ouvrir(bloc, cle, copie) {
      if (typeof bloc !== 'string') return null;
      const [t, iv, c] = bloc.split('.'), D = App.donnees;
      if (/^ES[2-9]/.test(t) || (t === 'ES1z' && typeof DecompressionStream === 'undefined')) throw erreur('ancien');
      let r;
      try {
        let o = new Uint8Array(await C().decrypt({ name: 'AES-GCM', iv: D.versOctets(iv), additionalData: txt(t + '/' + copie) }, cle, D.versOctets(c)));
        if (t === 'ES1z') o = await flux(o, new DecompressionStream('deflate-raw'));
        r = JSON.parse(new TextDecoder().decode(o));
      } catch (e) { return null; }
      if (r && r.v > FORMAT) throw erreur('ancien');
      return objet(r) && objet(r.data) ? r : null;
    },

    /* ---------- Envoi ---------- */
    donneesJSON() { const d = Object.assign({}, App.db.data); delete d.apiKey; return JSON.stringify(d); },
    change() { const s = lire(); return !!s && empreinte(this.donneesJSON()) !== s.emp; },
    /* Appelé après chaque journée ou lettre gardée : l'envoi part un peu après, sans gêner l'animation. */
    noter() {
      if (!this.actif()) return;
      maj(lire().code, { attente: true });
      clearTimeout(minuterie); minuterie = setTimeout(() => this.envoyer(), 1500);
    },
    /* Une journée (date), une lettre ou une affirmation (id) effacée par la personne : à enlever aussi de toutes les copies en ligne. */
    retirer(quoi) {
      if (!this.actif()) return;
      const s = lire();
      maj(s.code, { retraits: [...new Set([...(s.retraits || []), quoi])] });
      this.noter();
    },
    /* À l'ouverture, au retour dans l'appli et au retour du réseau : envoie s'il reste quelque chose. */
    reprendre() { if (this.actif() && (lire().attente || this.change())) return this.envoyer(); },
    /* force : la personne a choisi de remplacer la copie en ligne malgré les journées manquantes. Renvoie true si tout est à l'abri. */
    envoyer(force) { return alaSuite(() => this._envoyer(force)); },
    async _envoyer(force) {
      if (!this.actif()) return false;
      clearTimeout(minuterie);
      const s = lire(), code = s.code, json = this.donneesJSON(), data = JSON.parse(json), retraits = s.retraits || [], emp = empreinte(json);
      this.encours = true; maj(code, { attente: true }); this.montrer();
      try {
        const { id, cle } = await this.cles(code), t = new Date(), n = Object.keys(data.days).length;
        const env = { v: FORMAT, tel: s.tel, le: t.getTime(), n, data };
        // Garde-fou : ne jamais écraser une copie qui contient des journées absentes d'ici.
        const loin = await this.ouvrir(await requete('GET', id + '/jour'), cle, 'jour');
        if (loin && !force) {
          const m = manques(loin.data, data, retraits);
          if (m.j || m.l) { maj(code, { conflit: m, erreur: '' }); return false; }
        }
        if (!this.actif() || lire().code !== code) return false; // arrêtée entre-temps
        await deposer(id, 'jour', await this.sceller(env, cle, 'jour'));
        // Copies de la semaine et du mois : refaites au changement de période ; sinon on en retire seulement ce qui a été effacé.
        const sem = semaine(t), mois = t.getFullYear() + '-' + (t.getMonth() + 1);
        for (const [copie, neuve] of [['semaine', s.sem !== sem], ['mois', s.mois !== mois]]) {
          if (neuve) { await deposer(id, copie, await this.sceller(env, cle, copie)); continue; }
          if (!retraits.length) continue;
          const vieux = await this.ouvrir(await requete('GET', id + '/' + copie), cle, copie) || env;
          nettoyer(vieux.data, retraits); vieux.n = Object.keys(vieux.data.days || {}).length;
          await deposer(id, copie, await this.sceller(vieux, cle, copie));
        }
        const apres = lire(), encore = empreinte(this.donneesJSON()) !== emp; // écrit pendant l'envoi
        if (!apres || apres.code !== code) return false;
        maj(code, { ok: Date.now(), n, emp, sem, mois, attente: encore, erreur: '', conflit: null, retraits: (apres.retraits || []).filter((r) => !retraits.includes(r)) });
        if (encore) minuterie = setTimeout(() => this.envoyer(), 1500);
        return true;
      } catch (e) { maj(code, { erreur: e.nom || 'serveur' }); return false; } finally { this.encours = false; this.montrer(); }
    },

    /* ---------- Démarrer, arrêter ---------- */
    /* Code tiré mais pas encore confirmé : gardé, pour que la personne retrouve le même si l'iPhone ferme l'appli entre-temps. */
    preparer() { const s = lire(); if (s) return s.code; const code = this.nouveauCode(); return ecrire({ code, on: false }) ? code : ''; },
    demarrer(code) {
      return ecrire({ code, on: true, tel: hex(window.crypto.getRandomValues(new Uint8Array(6))), depuis: Date.now(), ok: 0, n: 0, emp: '', attente: true, erreur: '', conflit: null, retraits: [], sem: '', mois: '' });
    },
    /* Supprime les trois copies, vérifie qu'il ne reste rien, puis oublie le code. Erreur (et rien n'est oublié) si le serveur ne répond pas. */
    arreter() {
      return alaSuite(async () => {
        const s = lire(); if (!s) return;
        clearTimeout(minuterie);
        if (s.on) {
          const { id } = await this.cles(s.code);
          for (const c of COPIES) await requete('DELETE', id + '/' + c);
          if (await requete('GET', id) !== null) throw erreur('serveur');
        }
        localStorage.removeItem(KEY);
      });
    },

    /* ---------- Récupérer ---------- */
    /* Les copies lisibles d'un code : [{ copie, le, n, data }], la plus récente d'abord. Erreurs : reseau, vide, abime, ancien… */
    async chercher(code) {
      const { id, cle } = await this.cles(code), tout = await requete('GET', id);
      if (!objet(tout)) throw erreur('vide');
      const l = []; let vieux = null;
      for (const copie of COPIES) {
        try { const e = await this.ouvrir(tout[copie], cle, copie); if (e) l.push({ copie, le: e.le, n: Object.keys(e.data.days || {}).length, data: e.data }); } catch (x) { vieux = x; }
      }
      if (!l.length) throw vieux || erreur('abime');
      return l.sort((a, b) => b.le - a.le);
    },
    /* Conflit : ajoute ici ce que la copie en ligne a de plus (sans ramener ce qui a été effacé), puis renvoie le tout. Nombre de journées ajoutées, ou -2. */
    async reprendreManques() {
      const s = lire(), n = await alaSuite(async () => {
        const { id, cle } = await this.cles(s.code), loin = await this.ouvrir(await requete('GET', id + '/jour'), cle, 'jour');
        return loin ? App.db.fusion(nettoyer(loin.data, s.retraits || [])) : 0;
      });
      if (n >= 0) this.envoyer();
      return n;
    },
    /* Pour l'alerte de l'onglet Pour moi : '' | 'conflit' | 'retard' (plus de 14 jours sans réussite). */
    alerte(maintenant) {
      if (!this.actif()) return '';
      const s = lire();
      if (s.conflit) return 'conflit';
      return (s.attente || s.erreur) && (maintenant || Date.now()) - (s.ok || s.depuis) > 14 * 864e5 ? 'retard' : '';
    },
    /* Remplacé par nuage-ecrans.js : rafraîchit la carte si elle est à l'écran. */
    montrer() {},
    _manques: manques, _nettoyer: nettoyer
  };
})();
