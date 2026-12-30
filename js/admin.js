/* ==========================================================
   SDA COURTAGE — Espace équipe (admin.html)
   Rôles : super_admin > admin > gestionnaire (voir supabase.sql)
   ========================================================== */
(function () {
  const K = SDA.SB || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clone = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
  const TZ = "America/Guadeloupe";
  const todayISO = () => new Date().toLocaleDateString("sv-SE", { timeZone: TZ });
  const fmtDate = (iso) => { if (!iso) return ""; try { return new Date(iso.length === 10 ? iso + "T12:00:00" : iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ }); } catch (e) { return iso; } };
  const fmtDT = (iso) => { try { return new Date(iso).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: TZ }); } catch (e) { return iso; } };
  const toast = (msg, err) => { const t = $("#toast"); t.textContent = msg; t.style.background = err ? "var(--red-dark)" : ""; t.classList.add("show"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), err ? 6000 : 3000); };
  const intl = (tel) => { const d = String(tel || "").replace(/\D/g, ""); if (d.startsWith("590") || d.startsWith("596") || d.startsWith("594") || d.startsWith("262") || d.startsWith("33")) return d; return d.startsWith("0") ? (/^0(690|691|590)/.test(d) ? "590" + d.slice(1) : "33" + d.slice(1)) : d; };
  const RANG = { gestionnaire: 1, admin: 2, super_admin: 3 };
  /* Règle des mots de passe (la même dans la fonction serveur sda-courtage-comptes) */
  const PW_RULES = [[/^.{12,}$/s, "12 caractères minimum"], [/[A-Z]/, "une majuscule"], [/[a-z]/, "une minuscule"], [/[0-9]/, "un chiffre"], [/[^A-Za-z0-9\s]/, "un caractère spécial (ex. - ! ? @ # * .)"]];
  const PW_TEXTE = "12 caractères minimum, avec une majuscule, une minuscule, un chiffre et un caractère spécial";
  const pwOk = (p) => PW_RULES.every(([re]) => re.test(p));
  /* Affiche sous le champ la liste des critères (vert = respecté) et, si besoin, la concordance.
     Renvoie une fonction qui dit si tout est bon. optional : un champ vide est accepté. */
  function pwCheck(input, confirm, optional) {
    const box = document.createElement("div"); box.className = "pw-box";
    box.innerHTML = `<ul class="pw-rules" aria-live="polite">${PW_RULES.map(([, t]) => `<li>${t}</li>`).join("")}${confirm ? "<li data-same>les deux saisies sont identiques</li>" : ""}</ul>
      <label class="check pw-show"><input type="checkbox"> Afficher le mot de passe</label>`;
    (confirm || input).closest(".f").after(box);
    const lis = box.querySelectorAll("li");
    const upd = () => {
      const v = input.value;
      PW_RULES.forEach(([re], i) => lis[i].className = re.test(v) ? "ok" : v ? "ko" : "");
      if (confirm) lis[PW_RULES.length].className = confirm.value ? (confirm.value === v ? "ok" : "ko") : "";
      box.hidden = optional && !v;
    };
    input.addEventListener("input", upd); if (confirm) confirm.addEventListener("input", upd);
    box.querySelector(".pw-show input").onchange = (e) => [input, confirm].forEach((x) => x && (x.type = e.target.checked ? "text" : "password"));
    upd();
    return () => {
      const v = input.value;
      if (optional && !v) return true;
      if (!pwOk(v)) { upd(); box.hidden = false; return false; }
      return !confirm || confirm.value === v;
    };
  }
  const ROLE_LABEL = { super_admin: "Super admin", admin: "Administratrice", gestionnaire: "Gestionnaire" };

  const show = (id) => ["boot", "login", "app"].forEach((x) => ($("#" + x).hidden = x !== id));

  if (!SDA.cloud || !window.supabase) {
    show("login");
    $("#login-form").innerHTML = `<img src="assets/img/logo.jpg" alt="" class="login-logo"><h1 class="h3">Espace équipe</h1>
      <p class="note-box">L'espace équipe fonctionne uniquement sur <b>https://sda-courtage.fr/admin.html</b> (ici : aperçu, sans base de données).</p><a href="index.html" class="hint">← Retour au site</a>`;
    return;
  }

  const sb = window.supabase.createClient(K.url, K.anonKey, { db: { schema: SDA.SCHEMA || "sda_courtage" }, auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  const redirect = location.origin + location.pathname;
  let me = null;          // { email, nom, role }
  let C = {};             // contenu en base { cle: { valeur, modifie_le, modifie_par } }
  let dirty = false;
  const can = (min) => me && RANG[me.role] >= RANG[min];
  const val = (k) => (C[k] ? clone(C[k].valeur) : clone(SDA.DEFAULTS[k] !== undefined ? SDA.DEFAULTS[k] : null));
  window.addEventListener("beforeunload", (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

  async function loadContenu() {
    const { data, error } = await sb.from("contenu").select("cle,valeur,modifie_le,modifie_par");
    if (error) { toast("Lecture du contenu impossible : " + error.message, true); return; }
    C = {}; data.forEach((r) => (C[r.cle] = r));
  }
  async function saveVal(k, v, msg) {
    const { error } = await sb.from("contenu").upsert({ cle: k, valeur: v });
    if (error) { toast("Enregistrement refusé : " + error.message, true); return false; }
    C[k] = { valeur: clone(v), modifie_le: new Date().toISOString(), modifie_par: me.email };
    dirty = false; toast(msg || "Enregistré : c'est en ligne sur le site."); return true;
  }
  /* ---------------- Historique (table journal, voir supabase.sql section 9) ----------------
     Les actions sur les rendez-vous, demandes, contenus et comptes sont notées par la base elle-même.
     Ici, on note seulement ce qui ne passe pas par une table : connexions, mots de passe, sauvegardes… */
  function appareil() {
    const u = navigator.userAgent || "";
    const ipad = /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1);
    const sys = /iPhone/.test(u) ? "iPhone" : ipad ? "iPad" : /Android/.test(u) ? (/Mobile/.test(u) ? "Android (téléphone)" : "Android (tablette)") : /Windows/.test(u) ? "PC Windows" : /Macintosh/.test(u) ? "Mac" : /CrOS/.test(u) ? "Chromebook" : /Linux/.test(u) ? "Linux" : "Appareil inconnu";
    const nav = /Edg\//.test(u) ? "Edge" : /SamsungBrowser/.test(u) ? "Samsung Internet" : /OPR\//.test(u) ? "Opera" : /Firefox|FxiOS/.test(u) ? "Firefox" : /Chrome|CriOS/.test(u) ? "Chrome" : /Safari/.test(u) ? "Safari" : "navigateur inconnu";
    return `${sys} · ${nav}`;
  }
  const journal = (action, cible = null, details = {}) =>
    sb.rpc("journaliser", { p_action: action, p_cible: cible, p_details: details, p_appareil: appareil() }).then(() => {}, () => {});
  const JOURNAL_OUVERT = "sda_journal_ouvert";
  let viaFormulaire = false;

  const stamp = (k) => (C[k] ? `Dernière modification : ${fmtDT(C[k].modifie_le)} par ${esc(C[k].modifie_par || "?")}` : "Contenu par défaut du site (jamais modifié ici).");

  /* ---------------- Connexion ---------------- */
  const msg = (t) => ($("#l-msg").textContent = t);
  $("#l-show").onchange = (e) => ($("#l-pass").type = e.target.checked ? "text" : "password");
  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("#l-email").value.trim().toLowerCase(), password = $("#l-pass").value;
    if (!email) return msg("Indiquez votre e-mail.");
    if (!password) return msg("Indiquez votre mot de passe.");
    msg("Connexion…");
    viaFormulaire = true;
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) msg(error.message === "Invalid login credentials" ? "E-mail ou mot de passe incorrect." : error.message);
  });
  /* Mot de passe oublié : pas d'e-mail automatique (l'expéditeur du projet est commun aux sites).
     La demande est envoyée à l'agence, qui donne un nouveau mot de passe (Équipe → Mot de passe). */
  $("#l-reset").addEventListener("click", async () => {
    const email = $("#l-email").value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return msg("Indiquez d'abord votre e-mail ci-dessus.");
    const C = SDA.CONFIG || {};
    const dest = [C.email || "contact@sda-courtage.fr", C.email2].filter(Boolean);
    const ref = "MDP-" + Date.now().toString(36).toUpperCase().slice(-6);
    const texte = `Bonjour,\n\nJe n'arrive plus à me connecter à l'espace équipe du site (sda-courtage.fr/admin.html).\nMerci de me donner un nouveau mot de passe.\n\nMon identifiant : ${email}\nDemande n° ${ref}`;
    msg("Envoi de la demande…");
    const ok = SDA.db ? await SDA.db.save({ ref, type: "contact", email, offre: "Espace équipe : mot de passe oublié", details: { message: texte } }) : false;
    location.href = `mailto:${dest.join(",")}?subject=${encodeURIComponent("Espace équipe : mot de passe oublié (" + email + ")")}&body=${encodeURIComponent(texte)}`;
    msg((ok ? "Demande enregistrée auprès de l'agence. " : "") + `Envoyez aussi l'e-mail qui vient de s'ouvrir (à ${dest.join(" et ")}). Un nouveau mot de passe vous sera donné ; vous pourrez le changer dans « Mon compte ».`);
  });
  pwCheck($("#np1"), $("#np2"));
  $("#newpass-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const a = $("#np1").value, b = $("#np2").value;
    if (!pwOk(a)) return ($("#np-msg").textContent = "Mot de passe : " + PW_TEXTE + ".");
    if (a !== b) return ($("#np-msg").textContent = "Les deux mots de passe ne correspondent pas.");
    const { error } = await sb.auth.updateUser({ password: a });
    if (error) return ($("#np-msg").textContent = error.message);
    journal("motdepasse.perso", null, { via: "lien de réinitialisation" });
    $("#newpass-form").hidden = true; $("#login-form").hidden = false; toast("Mot de passe enregistré.");
    recovering = false; history.replaceState(null, "", location.pathname); start();
  });
  $("#logout").addEventListener("click", async () => { if (dirty && !confirm("Des modifications ne sont pas enregistrées. Se déconnecter quand même ?")) return; dirty = false; await journal("deconnexion"); sessionStorage.removeItem(JOURNAL_OUVERT); await sb.auth.signOut(); location.hash = ""; location.reload(); });

  let recovering = /type=recovery/.test(location.hash + location.search), starting = false;
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === "PASSWORD_RECOVERY" || (recovering && session)) { recovering = true; show("login"); $("#login-form").hidden = true; $("#newpass-form").hidden = false; return; }
    if (ev === "SIGNED_IN" && !me && !recovering) start();
  });

  async function start() {
    if (starting || me) return; starting = true;
    try { await doStart(); } finally { starting = false; }
  }
  async function doStart() {
    const { data: { session } } = await sb.auth.getSession();
    if (recovering) { show("login"); $("#login-form").hidden = true; $("#newpass-form").hidden = false; return; }
    if (!session) { show("login"); return; }
    const email = (session.user.email || "").toLowerCase();
    const { data, error } = await sb.from("membres").select("email,nom,role,actif").eq("email", email).maybeSingle();
    if (error || !data || !data.actif) {
      if (!error) journal("acces.refuse", null, { suspendu: !!data });
      show("login");
      $("#login-form").innerHTML = `<img src="assets/img/logo.jpg" alt="" class="login-logo"><h1 class="h3">Accès non autorisé</h1>
        <p class="note-box">Le compte <b>${esc(email)}</b> n'a pas (ou plus) accès à l'espace équipe de SDA Courtage. Demandez à l'administratrice de vous ajouter dans « Équipe ».${error ? "<br><small>" + esc(error.message) + "</small>" : ""}</p>
        <button class="btn btn-line" type="button" id="l-out">Se déconnecter</button>`;
      $("#l-out").onclick = async () => { await sb.auth.signOut(); location.reload(); };
      return;
    }
    me = data;
    /* Une ligne par connexion (formulaire) ; si la session était déjà ouverte, une ligne « retour » par onglet */
    if (viaFormulaire || sessionStorage.getItem(JOURNAL_OUVERT) !== me.email) {
      journal(viaFormulaire ? "connexion" : "ouverture");
      sessionStorage.setItem(JOURNAL_OUVERT, me.email); viaFormulaire = false;
    }
    await loadContenu();
    $("#me-line").innerHTML = `<b>${esc(me.nom || me.email)}</b><small>${ROLE_LABEL[me.role]}</small>`;
    $("#me-initials").textContent = (me.nom || me.email).split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join("");
    buildNav(); show("app"); route();
  }

  /* ---------------- Navigation ---------------- */
  const SECTIONS = [
    { id: "accueil", label: "Tableau de bord", min: "gestionnaire", render: viewAccueil },
    { id: "rdv", label: "Rendez-vous", min: "gestionnaire", render: viewRdv },
    { id: "demandes", label: "Demandes", min: "gestionnaire", render: viewDemandes },
    { id: "fiche", label: "Fiche découverte", min: "gestionnaire", render: viewFiche },
    { id: "jeu", label: "Jeu concours", min: "gestionnaire", render: viewJeu },
    { id: "actus", label: "Actualités", group: "Publications", min: "gestionnaire", render: () => viewList("actus") },
    { id: "alertes", label: "Bandeaux d'alerte", group: "Publications", min: "gestionnaire", render: () => viewList("alertes") },
    { id: "campagnes", label: "Affiches / campagnes", group: "Publications", min: "gestionnaire", render: () => viewList("campagnes") },
    { id: "fermetures", label: "Fermetures exceptionnelles", group: "Publications", min: "gestionnaire", render: () => viewList("fermetures") },
    { id: "agence", label: "Coordonnées & horaires", group: "Contenu du site", min: "admin", render: viewAgence },
    { id: "offres", label: "Offres", group: "Contenu du site", min: "admin", render: () => viewList("offres") },
    { id: "faq", label: "Questions fréquentes", group: "Contenu du site", min: "admin", render: () => viewList("faq") },
    { id: "equipe", label: "Équipe & accès", group: "Administration", min: "admin", render: viewEquipe },
    { id: "historique", label: "Historique", group: "Administration", min: "admin", render: viewHistorique },
    { id: "avance", label: "Structure & sauvegardes", group: "Administration", min: "super_admin", render: viewAvance },
    { id: "compte", label: "Mon compte", hidden: true, min: "gestionnaire", render: viewCompte }
  ];
  function buildNav() {
    const items = SECTIONS.filter((s) => can(s.min) && !s.hidden);
    const btn = (s) => `<button type="button" data-go="${s.id}">${esc(s.label)}${s.id === "rdv" ? ' <span class="badge" id="rdv-count" hidden></span>' : ""}${s.id === "demandes" ? ' <span class="badge" id="dem-count" hidden></span>' : ""}</button>`;
    const groups = [...new Set(items.filter((s) => s.group).map((s) => s.group))];
    $("#side-nav").innerHTML = `<div class="adm-nav-in">${items.filter((s) => !s.group).map(btn).join("")}
      ${groups.map((g) => `<div class="nav-group"><button type="button" class="nav-drop" aria-expanded="false">${esc(g)} <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg></button>
        <div class="nav-menu"><span class="nav-menu-t">${esc(g)}</span>${items.filter((s) => s.group === g).map(btn).join("")}</div></div>`).join("")}</div>`;
    const closeMenus = (except) => $$(".nav-group").forEach((n) => { if (n !== except) { n.classList.remove("open"); $(".nav-drop", n).setAttribute("aria-expanded", "false"); } });
    $("#side-nav").addEventListener("click", (e) => {
      const d = e.target.closest(".nav-drop");
      if (d) { const g = d.parentElement; const o = !g.classList.contains("open"); closeMenus(g); g.classList.toggle("open", o); d.setAttribute("aria-expanded", o); return; }
      const b = e.target.closest("[data-go]"); if (!b) return;
      location.hash = b.dataset.go; closeMenus(); $(".adm-top").classList.remove("open"); $(".adm-burger").setAttribute("aria-expanded", "false");
    });
    document.addEventListener("click", (e) => { if (!e.target.closest(".nav-group")) closeMenus(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenus(); });
    $(".adm-burger").onclick = () => { const o = $(".adm-top").classList.toggle("open"); $(".adm-burger").setAttribute("aria-expanded", o); };
    countToday();
  }
  async function countToday() {
    const { count } = await sb.from("demandes").select("id", { count: "exact", head: true }).eq("type", "rdv").eq("date_rdv", todayISO()).neq("statut", "annule");
    const b = $("#rdv-count"); if (b && count) { b.hidden = false; b.textContent = count; }
    const n = await sb.from("demandes").select("id", { count: "exact", head: true }).eq("statut", "nouveau");
    const d = $("#dem-count"); if (d && n.count) { d.hidden = false; d.textContent = n.count; }
  }
  let current = null;
  window.addEventListener("hashchange", () => { if (me) route(); });
  function route() {
    const [id, arg] = (location.hash.slice(1) || "accueil").split("/");
    const sec = SECTIONS.find((s) => s.id === id && can(s.min)) || SECTIONS[0];
    if (current && current !== location.hash && dirty && !confirm("Des modifications ne sont pas enregistrées. Quitter cette page quand même ?")) { history.replaceState(null, "", current); return; }
    dirty = false; current = location.hash;
    $$("#side-nav [data-go]").forEach((b) => b.setAttribute("aria-current", b.dataset.go === sec.id));
    $$("#side-nav .nav-group").forEach((g) => g.classList.toggle("active", !!$(`[data-go="${sec.id}"]`, g)));
    $("#view").innerHTML = '<p class="muted">Chargement…</p>';
    sec.render(arg);
    $("#view").focus({ preventScroll: true }); scrollTo(0, 0);
  }
  const head = (title, text, right = "") => `<div class="v-head"><div><h1>${title}</h1>${text ? `<p>${text}</p>` : ""}</div>${right}</div>`;

  /* ---------------- Tableau de bord ---------------- */
  async function viewAccueil() {
    const v = $("#view"), today = todayISO();
    const jour = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const since = new Date(Date.now() - 13 * 864e5); since.setHours(0, 0, 0, 0);
    const [rdvQ, nouvQ, recQ, lastQ] = await Promise.all([
      sb.from("demandes").select("id,date_rdv,heure_rdv,nom,telephone,offre,statut").eq("type", "rdv").gte("date_rdv", today).neq("statut", "annule").order("date_rdv").order("heure_rdv").limit(6),
      sb.from("demandes").select("id", { count: "exact", head: true }).eq("statut", "nouveau"),
      sb.from("demandes").select("created_at,type").gte("created_at", since.toISOString()).limit(2000),
      sb.from("demandes").select("id,created_at,type,nom,offre,statut,ref").order("created_at", { ascending: false }).limit(6)
    ]);
    const rdvs = rdvQ.data || [], rec = recQ.data || [], last = lastQ.data || [];
    const rdvToday = rdvs.filter((r) => r.date_rdv === today).length;
    /* demandes par jour, 14 derniers jours */
    const days = Array.from({ length: 14 }, (_, i) => jour(new Date(since.getTime() + i * 864e5)));
    const perDay = Object.fromEntries(days.map((d) => [d, 0]));
    rec.forEach((r) => { const d = new Date(r.created_at).toLocaleDateString("sv-SE", { timeZone: TZ }); if (d in perDay) perDay[d]++; });
    const vals = days.map((d) => perDay[d]), max = Math.max(1, ...vals);
    const week = vals.slice(7).reduce((a, b) => a + b, 0), prev = vals.slice(0, 7).reduce((a, b) => a + b, 0);
    const delta = week - prev;
    const now = Date.now();
    const alertes = (val("alertes") || []).filter((a) => a.actif && (!a.debut || a.debut <= today) && (!a.fin || a.fin >= today));
    const ferm = (val("fermetures") || []).filter((f) => f.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
    const short = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
    const h = new Date().getHours();
    const prenom = (me.nom || "").split(" ")[0];
    const tile = (n, label, sub, href, tone = "") => `<a class="kpi ${tone}" href="#${href}"><span class="kpi-l">${label}</span><span class="kpi-n">${n}</span><span class="kpi-s">${sub}</span></a>`;
    v.innerHTML = `<div class="dash-head"><div><p class="dash-date">${esc(fmtDate(today))}</p><h1>${h < 18 ? "Bonjour" : "Bonsoir"}${prenom ? " " + esc(prenom) : ""}</h1></div>
        <div class="row dash-actions"><a class="btn btn-red btn-sm" href="#rdv">+ Rendez-vous</a><a class="btn btn-line btn-sm" href="#fiche">Fiche découverte</a><a class="btn btn-line btn-sm" href="#actus">Publier une actualité</a></div></div>
      <div class="kpis">
        ${tile(rdvToday, "Rendez-vous aujourd'hui", rdvs.length > rdvToday ? `${rdvs.length - rdvToday} à venir ensuite` : "aucun autre prévu", "rdv", rdvToday ? "hot" : "")}
        ${tile(nouvQ.count || 0, "Demandes à traiter", "statut « Nouveau »", "demandes", nouvQ.count ? "hot" : "")}
        ${tile(week, "Demandes sur 7 jours", delta === 0 ? "comme la semaine précédente" : `${delta > 0 ? "+" : "−"}${Math.abs(delta)} par rapport à la semaine précédente`, "demandes")}
        ${tile(alertes.length, "Bandeaux affichés", alertes.length ? esc(alertes.map((a) => a.titre.replace(/\s*:$/, "")).join(" · ")) : "aucun en ce moment", "alertes")}
      </div>
      <div class="dash-grid">
        <section class="dash-card dash-wide"><div class="dash-card-h"><h2>Demandes reçues</h2><span class="muted">14 derniers jours</span></div>
          <div class="bars" role="img" aria-label="Demandes reçues par jour sur 14 jours : ${vals.reduce((a, b) => a + b, 0)} au total">
            ${days.map((d, i) => `<div class="bar-col${d === today ? " is-today" : ""}" tabindex="0" title="${esc(short(d))} : ${vals[i]} demande${vals[i] > 1 ? "s" : ""}"><span class="bar-tip">${vals[i]}</span><span class="bar" style="height:${vals[i] ? Math.max(4, (vals[i] / max) * 100) : 0}%"></span><span class="bar-x">${new Date(d + "T12:00:00").getDate()}</span></div>`).join("")}
          </div></section>
        <section class="dash-card"><div class="dash-card-h"><h2>Prochains rendez-vous</h2><a href="#rdv">Tout voir →</a></div>
          ${rdvs.length ? `<ul class="dash-list">${rdvs.map((r) => `<li><span class="dl-when"><b>${esc(r.heure_rdv || "")}</b><small>${r.date_rdv === today ? "aujourd'hui" : esc(short(r.date_rdv))}</small></span><span class="dl-main"><b>${esc(r.nom || "—")}</b><small>${esc(r.offre || "")}</small></span>${r.telephone ? `<a class="dl-act" href="tel:${esc(r.telephone)}" aria-label="Appeler ${esc(r.nom || "")}">Appeler</a>` : ""}</li>`).join("")}</ul>` : '<p class="dash-empty">Aucun rendez-vous à venir.</p>'}</section>
        <section class="dash-card"><div class="dash-card-h"><h2>Dernières demandes</h2><a href="#demandes">Tout voir →</a></div>
          ${last.length ? `<ul class="dash-list">${last.map((d) => `<li><span class="chip ${d.statut}">${STATUTS.find((s) => s[0] === d.statut)?.[1] || d.statut}</span><span class="dl-main"><b>${esc(d.nom || d.offre || d.ref)}</b><small>${TYPES[d.type] || d.type}${d.offre && d.nom ? " · " + esc(d.offre) : ""}</small></span><small class="muted">${esc(fmtDT(d.created_at))}</small></li>`).join("")}</ul>` : '<p class="dash-empty">Aucune demande pour l\'instant.</p>'}</section>
        <section class="dash-card"><div class="dash-card-h"><h2>Sur le site en ce moment</h2></div>
          <ul class="dash-list">${alertes.map((a) => `<li><span class="dot ${a.type}"></span><span class="dl-main"><b>${esc(a.titre)}</b><small>${esc(a.texte)}</small></span></li>`).join("") || '<li><span class="dl-main"><small>Aucun bandeau affiché.</small></span></li>'}
          ${ferm.map((f) => `<li><span class="dot fermeture"></span><span class="dl-main"><b>Fermé le ${esc(short(f.date))}</b><small>${esc(f.motif || "")}</small></span></li>`).join("")}</ul></section>
      </div>`;
  }

  /* ---------------- Rendez-vous ---------------- */
  const STATUTS = [["nouveau", "Nouveau"], ["confirme", "Confirmé"], ["traite", "Honoré / traité"], ["annule", "Annulé"]];
  const statutSelect = (s, attrs = "") => `<select ${attrs} aria-label="Statut">${STATUTS.map(([v, l]) => `<option value="${v}" ${v === s ? "selected" : ""}>${l}</option>`).join("")}</select>`;
  async function setStatut(id, statut, extra = {}) {
    const { error } = await sb.from("demandes").update(Object.assign({ statut }, extra)).eq("id", id);
    if (error) toast("Modification refusée : " + error.message, true); else toast("Statut mis à jour.");
    return !error;
  }
  async function viewRdv() {
    const passes = sessionStorage.getItem("sda_rdv_passes") === "1";
    let q = sb.from("demandes").select("*").eq("type", "rdv").order("date_rdv", { ascending: !passes }).order("heure_rdv", { ascending: true }).limit(300);
    q = passes ? q.lt("date_rdv", todayISO()) : q.gte("date_rdv", todayISO());
    const { data, error } = await q;
    const v = $("#view");
    v.innerHTML = head("Rendez-vous", "Rendez-vous pris sur le site (et ajoutés par l'équipe). Confirmez-les au client par WhatsApp ou téléphone, puis remplissez la fiche découverte pendant l'entretien.",
      `<div class="row"><button class="btn btn-line btn-sm" id="r-toggle">${passes ? "Voir les rendez-vous à venir" : "Voir les rendez-vous passés"}</button><button class="btn btn-red btn-sm" id="r-add">+ Ajouter un rendez-vous</button></div>`) +
      `<form class="panel-sm" id="r-new" hidden style="margin-bottom:20px"><div class="fgrid">
        <div class="f"><label>Nom et prénom *</label><input class="input" name="nom" required></div>
        <div class="f"><label>Téléphone *</label><input class="input" name="telephone" type="tel" required></div>
        <div class="f"><label>Date *</label><input class="input" name="date_rdv" type="date" required min="${todayISO()}"></div>
        <div class="f"><label>Heure *</label><input class="input" name="heure_rdv" placeholder="9h30" required></div>
        <div class="f"><label>Objet</label><select class="input" name="offre">${val("offres").map((o) => `<option>${esc(o.nom)}</option>`).join("")}<option>Bilan de mes contrats</option><option>Sinistre</option><option>Autre</option></select></div>
        <div class="f"><label>Mode</label><select class="input" name="mode"><option>À l'agence</option><option>Par téléphone</option><option>En visio</option></select></div>
      </div><div class="form-nav"><span></span><button class="btn btn-red btn-sm">Enregistrer le rendez-vous</button></div></form>
      <div id="r-list"></div>`;
    $("#r-toggle").onclick = () => { sessionStorage.setItem("sda_rdv_passes", passes ? "0" : "1"); viewRdv(); };
    $("#r-add").onclick = () => ($("#r-new").hidden = !$("#r-new").hidden);
    $("#r-new").onsubmit = async (e) => {
      e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
      if (!d.nom || !d.telephone || !d.date_rdv || !d.heure_rdv) return toast("Nom, téléphone, date et heure sont obligatoires.", true);
      const ref = "RDV-" + d.date_rdv.slice(2).replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
      const { error } = await sb.from("demandes").insert({ ref, type: "rdv", statut: "confirme", nom: d.nom, telephone: d.telephone, offre: d.offre, date_rdv: d.date_rdv, heure_rdv: d.heure_rdv.replace(":", "h"), details: { Objet: d.offre, Mode: d.mode, "Ajouté par": me.email } });
      if (error) return toast(error.message, true);
      toast("Rendez-vous ajouté."); viewRdv(); countToday();
    };
    const list = $("#r-list");
    if (error) { list.innerHTML = `<p class="note-box">${esc(error.message)}</p>`; return; }
    if (!data.length) { list.innerHTML = `<div class="empty panel-sm">${passes ? "Aucun rendez-vous passé." : "Aucun rendez-vous à venir pour le moment."}</div>`; return; }
    const days = {}; data.forEach((r) => (days[r.date_rdv] = days[r.date_rdv] || []).push(r));
    list.innerHTML = Object.entries(days).map(([d, rows]) => `<section class="day ${d === todayISO() ? "today" : ""}"><h2>${d === todayISO() ? "Aujourd'hui · " : ""}${fmtDate(d)}</h2>
      ${rows.map((r) => {
        const det = r.details || {}, tel = intl(r.telephone);
        return `<div class="rdv" data-id="${r.id}">
          <span class="h">${esc(r.heure_rdv || "")}</span>
          <span class="who"><b>${esc(r.nom || "")}</b><span>${esc(r.offre || det.Objet || "")} · ${esc(det.Mode || "")} · ${esc(r.telephone || "")} · <span class="chip ${r.statut}">${esc(STATUTS.find((s) => s[0] === r.statut)[1])}</span>${r.note_interne ? ` · <i>${esc(r.note_interne)}</i>` : ""}</span></span>
          <span class="acts">
            ${statutSelect(r.statut, 'data-statut')}
            <a class="btn btn-sm btn-red" href="#fiche/${r.id}">Fiche découverte</a>
            ${tel ? `<a class="btn btn-sm btn-green" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(`Bonjour ${r.nom || ""}, SDA Courtage vous confirme votre rendez-vous du ${fmtDate(r.date_rdv)} à ${r.heure_rdv} (${det.Mode || "à l'agence"}). À bientôt !`)}">WhatsApp</a>
            <a class="btn btn-sm btn-line" href="tel:+${tel}">Appeler</a>` : ""}
            <button class="btn btn-sm" style="color:var(--ink)" data-note>Note</button>
          </span></div>`;
      }).join("")}</section>`).join("");
    list.addEventListener("change", (e) => { const s = e.target.closest("[data-statut]"); if (s) setStatut(s.closest("[data-id]").dataset.id, s.value).then(countToday); });
    list.addEventListener("click", async (e) => {
      if (!e.target.closest("[data-note]")) return;
      const id = e.target.closest("[data-id]").dataset.id, r = data.find((x) => x.id === id);
      const n = prompt("Note interne (visible uniquement par l'équipe) :", r.note_interne || ""); if (n === null) return;
      if (await setStatut(id, r.statut, { note_interne: n })) viewRdv();
    });
  }

  /* ---------------- Demandes ---------------- */
  const TYPES = { rdv: "Rendez-vous", devis: "Devis", souscription: "Souscription", contact: "Contact" };
  async function viewDemandes() {
    const v = $("#view");
    const st = JSON.parse(sessionStorage.getItem("sda_dem_f") || '{"type":"","statut":"","q":""}');
    v.innerHTML = head("Demandes reçues", "Toutes les demandes envoyées depuis le site : devis, souscriptions, rendez-vous et messages. Cliquez sur une ligne pour voir le détail.") +
      `<div class="filters-bar">
        <select class="input" id="d-type"><option value="">Tous les types</option>${Object.entries(TYPES).map(([k, l]) => `<option value="${k}" ${st.type === k ? "selected" : ""}>${l}</option>`).join("")}</select>
        <select class="input" id="d-statut"><option value="">Tous les statuts</option>${STATUTS.map(([k, l]) => `<option value="${k}" ${st.statut === k ? "selected" : ""}>${l}</option>`).join("")}</select>
        <input class="input" id="d-q" type="search" placeholder="Nom, téléphone, n° de dossier…" value="${esc(st.q)}" style="flex:1;min-width:200px">
      </div><div class="table-box"><table><thead><tr><th>Reçue le</th><th>Type</th><th>N°</th><th>Nom</th><th>Téléphone</th><th>Objet</th><th>Statut</th></tr></thead><tbody id="d-body"><tr><td colspan="7">Chargement…</td></tr></tbody></table></div>`;
    const load = async () => {
      const f = { type: $("#d-type").value, statut: $("#d-statut").value, q: $("#d-q").value.trim() };
      sessionStorage.setItem("sda_dem_f", JSON.stringify(f));
      let q = sb.from("demandes").select("*").order("created_at", { ascending: false }).limit(300);
      if (f.type) q = q.eq("type", f.type);
      if (f.statut) q = q.eq("statut", f.statut);
      if (f.q) { const s = f.q.replace(/[,()%]/g, " ").trim(); q = q.or(`nom.ilike.%${s}%,telephone.ilike.%${s}%,ref.ilike.%${s}%,email.ilike.%${s}%`); }
      const { data, error } = await q;
      const body = $("#d-body");
      if (error) { body.innerHTML = `<tr><td colspan="7">${esc(error.message)}</td></tr>`; return; }
      if (!data.length) { body.innerHTML = `<tr><td colspan="7" class="empty">Aucune demande.</td></tr>`; return; }
      body.innerHTML = data.map((r) => `<tr class="dem-row" data-id="${r.id}"><td>${fmtDT(r.created_at)}</td><td><span class="chip ${r.type === "rdv" ? "rdv" : ""}">${TYPES[r.type]}</span></td><td><code>${esc(r.ref)}</code></td><td><b>${esc(r.nom || "")}</b></td><td>${esc(r.telephone || "")}</td><td>${esc(r.offre || "")}${r.date_rdv ? `<br><small>${esc(r.date_rdv)} ${esc(r.heure_rdv || "")}</small>` : ""}</td><td><span class="chip ${r.statut}">${STATUTS.find((s) => s[0] === r.statut)[1]}</span></td></tr>`).join("");
      body.onclick = (e) => {
        const tr = e.target.closest(".dem-row"); if (!tr) return;
        const nx = tr.nextElementSibling; if (nx && nx.classList.contains("dem-detail")) { nx.remove(); return; }
        const r = data.find((x) => x.id === tr.dataset.id), tel = intl(r.telephone);
        tr.insertAdjacentHTML("afterend", `<tr class="dem-detail"><td colspan="7"><div style="display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:20px" class="dd">
          <dl class="recap" style="background:#fff">${Object.entries(r.details || {}).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(typeof v === "object" ? JSON.stringify(v) : v)}</dd></div>`).join("")}${r.email ? `<div><dt>E-mail</dt><dd>${esc(r.email)}</dd></div>` : ""}</dl>
          <div style="display:flex;flex-direction:column;gap:10px">
            <label>Statut</label>${statutSelect(r.statut, 'class="input" data-s')}
            <label>Note interne</label><textarea class="input" data-n>${esc(r.note_interne || "")}</textarea>
            <div class="row"><button class="btn btn-red btn-sm" data-save>Enregistrer</button>
              ${tel ? `<a class="btn btn-green btn-sm" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(`Bonjour ${r.nom || ""}, SDA Courtage au sujet de votre demande n° ${r.ref}.`)}">WhatsApp</a><a class="btn btn-line btn-sm" href="tel:+${tel}">Appeler</a>` : ""}
              ${r.email ? `<a class="btn btn-line btn-sm" href="mailto:${esc(r.email)}?subject=${encodeURIComponent("SDA Courtage — demande " + r.ref)}">E-mail</a>` : ""}
              ${r.type === "rdv" ? `<a class="btn btn-sm btn-line" href="#fiche/${r.id}">Fiche découverte</a>` : ""}
              ${can("admin") ? `<button class="btn btn-sm" style="color:var(--red)" data-del>Supprimer</button>` : ""}</div>
            ${r.traite_par ? `<small class="muted">Modifiée le ${fmtDT(r.modifie_le)} par ${esc(r.traite_par)}</small>` : ""}
          </div></div></td></tr>`);
        const d = tr.nextElementSibling;
        $("[data-save]", d).onclick = async () => { if (await setStatut(r.id, $("[data-s]", d).value, { note_interne: $("[data-n]", d).value })) load(); };
        const del = $("[data-del]", d); if (del) del.onclick = async () => {
          if (!confirm(`Supprimer définitivement la demande ${r.ref} ?`)) return;
          const { error } = await sb.from("demandes").delete().eq("id", r.id);
          if (error) toast(error.message, true); else { toast("Demande supprimée."); load(); }
        };
      };
    };
    let t; ["d-type", "d-statut"].forEach((id) => ($("#" + id).onchange = load));
    $("#d-q").oninput = () => { clearTimeout(t); t = setTimeout(load, 300); };
    load();
  }

  /* ---------------- Fiche « Découverte des besoins » ----------------
     Remplie pendant le rendez-vous, puis imprimée / enregistrée en PDF
     pour être classée dans l'outil de gestion de l'agence.
     Elle n'est PAS archivée sur le site (choix de la gérante). */
  const BESOINS = ["Auto", "Moto", "Habitation", "Santé", "Prévoyance", "Professionnel"];
  const SITUATIONS = ["Célibataire", "Marié(e)", "Divorcé(e)", "En concubinage"];
  const DRAFT = "sda_fiche_brouillon";
  async function viewFiche(rdvId) {
    let rdv = null;
    if (rdvId) { const { data } = await sb.from("demandes").select("*").eq("id", rdvId).maybeSingle(); rdv = data; }
    let d = {};
    try { d = JSON.parse(sessionStorage.getItem(DRAFT) || "{}"); } catch (e) {}
    if (rdv && d._rdv !== rdv.id) d = { _rdv: rdv.id, nom: rdv.nom || "", tel: rdv.telephone || "", email: rdv.email || "" };
    const chk = (name, v, type = "checkbox") => `<label class="choice"><input type="${type}" name="${name}" value="${esc(v)}" ${[].concat(d[name] || []).includes(v) ? "checked" : ""}><span>${esc(v)}</span></label>`;
    const v = $("#view");
    v.innerHTML = head("Découverte des besoins", "À remplir avec le client pendant le rendez-vous. Ensuite : <b>Imprimer / PDF</b> pour la classer dans votre outil de gestion. La fiche n'est pas conservée sur le site.",
      rdv ? `<span class="chip rdv">RDV du ${esc(rdv.date_rdv)} à ${esc(rdv.heure_rdv || "")} · ${esc(rdv.ref)}</span>` : "") +
      `<form class="panel fiche" id="fiche" novalidate autocomplete="off">
        <h2>Vos coordonnées</h2>
        <div class="fgrid">
          <div class="f full"><label for="fi-nom">Nom et prénom</label><input class="input" id="fi-nom" name="nom" value="${esc(d.nom || "")}"></div>
          <div class="f"><label for="fi-naiss">Date de naissance</label><input class="input" type="date" id="fi-naiss" name="naiss" value="${esc(d.naiss || "")}"></div>
          <div class="f"><label for="fi-enf">Nombre d'enfants à charge</label><input class="input" type="number" min="0" id="fi-enf" name="enfants" value="${esc(d.enfants || "")}"></div>
          <div class="f full"><span class="lbl">Situation familiale</span><div class="pills">${SITUATIONS.map((s) => chk("situation", s, "radio")).join("")}</div></div>
          <div class="f full"><label for="fi-prof">Profession</label><input class="input" id="fi-prof" name="profession" value="${esc(d.profession || "")}"></div>
          <div class="f"><label for="fi-tel">Téléphone</label><input class="input" type="tel" id="fi-tel" name="tel" value="${esc(d.tel || "")}"></div>
          <div class="f"><label for="fi-email">E-mail</label><input class="input" type="email" id="fi-email" name="email" value="${esc(d.email || "")}"></div>
        </div>
        <h2>Vos besoins</h2>
        <div class="f"><span class="lbl">Que souhaitez-vous faire ?</span><div class="choices">${BESOINS.map((b) => chk("souhaite", b)).join("")}</div></div>
        <div class="f"><label for="fi-autre">Autres</label><input class="input" id="fi-autre" name="autre" value="${esc(d.autre || "")}"></div>
        <div class="f"><span class="lbl">Qu'est-ce que vous n'avez pas ?</span><div class="choices">${BESOINS.map((b) => chk("napas", b)).join("")}</div></div>
        <div class="f"><span class="lbl">Souhaitez-vous qu'on vous fasse une proposition sur ce que vous n'avez pas ?</span><div class="pills">${chk("proposition", "Non", "radio")}${chk("proposition", "Oui", "radio")}</div></div>
        <div class="f" id="fi-prod-wrap"><label for="fi-prod">Si oui, quel produit ?</label><textarea class="input" id="fi-prod" name="produit">${esc(d.produit || "")}</textarea></div>
        <div class="f"><label for="fi-notes">Notes du conseiller (facultatif)</label><textarea class="input" id="fi-notes" name="notes">${esc(d.notes || "")}</textarea></div>
        <div class="v-bar">
          <span class="hint" style="margin-right:auto">Brouillon gardé sur cet appareil jusqu'à la fermeture de l'onglet.</span>
          <button type="button" class="btn btn-sm" style="color:var(--ink)" id="fi-clear">Nouvelle fiche</button>
          <button type="button" class="btn btn-line btn-sm" id="fi-copy">Copier le texte</button>
          <button type="button" class="btn btn-line btn-sm" id="fi-mail">Envoyer au client</button>
          ${rdv ? `<button type="button" class="btn btn-ink btn-sm" id="fi-done">RDV honoré</button>` : ""}
          <button type="button" class="btn btn-red" id="fi-print">Imprimer / PDF</button>
        </div>
      </form>`;
    const form = $("#fiche");
    const read = () => {
      const o = { _rdv: d._rdv }; const fd = new FormData(form);
      ["nom", "naiss", "enfants", "profession", "tel", "email", "autre", "produit", "notes", "situation", "proposition"].forEach((k) => (o[k] = (fd.get(k) || "").toString().trim()));
      o.souhaite = fd.getAll("souhaite"); o.napas = fd.getAll("napas"); return o;
    };
    const sync = () => { d = read(); try { sessionStorage.setItem(DRAFT, JSON.stringify(d)); } catch (e) {} $("#fi-prod-wrap").style.opacity = d.proposition === "Non" ? ".45" : "1"; };
    form.addEventListener("input", sync); form.addEventListener("change", sync); sync();
    const texte = () => {
      const x = read(), L = [];
      L.push("DÉCOUVERTE DES BESOINS — SDA Courtage", `Date : ${new Date().toLocaleDateString("fr-FR", { timeZone: TZ })} · Conseiller : ${me.nom || me.email}`, "", "VOS COORDONNÉES");
      L.push(`Nom et prénom : ${x.nom}`, `Date de naissance : ${x.naiss ? new Date(x.naiss + "T12:00").toLocaleDateString("fr-FR") : ""}`, `Situation familiale : ${x.situation}`, `Nombre d'enfants à charge : ${x.enfants}`, `Profession : ${x.profession}`, `Téléphone : ${x.tel}`, `E-mail : ${x.email}`, "", "VOS BESOINS");
      L.push(`Que souhaitez-vous faire ? ${x.souhaite.join(", ")}${x.autre ? " — Autres : " + x.autre : ""}`, `Qu'est-ce que vous n'avez pas ? ${x.napas.join(", ")}`, `Proposition sur ce que vous n'avez pas : ${x.proposition}`);
      if (x.proposition !== "Non") L.push(`Produit : ${x.produit}`);
      if (x.notes) L.push("", "Notes du conseiller :", x.notes);
      return L.join("\n");
    };
    $("#fi-copy").onclick = async () => { try { await navigator.clipboard.writeText(texte()); toast("Texte copié : collez-le dans votre outil de gestion."); } catch (e) { prompt("Copiez le texte :", texte()); } };
    $("#fi-mail").onclick = () => { const x = read(); location.href = `mailto:${encodeURIComponent(x.email)}?cc=${encodeURIComponent(val("config").email)}&subject=${encodeURIComponent("SDA Courtage — votre découverte des besoins")}&body=${encodeURIComponent("Bonjour,\n\nVoici le récapitulatif de notre rendez-vous.\n\n" + texte() + "\n\nBien cordialement,\nSDA Courtage")}`; };
    $("#fi-clear").onclick = () => { if (!confirm("Effacer la fiche et en commencer une nouvelle ?")) return; sessionStorage.removeItem(DRAFT); location.hash = "fiche"; if (!rdvId) viewFiche(); };
    if ($("#fi-done")) $("#fi-done").onclick = () => setStatut(rdv.id, "traite", { note_interne: [rdv.note_interne, "Fiche découverte remplie"].filter(Boolean).join(" · ") });
    $("#fi-print").onclick = () => { journal("fiche.imprimee", rdv ? rdv.ref : null); buildPrint(read()); document.body.classList.add("printing"); setTimeout(() => { window.print(); }, 50); };
    window.onafterprint = () => document.body.classList.remove("printing");
  }
  function buildPrint(x) {
    const cfg = val("config"), box = (on) => (on ? "☒" : "☐");
    const opts = (list, sel) => list.map((b) => `<span>${box([].concat(sel || []).includes(b))} ${esc(b)}</span>`).join("");
    $("#fiche-print").innerHTML = `
      <div class="fp-head"><h1>Découverte des besoins</h1><img src="assets/img/logo.jpg" alt=""></div>
      <div class="fp-sec">Vos coordonnées</div>
      <p class="fp-l">Nom et prénom : <span>${esc(x.nom)}</span></p>
      <p class="fp-l">Date de naissance : <span>${x.naiss ? new Date(x.naiss + "T12:00").toLocaleDateString("fr-FR") : ""}</span></p>
      <p class="fp-l">Situation familiale :</p><div class="fp-opts">${opts(SITUATIONS, x.situation)}</div>
      <p class="fp-l">Nombre d'enfants à charge : <span>${esc(x.enfants)}</span></p>
      <p class="fp-l">Profession : <span>${esc(x.profession)}</span></p>
      <div class="fp-2"><p class="fp-l">Téléphone : <span>${esc(x.tel)}</span></p><p class="fp-l">Email : <span>${esc(x.email)}</span></p></div>
      <div class="fp-sec">Vos besoins</div>
      <p class="fp-l">Que souhaitez-vous faire ?</p><div class="fp-opts">${opts(BESOINS, x.souhaite)}</div>
      <div class="fp-opts">${box(!!x.autre)} Autres : ${esc(x.autre)}</div>
      <p class="fp-l">Qu'est-ce que vous n'avez pas ?</p><div class="fp-opts">${opts(BESOINS, x.napas)}</div>
      <p class="fp-l">Souhaitez-vous qu'on vous fasse une proposition sur ce que vous n'avez pas ?</p><div class="fp-opts">${opts(["Non", "Oui"], x.proposition)}</div>
      <p class="fp-l">Si oui quel produit ? <span>${esc(x.proposition === "Non" ? "" : x.produit)}</span></p>
      ${x.notes ? `<p class="fp-l">Notes du conseiller :</p><div class="fp-notes">${esc(x.notes)}</div>` : ""}
      <p class="fp-meta">Fiche remplie le ${new Date().toLocaleDateString("fr-FR", { timeZone: TZ })} avec ${esc(me.nom || me.email)}.</p>
      <div class="fp-foot"><b>SDA COURTAGE</b> - ${esc(cfg.forme || "Société par actions simplifiée au capital de 1 000 €")}. Entreprise régie par le Code des Assurances - ${esc(cfg.rcs || "")}<br>
      Intermédiaire en assurances immatriculé à l'ORIAS sous le n°${esc(cfg.orias)} (www.orias.fr)<br>Siège social ${esc((cfg.adresse || []).join(" ").replace(", Guadeloupe", ""))}</div>`;
  }

  /* ---------------- Jeu concours ---------------- */
  async function viewJeu() {
    const offres = val("offres"), withPromo = offres.filter((o) => o.promo && o.promo.titre);
    const v = $("#view");
    if (!withPromo.length) { v.innerHTML = head("Jeu concours", "") + `<div class="empty panel-sm">Aucun jeu concours en cours. Une administratrice peut en créer un dans « Offres » (rubrique Promotion).</div>`; return; }
    const o = withPromo[0], p = o.promo, d1 = p.jeuDebut || p.debut, d2 = p.jeuFin || p.fin;
    const tirages = val("tirages") || [];
    v.innerHTML = head(esc(p.titre), `Participants : demandes de souscription « ${esc(o.nom)} » reçues sur le site du <b>${fmtDate(d1)}</b> au <b>${fmtDate(d2)}</b> inclus. Avant d'annoncer le gagnant, vérifiez que son contrat est bien conclu.`) +
      `<div class="grid g2" style="align-items:start;gap:20px">
        <div class="panel-sm"><div class="row between"><b id="j-count">Chargement…</b><label class="check" style="font-size:14px"><input type="checkbox" id="j-only" checked> Contrats conclus uniquement (statut « traité »)</label></div>
          <div class="table-box" style="margin-top:12px;max-height:460px;overflow:auto"><table><thead><tr><th>Date</th><th>N°</th><th>Nom</th><th>Statut</th></tr></thead><tbody id="j-body"></tbody></table></div>
          <p class="hint">Pour valider une participation : Demandes → ouvrir la souscription → statut « Honoré / traité » quand le contrat est signé.</p></div>
        <div style="display:flex;flex-direction:column;gap:16px">
          <div class="winner" id="j-win"><span>Tirage au sort</span><b>?</b><span class="muted" style="color:#CFC6BD">Prévu le ${fmtDate(d2)}</span></div>
          <button class="btn btn-red btn-lg" id="j-go">Lancer le tirage au sort</button>
          <div class="panel-sm"><b>Historique des tirages</b>${tirages.length ? `<ul>${tirages.slice().reverse().map((t) => `<li>${fmtDT(t.date)} : <b>${esc(t.gagnant.nom)}</b> (${esc(t.gagnant.ref)}, ${esc(t.gagnant.telephone || "")}) parmi ${t.participants} participant(s), par ${esc(t.par)}</li>`).join("")}</ul>` : '<p class="muted" style="margin:6px 0 0">Aucun tirage pour le moment.</p>'}</div>
        </div></div>`;
    let rows = [];
    const load = async () => {
      let q = sb.from("demandes").select("id,created_at,ref,nom,telephone,statut").eq("type", "souscription").eq("offre", o.id)
        .gte("created_at", d1 + "T00:00:00-04:00").lte("created_at", d2 + "T23:59:59-04:00").neq("statut", "annule").order("created_at");
      if ($("#j-only").checked) q = q.eq("statut", "traite");
      const { data, error } = await q; if (error) return toast(error.message, true);
      rows = data;
      $("#j-count").textContent = `${rows.length} participant${rows.length > 1 ? "s" : ""}`;
      $("#j-body").innerHTML = rows.map((r) => `<tr><td>${fmtDT(r.created_at)}</td><td><code>${esc(r.ref)}</code></td><td>${esc(r.nom)}</td><td><span class="chip ${r.statut}">${STATUTS.find((s) => s[0] === r.statut)[1]}</span></td></tr>`).join("") || `<tr><td colspan="4" class="empty">Aucun participant pour l'instant.</td></tr>`;
    };
    $("#j-only").onchange = load; await load();
    $("#j-go").onclick = async () => {
      if (!rows.length) return toast("Aucun participant.", true);
      if (!confirm(`Lancer le tirage parmi ${rows.length} participant(s) ? Le résultat sera enregistré.`)) return;
      const w = $("#j-win b"); w.classList.add("spin");
      for (let i = 0; i < 18; i++) { w.textContent = rows[Math.floor(Math.random() * rows.length)].nom; await new Promise((r) => setTimeout(r, 90)); }
      const a = new Uint32Array(1); crypto.getRandomValues(a);
      const g = rows[a[0] % rows.length]; w.classList.remove("spin"); w.textContent = g.nom;
      $("#j-win span:last-child").textContent = `${g.ref} · ${g.telephone || ""}`;
      tirages.push({ date: new Date().toISOString(), jeu: p.titre, gagnant: { ref: g.ref, nom: g.nom, telephone: g.telephone }, participants: rows.length, par: me.email });
      await saveVal("tirages", tirages, "Tirage enregistré.");
    };
  }

  /* ---------------- Éditeur générique de listes ---------------- */
  const today = () => todayISO();
  const LISTS = {
    actus: { title: "Actualités", text: "Les actualités apparaissent sur la page Actualités et la plus récente sur l'accueil. Triées automatiquement par date (plus récente en premier).",
      label: (x) => `${x.date || ""} · ${x.titre || "(sans titre)"}`, img: (x) => x.img, sort: (a, b) => (b.date || "").localeCompare(a.date || ""),
      neu: () => ({ date: today(), titre: "", texte: "", img: "" }),
      fields: [["date", "Date", "date"], ["titre", "Titre", "text", { full: true }], ["texte", "Texte", "textarea", { full: true }], ["img", "Affiche / image", "image", { full: true }], ["lien", "Lien du bouton (facultatif)", "text", { hint: "Ex. souscrire.html?offre=obseques ou devis.html" }], ["lienTexte", "Texte du bouton", "text", { hint: "Ex. Je participe" }]] },
    alertes: { title: "Bandeaux d'alerte", text: "Bandeau affiché en haut de toutes les pages, entre les dates choisies. Types : info (noir), fermeture (rouge), vigilance (jaune), promo (vert).",
      label: (x) => `${x.titre || ""} ${x.texte || ""}`, off: (x) => !x.actif || (x.fin && x.fin < today()),
      neu: () => ({ id: "a" + Date.now(), type: "info", titre: "", texte: "", lien: "", lienTexte: "", debut: today(), fin: "", actif: true }),
      fields: [["type", "Type", "select", { options: [["info", "Info"], ["fermeture", "Fermeture"], ["vigilance", "Vigilance (cyclone…)"], ["promo", "Promotion"]] }], ["actif", "Affiché", "bool"], ["titre", "Titre (en gras)", "text"], ["texte", "Texte", "text"], ["lien", "Lien (facultatif)", "text"], ["lienTexte", "Texte du lien", "text"], ["debut", "Du", "date"], ["fin", "Au (inclus)", "date"]] },
    campagnes: { title: "Affiches / campagnes", text: "Galerie d'affiches de la page Actualités. Glissez l'ordre avec les flèches.",
      label: (x) => x.titre || "(sans titre)", img: (x) => x.img, neu: () => ({ titre: "", img: "" }),
      fields: [["titre", "Titre", "text", { full: true }], ["img", "Affiche", "image", { full: true }]] },
    fermetures: { title: "Fermetures exceptionnelles", text: "L'agence apparaît fermée ces jours-là (horaires, prise de rendez-vous) et un bandeau rouge s'affiche automatiquement 7 jours avant.",
      label: (x) => `${x.date ? fmtDate(x.date) : "?"} · ${x.motif || ""}`, off: (x) => x.date && x.date < today(), sort: (a, b) => (a.date || "").localeCompare(b.date || ""),
      neu: () => ({ date: "", motif: "" }), fields: [["date", "Date", "date"], ["motif", "Motif", "text"]] },
    faq: { title: "Questions fréquentes", text: "Les 5 premières questions s'affichent sur l'accueil.",
      label: (x) => x.q || "(question)", neu: () => ({ q: "", r: "" }), fields: [["q", "Question", "text", { full: true }], ["r", "Réponse", "textarea", { full: true }]] },
    offres: { title: "Offres d'assurance", text: "Textes, affiches, formules et pièces à fournir de chaque offre. La rubrique « Promotion » affiche un encart sur la fiche de l'offre (ex. jeu concours) entre les dates choisies. Les questions posées dans les formulaires dépendent de la structure du site (super admin).",
      label: (x) => `${x.nom}${x.promo && x.promo.titre ? " · " + x.promo.titre : ""}`, img: (x) => x.img,
      neu: () => ({ id: "offre-" + Date.now().toString(36), nom: "Nouvelle offre", court: "", cat: "part", tag: "Particuliers", accroche: "", resume: "", texte: "", img: "", pieces: [], formules: [], questions: [] }),
      fields: [["nom", "Nom", "text"], ["cat", "Catégorie", "select", { options: [["part", "Particuliers"], ["pro", "Professionnels"]] }], ["tag", "Étiquette", "text"], ["accroche", "Accroche (titre de la fiche)", "text"],
        ["resume", "Résumé (cartes)", "textarea", { full: true }], ["texte", "Texte de présentation", "textarea", { full: true }], ["img", "Affiche", "image", { full: true }],
        ["pieces", "Pièces à fournir (une par ligne)", "lines", { full: true }], ["formules", "Formules", "formules", { full: true, hint: "Une formule par ligne : Nom : garantie 1 ; garantie 2. Ajoutez * après le nom pour « La plus choisie ». Ex. Tiers + * : Bris de glace ; Vol" }],
        ["promo.titre", "Promotion — titre (vide = aucune)", "text"], ["promo.img", "Promotion — affiche", "image"], ["promo.texte", "Promotion — texte", "textarea", { full: true }],
        ["promo.debut", "Promotion affichée du", "date"], ["promo.fin", "au", "date"], ["promo.jeuDebut", "Jeu concours — souscriptions comptées du", "date"], ["promo.jeuFin", "au", "date"]] }
  };
  const getP = (o, k) => k.split(".").reduce((a, p) => (a == null ? a : a[p]), o);
  const setP = (o, k, v) => { const ps = k.split("."); let a = o; ps.slice(0, -1).forEach((p) => { if (a[p] == null || typeof a[p] !== "object") a[p] = {}; a = a[p]; }); a[ps[ps.length - 1]] = v; };
  const fmtFormules = (fs) => (fs || []).map((f) => `${f.nom}${f.best ? " *" : ""} : ${(f.gar || []).join(" ; ")}`).join("\n");
  const parseFormules = (t) => t.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.indexOf(":"); let nom = (i < 0 ? l : l.slice(0, i)).trim(); const best = /\*\s*$/.test(nom); nom = nom.replace(/\*\s*$/, "").trim(); const f = { nom, gar: i < 0 ? [] : l.slice(i + 1).split(";").map((g) => g.trim()).filter(Boolean) }; if (best) f.best = true; return f; });

  function fieldHTML([k, label, type, opt = {}], x, i) {
    const v = getP(x, k), id = `f${i}-${k.replace(".", "_")}`, cls = `f ${opt.full || type === "textarea" ? "full" : ""}`;
    const hint = opt.hint ? `<span class="hint">${esc(opt.hint)}</span>` : "";
    if (type === "bool") return `<div class="${cls}"><span class="lbl">${esc(label)}</span><label class="check"><input type="checkbox" data-k="${k}" data-t="bool" ${v ? "checked" : ""}> Oui</label></div>`;
    if (type === "select") return `<div class="${cls}"><label for="${id}">${esc(label)}</label><select class="input" id="${id}" data-k="${k}">${opt.options.map(([a, b]) => `<option value="${a}" ${a === v ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>${hint}</div>`;
    if (type === "textarea" || type === "lines" || type === "formules") {
      const tv = type === "lines" ? (v || []).join("\n") : type === "formules" ? fmtFormules(v) : v || "";
      return `<div class="${cls}"><label for="${id}">${esc(label)}</label><textarea class="input" id="${id}" data-k="${k}" data-t="${type}">${esc(tv)}</textarea>${hint}</div>`;
    }
    if (type === "image") return `<div class="${cls}"><label for="${id}">${esc(label)}</label><div class="img-field"><img src="${esc(v || "")}" alt="" data-prev ${v ? "" : 'style="visibility:hidden"'}><input class="input" id="${id}" data-k="${k}" value="${esc(v || "")}" placeholder="assets/img/… ou téléversez une image"><span class="btn btn-line btn-sm up-btn">Téléverser<input type="file" accept="image/*" data-up></span></div>${hint}</div>`;
    return `<div class="${cls}"><label for="${id}">${esc(label)}</label><input class="input" id="${id}" type="${type === "date" ? "date" : "text"}" data-k="${k}" value="${esc(v || "")}">${hint}</div>`;
  }
  function readItem(el, base) {
    const x = clone(base);
    $$("[data-k]", el).forEach((inp) => {
      const k = inp.dataset.k, t = inp.dataset.t;
      let v = t === "bool" ? inp.checked : inp.value;
      if (t === "lines") v = v.split("\n").map((s) => s.trim()).filter(Boolean);
      else if (t === "formules") v = parseFormules(v);
      else if (typeof v === "string") v = v.trim();
      setP(x, k, v);
    });
    if (x.promo && !x.promo.titre) delete x.promo;
    return x;
  }

  /* Téléversement d'image (redimensionnée à 1600 px max) vers le stockage Supabase */
  async function upload(file) {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
    const s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.86));
    const name = `publications/${Date.now()}-${file.name.replace(/\.[^.]+$/, "").normalize("NFD").replace(/[^\w-]+/g, "-").slice(0, 40)}.jpg`;
    const { error } = await sb.storage.from(K.bucket || "sda-courtage").upload(name, blob, { contentType: "image/jpeg", upsert: false });
    if (error) throw error;
    journal("image.televersee", name);
    return sb.storage.from(K.bucket || "sda-courtage").getPublicUrl(name).data.publicUrl;
  }

  function viewList(key) {
    const cfg = LISTS[key]; let items = val(key) || [];
    const v = $("#view");
    const render = () => {
      v.innerHTML = head(cfg.title, cfg.text, `<button class="btn btn-red btn-sm" id="l-add">+ Ajouter</button>`) +
        `<p class="hint" style="margin:-12px 0 16px">${stamp(key)}</p><div class="items" id="items">${items.map((x, i) => `
          <details class="item ${cfg.off && cfg.off(x) ? "off" : ""}" data-i="${i}" ${x.__open ? "open" : ""}>
            <summary>${cfg.img ? `<img src="${esc(cfg.img(x) || "")}" alt="">` : ""}<span class="t">${esc(cfg.label(x))}</span>
              <span class="tools"><button type="button" data-mv="-1" aria-label="Monter" title="Monter">↑</button><button type="button" data-mv="1" aria-label="Descendre" title="Descendre">↓</button><button type="button" class="del" data-del aria-label="Supprimer" title="Supprimer">✕</button></span></summary>
            <div class="body"><div class="fgrid">${cfg.fields.map((f) => fieldHTML(f, x, i)).join("")}</div>${key === "offres" ? `<p class="hint">Identifiant (adresse de la fiche) : <code>${esc((SDA.PAGES || {})[x.id] || "offre.html?id=" + x.id)}</code></p>` : ""}</div>
          </details>`).join("") || '<div class="empty panel-sm">Aucun élément.</div>'}</div>
        <div class="v-bar"><span class="dirty" id="l-dirty" ${dirty ? "" : "hidden"}>Modifications non enregistrées</span>
          <button class="btn btn-line btn-sm" id="l-cancel">Annuler les modifications</button><button class="btn btn-red" id="l-save">Enregistrer et publier</button></div>`;
    };
    const collect = () => { items = $$("#items .item").map((el) => { const x = readItem(el, items[+el.dataset.i]); delete x.__open; if (el.open) Object.defineProperty(x, "__open", { value: true, enumerable: false, writable: true }); return x; }); };
    const markDirty = () => { dirty = true; const d = $("#l-dirty"); if (d) d.hidden = false; };
    render();
    v.oninput = (e) => { if (e.target.closest(".item")) markDirty(); };
    v.onchange = async (e) => {
      const up = e.target.closest("[data-up]"); if (!up || !up.files[0]) return;
      const wrap = up.closest(".img-field"), inp = $("[data-k]", wrap);
      toast("Téléversement…");
      try { const url = await upload(up.files[0]); inp.value = url; $("[data-prev]", wrap).src = url; $("[data-prev]", wrap).style.visibility = "visible"; markDirty(); toast("Image téléversée. Pensez à enregistrer."); }
      catch (err) { toast("Téléversement refusé : " + (err.message || err), true); }
    };
    v.onclick = (e) => {
      const t = e.target;
      if (t.closest("#l-add")) { collect(); const n = cfg.neu(); Object.defineProperty(n, "__open", { value: true, enumerable: false, writable: true }); items.unshift(n); markDirty(); render(); return; }
      if (t.closest("#l-cancel")) { if (dirty && !confirm("Annuler toutes les modifications non enregistrées ?")) return; dirty = false; items = val(key) || []; render(); return; }
      if (t.closest("#l-save")) {
        collect(); let out = items.map((x) => clone(x));
        if (cfg.sort) out.sort(cfg.sort);
        if (key === "offres" && out.some((o) => !o.nom)) return toast("Chaque offre doit avoir un nom.", true);
        saveVal(key, out).then((ok) => { if (ok) { items = out; render(); } });
        return;
      }
      const it = t.closest(".item"); if (!it) return;
      const i = +it.dataset.i;
      if (t.closest("[data-del]")) { e.preventDefault(); collect(); if (!confirm(`Supprimer « ${cfg.label(items[i])} » ?`)) return; items.splice(i, 1); markDirty(); render(); return; }
      const mv = t.closest("[data-mv]"); if (mv) { e.preventDefault(); collect(); const j = i + +mv.dataset.mv; if (j < 0 || j >= items.length) return; [items[i], items[j]] = [items[j], items[i]]; markDirty(); render(); }
    };
  }

  /* ---------------- Coordonnées & horaires ---------------- */
  const JOURS = [[1, "Lundi"], [2, "Mardi"], [3, "Mercredi"], [4, "Jeudi"], [5, "Vendredi"], [6, "Samedi"], [0, "Dimanche"]];
  const hm = (m) => `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`;
  const parseH = (t) => { const out = []; const re = /(\d{1,2})\s*[h:]\s*(\d{2})?\s*[-–à]+\s*(\d{1,2})\s*[h:]\s*(\d{2})?/gi; let m; while ((m = re.exec(t))) out.push([+m[1] * 60 + +(m[2] || 0), +m[3] * 60 + +(m[4] || 0)]); return out; };
  const CFG_FIELDS = [["nom", "Nom commercial", "text"], ["slogan", "Slogan", "text"], ["telFixe", "Téléphone fixe (affiché)", "text"], ["telFixeIntl", "Téléphone fixe (format +590…)", "text"], ["telMobile", "Mobile (affiché)", "text"], ["telMobileIntl", "Mobile (format +590…)", "text"],
    ["whatsapp", "Numéro WhatsApp qui reçoit les demandes (590…)", "text"], ["email", "E-mail qui reçoit les demandes", "text"], ["email2", "Deuxième e-mail affiché et en copie des demandes (ancienne adresse ; vide = retiré)", "text"], ["adresse", "Adresse (une ligne par ligne)", "lines", { full: true }], ["orias", "N° ORIAS", "text"], ["siren", "SIREN", "text"], ["rcs", "RCS", "text"], ["forme", "Forme juridique et capital", "text", { full: true }]];
  function viewAgence() {
    const cfg = val("config"), h = val("horaires") || {};
    const v = $("#view");
    v.innerHTML = head("Coordonnées & horaires", "Utilisés dans tout le site : en-tête, pied de page, boutons d'appel et WhatsApp, horaires en direct et créneaux de rendez-vous (par tranches de 30 min).") +
      `<div class="grid g2" style="align-items:start;gap:20px">
        <form class="panel-sm" id="cfg"><h2 class="h3" style="font-size:22px">Coordonnées</h2><p class="hint">${stamp("config")}</p><div class="fgrid">${CFG_FIELDS.map((f) => fieldHTML(f, cfg, "c")).join("")}</div>
          <div class="form-nav"><span></span><button class="btn btn-red btn-sm">Enregistrer les coordonnées</button></div></form>
        <form class="panel-sm" id="hor"><h2 class="h3" style="font-size:22px">Horaires d'ouverture</h2><p class="hint">${stamp("horaires")}<br>Format : 8h00-12h30, 13h30-16h30 — laissez vide si fermé.</p>
          ${JOURS.map(([d, l]) => `<div class="f" style="margin-top:10px"><label for="h${d}">${l}</label><input class="input" id="h${d}" data-d="${d}" value="${esc((h[d] || []).map((p) => `${hm(p[0])}-${hm(p[1])}`).join(", "))}" placeholder="Fermé"></div>`).join("")}
          <div class="form-nav"><span></span><button class="btn btn-red btn-sm">Enregistrer les horaires</button></div></form></div>`;
    v.oninput = () => (dirty = true);
    $("#cfg").onsubmit = (e) => { e.preventDefault(); saveVal("config", readItem($("#cfg"), cfg)); };
    $("#hor").onsubmit = (e) => {
      e.preventDefault(); const out = {}; let bad = "";
      $$("[data-d]", $("#hor")).forEach((i) => { const t = i.value.trim(); if (!t) return; const p = parseH(t); if (!p.length || p.some(([a, b]) => b <= a)) bad = JOURS.find((j) => j[0] === +i.dataset.d)[1]; else out[i.dataset.d] = p; });
      if (bad) return toast(`Horaire illisible pour ${bad}. Exemple : 8h00-12h30, 13h30-16h30`, true);
      saveVal("horaires", out);
    };
  }

  /* ---------------- Équipe ---------------- */
  /* Comptes : fonction serveur « sda-courtage-comptes » (voir supabase/functions) */
  async function comptes(body) {
    try {
      const { data, error } = await sb.functions.invoke("sda-courtage-comptes", { body });
      if (error) {
        let msg = error.message;
        const absente = "La fonction « sda-courtage-comptes » n'est pas encore installée (mode opératoire, étape F).";
        try { const j = await error.context.json(); msg = (j && j.error) || (error.context.status === 404 ? absente : msg); } catch (_) { msg = absente; }
        return { error: msg };
      }
      return data || {};
    } catch (e) { return { error: e.message }; }
  }
  async function viewEquipe() {
    const [{ data, error }, cnxQ] = await Promise.all([
      sb.from("membres").select("*").order("created_at"),
      sb.from("journal").select("auteur,cree_le").in("action", ["connexion", "ouverture"]).order("cree_le", { ascending: false }).limit(500)
    ]);
    const derniere = {}; (cnxQ.data || []).forEach((j) => { if (!derniere[j.auteur]) derniere[j.auteur] = j.cree_le; });
    const v = $("#view");
    const roles = can("super_admin") ? ["gestionnaire", "admin", "super_admin"] : ["gestionnaire"];
    v.innerHTML = head("Équipe & accès", can("super_admin") ? "Vous pouvez gérer tous les rôles." : "Vous pouvez ajouter, suspendre ou retirer les comptes gestionnaires.") +
      `<div class="table-box"><table><thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th>Dernière connexion</th><th>Accès</th><th></th></tr></thead><tbody>
      ${error ? `<tr><td colspan="6">${esc(error.message)}</td></tr>` : data.map((m) => { const editable = m.email !== me.email && (can("super_admin") || m.role === "gestionnaire"); return `<tr data-e="${esc(m.email)}"><td><b>${esc(m.nom || "")}</b></td><td>${esc(m.email)}</td><td>${ROLE_LABEL[m.role]}</td>
        <td>${derniere[m.email] ? `<a href="#historique" data-hist="${esc(m.email)}">${esc(fmtDT(derniere[m.email]))}</a>` : '<span class="muted">—</span>'}</td>
        <td>${editable ? `<label class="check"><input type="checkbox" data-actif ${m.actif ? "checked" : ""}> Actif</label>` : m.actif ? "Actif" : "Suspendu"}</td>
        <td style="white-space:nowrap">${editable ? `<button class="btn btn-sm btn-line" data-pw>Mot de passe</button> <button class="btn btn-sm" style="color:var(--red)" data-rm>Retirer</button>` : m.email === me.email ? "<small class='muted'>vous</small>" : ""}</td></tr>`; }).join("")}
      </tbody></table></div>
      <form class="panel-sm" id="m-add" style="margin-top:20px"><h2 class="h3" style="font-size:22px">Ajouter une personne</h2><div class="fgrid">
        <div class="f"><label for="m-nom">Nom et prénom</label><input class="input" id="m-nom" required></div>
        <div class="f"><label for="m-email">E-mail</label><input class="input" type="email" id="m-email" required></div>
        <div class="f"><label for="m-role">Rôle</label><select class="input" id="m-role">${roles.filter((r) => RANG[r] < RANG[me.role]).map((r) => `<option value="${r}">${ROLE_LABEL[r]}</option>`).join("")}</select></div>
        <div class="f"><label for="m-pw">Mot de passe provisoire</label><input class="input" id="m-pw" type="text" autocomplete="new-password" placeholder="ex. Sda-Courtage2027"></div>
      </div><div class="form-nav"><span class="hint">Le compte est créé tout de suite : donnez le mot de passe provisoire à la personne (de vive voix), elle le change ensuite dans « Mon compte ». Si elle a déjà un identifiant sur un autre site du projet, elle garde son mot de passe habituel.</span><button class="btn btn-red btn-sm">Donner l'accès</button></div></form>
      <div class="note-box" style="margin-top:20px"><b>Rôles</b><br>• <b>Gestionnaire</b> : rendez-vous, demandes, fiche découverte, jeu concours, actualités, bandeaux, affiches, fermetures.<br>• <b>Administratrice</b> : tout cela + coordonnées, horaires, offres, FAQ et comptes gestionnaires.<br>• <b>Super admin</b> : tout, y compris la structure du site, les sauvegardes et les comptes administrateurs.</div>`;
    const addOk = pwCheck($("#m-pw"), null, true);
    $("#m-pw").closest(".f").nextElementSibling.querySelector(".pw-show").remove();
    $("#m-add").onsubmit = async (e) => {
      e.preventDefault(); const email = $("#m-email").value.trim().toLowerCase(), nom = $("#m-nom").value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast("E-mail invalide.", true);
      if (!addOk()) return toast("Mot de passe provisoire : " + PW_TEXTE + ".", true);
      const r = await comptes({ action: "create", email, nom, role: $("#m-role").value, password: $("#m-pw").value });
      if (r.error) return toast(r.error, true);
      toast(r.cree ? "Compte créé : donnez le mot de passe provisoire à la personne." : "Accès donné : la personne utilise son identifiant habituel."); viewEquipe();
    };
    v.onchange = async (e) => { const c = e.target.closest("[data-actif]"); if (!c) return; const { error } = await sb.from("membres").update({ actif: c.checked }).eq("email", c.closest("tr").dataset.e); toast(error ? error.message : c.checked ? "Accès réactivé." : "Accès suspendu.", !!error); };
    const motDePasse = (b) => {
      const tr = b.closest("tr"), em = tr.dataset.e;
      const old = $("#pw-row"); if (old) { const same = old.previousElementSibling === tr; old.remove(); if (same) return; }
      tr.insertAdjacentHTML("afterend", `<tr id="pw-row"><td colspan="6"><form class="pw-inline">
        <div class="f"><label for="pw-new">Nouveau mot de passe pour <b>${esc(em)}</b></label><input class="input" id="pw-new" type="text" autocomplete="new-password"></div>
        <div class="row" style="gap:8px;margin-top:10px"><button class="btn btn-red btn-sm">Enregistrer</button><button type="button" class="btn btn-sm btn-line" data-cancel>Annuler</button></div>
        <p class="pw-msg" role="status"></p></form></td></tr>`);
      const row = $("#pw-row"), ok = pwCheck($("#pw-new", row));
      $(".pw-show", row).remove(); $("#pw-new", row).focus();
      $("[data-cancel]", row).onclick = () => row.remove();
      $("form", row).onsubmit = async (ev) => {
        ev.preventDefault();
        const out = $(".pw-msg", row), btn = $("button", row);
        const say = (t, err) => { out.textContent = t; out.className = "pw-msg " + (err ? "ko" : "ok"); };
        if (!ok()) return say("Mot de passe : " + PW_TEXTE + ".", true);
        btn.disabled = true; say("Enregistrement…");
        const r = await comptes({ action: "password", email: em, password: $("#pw-new", row).value });
        btn.disabled = false;
        if (r.error) return say(r.error, true);
        say("Mot de passe changé. Donnez-le à la personne de vive voix ; elle pourra le modifier dans « Mon compte ».");
        toast("Mot de passe changé.");
        setTimeout(() => row.remove(), 6000);
      };
    };
    v.onclick = async (e) => { const h = e.target.closest("[data-hist]"); if (h) { sessionStorage.setItem("sda_hist_f", JSON.stringify({ vue: "cnx", qui: h.dataset.hist, periode: "365", q: "" })); return; } const p = e.target.closest("[data-pw]"); if (p) return motDePasse(p); const b = e.target.closest("[data-rm]"); if (!b) return; const em = b.closest("tr").dataset.e; if (!confirm(`Retirer l'accès de ${em} ?`)) return; const { error } = await sb.from("membres").delete().eq("email", em); if (error) toast(error.message, true); else { toast("Accès retiré."); viewEquipe(); } };
  }

  /* ---------------- Historique des connexions et des actions ---------------- */
  const CNX = ["connexion", "ouverture", "deconnexion", "acces.refuse"];
  const BLOCS = { config: "Coordonnées", horaires: "Horaires", fermetures: "Fermetures exceptionnelles", alertes: "Bandeaux d'alerte", offres: "Offres", actus: "Actualités", campagnes: "Affiches / campagnes", faq: "Questions fréquentes", tirages: "Tirages au sort" };
  const statutL = (s) => (STATUTS.find((x) => x[0] === s) || [s, s || "?"])[1];
  /* Phrase lisible pour chaque ligne du journal : [titre, précision] */
  function phrase(j) {
    const d = j.details || {}, c = j.cible || "";
    const qui = (x) => [d.nom, x].filter(Boolean).join(" · ");
    const dossier = () => [c, d.nom, d.rdv ? "RDV du " + d.rdv : ""].filter(Boolean).join(" · ");
    switch (j.action) {
      case "connexion": return ["Connexion", [j.appareil, j.ip && "adresse " + j.ip].filter(Boolean).join(" · ")];
      case "ouverture": return ["Retour sur l'espace équipe", ["session déjà ouverte", j.appareil, j.ip && "adresse " + j.ip].filter(Boolean).join(" · ")];
      case "deconnexion": return ["Déconnexion", j.appareil || ""];
      case "acces.refuse": return ["Accès refusé", (d.suspendu ? "compte suspendu" : "compte sans accès à SDA") + (j.appareil ? " · " + j.appareil : "")];
      case "rdv.ajoute": return ["Rendez-vous ajouté", dossier()];
      case "demande.ajoutee": return ["Demande ajoutée", dossier()];
      case "demande.statut": return [`Statut changé : ${statutL(d.avant)} → ${statutL(d.apres)}`, dossier()];
      case "demande.note": return ["Note interne modifiée", dossier()];
      case "demande.supprimee": return ["Demande supprimée", dossier()];
      case "contenu.modifie": {
        const p = [];
        if (d.ajoutes && d.ajoutes.length) p.push("ajouté : " + d.ajoutes.join(", "));
        if (d.retires && d.retires.length) p.push("retiré : " + d.retires.join(", "));
        if (!p.length && d.apres != null) p.push(`${d.apres} élément${d.apres > 1 ? "s" : ""}, contenu modifié`);
        return [`Mise à jour : ${BLOCS[c] || c}`, p.join(" · ")];
      }
      case "contenu.supprime": return [`Bloc supprimé : ${BLOCS[c] || c}`, ""];
      case "tirage": return ["Tirage au sort", `${c ? c + " · " : ""}gagnant : ${d.gagnant || "?"} (${d.ref || ""}) parmi ${d.participants || "?"} participant(s)`];
      case "compte.cree": return ["Compte créé", `${qui(c)} · ${ROLE_LABEL[d.role] || d.role || ""}`];
      case "acces.donne": return ["Accès donné", `${qui(c)} · ${ROLE_LABEL[d.role] || d.role || ""}${d.avant && d.avant !== d.role ? ` (avant : ${ROLE_LABEL[d.avant] || d.avant})` : ""}`];
      case "compte.suspendu": return ["Accès suspendu", qui(c)];
      case "compte.reactive": return ["Accès réactivé", qui(c)];
      case "compte.role": return [`Rôle changé : ${ROLE_LABEL[d.avant] || d.avant} → ${ROLE_LABEL[d.apres] || d.apres}`, qui(c)];
      case "compte.retire": return ["Accès retiré", qui(c)];
      case "motdepasse.change": return ["Mot de passe changé pour une autre personne", qui(c)];
      case "motdepasse.perso": return ["A changé son propre mot de passe", d.via || ""];
      case "sauvegarde.export": return ["Sauvegarde exportée", c];
      case "sauvegarde.import": return ["Sauvegarde importée", [c, (d.blocs || []).map((b) => BLOCS[b] || b).join(", ")].filter(Boolean).join(" · ")];
      case "image.televersee": return ["Image téléversée", c.replace(/^publications\//, "")];
      case "fiche.imprimee": return ["Fiche découverte imprimée / PDF", c];
      default: return [j.action, c];
    }
  }
  const famille = (a) => (CNX.includes(a) ? "cnx" : /^(demande|rdv)/.test(a) ? "dem" : /^(compte|acces|motdepasse)/.test(a) ? "cpt" : /^sauvegarde/.test(a) ? "sav" : "pub");
  async function viewHistorique() {
    const v = $("#view");
    const st = Object.assign({ vue: "tout", qui: "", periode: "30", q: "" }, JSON.parse(sessionStorage.getItem("sda_hist_f") || "{}"));
    const { data: membres } = await sb.from("membres").select("email,nom,role").order("nom");
    const PERIODES = [["1", "Aujourd'hui"], ["7", "7 derniers jours"], ["30", "30 derniers jours"], ["365", "12 derniers mois"]];
    v.innerHTML = head("Historique", "Qui s'est connecté, quand, et ce qui a été fait dans l'espace équipe : rendez-vous, demandes, publications, contenu du site, comptes, sauvegardes. Le journal est tenu automatiquement ; personne ne peut le modifier ni l'effacer. Il est conservé 12 mois.",
      `<button class="btn btn-line btn-sm" id="h-csv">Exporter (tableur)</button>`) +
      `<div class="seg" role="tablist" aria-label="Que voir ?">${[["tout", "Tout"], ["cnx", "Connexions"], ["act", "Actions"]].map(([k, l]) => `<button type="button" role="tab" data-vue="${k}" aria-selected="${st.vue === k}">${l}</button>`).join("")}</div>
      <div class="filters-bar">
        <select class="input" id="h-qui" aria-label="Personne"><option value="">Toute l'équipe</option>${(membres || []).map((m) => `<option value="${esc(m.email)}" ${st.qui === m.email ? "selected" : ""}>${esc(m.nom || m.email)}</option>`).join("")}</select>
        <select class="input" id="h-per" aria-label="Période">${PERIODES.map(([k, l]) => `<option value="${k}" ${st.periode === k ? "selected" : ""}>${l}</option>`).join("")}</select>
        <input class="input" id="h-q" type="search" placeholder="N° de dossier, nom, bloc…" value="${esc(st.q)}" style="flex:1;min-width:200px" aria-label="Rechercher">
      </div>
      <div id="h-list"><p class="muted">Chargement…</p></div>
      <div class="row" style="justify-content:center;margin-top:16px"><button class="btn btn-line btn-sm" id="h-more" hidden>Afficher plus</button></div>`;
    const PAGE = 100; let rows = [], page = 0;
    const query = () => {
      const f = st;
      const depuis = new Date(); depuis.setHours(0, 0, 0, 0); depuis.setDate(depuis.getDate() - (+f.periode - 1));
      let q = sb.from("journal").select("*").gte("cree_le", depuis.toISOString()).order("cree_le", { ascending: false }).order("id", { ascending: false });
      if (f.vue === "cnx") q = q.in("action", CNX);
      if (f.vue === "act") q = q.not("action", "in", `(${CNX.map((a) => `"${a}"`).join(",")})`);
      if (f.qui) q = q.eq("auteur", f.qui);
      if (f.q) { const s = f.q.replace(/[,()%*"\\]/g, " ").trim(); if (s) q = q.or(`cible.ilike.*${s}*,auteur_nom.ilike.*${s}*,details->>nom.ilike.*${s}*`); }
      return q;
    };
    const render = () => {
      const list = $("#h-list");
      if (!rows.length) { list.innerHTML = `<div class="empty panel-sm">Rien sur cette période.</div>`; return; }
      const jours = {}; rows.forEach((j) => { const d = new Date(j.cree_le).toLocaleDateString("sv-SE", { timeZone: TZ }); (jours[d] = jours[d] || []).push(j); });
      list.innerHTML = Object.entries(jours).map(([d, js]) => `<section class="hist-day"><h2>${d === todayISO() ? "Aujourd'hui · " : ""}${esc(fmtDate(d))}</h2><ul class="hist">
        ${js.map((j) => { const [t, p] = phrase(j), nom = j.auteur_nom || j.auteur || "?";
          return `<li class="h-${famille(j.action)}"><span class="h-time">${new Date(j.cree_le).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: TZ })}</span>
            <span class="h-who" title="${esc(j.auteur || "")}"><span class="adm-avatar">${esc(nom.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join(""))}</span><span><b>${esc(nom)}</b><small>${esc(ROLE_LABEL[j.auteur_role] || "")}</small></span></span>
            <span class="h-what"><b>${esc(t)}</b>${p ? `<small>${esc(p)}</small>` : ""}</span></li>`; }).join("")}</ul></section>`).join("");
    };
    const load = async (more) => {
      sessionStorage.setItem("sda_hist_f", JSON.stringify(st));
      page = more ? page + 1 : 0; if (!more) rows = [];
      const { data, error } = await query().range(page * PAGE, page * PAGE + PAGE - 1);
      if (error) { $("#h-list").innerHTML = `<p class="note-box">Historique indisponible : ${esc(error.message)}<br><small>Si le message parle de « journal », il faut relancer supabase.sql dans Supabase (SQL Editor → Run).</small></p>`; $("#h-more").hidden = true; return; }
      rows = rows.concat(data); render(); $("#h-more").hidden = data.length < PAGE;
    };
    $$("[data-vue]").forEach((b) => (b.onclick = () => { st.vue = b.dataset.vue; $$("[data-vue]").forEach((x) => x.setAttribute("aria-selected", x === b)); load(); }));
    $("#h-qui").onchange = (e) => { st.qui = e.target.value; load(); };
    $("#h-per").onchange = (e) => { st.periode = e.target.value; load(); };
    let t; $("#h-q").oninput = (e) => { clearTimeout(t); t = setTimeout(() => { st.q = e.target.value.trim(); load(); }, 300); };
    $("#h-more").onclick = () => load(true);
    $("#h-csv").onclick = () => {
      if (!rows.length) return toast("Rien à exporter.", true);
      const cell = (x) => `"${String(x == null ? "" : x).replace(/"/g, '""')}"`;
      const lignes = [["Date", "Heure", "Personne", "E-mail", "Rôle", "Action", "Précision", "Appareil", "Adresse IP"]].concat(rows.map((j) => {
        const dt = new Date(j.cree_le), [t, p] = phrase(j);
        return [dt.toLocaleDateString("fr-FR", { timeZone: TZ }), dt.toLocaleTimeString("fr-FR", { timeZone: TZ }), j.auteur_nom, j.auteur, ROLE_LABEL[j.auteur_role] || "", t, p, j.appareil, j.ip];
      }));
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\ufeff" + lignes.map((l) => l.map(cell).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
      a.download = `historique-sda-courtage-${todayISO()}.csv`; a.click();
      toast(`${rows.length} ligne(s) exportée(s) (celles affichées à l'écran).`);
    };
    load();
  }

  /* ---------------- Super admin : structure & sauvegardes ---------------- */
  async function viewAvance() {
    const keys = Object.keys(SDA.KEYS).concat(["tirages"]);
    const v = $("#view");
    v.innerHTML = head("Structure & sauvegardes", "Réservé au super admin : édition brute (JSON) de chaque bloc de contenu, y compris les champs de structure (identifiants d'offres, questions des formulaires), historique, export et import.",
      `<div class="row"><button class="btn btn-line btn-sm" id="x-exp">Exporter une sauvegarde</button><span class="btn btn-line btn-sm up-btn">Importer<input type="file" accept="application/json" id="x-imp"></span></div>`) +
      `<div class="filters-bar"><select class="input" id="x-key">${keys.map((k) => `<option>${k}</option>`).join("")}</select><span class="hint" id="x-stamp" style="align-self:center"></span></div>
      <textarea class="input json" id="x-json" spellcheck="false"></textarea>
      <div class="v-bar"><button class="btn btn-sm" style="color:var(--ink)" id="x-def">Remettre la valeur par défaut (js/data.js)</button><button class="btn btn-red" id="x-save">Enregistrer ce bloc</button></div>
      <h2 class="h3" style="font-size:22px;margin:24px 0 12px">Historique de ce bloc</h2><div id="x-hist"></div>`;
    const load = async () => {
      const k = $("#x-key").value; $("#x-json").value = JSON.stringify(val(k), null, 2); $("#x-stamp").innerHTML = stamp(k);
      const { data } = await sb.from("contenu_historique").select("*").eq("cle", k).order("id", { ascending: false }).limit(20);
      $("#x-hist").innerHTML = (data || []).length ? `<div class="table-box"><table><tbody>${data.map((h) => `<tr><td>${fmtDT(h.modifie_le)}</td><td>${esc(h.modifie_par || "")}</td><td style="text-align:right"><button class="btn btn-sm btn-line" data-h="${h.id}">Charger cette version</button></td></tr>`).join("")}</tbody></table></div>` : '<p class="muted">Aucune version précédente.</p>';
      $("#x-hist").onclick = (e) => { const b = e.target.closest("[data-h]"); if (!b) return; const h = data.find((x) => x.id === +b.dataset.h); $("#x-json").value = JSON.stringify(h.valeur, null, 2); toast("Version chargée : vérifiez puis enregistrez pour la restaurer."); dirty = true; };
    };
    $("#x-key").onchange = load; $("#x-json").oninput = () => (dirty = true);
    $("#x-def").onclick = () => { const k = $("#x-key").value; $("#x-json").value = JSON.stringify(SDA.DEFAULTS[k] ?? [], null, 2); dirty = true; };
    $("#x-save").onclick = async () => { let j; try { j = JSON.parse($("#x-json").value); } catch (e) { return toast("JSON invalide : " + e.message, true); } if (await saveVal($("#x-key").value, j)) load(); };
    $("#x-exp").onclick = () => {
      const all = Object.fromEntries(keys.map((k) => [k, val(k)]));
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ site: "sda-courtage.fr", date: new Date().toISOString(), contenu: all }, null, 2)], { type: "application/json" }));
      a.download = `sauvegarde-sda-courtage-${todayISO()}.json`; a.click();
      journal("sauvegarde.export", a.download);
    };
    $("#x-imp").onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try { const j = JSON.parse(await f.text()); const c = j.contenu || j; const ks = Object.keys(c).filter((k) => keys.includes(k));
        if (!ks.length || !confirm(`Importer et publier ${ks.length} bloc(s) : ${ks.join(", ")} ?`)) return;
        journal("sauvegarde.import", f.name, { blocs: ks });
        for (const k of ks) await saveVal(k, c[k], `Bloc « ${k} » importé.`); load();
      } catch (err) { toast("Fichier illisible : " + err.message, true); }
    };
    load();
  }

  /* ---------------- Mon compte ---------------- */
  function viewCompte() {
    $("#view").innerHTML = head("Mon compte", `${esc(me.email)} · ${ROLE_LABEL[me.role]}`) +
      `<form class="panel-sm" id="pw" style="max-width:520px"><h2 class="h3" style="font-size:22px">Changer mon mot de passe</h2>
        <div class="f" style="margin-top:12px"><label for="pw1">Nouveau mot de passe</label><input class="input" type="password" id="pw1" autocomplete="new-password"></div>
        <div class="f" style="margin-top:12px"><label for="pw2">Confirmer</label><input class="input" type="password" id="pw2" autocomplete="new-password"></div>
        <div class="form-nav"><span></span><button class="btn btn-red btn-sm">Enregistrer</button></div></form>`;
    const ok = pwCheck($("#pw1"), $("#pw2"));
    $("#pw").onsubmit = async (e) => {
      e.preventDefault(); const a = $("#pw1").value;
      if (!pwOk(a)) return toast("Mot de passe : " + PW_TEXTE + ".", true);
      if (!ok()) return toast("Les deux mots de passe ne correspondent pas.", true);
      const { error } = await sb.auth.updateUser({ password: a }); toast(error ? error.message : "Mot de passe modifié.", !!error);
      if (!error) journal("motdepasse.perso");
      if (!error) viewCompte();
    };
  }

  start();
})();
