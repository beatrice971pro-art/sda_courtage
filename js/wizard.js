/* ==========================================================
   SDA COURTAGE — Formulaires en plusieurs étapes (devis, souscription)
   ========================================================== */
(function () {
  const { $, $$, esc } = SDA;

  /* Blocs de questions selon le type d'assurance */
  const inp = (id, label, opts = {}) => `<div class="f ${opts.full ? "full" : ""}">
      <label for="${id}">${label}${opts.req ? ' <span class="req">*</span>' : ""}</label>
      ${opts.select
        ? `<select class="input" id="${id}" name="${id}" ${opts.req ? "required" : ""}><option value="">Choisir…</option>${opts.select.map((o) => `<option>${esc(o)}</option>`).join("")}</select>`
        : `<input class="input" id="${id}" name="${id}" type="${opts.type || "text"}" ${opts.req ? "required" : ""} ${opts.ph ? `placeholder="${esc(opts.ph)}"` : ""} ${opts.min != null ? `min="${opts.min}"` : ""} ${opts.ac ? `autocomplete="${opts.ac}"` : ""}>`}
      ${opts.hint ? `<span class="hint">${opts.hint}</span>` : ""}
      <span class="err-msg">${opts.err || "Ce champ est obligatoire."}</span></div>`;
  SDA.inp = inp;

  const BLOCS = {
    vehicule: () => `<h3 class="lbl" style="font-size:16px;grid-column:1/-1">Votre véhicule</h3>
      ${inp("v_marque", "Marque", { req: true, ph: "Ex. Peugeot" })}${inp("v_modele", "Modèle", { req: true, ph: "Ex. 208" })}
      ${inp("v_immat", "Immatriculation", { ph: "AB-123-CD" })}${inp("v_mec", "1ère mise en circulation", { type: "date" })}
      ${inp("v_usage", "Usage", { select: ["Privé", "Privé + trajet travail", "Professionnel"], req: true })}${inp("v_garage", "Stationnement la nuit", { select: ["Garage fermé", "Parking privé", "Voie publique"] })}`,
    conducteur: () => `<h3 class="lbl" style="font-size:16px;grid-column:1/-1">Conducteur principal</h3>
      ${inp("c_permis", "Date d'obtention du permis", { type: "date", req: true })}${inp("c_bonus", "Coefficient bonus / malus", { ph: "Ex. 0,85 ou 1,25", hint: "Indiqué sur votre relevé d'information." })}
      ${inp("c_sinistres", "Sinistres sur les 3 dernières années", { select: ["Aucun", "1", "2", "3 ou plus"] })}`,
    malus: () => `<div class="f full"><span class="lbl">Votre situation</span><div class="choices">
      ${["Malussé", "Résilié pour non-paiement", "Résilié pour sinistres", "Refusé ailleurs", "Suspension / annulation de permis", "Autre"].map((s) => `<label class="choice"><input type="checkbox" name="situation" value="${s}"><span>${s}</span></label>`).join("")}</div></div>`,
    logement: () => `<h3 class="lbl" style="font-size:16px;grid-column:1/-1">Votre logement</h3>
      ${inp("l_type", "Type", { select: ["Appartement", "Maison", "Villa avec piscine"], req: true })}${inp("l_statut", "Vous êtes", { select: ["Locataire", "Propriétaire occupant", "Propriétaire non occupant"], req: true })}
      ${inp("l_surface", "Surface (m²)", { type: "number", min: 0 })}${inp("l_pieces", "Nombre de pièces", { type: "number", min: 1 })}`,
    foyer: () => `<h3 class="lbl" style="font-size:16px;grid-column:1/-1">Personnes à couvrir</h3>
      ${inp("fo_adultes", "Adultes", { type: "number", min: 1, req: true })}${inp("fo_enfants", "Enfants", { type: "number", min: 0 })}
      ${inp("fo_regime", "Régime", { select: ["Salarié", "Travailleur non salarié", "Retraité", "Étudiant", "Sans activité"] })}${inp("fo_naiss", "Date de naissance de l'assuré principal", { type: "date", req: true })}`,
    age: () => `${inp("a_naiss", "Votre date de naissance", { type: "date", req: true })}${inp("a_capital", "Capital souhaité", { select: ["Moins de 3 000 €", "3 000 à 5 000 €", "5 000 à 8 000 €", "Plus de 8 000 €", "Je ne sais pas"] })}`,
    voyage: () => `${inp("vo_dest", "Destination", { req: true, ph: "Ex. Paris, Canada…" })}${inp("vo_pers", "Nombre de voyageurs", { type: "number", min: 1 })}
      ${inp("vo_dep", "Départ", { type: "date", req: true })}${inp("vo_ret", "Retour", { type: "date", req: true })}`,
    entreprise: () => `<h3 class="lbl" style="font-size:16px;grid-column:1/-1">Votre entreprise</h3>
      ${inp("e_rs", "Raison sociale", { req: true })}${inp("e_siret", "SIRET", { ph: "14 chiffres" })}
      ${inp("e_activite", "Activité exercée", { req: true, ph: "Ex. maçonnerie, paysagiste…", full: true })}
      ${inp("e_ca", "Chiffre d'affaires annuel", { select: ["Création d'entreprise", "Moins de 50 000 €", "50 000 à 150 000 €", "150 000 à 500 000 €", "Plus de 500 000 €"] })}${inp("e_eff", "Effectif", { type: "number", min: 0 })}`,
    flotte: () => `${inp("fl_nb", "Nombre de véhicules", { type: "number", min: 1, req: true })}${inp("fl_types", "Types de véhicules", { select: ["Citadines", "SUV / berlines", "Utilitaires", "Mixte"] })}`
  };
  SDA.blocs = (ids) => (ids || []).map((id) => (BLOCS[id] ? BLOCS[id]() : "")).join("");

  /* Collecte des champs d'un formulaire en objet lisible */
  SDA.collect = (form) => {
    const out = {};
    $$("input,select,textarea", form).forEach((el) => {
      if (!el.name || el.type === "file") return;
      const lbl = el.closest(".f") ? ($("label", el.closest(".f")) || {}).textContent : el.name;
      const key = (lbl || el.name).replace("*", "").trim();
      if (el.type === "checkbox") { if (el.checked) { if (el.closest(".choices") || el.closest(".pills")) { (out[el.name] = out[el.name] || []).push(el.value); } else out[key] = "Oui"; } return; }
      if (el.type === "radio") { if (el.checked) out[el.dataset.label || el.name] = el.value; return; }
      if (el.value.trim()) out[key] = el.value.trim();
    });
    Object.keys(out).forEach((k) => { if (Array.isArray(out[k])) out[k] = out[k].join(", "); });
    return out;
  };

  /* Moteur d'étapes */
  SDA.wizard = function (root, { onStep, beforeNext } = {}) {
    const steps = $$(".step", root), lis = $$(".stepper li", root), bar = $(".progress i", root);
    let i = 0;
    const show = (n) => {
      i = Math.max(0, Math.min(steps.length - 1, n));
      steps.forEach((s, k) => s.classList.toggle("on", k === i));
      lis.forEach((l, k) => { l.classList.toggle("on", k === i); l.classList.toggle("done", k < i); $(".n", l).textContent = k < i ? "✓" : k + 1; });
      if (bar) bar.style.width = ((i + 1) / steps.length) * 100 + "%";
      onStep && onStep(i);
      const top = root.getBoundingClientRect().top + window.scrollY - 110;
      if (window.scrollY > top) window.scrollTo({ top, behavior: "smooth" });
    };
    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-next]")) { e.preventDefault(); if (SDA.validate(steps[i]) && (!beforeNext || beforeNext(i) !== false)) show(i + 1); }
      if (e.target.closest("[data-prev]")) { e.preventDefault(); show(i - 1); }
    });
    root.addEventListener("input", (e) => { const f = e.target.closest(".f.has-err"); if (f) f.classList.remove("has-err"); });
    show(0);
    return { go: show, get index() { return i; } };
  };

  /* Récapitulatif HTML */
  SDA.recapHTML = (obj) => `<dl class="recap">${Object.entries(obj).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
  SDA.recapText = (obj) => Object.entries(obj).map(([k, v]) => `${k} : ${v}`).join("\n");
})();
