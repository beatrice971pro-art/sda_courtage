# Site internet SDA Courtage — https://sda-courtage.fr

Site statique (HTML / CSS / JavaScript) publié par **GitHub Pages** (branche `main`, domaine dans le fichier `CNAME`).
Les contenus modifiables, les demandes et les comptes de l'équipe sont dans **Supabase** (projet « sites-clients »,
schéma dédié `sda_courtage`, à déclarer dans Settings > Data API > Exposed schemas). Sans Supabase configuré, le site fonctionne seul avec `js/data.js`.

**Mise en ligne et utilisation : voir `MODE-OPERATOIRE.pdf`.**

## Espace équipe (`admin.html`)
| Rôle | Qui | Droits |
|---|---|---|
| Super admin | propriétaire technique | tout, y compris la structure (JSON brut, sauvegardes, comptes admin) |
| Admin | Sabrina Derly — sdacourtage@gmail.com | tout sauf la structure : offres, coordonnées, horaires, FAQ, comptes gestionnaires + tout le reste |
| Gestionnaire | Léolise Calif — gestion.sdacourtage@gmail.com | rendez-vous, demandes, fiche découverte, jeu concours, actualités, bandeaux, affiches, fermetures |

La **fiche « Découverte des besoins »** se remplit pendant le rendez-vous puis s'imprime / s'enregistre en PDF
pour l'outil de gestion de l'agence : elle n'est pas archivée sur le site.

## Fichiers ajoutés
- `js/config.js` : adresse du projet Supabase et clé publique (à renseigner).
- `js/cms.js` : lecture du contenu publié, enregistrement des demandes, créneaux déjà réservés.
- `admin.html`, `js/admin.js`, `css/admin.css`, `js/vendor/supabase.js` (supabase-js 2.119.2).
- `supabase/schema.sql` : tables, règles de sécurité (RLS), bucket d'images, comptes de l'équipe.
- `robots.txt`, `sitemap.xml`, `CNAME` (domaine GitHub Pages) et `.nojekyll` (publication des fichiers tels quels).

## Comment les demandes arrivent à l'agence
Quand un visiteur valide un formulaire (devis, souscription, rendez-vous, contact), la demande est enregistrée dans
l'espace équipe (rubriques Rendez-vous et Demandes). En plus, deux boutons s'affichent, **Envoyer par WhatsApp** et **Envoyer par e-mail**. Son application s'ouvre avec le message
déjà rédigé, adressé au 06 90 13 70 00 ou à sdacourtage@gmail.com, avec un numéro de dossier. Il n'a plus qu'à appuyer sur Envoyer.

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
