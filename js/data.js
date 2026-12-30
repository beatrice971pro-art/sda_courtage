/* ==========================================================
   SDA COURTAGE — Données du site
   Tout le contenu modifiable est ici (offres, alertes, actus, FAQ, horaires).
   Valeurs par défaut : dès que Supabase est configuré (js/config.js), le contenu modifié dans l'espace équipe (admin.html) les remplace.
   ========================================================== */
window.SDA = window.SDA || {};

SDA.CONFIG = {
  nom: "SDA Courtage",
  slogan: "Assurer l'avenir, protéger le présent",
  telFixe: "05 90 85 48 89", telFixeIntl: "+590590854889",
  telMobile: "06 90 13 70 00", telMobileIntl: "+590690137000",
  whatsapp: "590690137000",
  email: "contact@sda-courtage.fr",
  email2: "sdacourtage@gmail.com",   // ancienne adresse, affichée aussi le temps de la transition (mettre "" pour la retirer)
  adresse: ["Lot 31, Centre commercial", "Shopping Center Le Raizet", "97139 Les Abymes, Guadeloupe"],
  orias: "25000790",
  siren: "938 786 514",
  rcs: "RCS Pointe-à-Pitre 938 786 514",
  forme: "Société par actions simplifiée au capital de 1 000 €",
  site: "https://sda-courtage.fr",
  timezone: "America/Guadeloupe"
};

/* Horaires : minutes depuis minuit. 0 = dimanche … 6 = samedi */
SDA.HORAIRES = {
  1: [[480, 750], [810, 990]],
  2: [[480, 750], [810, 990]],
  3: [[480, 780]],
  4: [[480, 750], [810, 990]],
  5: [[480, 750], [810, 990]]
};
/* Fermetures exceptionnelles (AAAA-MM-JJ) */
SDA.FERMETURES = [
  { date: "2026-11-03", motif: "Formation de l'équipe en extérieur" },
  { date: "2026-12-25", motif: "Noël" },
  { date: "2027-01-01", motif: "Jour de l'An" }
];

/* Bandeaux d'alerte affichés en haut de toutes les pages.
   type : info | fermeture | vigilance | promo — debut/fin au format AAAA-MM-JJ (facultatifs)
   actif : false pour masquer une alerte sans la supprimer. */
SDA.ALERTES = [
  { id: "a1", type: "info", titre: "Nouveau :", texte: "faites votre demande de devis et souscrivez en ligne, 24h/24.", lien: "devis.html", lienTexte: "Demander un devis", debut: "", fin: "", actif: true },
  { id: "jeu-noel-2026", type: "promo", titre: "Jeu concours de Noël :", texte: "du 14 au 31 décembre, souscrivez un contrat Sakifo Obsèques et participez automatiquement au tirage au sort du 31 décembre.", lien: "contrat-obseques.html", lienTexte: "Je participe", debut: "2026-12-12", fin: "2026-12-31", actif: true },
  { id: "a2", type: "vigilance", titre: "Saison cyclonique :", texte: "vérifiez vos garanties catastrophes naturelles habitation et auto.", lien: "assurances.html?cat=part", lienTexte: "En savoir plus", debut: "2026-06-01", fin: "2026-11-30", actif: true }
];

/* Adresse de la page de chaque assurance (identifiant de l'offre : fichier).
   Après une modification des offres dans ce fichier : node outils/generer-offres.mjs */
SDA.PAGES = {
  auto: "assurance-auto.html",
  malus: "assurance-auto-malus-resilie.html",
  habitation: "assurance-habitation.html",
  sante: "mutuelle-sante.html",
  prevoyance: "assurance-prevoyance.html",
  obseques: "contrat-obseques.html",
  voyage: "assurance-voyage.html",
  decennale: "assurance-decennale.html",
  rcpro: "assurance-rc-professionnelle.html",
  flotte: "assurance-flotte-location.html"
};

