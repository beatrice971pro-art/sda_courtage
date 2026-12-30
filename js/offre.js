/* ==========================================================
   SDA COURTAGE — Page d'une assurance
   Utilisé par les pages assurance-auto.html, mutuelle-sante.html, etc. (et par offre.html).
   Les textes sont déjà écrits dans ces pages pour Google ; ce script les remplace
   par ceux de l'espace équipe s'ils ont été modifiés.
   outils/generer-offres.mjs utilise les mêmes fonctions pour fabriquer les pages.
   ========================================================== */
(function () {
  const esc = SDA.esc;

  /* Contenu de chaque zone de la page (identifiant : HTML) */
  SDA.offreZones = (o) => ({
    crumb: esc(o.nom), tag: esc(o.tag), nom: esc(o.nom), titre: esc(o.accroche), texte: esc(o.texte),
    formules: (o.formules || []).map((f) => `<div class="formula ${f.best ? "best" : ""}">
    ${f.best ? '<span class="tag" style="font-size:11px">La plus choisie</span>' : ""}
    <h3>${esc(f.nom)}</h3><ul>${f.gar.map((g) => `<li>${esc(g)}</li>`).join("")}</ul>
    <a class="btn ${f.best ? "btn-red" : "btn-line"} btn-sm" style="margin-top:auto" href="souscrire.html?offre=${o.id}&amp;formule=${encodeURIComponent(f.nom)}">Choisir ${esc(f.nom)}</a></div>`).join(""),
    pieces: (o.pieces || []).map((p) => `<li>${esc(p)}</li>`).join(""),
    others: SDA.OFFRES.filter((x) => x.id !== o.id && x.cat === o.cat).slice(0, 3).map(SDA.offerCard).join("")
  });
  SDA.offreLiens = (o) => ({
    sub: `souscrire.html?offre=${o.id}`, dev: `devis.html?offre=${o.id}`,
    wa: SDA.waLink(`Bonjour SDA Courtage, j'ai une question sur l'offre « ${o.nom} ».`)
  });

  if (!SDA.pageOffre) return;   // fabrication des pages : pas d'affichage

  /* Ancienne adresse offre.html?id=… : on envoie vers la nouvelle page */
  const fixe = document.body.dataset.offre;
  if (!fixe) {
    const p = new URLSearchParams(location.search), page = (SDA.PAGES || {})[p.get("id") || "auto"];
    if (page) { p.delete("id"); const q = p.toString(); location.replace(page + (q ? "?" + q : "") + location.hash); return; }
  }

  SDA.onReady(() => {
    const { $ } = SDA;
    const o = SDA.offre(fixe || SDA.param("id"));
    if (!o) { location.replace("assurances.html"); return; }   // offre retirée dans l'espace équipe
    if (!fixe) document.title = `${o.nom} — SDA Courtage`;
    Object.entries(SDA.offreZones(o)).forEach(([id, html]) => { $("#" + id).innerHTML = html; });
    Object.entries(SDA.offreLiens(o)).forEach(([id, href]) => { $("#" + id).href = href; });
    $("#tag").classList.toggle("pro", o.cat === "pro");
    const pst = $("#poster"); pst.dataset.zoom = o.img; pst.dataset.alt = o.nom; pst.setAttribute("aria-label", `Agrandir l'affiche ${o.nom}`); $("img", pst).src = o.img;
    const pr = SDA.promoActive(o);
    if (pr) {
      const box = $("#promo"); box.hidden = false;
      box.innerHTML = `<div class="promo-box">
      ${pr.img ? `<button class="promo-img" data-zoom="${esc(pr.img)}" data-alt="${esc(pr.titre)}" aria-label="Agrandir l'affiche ${esc(pr.titre)}"><img src="${esc(pr.img)}" alt=""></button>` : ""}
      <div style="display:flex;flex-direction:column;gap:12px"><span class="tag ok">${esc(pr.titre)}</span><p style="margin:0;font-size:17px">${esc(pr.texte)}</p>
      <a class="btn btn-red" style="align-self:flex-start" href="souscrire.html?offre=${o.id}">Je souscris et je participe →</a></div></div>`;
    }
  });
})();
