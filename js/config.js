/* ==========================================================
   SDA COURTAGE — Connexion à Supabase (projet « Sites clients »)
   À renseigner une seule fois (voir MODE-OPERATOIRE.pdf, étape 3) :
   - url : bouton « Connect » ou Settings > Data API (https://<Project ID>.supabase.co)
   - anonKey : Settings > API Keys > « Publishable key » (sb_publishable_…)
     (l'ancienne clé « anon » eyJ… marche aussi, mais elle disparaît début 2027).
   Cette clé est publique par conception : la sécurité est assurée
   par les règles RLS du fichier supabase/schema.sql.
   Tant que ces valeurs ne sont pas remplies, le site fonctionne seul
   avec le contenu de js/data.js (sans espace équipe).
   ========================================================== */
window.SDA_SUPABASE = {
  url: "https://VOTRE-PROJET.supabase.co",
  anonKey: "VOTRE_CLE_PUBLISHABLE",   // sb_publishable_…
  schema: "sda_courtage",      // schéma dédié au site (Settings > Data API > Exposed schemas)
  bucket: "sda-courtage",
  siteUrl: "https://sda-courtage.fr"
};
