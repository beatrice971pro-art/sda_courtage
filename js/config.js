/* ==========================================================
   SDA COURTAGE — Connexion à Supabase
   Projet « sites-clients » (le même que Restaurant L'Express et Women Business),
   espace « sda_courtage » créé par supabase.sql (conservé hors du dépôt).
   La clé « anon public » est faite pour être publique : la sécurité vient
   des règles de supabase.sql.
   NE JAMAIS mettre ici la clé « service_role » ni la clé « Secret ».
   ========================================================== */
window.SDA_CONFIG = {
  supabaseUrl: "https://oyrheihunysjkfgtisle.supabase.co",
  supabaseKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im95cmhlaWh1bnlzamtmZ3Rpc2xlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwMjgyMDYsImV4cCI6MjExMjYwNDIwNn0.Ep2RmxtHUTrb2zoauZB_YF_QFx5ARuJZycIbFJLWm3Q",
  schema: "sda_courtage",   // l'espace de SDA Courtage dans le projet (ne pas changer)
  bucket: "sda-courtage",   // les images téléversées depuis l'espace équipe
  /* Adresses où le site utilise la vraie base. Ailleurs (aperçu, fichier ouvert
     sur l'ordinateur), il reste en mode démonstration avec le contenu de js/data.js. */
  domaines: ["sda-courtage.fr", "beatrice971pro-art.github.io"]
};