SDA.OFFRES = [
  {
    id: "auto", nom: "Assurance auto", court: "auto", cat: "part", tag: "Particuliers",
    accroche: "Roulez en toute sérénité",
    resume: "Au tiers, intermédiaire ou tous risques : la bonne couverture pour votre véhicule, au meilleur prix du marché.",
    texte: "Des garanties adaptées à votre véhicule et à votre usage, pour rouler serein en Guadeloupe et dans toute la région. Nous comparons les offres de plusieurs assureurs et vous expliquons clairement chaque garantie, sans surprise.",
    img: "assets/img/offre-auto.jpg",
    pieces: ["Permis de conduire", "Carte grise du véhicule", "Relevé d'information (3 dernières années)", "Pièce d'identité", "RIB"],
    formules: [
      { nom: "Au tiers", gar: ["Responsabilité civile", "Défense pénale et recours", "Assistance 0 km en option"] },
      { nom: "Tiers +", gar: ["Garanties du tiers", "Bris de glace", "Vol et incendie", "Catastrophes naturelles"], best: true },
      { nom: "Tous risques", gar: ["Garanties Tiers +", "Dommages tous accidents", "Véhicule de remplacement", "Garantie du conducteur renforcée"] }
    ],
    questions: ["vehicule", "conducteur"]
  },
  {
    id: "malus", nom: "Malussés & résiliés", court: "auto (profil malussé / résilié)", cat: "part", tag: "Profils refusés",
    accroche: "Ce n'est pas la fin de la route",
    resume: "Malus, résiliation pour non-paiement, refus ailleurs : nous étudions votre dossier.",
    texte: "Malus, résiliation pour non-paiement, refus par d'autres assureurs, tarifs trop élevés, dossier compliqué : là où d'autres vous ferment la porte, nous étudions votre situation rapidement et cherchons une assurance adaptée à votre profil, avec un accompagnement humain et bienveillant.",
    img: "assets/img/offre-malus.jpg",
    pieces: ["Permis de conduire", "Carte grise du véhicule", "Relevé d'information", "Lettre de résiliation (si concerné)", "Pièce d'identité", "RIB"],
    formules: [
      { nom: "Étude rapide", gar: ["Analyse de votre relevé", "Recherche auprès d'assureurs spécialisés", "Réponse rapide"] },
      { nom: "Reprise au tiers", gar: ["Responsabilité civile", "Défense et recours", "Remise sur la route"], best: true },
      { nom: "Évolution", gar: ["Suivi de votre bonus", "Montée en garanties", "Accompagnement dans la durée"] }
    ],
    questions: ["vehicule", "conducteur", "malus"]
  },
  {
    id: "habitation", nom: "Assurance habitation", court: "habitation", cat: "part", tag: "Particuliers",
    accroche: "Protégez ce qui compte",
    resume: "Locataire ou propriétaire : votre logement et vos biens protégés, cyclones compris.",
    texte: "Locataire ou propriétaire, maison ou appartement : une couverture pensée pour votre logement et votre quotidien aux Antilles, avec une attention particulière aux catastrophes naturelles.",
    img: "assets/img/campagne-antilles.jpg",
    pieces: ["Pièce d'identité", "Bail ou titre de propriété", "Attestation de l'ancien assureur (si existante)", "RIB"],
    formules: [
      { nom: "Locataire", gar: ["Responsabilité civile locative", "Dégâts des eaux, incendie", "Catastrophes naturelles"] },
      { nom: "Confort", gar: ["Garanties Locataire", "Vol et vandalisme", "Bris de glace", "Assistance 24h/24"], best: true },
      { nom: "Propriétaire", gar: ["Garanties Confort", "Bâtiment et dépendances", "Équipements extérieurs", "Rééquipement à neuf"] }
    ],
    questions: ["logement"]
  },
  {
    id: "sante", nom: "Mutuelle santé", court: "mutuelle santé", cat: "part", tag: "Particuliers · Familles",
    accroche: "Votre santé, notre priorité",
    resume: "Une couverture santé complète et accessible, pour vous et votre famille.",
    texte: "Des solutions adaptées à vos besoins et à ceux de votre famille pour une couverture santé complète et accessible. Devis gratuit et sans engagement, obtenu en quelques minutes.",
    img: "assets/img/offre-mutuelle.jpg",
    pieces: ["Attestation de sécurité sociale", "RIB", "Pièces d'identité des bénéficiaires"],
    formules: [
      { nom: "Essentielle", gar: ["Hospitalisation", "Consultations", "Pharmacie"] },
      { nom: "Équilibre", gar: ["Garanties Essentielle", "Optique et dentaire renforcés", "Médecines douces"], best: true },
      { nom: "Sérénité", gar: ["Garanties Équilibre", "Dépassements d'honoraires", "Chambre particulière", "Prothèses et implants"] }
    ],
    questions: ["foyer"]
  },
  {
    id: "prevoyance", nom: "Prévoyance", court: "prévoyance", cat: "part", tag: "Particuliers",
    accroche: "Anticipez pour demain",
    resume: "Protégez vos revenus et vos proches face aux aléas de la vie.",
    texte: "Arrêt de travail, invalidité, décès : la prévoyance protège vos proches et vos revenus. Nous construisons avec vous une couverture à la mesure de votre situation.",
    img: "assets/img/campagne-famille.jpg",
    pieces: ["Pièce d'identité", "RIB", "Justificatif de revenus"],
    formules: [
      { nom: "Revenus", gar: ["Indemnités en arrêt de travail", "Invalidité"] },
      { nom: "Famille", gar: ["Capital décès", "Rente éducation", "Rente conjoint"], best: true },
      { nom: "Complète", gar: ["Revenus + Famille", "Garantie accident de la vie"] }
    ],
    questions: ["foyer"]
  },
  {
    id: "obseques", nom: "Contrat obsèques", court: "contrat obsèques", cat: "part", tag: "Particuliers",
    accroche: "Anticipez en toute sérénité",
    resume: "Un geste d'amour pour vos proches, une décision de paix pour vous.",
    texte: "Le contrat obsèques vous permet d'organiser et de financer vos funérailles à l'avance. Vous soulagez vos proches de la charge financière et émotionnelle, et garantissez le respect de vos volontés. Des tarifs clairs, justes et adaptés à tous les budgets.",
    img: "assets/img/offre-obseques.jpg",
    pieces: ["RIB", "Pièce d'identité"],
    formules: [
      { nom: "Capital", gar: ["Capital versé au bénéficiaire", "Cotisations souples"] },
      { nom: "Prestations", gar: ["Organisation prévue à l'avance", "Respect de vos volontés", "Assistance aux proches"], best: true },
      { nom: "Sur mesure", gar: ["Capital + prestations", "Rapatriement", "Accompagnement personnalisé"] }
    ],
    questions: ["age"],
    promo: { titre: "Jeu concours de Noël", texte: "Du 14 au 31 décembre, toute personne qui souscrit un contrat « Sakifo Obsèques » est automatiquement inscrite au tirage au sort du 31 décembre pour remporter un lot.", img: "assets/img/jeu-concours-sakifo.jpg", debut: "2026-12-12", fin: "2026-12-31", jeuDebut: "2026-12-14", jeuFin: "2026-12-31" }
  },
  {
    id: "voyage", nom: "Assurance voyage", court: "assurance voyage", cat: "part", tag: "Particuliers",
    accroche: "Explorez en toute sécurité",
    resume: "Vacances ou déplacements : assistance, rapatriement et annulation.",
    texte: "Vacances, déplacements professionnels ou séjours en famille : partez l'esprit léger avec une assistance adaptée à votre destination.",
    img: "assets/img/campagne-famille.jpg",
    pieces: ["Pièce d'identité", "Dates et destination du voyage"],
    formules: [
      { nom: "Assistance", gar: ["Frais médicaux à l'étranger", "Rapatriement"] },
      { nom: "Multirisque", gar: ["Assistance", "Annulation", "Bagages"], best: true },
      { nom: "Annuel", gar: ["Tous vos voyages de l'année", "Multirisque incluse"] }
    ],
    questions: ["voyage"]
  },
  {
    id: "decennale", nom: "Assurance décennale", court: "décennale", cat: "pro", tag: "Professionnels du bâtiment",
    accroche: "Protégez votre activité, sécurisez vos chantiers",
    resume: "Obligatoire pour les pros du bâtiment : 10 ans de protection.",
    texte: "L'assurance décennale est obligatoire pour les professionnels du bâtiment. Elle vous protège pendant 10 ans contre les dommages qui peuvent compromettre la solidité de l'ouvrage ou le rendre impropre à sa destination.",
    img: "assets/img/offre-decennale.jpg",
    pieces: ["Extrait KBIS", "Pièce d'identité du gérant", "Liste des activités exercées", "Attestation de l'assureur précédent (si existante)"],
    formules: [
      { nom: "Décennale", gar: ["Garantie décennale obligatoire", "Attestation immédiate après validation"] },
      { nom: "Décennale + RC", gar: ["Décennale", "Responsabilité civile professionnelle", "Bon fonctionnement"], best: true },
      { nom: "Pack chantier", gar: ["Décennale + RC", "Dommages en cours de travaux", "Protection juridique"] }
    ],
    questions: ["entreprise"]
  },
  {
    id: "rcpro", nom: "RC Professionnelle", court: "RC Pro", cat: "pro", tag: "Professionnels · Artisans",
    accroche: "Mieux vaut être protégé que regretter",
    resume: "Un imprévu peut arriver à tout moment : protégez votre entreprise.",
    texte: "Être assuré, c'est protéger son entreprise aujourd'hui pour continuer à bâtir demain, en toute sérénité. La responsabilité civile professionnelle couvre les dommages causés à vos clients ou à des tiers dans le cadre de votre activité.",
    img: "assets/img/offre-rcpro.jpg",
    pieces: ["Extrait KBIS", "Pièce d'identité du gérant"],
    formules: [
      { nom: "Essentielle", gar: ["RC exploitation", "Défense pénale"] },
      { nom: "Pro", gar: ["RC exploitation", "RC après livraison", "Protection juridique"], best: true },
      { nom: "Multirisque pro", gar: ["Garanties Pro", "Locaux et matériel", "Perte d'exploitation"] }
    ],
    questions: ["entreprise"]
  },
  {
    id: "flotte", nom: "Flottes de location", court: "flotte de location", cat: "pro", tag: "Loueurs · Gestionnaires",
    accroche: "Vous louez, nous assurons",
    resume: "L'assurance pensée pour les loueurs et les agences de location.",
    texte: "Une assurance pensée pour les loueurs, gestionnaires de flottes et agences de location de véhicules. Protégez votre activité, sécurisez votre flotte : une seule solution pour l'ensemble de vos véhicules.",
    img: "assets/img/offre-flotte.jpg",
    pieces: ["KBIS", "Pièce d'identité du gérant", "Cartes grises des véhicules", "Permis du gérant"],
    formules: [
      { nom: "Flotte RC", gar: ["Responsabilité civile de la flotte", "Défense et recours"] },
      { nom: "Flotte confort", gar: ["Flotte RC", "Vol, incendie, bris de glace", "Assistance"], best: true },
      { nom: "Flotte premium", gar: ["Flotte confort", "Dommages tous accidents", "Perte financière"] }
    ],
    questions: ["entreprise", "flotte"]
  }
];

