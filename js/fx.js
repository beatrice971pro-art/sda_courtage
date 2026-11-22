/* ==========================================================
   SDA COURTAGE — Animations (désactivées si l'utilisateur
   a demandé moins d'animations dans son système)
   ========================================================== */
(function () {
  const { $, $$ } = SDA;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Barre de progression de lecture + en-tête qui se resserre */
  const bar = document.createElement("div"); bar.className = "fx-progress"; bar.setAttribute("aria-hidden", "true");
  document.body.append(bar);
  const header = $(".header");
  const onScroll = () => {
    const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    bar.style.transform = `scaleX(${max > 0 ? h.scrollTop / max : 0})`;
    if (header) header.classList.toggle("scrolled", h.scrollTop > 40);
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* Bandeau des engagements qui défile */
  const pr = $(".promises");
  if (pr && !calm) {
    const inner = pr.innerHTML;
    pr.classList.add("marquee");
    pr.innerHTML = `<div class="mq-track"><div class="mq-set">${inner}</div><div class="mq-set" aria-hidden="true">${inner}</div><div class="mq-set" aria-hidden="true">${inner}</div></div>`;
  }

  if (calm) { document.body.classList.add("fx-calm"); return; }

  /* Entrée de l'en-tête de page */
  document.body.classList.add("fx-intro");

  /* Pétales d'hibiscus qui flottent dans le hero */
  const hero = $(".hero") || $("main > section");
  if (hero) {
    hero.classList.add("fx-host");
    const layer = document.createElement("div"); layer.className = "petals"; layer.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 9; i++) {
      const p = document.createElement("i");
      const s = 10 + Math.random() * 16;
      p.style.cssText = `left:${Math.random() * 100}%;width:${s}px;height:${s * 1.35}px;animation-duration:${14 + Math.random() * 12}s;animation-delay:${-Math.random() * 20}s;opacity:${0.25 + Math.random() * 0.35}`;
      layer.append(p);
    }
    hero.prepend(layer);
  }

  /* Apparition au défilement (seulement ce qui est hors écran au chargement) */
  if ("IntersectionObserver" in window) {
    const sel = ".card,.panel-sm,.panel,.head,.formula,.gallery button,.checker,.cta,.faq details,.contact-link,.hours,.videos figure,.offer-grid aside,.badge-float";
    const els = $$(sel).filter((el) => !el.closest(".cb") && el.getBoundingClientRect().top > innerHeight * 0.92);
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("rv-in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => {
      const sibs = Array.from(el.parentElement.children).filter((c) => c.matches(sel));
      el.style.setProperty("--d", Math.min(sibs.indexOf(el), 5) * 90 + "ms");
      el.classList.add("rv"); io.observe(el);
    });
    // Contenu ajouté plus tard (cartes filtrées, etc.) : apparition douce immédiate
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
      if (n.nodeType === 1 && n.matches && n.matches(".card,.gallery button")) { n.classList.add("pop"); }
    }))).observe(document.body, { childList: true, subtree: true });
  }

  /* Affiches du hero : légère inclinaison qui suit la souris */
  const col = $(".collage");
  if (col && matchMedia("(pointer:fine)").matches) {
    col.addEventListener("mousemove", (e) => {
      const r = col.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      col.style.setProperty("--tx", `${x * 18}px`); col.style.setProperty("--ty", `${y * 14}px`);
    });
    col.addEventListener("mouseleave", () => { col.style.setProperty("--tx", "0px"); col.style.setProperty("--ty", "0px"); });
  }

  /* Effet « aimant » sur les boutons principaux */
  $$(".btn-red.btn-lg,.btn-white.btn-lg").forEach((b) => {
    b.addEventListener("mousemove", (e) => { const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.12}px ${(e.clientY - r.top - r.height / 2) * 0.2}px`; });
    b.addEventListener("mouseleave", () => (b.style.translate = ""));
  });
})();
