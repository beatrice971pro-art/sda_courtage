/* ==========================================================
   COURTAG'IA — assistant de SDA Courtage
   Assistant automatique par mots-clés : répond aux questions courantes
   à partir des données du site (js/data.js) et oriente vers le devis,
   la souscription ou un conseiller. Aucun service externe.
   ========================================================== */
(function () {
  const { $, esc, icon } = SDA;
  const C = SDA.CONFIG;
  const KEY = "sda_chat";

  /* ---------- Compréhension ---------- */
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9' ]/g, " ");
  const has = (t, words) => words.some((w) => new RegExp(`(^|\\s)${w}`).test(t));

  const OFFRE_MOTS = {
    malus: ["malus", "resili", "refus", "suspension", "annulation de permis", "non paiement", "impaye"],
    flotte: ["flotte", "location de voiture", "loueur", "agence de location", "plusieurs vehicules", "vtc", "taxi"],
    decennale: ["decennale", "batiment", "chantier", "btp", "macon", "artisan du bat", "construction", "plombier", "electricien"],
    rcpro: ["rc pro", "responsabilite civile", "rcpro", "auto entrepreneur", "independant", "paysagiste", "entreprise"],
    auto: ["auto", "voiture", "vehicule", "conduire", "permis", "moto", "scooter", "carte grise", "jeune conducteur"],
    habitation: ["habitation", "maison", "appartement", "logement", "locataire", "proprietaire", "villa", "cyclone", "degat"],
    sante: ["sante", "mutuelle", "medecin", "dentaire", "optique", "hospital", "lunette", "soins"],
    prevoyance: ["prevoyance", "arret de travail", "invalidite", "deces", "revenus"],
    obseques: ["obseque", "funera", "enterrement", "funer"],
    voyage: ["voyage", "vacances", "avion", "etranger", "rapatriement"]
  };
  const detectOffre = (t) => {
    for (const [id, mots] of Object.entries(OFFRE_MOTS)) if (has(t, mots)) return id;
    return null;
  };

  const INTENTS = [
    { id: "merci", w: ["merci", "super", "parfait", "top", "genial", "ok merci"] },
    { id: "bye", w: ["au revoir", "bye", "a bientot", "bonne journee", "bonne soiree"] },
    { id: "bonjour", w: ["bonjour", "bonsoir", "salut", "hello", "coucou", "bjr", "yo"] },
    { id: "humain", w: ["conseiller", "humain", "quelqu'un", "parler a", "rappel", "rappeler", "appeler moi"] },
    { id: "sinistre", w: ["sinistre", "accident", "accroch", "vol", "cambriol", "incendie", "degat des eaux", "declarer", "constat", "panne"] },
    { id: "attestation", w: ["attestation", "carte verte", "certificat", "justificatif d'assurance"] },
    { id: "horaires", w: ["horaire", "ouvert", "ferme", "heure", "quand", "aujourd'hui", "demain", "samedi", "dimanche", "mercredi"] },
    { id: "adresse", w: ["adresse", "ou etes", "ou se trouve", "situe", "raizet", "itineraire", "venir", "agence", "plan", "parking"] },
    { id: "contact", w: ["telephone", "numero", "contact", "joindre", "whatsapp", "mail", "email", "appeler"] },
    { id: "rdv", w: ["rendez", "rdv", "rencontrer", "passer vous voir", "visio"] },
    { id: "pieces", w: ["piece", "document", "papier", "fournir", "kbis", "rib", "justificatif", "dossier complet"] },
    { id: "prix", w: ["prix", "tarif", "combien", "cout", "cher", "budget", "moins cher", "pas cher", "euros"] },
    { id: "souscrire", w: ["souscrire", "souscription", "adherer", "signer", "en ligne"] },
    { id: "devis", w: ["devis", "estimation", "simulation", "proposition", "comparer"] },
    { id: "courtier", w: ["courtier", "c'est quoi", "difference", "pourquoi vous", "avantage", "agent general"] },
    { id: "resilier", w: ["resilier", "changer d'assur", "changer d assur", "loi hamon", "quitter mon assur"] },
    { id: "actus", w: ["actualite", "nouveaute", "info", "fermeture", "conge", "ferie"] },
    { id: "offres", w: ["offre", "assurance", "proposez", "produits", "quoi comme", "catalogue"] }
  ];
  const detectIntent = (t) => {
    let best = null, score = 0;
    INTENTS.forEach((it) => { const s = it.w.filter((w) => t.includes(w)).length; if (s > score) { score = s; best = it.id; } });
    return best;
  };

  /* ---------- Réponses ---------- */
  const link = (href, label, cls = "") => `<a class="cb-act ${cls}" href="${href}">${label}</a>`;
  const waTxt = (t) => SDA.waLink(t);
  let lastOffre = null;

  const offreCard = (o) => {
    lastOffre = o.id;
    return {
      html: `<b>${esc(o.nom)}</b> — ${esc(o.resume)}<br><span class="cb-sub">Pièces pour souscrire :</span><ul>${o.pieces.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
        <div class="cb-acts">${link(`devis.html?offre=${o.id}`, "Devis gratuit", "pri")}${link(`souscrire.html?offre=${o.id}`, "Souscrire")}${link(`offre.html?id=${o.id}`, "Voir la fiche")}</div>`,
      chips: ["Combien ça coûte ?", "Parler à un conseiller", "Autre assurance"]
    };
  };

  const answer = (raw) => {
    const t = " " + norm(raw) + " ";
    const intent = detectIntent(t);
    const oid = detectOffre(t);
    const o = oid ? SDA.offre(oid) : null;
    const h = SDA.hours();

    if (intent === "sinistre") return {
      html: `Je suis désolée pour ce qui vous arrive. Voici les bons réflexes :<ul><li>Mettez-vous en sécurité et prenez des photos.</li><li>Accident : remplissez un constat amiable avec l'autre conducteur.</li><li>Vol ou cambriolage : déposez plainte au commissariat ou à la gendarmerie.</li><li>Prévenez-nous rapidement, en indiquant votre nom et votre n° de contrat.</li></ul>
        <div class="cb-acts">${link(waTxt("Bonjour SDA Courtage, je souhaite déclarer un sinistre."), "Déclarer sur WhatsApp", "pri wa")}${link(`tel:${C.telMobileIntl}`, C.telMobile)}</div>`,
      chips: ["Horaires de l'agence", "Demander une attestation"]
    };
    if (intent === "attestation") return {
      html: `Pour une attestation d'assurance, envoyez-nous votre nom et votre n° de contrat : nous vous la transmettons rapidement.<div class="cb-acts">${link(waTxt("Bonjour SDA Courtage, je souhaite recevoir une attestation d'assurance. Nom : … N° de contrat : …"), "Demander sur WhatsApp", "pri wa")}${link(`mailto:${SDA.mailTo ? SDA.mailTo() : C.email}?subject=${encodeURIComponent("Demande d'attestation")}`, "Par e-mail")}</div>`
    };
    if (intent === "horaires") return {
      html: `<b>${h.label}</b> · ${esc(h.sub)}<ul>${h.rows.map((r) => `<li${r.today ? ' class="cb-today"' : ""}>${r.day} : ${r.txt}</li>`).join("")}</ul>`,
      chips: ["Prendre rendez-vous", "Où êtes-vous ?"]
    };
    if (intent === "adresse") return {
      html: `L'agence se trouve <b>${C.adresse.join(", ")}</b>. Parking du centre commercial.<div class="cb-acts">${link("https://www.google.com/maps/search/?api=1&query=Shopping+Center+Le+Raizet+97139+Les+Abymes", "Itinéraire", "pri")}${link("agence.html#rdv", "Prendre rendez-vous")}</div>`,
      chips: ["Horaires de l'agence"]
    };
    if (intent === "rdv") return {
      html: `Avec plaisir ! Choisissez un créneau à l'agence, par téléphone ou en visio : nous vous confirmons le rendez-vous.<div class="cb-acts">${link("agence.html#rdv", "Choisir un créneau", "pri")}</div>`
    };
    if (intent === "humain" || intent === "contact") return {
      html: `Un conseiller vous répond :<ul><li>WhatsApp / mobile : <b>${C.telMobile}</b></li><li>Fixe agence : <b>${C.telFixe}</b></li><li>E-mail : <b>${[C.email, C.email2].filter(Boolean).join("</b> ou <b>")}</b></li></ul><span class="cb-sub">${h.open ? "L'agence est ouverte en ce moment." : "L'agence est fermée : laissez un message, nous répondons dès la réouverture (" + esc(h.sub.replace("Réouverture ", "")) + ")."}</span>
        <div class="cb-acts">${link(waTxt(handoff()), "Continuer sur WhatsApp", "pri wa")}${link(`tel:${C.telMobileIntl}`, "Appeler")}</div>`
    };
    if (intent === "prix") return {
      html: `Chaque tarif dépend de votre profil (véhicule, logement, âge, activité…). En tant que courtier, nous comparons plusieurs assureurs pour vous trouver le meilleur rapport garanties / prix. Le devis est <b>gratuit et sans engagement</b>.<div class="cb-acts">${link(`devis.html${o || lastOffre ? "?offre=" + (oid || lastOffre) : ""}`, "Obtenir mon devis", "pri")}</div>`
    };
    if (intent === "courtier") return {
      html: `Un courtier travaille <b>pour vous</b>, pas pour une compagnie. Nous analysons vos besoins, comparons plusieurs assureurs, négocions, puis vous accompagnons pendant toute la vie du contrat, y compris en cas de sinistre.`,
      chips: ["Voir les assurances", "Demander un devis"]
    };
    if (intent === "resilier") return {
      html: `Vous pouvez en général changer d'assurance auto, moto ou habitation à tout moment après un an de contrat. Nous nous occupons des démarches de résiliation auprès de votre ancien assureur.<div class="cb-acts">${link("devis.html", "Comparer avec un devis", "pri")}</div>`
    };
    if (intent === "actus") {
      const today = new Date().toISOString().slice(0, 10);
      const f = SDA.FERMETURES.filter((x) => x.date >= today);
      const n = SDA.ACTUS[0];
      return { html: `${f.length ? `<b>Prochaines fermetures :</b><ul>${f.map((x) => `<li>${SDA.fmtDate(x.date)} — ${esc(x.motif)}</li>`).join("")}</ul>` : ""}<b>Dernière actualité :</b> ${esc(n.titre)}.<div class="cb-acts">${link("actualites.html", "Toutes les actualités")}</div>` };
    }
    if (intent === "pieces") {
      if (o || lastOffre) { const x = o || SDA.offre(lastOffre); return { html: `Pour <b>${esc(x.nom)}</b>, prévoyez :<ul>${x.pieces.map((p) => `<li>${esc(p)}</li>`).join("")}</ul><div class="cb-acts">${link(`souscrire.html?offre=${x.id}`, "Souscrire", "pri")}</div>` }; }
      return { html: "Les pièces dépendent de l'assurance. Laquelle vous intéresse ?", chips: SDA.OFFRES.slice(0, 8).map((x) => x.nom) };
    }
    if (o && (intent === "souscrire")) { lastOffre = o.id; return { html: `Parfait, la souscription de <b>${esc(o.nom)}</b> se fait en ligne en 5 minutes (signature comprise).<div class="cb-acts">${link(`souscrire.html?offre=${o.id}`, "Souscrire maintenant", "pri")}${link(`devis.html?offre=${o.id}`, "D'abord un devis")}</div>` }; }
    if (o && intent === "devis") { lastOffre = o.id; return { html: `Bonne idée ! Le devis <b>${esc(o.nom)}</b> prend 3 minutes, gratuit et sans engagement.<div class="cb-acts">${link(`devis.html?offre=${o.id}`, "Démarrer mon devis", "pri")}</div>` }; }
    if (o) return offreCard(o);
    if (intent === "devis") return { html: `Le devis est gratuit, sans engagement, et prend 3 minutes. Pour quelle assurance ?<div class="cb-acts">${link("devis.html", "Démarrer mon devis", "pri")}</div>`, chips: ["Auto", "Habitation", "Mutuelle santé", "Décennale", "RC Pro"] };
    if (intent === "souscrire") return { html: "Vous pouvez souscrire en ligne, signature comprise. Quelle assurance souhaitez-vous ?", chips: SDA.OFFRES.slice(0, 8).map((x) => x.nom) };
    if (intent === "offres") return {
      html: `Nous assurons les particuliers et les professionnels :<ul><li><b>Particuliers</b> : auto (même malussés ou résiliés), habitation, mutuelle santé, prévoyance, obsèques, voyage.</li><li><b>Professionnels</b> : décennale, RC Pro, flottes de location.</li></ul>`,
      chips: ["Assurance auto", "Malussé ou résilié", "Mutuelle santé", "Décennale"]
    };
    if (intent === "bonjour") return { html: "Bonjour ! Je suis Courtag'IA, l'assistant de SDA Courtage. Dites-moi ce que vous cherchez : une assurance, un devis, nos horaires, une déclaration de sinistre…", chips: START };
    if (intent === "merci") return { html: "Avec plaisir ! Autre chose ?", chips: ["Demander un devis", "Parler à un conseiller"] };
    if (intent === "bye") return { html: "Merci de votre visite et à très bientôt chez SDA Courtage !" };
    if (/autre assurance/.test(t)) return answer("offres");
    return {
      html: `Je n'ai pas bien compris, désolée. Je peux vous renseigner sur nos assurances, les pièces à fournir, nos horaires, un sinistre ou un rendez-vous. Sinon, un conseiller prend le relais :<div class="cb-acts">${link(waTxt(handoff()), "Écrire à un conseiller", "pri wa")}</div>`,
      chips: START
    };
  };
  const START = ["Je cherche une assurance", "Malussé ou résilié", "Demander un devis", "Horaires de l'agence", "Déclarer un sinistre"];

  /* Résumé envoyé au conseiller */
  const handoff = () => {
    const q = state.msgs.filter((m) => m.me).slice(-4).map((m) => "- " + m.txt).join("\n");
    return `Bonjour SDA Courtage, je viens de Courtag'IA sur votre site.${q ? "\nMes questions :\n" + q : ""}`;
  };

  /* ---------- Interface ---------- */
  let state = { open: false, msgs: [] };
  try { state = Object.assign(state, JSON.parse(sessionStorage.getItem(KEY) || "{}")); } catch (e) {}
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ open: state.open, msgs: state.msgs.slice(-40) })); } catch (e) {} };

  const root = document.createElement("div");
  root.className = "cb";
  root.innerHTML = `
  <button class="cb-launch" aria-expanded="false" aria-controls="cb-panel">
    <span class="cb-av" aria-hidden="true"><img src="assets/img/logo.jpg" alt=""></span>
    <span class="cb-lt"><b>Courtag'IA</b><small>Une question ? Je vous réponds</small></span>
    <span class="cb-ping" aria-hidden="true"></span>
  </button>
  <section class="cb-panel" id="cb-panel" role="dialog" aria-label="Courtag'IA, assistant de SDA Courtage" hidden>
    <header class="cb-head">
      <span class="cb-av"><img src="assets/img/logo.jpg" alt=""></span>
      <span style="flex:1;min-width:0"><b>Courtag'IA</b><small><i class="cb-dot"></i>Assistant SDA Courtage · réponse immédiate</small></span>
      <button class="cb-x" aria-label="Recommencer la conversation" data-reset title="Recommencer">${icon("search", 18)}</button>
      <button class="cb-x" aria-label="Fermer l'assistant" data-close>${icon("x", 20)}</button>
    </header>
    <div class="cb-log" role="log" aria-live="polite"></div>
    <div class="cb-chips"></div>
    <form class="cb-form"><label for="cb-in" class="sr">Votre question</label>
      <input id="cb-in" class="cb-in" autocomplete="off" placeholder="Posez votre question…" maxlength="300">
      <button class="cb-send" aria-label="Envoyer">${icon("arrow", 20)}</button></form>
    <p class="cb-note">Assistant automatique. Pour un conseil personnalisé, un conseiller vous répond au ${C.telMobile}.</p>
  </section>`;
  document.body.append(root);
  // remplace l'icône "recommencer" par une flèche circulaire
  $("[data-reset]", root).innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`;

  const panel = $(".cb-panel", root), log = $(".cb-log", root), chips = $(".cb-chips", root), input = $(".cb-in", root), launch = $(".cb-launch", root);

  const bubble = (m, animate) => {
    const d = document.createElement("div");
    d.className = "cb-msg " + (m.me ? "me" : "bot") + (animate ? " in" : "");
    d.innerHTML = m.me ? esc(m.txt) : m.html;
    log.append(d); log.scrollTop = log.scrollHeight;
  };
  const setChips = (list) => { chips.innerHTML = (list || []).map((c) => `<button type="button">${esc(c)}</button>`).join(""); };

  const botSay = (res) => {
    const typing = document.createElement("div");
    typing.className = "cb-msg bot cb-typing in"; typing.innerHTML = "<i></i><i></i><i></i>";
    typing.setAttribute("aria-label", "Courtag'IA écrit");
    log.append(typing); log.scrollTop = log.scrollHeight; setChips([]);
    const delay = Math.min(1400, 450 + res.html.length * 1.2);
    setTimeout(() => {
      typing.remove();
      const m = { html: res.html, chips: res.chips || [] };
      state.msgs.push(m); save(); bubble(m, true); setChips(m.chips);
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : delay);
  };
  const ask = (txt) => {
    txt = txt.trim(); if (!txt) return;
    const m = { me: true, txt }; state.msgs.push(m); save(); bubble(m, true);
    botSay(answer(txt));
  };

  const greet = () => {
    const h = SDA.hours();
    botSay({ html: `Bonjour, je suis <b>Courtag'IA</b>, l'assistant de SDA Courtage. Je réponds tout de suite à vos questions sur nos assurances, les pièces à fournir, un sinistre ou nos horaires.<br><span class="cb-sub">${h.open ? "L'agence est ouverte en ce moment." : "L'agence est fermée — " + esc(h.sub.toLowerCase()) + "."}</span>`, chips: START });
  };
  const open = (o) => {
    state.open = o; save();
    panel.hidden = !o; root.classList.toggle("is-open", o); launch.setAttribute("aria-expanded", o);
    if (o) { if (!state.msgs.length) greet(); setTimeout(() => input.focus(), 50); }
  };

  state.msgs.forEach((m) => bubble(m, false));
  const last = state.msgs[state.msgs.length - 1]; if (last && !last.me) setChips(last.chips);
  if (state.open) open(true);

  launch.addEventListener("click", () => open(!state.open));
  $("[data-close]", root).addEventListener("click", () => open(false));
  $("[data-reset]", root).addEventListener("click", () => { state.msgs = []; lastOffre = null; log.innerHTML = ""; save(); greet(); });
  $(".cb-form", root).addEventListener("submit", (e) => { e.preventDefault(); ask(input.value); input.value = ""; });
  chips.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) ask(b.textContent); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && state.open) open(false); });

  /* Accroche discrète après quelques secondes, une fois par visite */
  try {
    if (!sessionStorage.getItem("sda_chat_hint") && !state.open) setTimeout(() => {
      if (state.open) return;
      root.classList.add("hint"); sessionStorage.setItem("sda_chat_hint", "1");
      setTimeout(() => root.classList.remove("hint"), 6000);
    }, 4000);
  } catch (e) {}

  SDA.chat = { open: () => open(true), ask: (t) => { open(true); ask(t); } };
  document.addEventListener("click", (e) => { const a = e.target.closest("[data-chat]"); if (a) { e.preventDefault(); SDA.chat.ask(a.dataset.chat); } });
})();