SDA.ACTUS = [
  { date: "2026-12-12", titre: "Jeu concours de Noël : un lot à gagner", texte: "Du 14 au 31 décembre, souscrivez votre contrat « Sakifo Obsèques » et vous serez automatiquement inscrit au tirage au sort du 31 décembre. Scannez le QR code de l'affiche ou souscrivez directement en ligne.", img: "assets/img/jeu-concours-sakifo.jpg", lien: "souscrire.html?offre=obseques" },
  { date: "2026-11-03", titre: "Fermeture exceptionnelle de l'agence", texte: "L'agence était fermée le mardi 3 novembre toute la journée pour une formation en extérieur. Réouverture le mercredi 4 novembre aux horaires habituels.", img: "assets/img/actu-fermeture.jpg" },
  { date: "2026-09-03", titre: "Formation : matinées adaptées", texte: "Jeudi 3 et vendredi 4 septembre au matin, nous étions joignables uniquement par message. Appels et traitement des pièces et demandes repris dès le début d'après-midi.", img: "assets/img/actu-formation.jpg" },
  { date: "2026-08-24", titre: "Reprise de nos horaires habituels", texte: "Lundi, mardi, jeudi, vendredi : 8h00 – 12h30 et 13h30 – 16h30. Mercredi : 8h00 – 13h00. Belle rentrée à tous !", img: "assets/img/actu-horaires.jpg" }
];

