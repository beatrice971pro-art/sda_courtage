/* ==========================================================
   SDA COURTAGE — Connexion à Supabase (projet « Sites clients »)
   À renseigner une seule fois (voir MODE-OPERATOIRE.pdf, étape 2) :
   Supabase > Project Settings > API > « Project URL » et clé « anon public ».
   La clé « anon » est publique par conception : la sécurité est assurée
   par les règles RLS du fichier supabase/schema.sql.
   Tant que ces valeurs ne sont pas remplies, le site fonctionne seul
   avec le contenu de js/data.js (sans espace équipe).
   ========================================================== */
window.SDA_SUPABASE = {
  url: "https://VOTRE-PROJET.supabase.co",
  anonKey: "VOTRE_CLE_ANON_PUBLIQUE",
  schema: "sda_courtage",      // schéma dédié au site (Settings > Data API > Exposed schemas)
  bucket: "sda-courtage",
  siteUrl: "https://sda-courtage.fr"
};
