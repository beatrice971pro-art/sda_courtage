# Site internet SDA Courtage — https://sda-courtage.fr

Le site fonctionne comme ceux de Restaurant L'Express et de Women Business :

| | Où | Coût |
|---|---|---|
| **Les pages du site** | GitHub Pages (dépôt `sda_courtage`, branche `main`) | gratuit |
| **Les comptes et les données** (contenus, rendez-vous, demandes) | Supabase, projet **`sites-clients`** (le même que L'Express et Women Business), dans un espace à part nommé **`sda_courtage`** | gratuit |
| **Le nom de domaine** | OVH, `sda-courtage.fr` | déjà payé |

**Mise en ligne pas à pas et utilisation au quotidien : `MODE-OPERATOIRE.pdf`.** En résumé :
1. Supabase → **SQL Editor** → coller tout `supabase.sql` → **Run** (rien à modifier : votre accès super admin est repris de L'Express).
2. **Project Settings → Data API → Exposed schemas** : ajouter `sda_courtage` (garder `lexpress`, `womenbusiness`, `public`, `graphql_public`).
3. **Authentication → URL Configuration → Redirect URLs** : `https://sda-courtage.fr/**` et `https://www.sda-courtage.fr/**`.
4. **Authentication → Users → Add user** (Auto Confirm User) : Sabrina et Léolise.
5. GitHub, dépôt `sda_courtage` : secrets `SUPABASE_ACCESS_TOKEN` et `SUPABASE_PROJECT_ID`, puis *Actions → Fonctions Supabase → Run workflow* (installe `sda-courtage-comptes` : création de comptes et mots de passe depuis l'espace équipe).
6. GitHub : dépôt public, **Settings → Pages** → branche `main`, dossier `/ (root)` ; domaine `sda-courtage.fr` ; DNS chez OVH.

`js/config.js` est déjà rempli (même projet et même clé *anon public* que les autres sites). En dehors de `sda-courtage.fr`
et `beatrice971pro-art.github.io`, le site tourne en mode démonstration avec `js/data.js`.

## Espace équipe (`admin.html`)
| Rôle | Qui | Droits |
|---|---|---|
| Super admin | propriétaire technique | tout, y compris la structure (JSON brut, sauvegardes, comptes admin) |
| Admin | Sabrina Derly — sdacourtage@gmail.com | tout sauf la structure : offres, coordonnées, horaires, FAQ, comptes gestionnaires + tout le reste |
| Gestionnaire | Léolise Calif — gestion.sdacourtage@gmail.com | rendez-vous, demandes, fiche découverte, jeu concours, actualités, bandeaux, affiches, fermetures |

La **fiche « Découverte des besoins »** se remplit pendant le rendez-vous puis s'imprime / s'enregistre en PDF
pour l'outil de gestion de l'agence : elle n'est pas archivée sur le site.

## Fichiers ajoutés
- `js/config.js` : connexion à Supabase (déjà remplie) et domaines où la vraie base est utilisée.
- `js/cms.js` : lecture du contenu publié, enregistrement des demandes, créneaux déjà réservés.
- `supabase/functions/sda-courtage-comptes` et `.github/workflows/supabase-fonctions.yml` : fonction serveur des comptes (comme `lexpress-comptes`).
- `admin.html`, `js/admin.js`, `css/admin.css`, `js/vendor/supabase.js` (supabase-js 2.119.2).
- `supabase.sql` : l'espace `sda_courtage` (tables, règles de sécurité, bucket d'images, comptes de l'équipe). Relançable, rien n'est effacé.
- `robots.txt`, `sitemap.xml`, `CNAME` (domaine GitHub Pages) et `.nojekyll` (publication des fichiers tels quels).

## Comment les demandes arrivent à l'agence
Quand un visiteur valide un formulaire (devis, souscription, rendez-vous, contact), la demande est enregistrée dans
l'espace équipe (rubriques Rendez-vous et Demandes). En plus, deux boutons s'affichent, **Envoyer par WhatsApp** et **Envoyer par e-mail**. Son application s'ouvre avec le message
déjà rédigé, adressé au 06 90 13 70 00 ou à contact@sda-courtage.fr (avec sdacourtage@gmail.com en copie, le temps de la transition), avec un numéro de dossier. Il n'a plus qu'à appuyer sur Envoyer.

Les pièces justificatives ne passent pas par le site : le client les envoie en photo dans la même conversation WhatsApp,
les joint à son e-mail, ou les dépose à l'agence. La souscription lui indique lesquelles il a déjà et lesquelles restent à fournir.

## Pages
| Page | Rôle |
|---|---|
| `index.html` | Accueil : profils, offres, testeur malus, horaires en direct, FAQ |
| `assurances.html` | Catalogue filtrable + recherche |
| `offre.html?id=…` | Fiche offre : formules, pièces à fournir, affiche |
| `devis.html` | Demande de devis en 4 étapes |
| `souscrire.html?offre=…` | Souscription : formule, identité, questions, pièces, signature électronique |
| `agence.html` | Horaires, plan, prise de rendez-vous (créneaux réels), formulaire de contact |
| `actualites.html` | Actualités, vidéos, campagnes |
| `mentions.html` | Mentions légales / RGPD (à compléter) |

## Modifier le contenu
Au quotidien : dans l'espace équipe (`admin.html`). Les valeurs par défaut restent dans `js/data.js` :
- coordonnées (le numéro WhatsApp et l'e-mail qui reçoivent les demandes), ORIAS, SIREN ;
- **bandeau d'alerte** (`SDA.ALERTES`) : type `info` / `fermeture` / `vigilance` / `promo`, dates de début et de fin, `actif: true/false` ;
- horaires et **fermetures exceptionnelles** (`SDA.FERMETURES` — une alerte s'affiche automatiquement 7 jours avant) ;
- offres (formules, pièces à fournir), actualités, FAQ.

## Avant la mise en ligne
1. ORIAS (25000790), RCS/SIREN (938 786 514) et forme juridique sont renseignés. Restent à compléter dans `mentions.html` :
   médiateur, règlement du jeu concours.
2. Vérifier les formules et pièces proposées pour l'auto, l'habitation, la prévoyance et le voyage.

## Prévisualiser en local
`powershell -ExecutionPolicy Bypass -File serve.ps1 -Port 8765` (depuis le dossier parent) puis ouvrir http://localhost:8765