SDA.CAMPAGNES = [
  { titre: "Jeu concours de Noël", img: "assets/img/jeu-concours-sakifo.jpg" },
  { titre: "Votre assurance, notre priorité", img: "assets/img/offre-auto.jpg" },
  { titre: "Malussé ? Résilié ?", img: "assets/img/offre-malus.jpg" },
  { titre: "Contrats flotte de location", img: "assets/img/offre-flotte.jpg" },
  { titre: "Assurance décennale", img: "assets/img/offre-decennale.jpg" },
  { titre: "RC Professionnelle", img: "assets/img/offre-rcpro.jpg" },
  { titre: "Mutuelle santé", img: "assets/img/offre-mutuelle.jpg" },
  { titre: "Contrat obsèques", img: "assets/img/offre-obseques.jpg" },
  { titre: "À vos côtés aux Antilles", img: "assets/img/campagne-antilles.jpg" },
  { titre: "Plus qu'une assurance", img: "assets/img/campagne-famille.jpg" },
  { titre: "Fermeture de l'agence", img: "assets/img/actu-fermeture.jpg" }
];

SDA.FAQ = [
  { q: "Qu'est-ce qu'un courtier en assurances ?", r: "Le courtier travaille pour vous, pas pour une compagnie. Il analyse vos besoins, compare les offres de plusieurs assureurs, négocie et vous accompagne ensuite dans la vie de votre contrat et en cas de sinistre." },
  { q: "Le devis est-il payant ?", r: "Non. Le devis est gratuit et sans engagement. Vous recevez une proposition claire, et vous décidez ensuite librement." },
  { q: "Comment se passe la souscription en ligne ?", r: "Vous choisissez votre formule, remplissez vos informations, joignez vos pièces justificatives et signez électroniquement votre demande. Un conseiller vérifie votre dossier et vous recontacte pour finaliser le contrat." },
  { q: "Je suis malussé ou résilié, pouvez-vous m'assurer ?", r: "Oui, nous étudions ces dossiers. Malus, résiliation pour non-paiement, refus ailleurs : nous recherchons une assurance adaptée à votre profil, avec une étude rapide et personnalisée." },
  { q: "L'assurance décennale est-elle obligatoire ?", r: "Oui, elle est obligatoire pour les professionnels du bâtiment. Elle couvre pendant 10 ans les dommages qui compromettent la solidité de l'ouvrage ou le rendent impropre à sa destination." },
  { q: "Comment suivre ma demande ?", r: "À chaque demande, un numéro de dossier vous est attribué. Rappelez-le lorsque vous nous contactez par téléphone ou WhatsApp au 06 90 13 70 00 : nous retrouvons votre dossier immédiatement." },
  { q: "Comment vous joindre en dehors des horaires ?", r: "Écrivez-nous par WhatsApp au 06 90 13 70 00 ou par e-mail à contact@sda-courtage.fr ou sdacourtage@gmail.com : votre demande sera traitée dès la réouverture de l'agence." }
];
