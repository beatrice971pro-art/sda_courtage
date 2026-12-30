/* Fabrique une page par assurance (assurance-auto.html, mutuelle-sante.html…) à partir
   du modèle offre.html et des textes de js/data.js, et pré-remplit les cartes d'offres
   de index.html et assurances.html.
   À relancer après une modification de js/data.js, js/offre.js, js/app.js ou offre.html :
     node outils/generer-offres.mjs                                                       */
import { readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";

const racine = new URL("../", import.meta.url);
const lire = (f) => readFileSync(new URL(f, racine), "utf8");
const ecrire = (f, t) => writeFileSync(new URL(f, racine), t);

/* Titre et description affichés dans Google */
const SEO = {
  auto: ["Assurance auto en Guadeloupe", "Assurance auto en Guadeloupe : au tiers, intermédiaire ou tous risques. SDA Courtage, aux Abymes, compare plusieurs assureurs. Devis gratuit en ligne."],
  malus: ["Assurance auto malussé ou résilié en Guadeloupe", "Malus, résiliation pour non-paiement, refus ailleurs : SDA Courtage étudie votre dossier et cherche une assurance auto adaptée à votre profil en Guadeloupe."],
  habitation: ["Assurance habitation en Guadeloupe", "Locataire ou propriétaire en Guadeloupe : assurez votre logement et vos biens, catastrophes naturelles comprises. Devis habitation gratuit avec SDA Courtage."],
  sante: ["Mutuelle santé en Guadeloupe", "Mutuelle santé pour vous et votre famille en Guadeloupe : hospitalisation, soins, optique et dentaire. Devis gratuit et sans engagement avec SDA Courtage."],
  prevoyance: ["Assurance prévoyance en Guadeloupe", "Arrêt de travail, invalidité, décès : protégez vos revenus et vos proches avec une prévoyance adaptée à votre situation. SDA Courtage, Les Abymes."],
  obseques: ["Contrat obsèques en Guadeloupe", "Organisez et financez vos obsèques à l'avance pour soulager vos proches et faire respecter vos volontés. Contrat obsèques avec SDA Courtage, en Guadeloupe."],
  voyage: ["Assurance voyage au départ de la Guadeloupe", "Vacances, déplacement professionnel ou séjour en famille : assistance, rapatriement, annulation et bagages. Demandez votre assurance voyage à SDA Courtage."],
  decennale: ["Assurance décennale en Guadeloupe", "Professionnels du bâtiment en Guadeloupe : obtenez votre assurance décennale obligatoire, seule ou avec la RC Pro. Devis gratuit avec SDA Courtage."],
  rcpro: ["RC Professionnelle en Guadeloupe", "Artisans et entreprises de Guadeloupe : la RC Pro couvre les dommages causés à vos clients ou à des tiers dans votre activité. Devis gratuit, SDA Courtage."],
  flotte: ["Assurance flotte de location en Guadeloupe", "Loueurs et agences de location de véhicules en Guadeloupe : une seule assurance pour toute votre flotte. Étude et devis gratuits avec SDA Courtage."]
};

/* Le code du site est réutilisé tel quel, sans navigateur */
const ctx = vm.createContext({ document: {}, encodeURIComponent, URLSearchParams });
ctx.window = ctx;
vm.runInContext(lire("js/data.js"), ctx);
ctx.SDA.onReady = () => {};
for (const f of ["js/app.js", "js/offre.js"]) vm.runInContext(lire(f), ctx, { filename: f });
const { SDA } = ctx, esc = SDA.esc, SITE = SDA.CONFIG.site;

const remplacer = (t, motif, par) => {
  if (!motif.test(t)) throw new Error("Repère introuvable : " + motif);
  return t.replace(motif, () => par);
};
const modele = lire("offre.html");

for (const o of SDA.OFFRES) {
  const page = SDA.PAGES[o.id], seo = SEO[o.id];
  if (!page || !seo) throw new Error(`Offre « ${o.id} » : ajouter son adresse (SDA.PAGES) et son titre (SEO)`);
  const [titre, desc] = seo, url = `${SITE}/${page}`;
  const fil = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Accueil", SITE + "/"], ["Nos assurances", SITE + "/assurances.html"], [o.nom, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) };
  let h = modele;
  h = remplacer(h, /<title>.*<\/title>/, `<title>${esc(titre)} | SDA Courtage</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(titre)} | SDA Courtage">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/${o.img}">
<meta property="og:locale" content="fr_FR">
<script type="application/ld+json">${JSON.stringify(fil)}</script>`);
  h = remplacer(h, /<!doctype html>/, "<!doctype html>\n<!-- Page fabriquée par outils/generer-offres.mjs : ne pas la modifier à la main -->");
  h = remplacer(h, /<body>/, `<body data-offre="${o.id}">`);
  for (const [id, html] of Object.entries(SDA.offreZones(o))) h = remplacer(h, new RegExp(`(?<=id="${id}"[^>]*>)(?=</)`), html);
  for (const [id, href] of Object.entries(SDA.offreLiens(o))) h = remplacer(h, new RegExp(`(?<=<a [^>]*id="${id}")`), ` href="${esc(href)}"`);
  if (o.cat === "pro") h = remplacer(h, /class="tag"(?= id="tag")/, 'class="tag pro"');
  h = remplacer(h, /id="poster"><img alt="">/, `id="poster" data-zoom="${o.img}" data-alt="${esc(o.nom)}" aria-label="Agrandir l'affiche ${esc(o.nom)}"><img src="${o.img}" alt="${esc(titre)}">`);
  ecrire(page, h);
  console.log(page);
}

for (const [f, n] of [["index.html", 6], ["assurances.html", 99]])
  ecrire(f, remplacer(lire(f), /(?<=<!-- offres:debut -->)[\s\S]*?(?=<!-- offres:fin -->)/, SDA.OFFRES.slice(0, n).map(SDA.offerCard).join("")));
