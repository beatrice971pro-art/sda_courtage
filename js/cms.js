/* ==========================================================
   SDA COURTAGE — Contenu en ligne (Supabase)
   - Charge le contenu publié depuis l'espace équipe (table sda_courtage.contenu)
     et remplace les valeurs par défaut de js/data.js.
   - Enregistre les demandes des visiteurs (table sda_courtage.demandes).
   Hors des domaines de js/config.js (aperçu, fichier local) : mode démonstration avec js/data.js.
   ========================================================== */
(function () {
  const C = window.SDA_CONFIG || {};
  const K = { url: C.supabaseUrl, anonKey: C.supabaseKey, schema: C.schema };
  const hote = location.hostname;
  const surDomaine = (C.domaines || []).some((d) => hote === d || hote.endsWith("." + d));
  const on = !!(K.url && K.anonKey && surDomaine);
  K.bucket = C.bucket;
  SDA.SB = K;
  SDA.cloud = on;
  SDA.KEYS = { config: "CONFIG", horaires: "HORAIRES", fermetures: "FERMETURES", alertes: "ALERTES", offres: "OFFRES", actus: "ACTUS", campagnes: "CAMPAGNES", faq: "FAQ" };
  SDA.DEFAULTS = JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(SDA.KEYS).map(([k, v]) => [k, SDA[v]]))));

  /* Schéma dédié au site dans le projet partagé (à ajouter dans Settings > Data API > Exposed schemas) */
  const SCHEMA = K.schema || "sda_courtage";
  SDA.SCHEMA = SCHEMA;
  /* Clé « anon public » (eyJ…) : apikey + Authorization. Une clé sb_publishable_ : apikey seul. */
  const H = { apikey: K.anonKey, "Accept-Profile": SCHEMA };
  if (/^eyJ/.test(K.anonKey || "")) H.Authorization = "Bearer " + K.anonKey;
  const CACHE = "sda_cms_v1";
  const apply = (rows) => (rows || []).forEach((r) => {
    const v = SDA.KEYS[r.cle];
    if (!v || r.valeur == null) return;
    SDA[v] = r.cle === "config" ? Object.assign({}, SDA.DEFAULTS.config, r.valeur) : r.valeur;
  });
  SDA.applyContent = apply;

  SDA.ready = !on ? Promise.resolve() : (async () => {
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 3500);
      const r = await fetch(`${K.url}/rest/v1/contenu?select=cle,valeur`, { headers: H, signal: ctl.signal });
      clearTimeout(t);
      if (!r.ok) throw new Error(r.status);
      const rows = await r.json();
      apply(rows);
      try { localStorage.setItem(CACHE, JSON.stringify(rows)); } catch (e) {}
    } catch (e) {
      try { apply(JSON.parse(localStorage.getItem(CACHE) || "[]")); } catch (_) {}
    }
  })();

  /* Lance fn une fois la page chargée ET le contenu prêt (ordre d'appel conservé) */
  SDA.onReady = (fn) => {
    const go = () => SDA.ready.then(() => { try { fn(); } catch (e) { console.error(e); } });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  };

  const json = { ...H, "Content-Type": "application/json", "Content-Profile": SCHEMA };
  SDA.db = {
    /* Enregistre une demande (rendez-vous, devis, souscription, contact) */
    save: async (row) => {
      if (!on) return false;
      try {
        const r = await fetch(`${K.url}/rest/v1/demandes`, { method: "POST", headers: { ...json, Prefer: "return=minimal" }, body: JSON.stringify(row) });
        return r.ok;
      } catch (e) { return false; }
    },
    /* Créneaux de rendez-vous déjà réservés pour une date (AAAA-MM-JJ) */
    creneauxPris: async (date) => {
      if (!on) return [];
      try {
        const r = await fetch(`${K.url}/rest/v1/rpc/creneaux_pris`, { method: "POST", headers: json, body: JSON.stringify({ d: date }) });
        if (!r.ok) return [];
        return (await r.json()).map((x) => (typeof x === "string" ? x : x.creneaux_pris || x.heure_rdv));
      } catch (e) { return []; }
    }
  };

  /* Offre en promotion active aujourd'hui ? */
  SDA.promoActive = (o) => {
    const p = o && o.promo; if (!p || !p.titre) return null;
    const today = new Date().toISOString().slice(0, 10);
    return (!p.debut || p.debut <= today) && (!p.fin || p.fin >= today) ? p : null;
  };
})();
