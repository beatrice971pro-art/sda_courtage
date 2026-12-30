# sda_courtage
Site de SDA COURTAGE

## Pages des assurances
Chaque assurance a sa page (`assurance-auto.html`, `mutuelle-sante.html`…), fabriquée à partir de `offre.html` et de `js/data.js`.
Après une modification de `js/data.js`, `js/app.js`, `js/offre.js` ou `offre.html`, relancer : `node outils/generer-offres.mjs`.
Nouvelle assurance dans `js/data.js` : ajouter son adresse dans `SDA.PAGES`, son titre et sa description dans `outils/generer-offres.mjs`, et sa ligne dans `sitemap.xml`.
