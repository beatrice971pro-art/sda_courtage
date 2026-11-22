# Site internet SDA Courtage

Site statique (HTML / CSS / JavaScript, sans dépendance) : il s'héberge partout (OVH, o2switch, Netlify, GitHub Pages…).
**Aucune plateforme tierce, aucun compte à créer.**

## Comment les demandes arrivent à l'agence
Comme pour l'application d'accueil : quand un visiteur valide un formulaire (devis, souscription, rendez-vous, contact),
deux boutons s'affichent, **Envoyer par WhatsApp** et **Envoyer par e-mail**. Son application s'ouvre avec le message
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
Tout est dans `js/data.js` :
- coordonnées (le numéro WhatsApp et l'e-mail qui reçoivent les demandes), ORIAS, SIREN ;
- **bandeau d'alerte** (`SDA.ALERTES`) : type `info` / `fermeture` / `vigilance` / `promo`, dates de début et de fin, `actif: true/false` ;
- horaires et **fermetures exceptionnelles** (`SDA.FERMETURES` — une alerte s'affiche automatiquement 7 jours avant) ;
- offres (formules, pièces à fournir), actualités, FAQ.

## Avant la mise en ligne
1. Compléter ORIAS, SIREN, hébergeur et médiateur (`js/data.js` et `mentions.html`).
2. Vérifier les formules et pièces proposées pour l'auto, l'habitation, la prévoyance et le voyage.

## Prévisualiser en local
`powershell -ExecutionPolicy Bypass -File serve.ps1 -Port 8765` (depuis le dossier parent) puis ouvrir http://localhost:8765
