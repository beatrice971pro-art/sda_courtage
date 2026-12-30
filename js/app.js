/* ==========================================================
   SDA COURTAGE — Socle commun : en-tête, bandeau d'alerte,
   horaires en direct, pied de page, stockage des demandes.
   ========================================================== */
(function () {
  const C = SDA.CONFIG;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  SDA.$ = $; SDA.$$ = $$;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  SDA.esc = esc;

  /* ---------- Icônes (SVG en ligne) ---------- */
  const P = {
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
    wa: '<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 15l2 2 4-4"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    gift: '<path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'
  };
  SDA.icon = (n, size = 20, extra = "") => `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${P[n] || ""}</svg>`;
  const I = SDA.icon;

  /* ---------- Préférences locales (cookies, alertes masquées) ---------- */
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  /* ---------- Envoi des demandes ----------
     Comme l'application d'accueil : la demande s'ouvre, déjà rédigée, dans le WhatsApp ou la messagerie
     du visiteur, adressée à l'agence. Le visiteur n'a plus qu'à appuyer sur « Envoyer ». Aucune plateforme tierce. */
  SDA.message = (titre, ref, details) => `Bonjour SDA Courtage,\n\n${titre} n° ${ref}\n\n${Object.entries(details).map(([k, v]) => `${k} : ${v}`).join("\n")}\n\nMerci !`;
  /* Bloc « Dernière étape » : deux gros boutons WhatsApp / e-mail + rappel du n° */
  SDA.sendButtons = (box, { titre, ref, details, type, meta }) => {
    const txt = SDA.message(titre, ref, details);
    box.innerHTML = `<div class="panel-sm" data-send-note style="background:var(--amber-soft);border-color:#F0D9A0;text-align:left">
        <b>Dernière étape : envoyez-nous votre demande</b><br>
        <span class="muted">Choisissez WhatsApp ou e-mail : votre application s'ouvre avec le message déjà rédigé pour l'agence. Il ne reste qu'à appuyer sur <b>Envoyer</b>.</span></div>
      <div class="row" style="justify-content:center">
        <a class="btn btn-green btn-lg" target="_blank" rel="noopener" href="${SDA.waLink(txt)}">${SDA.icon("wa", 20)} Envoyer par WhatsApp</a>
        <a class="btn btn-red btn-lg" href="${SDA.mailLink(`${titre} — ${ref}`, txt)}">${SDA.icon("mail", 20)} Envoyer par e-mail</a>
      </div>
      <span class="hint">Pas de WhatsApp ni de messagerie sur cet appareil ? Appelez le ${C.telMobile} en indiquant le n° ${esc(ref)}.</span>`;
    box.style.cssText = "display:flex;flex-direction:column;gap:16px;align-items:center;width:100%;max-width:620px";
    /* Enregistrement auprès de l'agence (espace équipe), si Supabase est configuré */
    if (type && SDA.db) SDA.db.save(Object.assign({ ref, type, details }, meta || {})).then((ok) => {
      const n = $("[data-send-note]", box); if (!ok || !n) return;
      n.style.background = "var(--green-soft)"; n.style.borderColor = "#B9DDC6";
      n.innerHTML = `<b style="color:var(--green)">${SDA.icon("check", 18)} Demande bien enregistrée auprès de l'agence</b><br>
        <span class="muted">Un conseiller la traite et vous recontacte. Pour aller plus vite, vous pouvez aussi nous l'envoyer par WhatsApp ou e-mail (facultatif).</span>`;
    });
  };
  SDA.store = { read, write, alertes: () => SDA.ALERTES || [] };
  SDA.newRef = (prefix) => {
    const d = new Date(), p = (n) => String(n).padStart(2, "0");
    return `${prefix}-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  };
  SDA.offre = (id) => SDA.OFFRES.find((o) => o.id === id);
  /* Adresse de la page d'une offre (offre.html?id=… pour une offre créée dans l'espace équipe) */
  SDA.offreUrl = (id) => (SDA.PAGES || {})[id] || `offre.html?id=${encodeURIComponent(id)}`;
  SDA.param = (k) => new URLSearchParams(location.search).get(k);
  SDA.waLink = (txt) => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(txt)}`;
  SDA.mailTo = () => [C.email, C.email2].filter(Boolean).join(",");
  SDA.mailLink = (subj, body) => `mailto:${SDA.mailTo()}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
  SDA.fmtDate = (iso) => { try { return new Date(iso + (iso.length === 10 ? "T12:00:00" : "")).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return iso; } };

  /* ---------- Horaires en direct (heure de Guadeloupe) ---------- */
  const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
  const fmtM = (m) => `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`;
  const localNow = () => { try { return new Date(new Date().toLocaleString("en-US", { timeZone: C.timezone })); } catch (e) { return new Date(); } };
  const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const closedOn = (d) => SDA.FERMETURES.find((f) => f.date === isoDay(d));
  const slotsFor = (d) => (closedOn(d) ? [] : SDA.HORAIRES[d.getDay()] || []);
  SDA.hours = function () {
    const now = localNow(), min = now.getHours() * 60 + now.getMinutes();
    const open = slotsFor(now).find((s) => min >= s[0] && min < s[1]);
    let sub = "";
    if (open) sub = `Fermeture à ${fmtM(open[1])}`;
    else {
      for (let k = 0; k < 14; k++) {
        const d = new Date(now); d.setDate(now.getDate() + k);
        const s = slotsFor(d).find((x) => k > 0 || x[0] > min);
        if (s) { sub = `Réouverture ${k === 0 ? "aujourd'hui" : k === 1 ? "demain" : DAYS[d.getDay()].toLowerCase()} à ${fmtM(s[0])}`; break; }
      }
      const f = closedOn(now); if (f) sub = `Fermeture exceptionnelle : ${f.motif} · ${sub}`;
    }
    const rows = [1, 2, 3, 4, 5, 6, 0].map((x) => {
      const s = SDA.HORAIRES[x];
      return { day: DAYS[x], txt: s ? s.map((p) => `${fmtM(p[0])} – ${fmtM(p[1])}`).join(" · ") : "Fermé", today: x === now.getDay(), closed: !s };
    });
    return { open: !!open, label: open ? "Ouvert maintenant" : "Fermé actuellement", sub, rows };
  };
  function paintStatus() {
    const h = SDA.hours();
    $$("[data-status]").forEach((el) => {
      el.className = "status" + (h.open ? " open" : "");
      el.innerHTML = `<span class="dot"></span>${h.label}<small>· ${esc(h.sub)}</small>`;
    });
    $$("[data-hours]").forEach((el) => {
      el.innerHTML = h.rows.map((r) => `<div class="${r.today ? "today" : ""} ${r.closed ? "closed" : ""}"><span>${r.day}${r.today ? " · aujourd'hui" : ""}</span><span>${r.txt}</span></div>`).join("");
    });
  }

  /* ---------- Bandeau d'alerte ---------- */
  function paintAlerts() {
    const box = $("#alerts"); if (!box) return;
    const today = isoDay(localNow());
    let closed = []; try { closed = JSON.parse(sessionStorage.getItem("sda_alert_closed") || "[]"); } catch (e) {}
    const list = SDA.store.alertes().filter((a) => a.actif && (!a.debut || a.debut <= today) && (!a.fin || a.fin >= today) && !closed.includes(a.id));
    // Fermeture exceptionnelle dans les 7 prochains jours : alerte automatique
    const soon = SDA.FERMETURES.filter((f) => f.date >= today && (new Date(f.date) - new Date(today)) / 864e5 <= 7);
    soon.forEach((f) => { if (!closed.includes("f" + f.date)) list.unshift({ id: "f" + f.date, type: "fermeture", titre: "Fermeture exceptionnelle", texte: `le ${SDA.fmtDate(f.date)} (${f.motif}). Joignable par WhatsApp et e-mail.`, lien: "agence.html", lienTexte: "Nos horaires" }); });
    const icon = { info: "info", fermeture: "alert", vigilance: "alert", promo: "gift" };
    box.innerHTML = list.map((a) => `<div class="alert alert-${esc(a.type)}" role="${a.type === "vigilance" || a.type === "fermeture" ? "alert" : "status"}">
      ${I(icon[a.type] || "info")}<span><strong>${esc(a.titre)}</strong> ${esc(a.texte)}</span>
      ${a.lien ? `<a href="${esc(a.lien)}">${esc(a.lienTexte || "En savoir plus")} →</a>` : ""}
      <button class="x" data-close="${esc(a.id)}" aria-label="Masquer cette alerte">${I("x", 18)}</button></div>`).join("");
    $$("[data-close]", box).forEach((b) => b.addEventListener("click", () => {
      closed.push(b.dataset.close); try { sessionStorage.setItem("sda_alert_closed", JSON.stringify(closed)); } catch (e) {}
      paintAlerts();
    }));
  }
  SDA.paintAlerts = paintAlerts;

  /* ---------- Gabarit commun ---------- */
  const NAV = [["index.html", "Accueil"], ["assurances.html", "Nos assurances"], ["devis.html", "Devis"], ["agence.html", "L'agence &amp; RDV"], ["actualites.html", "Actualités"]];
  function layout() {
    const page = location.pathname.split("/").pop() || "index.html";
    const nav = NAV.map(([h, l]) => `<a class="link" href="${h}" ${page === h ? 'aria-current="page"' : ""}>${l}</a>`).join("");
    const top = document.createElement("div");
    top.innerHTML = `
<a class="sr" href="#main">Aller au contenu</a>
<div id="alerts" class="alerts"></div>
<div class="topbar"><div class="wrap">
  <span data-status class="status"></span>
  <span class="row" style="gap:6px 22px">
    <span class="hide-m">${C.adresse[1]} · ${C.adresse[2].replace(", Guadeloupe", "")}</span>
    <a href="tel:${C.telFixeIntl}">${C.telFixe}</a><a href="tel:${C.telMobileIntl}">${C.telMobile}</a>
  </span>
</div></div>
<header class="header">
  <div class="wrap">
    <a class="brand" href="index.html" aria-label="SDA Courtage, accueil"><img src="assets/img/logo.jpg" alt="" width="60" height="60"><span><b><span>SDA</span> Courtage</b><small>Courtier en assurances</small></span></a>
    <nav class="nav" aria-label="Navigation principale">${nav}<a class="btn btn-red" href="devis.html" style="margin-left:8px">Devis gratuit</a></nav>
    <button class="burger" aria-expanded="false" aria-controls="mnav" aria-label="Ouvrir le menu">${I("menu", 22)}</button>
  </div>
  <nav class="mnav" id="mnav" aria-label="Menu mobile">${NAV.map(([h, l]) => `<a href="${h}">${l}</a>`).join("")}<a class="btn btn-red" href="devis.html">Devis gratuit</a></nav>
</header>`;
    document.body.prepend(...top.childNodes);

    const foot = document.createElement("div");
    foot.innerHTML = `
<footer class="footer"><div class="wrap">
  <div class="cols">
    <div style="display:flex;flex-direction:column;gap:14px">
      <a class="brand" href="index.html" style="color:#FBF7F2"><img src="assets/img/logo.jpg" alt="" width="60" height="60"><span><b style="color:#FBF7F2"><span style="color:var(--red-light)">SDA</span> Courtage</b></span></a>
      <em class="serif" style="font-size:18px;color:#FBF7F2">${C.slogan}.</em>
      <span style="font-size:14px">Courtier en assurances · Guadeloupe et Antilles</span>
    </div>
    <div><h4>Particuliers</h4>${SDA.OFFRES.filter((o) => o.cat === "part").slice(0, 6).map((o) => `<a href="${SDA.offreUrl(o.id)}">${o.nom}</a>`).join("")}</div>
    <div><h4>Professionnels</h4>${SDA.OFFRES.filter((o) => o.cat === "pro").map((o) => `<a href="${SDA.offreUrl(o.id)}">${o.nom}</a>`).join("")}<h4 style="margin-top:20px">En ligne</h4><a href="devis.html">Demander un devis</a><a href="assurances.html">Souscrire en ligne</a><a href="agence.html#rdv">Prendre rendez-vous</a></div>
    <div><h4>Contact</h4><span style="display:block;padding:4px 0">${C.adresse.join("<br>")}</span><a href="tel:${C.telFixeIntl}">${C.telFixe}</a><a href="tel:${C.telMobileIntl}">${C.telMobile}</a>${[C.email, C.email2].filter(Boolean).map((e) => `<a href="mailto:${e}">${e}</a>`).join("")}</div>
  </div>
  <div class="legal"><span>© ${new Date().getFullYear()} ${C.nom} · ${C.forme || ""} · ${C.rcs || "SIREN " + C.siren} · Intermédiaire en assurances immatriculé à l'ORIAS n° ${C.orias} (www.orias.fr)</span>
  <span class="row" style="gap:16px"><a href="mentions.html" style="display:inline">Mentions légales &amp; confidentialité</a><a href="admin.html" style="display:inline" rel="nofollow">Espace équipe</a></span></div>
</div></footer>
<div class="fab">
  <a class="wa" href="https://wa.me/${C.whatsapp}" target="_blank" rel="noopener" aria-label="Écrire sur WhatsApp">${I("wa", 26, 'stroke="#fff"')}</a>
  <a class="tel" href="tel:${C.telMobileIntl}" aria-label="Appeler l'agence">${I("phone", 24, 'stroke="#fff"')}</a>
</div>
<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Affiche agrandie"><button aria-label="Fermer">${I("x", 22)}</button><img alt=""></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<div class="cookies" id="cookies" role="dialog" aria-label="Cookies">
  <b>Votre vie privée</b>
  <span>Ce site n'utilise que des stockages techniques nécessaires à son fonctionnement (préférences d'affichage). Aucun traceur publicitaire.</span>
  <div class="row"><button class="btn btn-ink btn-sm" data-ck="ok">J'ai compris</button><a href="mentions.html" class="btn btn-line btn-sm">En savoir plus</a></div>
</div>`;
    document.body.append(...foot.childNodes);

    const burger = $(".burger"), mnav = $("#mnav");
    burger.addEventListener("click", () => { const o = mnav.classList.toggle("open"); burger.setAttribute("aria-expanded", o); });

    const lb = $("#lb");
    SDA.zoom = (src, alt) => { $("img", lb).src = src; $("img", lb).alt = alt || ""; lb.classList.add("open"); $("button", lb).focus(); };
    lb.addEventListener("click", (e) => { if (e.target === lb || e.target.closest("button")) lb.classList.remove("open"); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") lb.classList.remove("open"); });
    document.addEventListener("click", (e) => { const z = e.target.closest("[data-zoom]"); if (z) { e.preventDefault(); SDA.zoom(z.dataset.zoom, z.dataset.alt); } });

    if (!read("sda_cookies", false)) $("#cookies").classList.add("show");
    $("[data-ck]").addEventListener("click", () => { write("sda_cookies", true); $("#cookies").classList.remove("show"); });

    paintAlerts(); paintStatus(); setInterval(paintStatus, 30000);

    // Animations et assistant Courtag'IA, chargés après le contenu de la page
    setTimeout(() => ["js/fx.js", "js/chat.js"].forEach((src) => { const s = document.createElement("script"); s.src = src; s.async = false; document.body.append(s); }));
  }

  SDA.toast = (msg) => { const t = $("#toast"); if (!t) return; t.textContent = msg; t.classList.add("show"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), 3200); };

  /* Carte d'offre réutilisable */
  SDA.offerCard = (o) => `<article class="card">
    <a class="thumb" href="${SDA.offreUrl(o.id)}" tabindex="-1" aria-hidden="true"><img src="${o.img}" alt="" loading="lazy"></a>
    <div class="body">
      <span class="row" style="gap:6px"><span class="tag ${o.cat === "pro" ? "pro" : ""}">${esc(o.tag)}</span>${SDA.promoActive && SDA.promoActive(o) ? `<span class="tag ok">${esc(SDA.promoActive(o).titre)}</span>` : ""}</span>
      <h3><a href="${SDA.offreUrl(o.id)}" style="color:inherit;text-decoration:none">${esc(o.nom)}</a></h3>
      <p>${esc(o.resume)}</p>
      <div class="actions"><a class="btn btn-red btn-sm" href="souscrire.html?offre=${o.id}">Souscrire</a><a class="btn btn-line btn-sm" href="devis.html?offre=${o.id}">Devis</a><a class="btn btn-sm" href="${SDA.offreUrl(o.id)}" style="color:var(--ink)">Détails →</a></div>
    </div></article>`;

  /* Validation de formulaire commune */
  SDA.validate = (scope) => {
    let ok = true, first = null;
    $$("[required]", scope).forEach((el) => {
      const f = el.closest(".f");
      let valid = el.type === "checkbox" ? el.checked : el.type === "radio" ? !!$(`[name="${el.name}"]:checked`, scope) : el.value.trim() !== "";
      if (valid && el.type === "email" && el.value) valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value);
      if (valid && el.dataset.tel !== undefined) valid = el.value.replace(/\D/g, "").length >= 10;
      if (f) f.classList.toggle("has-err", !valid);
      if (!valid) { ok = false; first = first || el; }
    });
    if (first) { first.focus(); first.scrollIntoView({ block: "center", behavior: "smooth" }); }
    return ok;
  };

  SDA.onReady(layout);
})();
