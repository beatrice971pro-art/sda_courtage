// SDA Courtage — comptes de l'espace équipe (admin.html).
// Actions : create | password
//
// Le projet Supabase « sites-clients » est partagé entre plusieurs sites : les identifiants
// (e-mail + mot de passe) sont communs, l'accès à SDA est donné par la table sda_courtage.membres.
// Règles :
//  - seuls le super admin et l'administratrice (rôle admin) peuvent appeler cette fonction ;
//  - on n'agit que sur une personne de rang inférieur au sien
//    (super admin → admin et gestionnaire ; admin → gestionnaire) ;
//  - l'administratrice ne peut pas changer le mot de passe d'une personne qui a aussi accès
//    à un autre site du projet (L'Express, Women Business) : seul le super admin le peut ;
//  - create : donne l'accès et crée l'identifiant s'il n'existe pas encore. S'il existe déjà
//    (compte d'un autre site), son mot de passe n'est PAS changé.
//
// SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement par Supabase.

const SCHEMA = "sda_courtage";
const AUTRES_SITES = [
  { schema: "lexpress", table: "profils" },
  { schema: "womenbusiness", table: "membres" },
];
const RANG: Record<string, number> = { gestionnaire: 1, admin: 2, super_admin: 3 };

const env = (k: string) => Deno.env.get(k) ?? "";
const URL_ = env("SUPABASE_URL");
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (d: unknown, status = 200) =>
  new Response(JSON.stringify(d), { status, headers: { ...CORS, "content-type": "application/json" } });
const admin = { apikey: env("SUPABASE_SERVICE_ROLE_KEY"), Authorization: "Bearer " + env("SUPABASE_SERVICE_ROLE_KEY"), "content-type": "application/json" };
const PW_TEXTE = "12 caractères minimum, avec une majuscule, une minuscule, un chiffre et un caractère spécial";
const pwOk = (p: string) => p.length >= 12 && /[A-Z]/.test(p) && /[a-z]/.test(p) && /[0-9]/.test(p) && /[^A-Za-z0-9\s]/.test(p);
const emailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 200;

async function api(path: string, init: RequestInit = {}, schema = SCHEMA) {
  const extra = path.startsWith("/rest/") ? { "Accept-Profile": schema, "Content-Profile": schema } : {};
  const r = await fetch(URL_ + path, { ...init, headers: { ...admin, ...extra, ...(init.headers || {}) } });
  const t = await r.text();
  let d: any = null; try { d = t ? JSON.parse(t) : null; } catch { d = t; }
  if (!r.ok) throw new Error((d && (d.msg || d.message || d.error_description || d.error)) || `Erreur ${r.status}`);
  return d;
}

const membre = async (email: string) =>
  (await api(`/rest/v1/membres?email=eq.${encodeURIComponent(email)}&select=email,nom,role,actif`))?.[0] || null;

/* identifiant du projet correspondant à un e-mail (pages de 1000) */
async function utilisateur(email: string): Promise<any | null> {
  for (let page = 1; page <= 20; page++) {
    const u = await api(`/auth/v1/admin/users?page=${page}&per_page=1000`);
    const l = u.users || [];
    const f = l.find((x: any) => (x.email || "").toLowerCase() === email);
    if (f) return f;
    if (l.length < 1000) break;
  }
  return null;
}

/* la personne a-t-elle accès à un autre site du projet ? (en cas de doute : oui) */
async function autreSite(id: string): Promise<boolean> {
  for (const s of AUTRES_SITES) {
    try {
      if ((await api(`/rest/v1/${s.table}?user_id=eq.${id}&select=user_id`, {}, s.schema))?.[0]) return true;
    } catch (_) { return true; }
  }
  return false;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "méthode" }, 405);
  try {
    // 1) qui appelle ? 2) quel est son rôle chez SDA ?
    const who = await fetch(`${URL_}/auth/v1/user`, { headers: { apikey: env("SUPABASE_ANON_KEY"), Authorization: req.headers.get("authorization") || "" } });
    if (!who.ok) return json({ error: "Connexion requise" }, 401);
    const me = await who.json();
    const moi = await membre(String(me.email || "").toLowerCase());
    if (!moi || !moi.actif || RANG[moi.role] < RANG.admin) return json({ error: "Réservé à l'administratrice et au super admin" }, 403);

    const p = await req.json().catch(() => ({}));
    const email = String(p.email || "").trim().toLowerCase();
    const password = String(p.password || "");
    if (!emailOk(email)) return json({ error: "E-mail invalide" }, 400);
    if (email === String(me.email || "").toLowerCase()) return json({ error: "Pour votre propre mot de passe : rubrique « Mon compte »" }, 400);

    if (p.action === "password") {
      if (!pwOk(password)) return json({ error: "Mot de passe : " + PW_TEXTE }, 400);
      const cible = await membre(email);
      if (!cible) return json({ error: "Cette personne ne fait pas partie de l'équipe SDA" }, 404);
      if (RANG[cible.role] >= RANG[moi.role]) return json({ error: "Vous ne pouvez pas changer le mot de passe de ce compte" }, 403);
      const u = await utilisateur(email);
      if (!u) return json({ error: "Cette personne n'a pas encore d'identifiant : utilisez « Ajouter une personne » avec un mot de passe provisoire" }, 404);
      if (moi.role !== "super_admin" && await autreSite(u.id))
        return json({ error: "Ce compte sert aussi sur un autre site : seul le super admin peut changer son mot de passe" }, 403);
      await api(`/auth/v1/admin/users/${u.id}`, { method: "PUT", body: JSON.stringify({ password }) });
      return json({ ok: true });
    }

    if (p.action === "create") {
      const nom = String(p.nom || "").trim().slice(0, 80);
      const role = String(p.role || "gestionnaire");
      if (!RANG[role] || RANG[role] >= RANG[moi.role]) return json({ error: "Rôle non autorisé" }, 403);
      const existant = await membre(email);
      if (existant && RANG[existant.role] >= RANG[moi.role]) return json({ error: "Vous ne pouvez pas modifier ce compte" }, 403);
      let u = await utilisateur(email), cree = false;
      if (!u) {
        if (!pwOk(password)) return json({ error: "Mot de passe provisoire : " + PW_TEXTE }, 400);
        u = await api(`/auth/v1/admin/users`, { method: "POST", body: JSON.stringify({ email, password, email_confirm: true }) });
        cree = true;
      }
      await api(`/rest/v1/membres?on_conflict=email`, {
        method: "POST", headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify({ email, nom, role, actif: true }),
      });
      return json({ ok: true, cree });
    }

    return json({ error: "Action inconnue" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message || "Erreur" }, 500);
  }
});
