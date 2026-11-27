// Toutou — petit serveur pour le NAS.
// Sert l'application (dossier public/) et garde les tâches dans data/toutou.json.
// Aucune base de données à installer : un simple fichier JSON, sauvegardé chaque jour.
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = +(process.env.PORT || 8080);
const DATA_DIR = process.env.TOUTOU_DATA || path.join(here, "data");
const DATA_FILE = path.join(DATA_DIR, "toutou.json");
const PUBLIC = path.join(here, "public");
const PASSWORD = process.env.TOUTOU_PASSWORD || "";
const COLLECTIONS = new Set(["taches", "journal"]);
const KEEP_BACKUPS = 30;

/* ---------- stockage ---------- */
let db = { taches: {}, journal: {} };
let writing = Promise.resolve();

async function load() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = JSON.parse(await fs.readFile(DATA_FILE, "utf8"));
    for (const c of COLLECTIONS) db[c] = raw[c] && typeof raw[c] === "object" ? raw[c] : {};
  } catch (e) {
    if (e.code !== "ENOENT") throw new Error(`Impossible de lire ${DATA_FILE} : ${e.message}`);
    await save();
  }
}

function save() {
  // Écritures à la suite, jamais en même temps ; fichier remplacé d'un coup (pas de fichier à moitié écrit).
  writing = writing.then(async () => {
    const tmp = DATA_FILE + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(db, null, 1));
    await fs.rename(tmp, DATA_FILE);
    await backup();
  }).catch(e => console.error("Erreur d'enregistrement :", e));
  return writing;
}

async function backup() {
  const day = new Date().toISOString().slice(0, 10);
  const dir = path.join(DATA_DIR, "sauvegardes");
  const file = path.join(dir, `toutou-${day}.json`);
  try { await fs.access(file); return; } catch {}
  await fs.mkdir(dir, { recursive: true });
  await fs.copyFile(DATA_FILE, file);
  const old = (await fs.readdir(dir)).filter(f => /^toutou-\d{4}-\d\d-\d\d\.json$/.test(f)).sort();
  for (const f of old.slice(0, Math.max(0, old.length - KEEP_BACKUPS))) await fs.unlink(path.join(dir, f));
}

/* ---------- découpage en étapes par Claude (facultatif) ---------- */
let claude = null;
if (process.env.ANTHROPIC_API_KEY) {
  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    claude = new Anthropic();
  } catch (e) { console.warn("SDK Anthropic absent : découpage en étapes désactivé."); }
}
const MODEL = process.env.TOUTOU_MODEL || "claude-opus-5-5";

async function steps(title, note) {
  const prompt = `Tu aides une personne qui procrastine et se sent vite débordée à démarrer une tâche. Découpe la tâche ci-dessous en 3 à 6 micro-étapes concrètes, en français simple et chaleureux, chacune faisable en 2 à 10 minutes, dans l'ordre. La première étape doit être ridiculement facile et prendre moins de 2 minutes (par exemple ouvrir un dossier, poser l'outil sur la table). Chaque étape fait au maximum 12 mots et commence par un verbe. Tâche : "${title}"${note ? `. Précisions : ${note}` : ""}.`;
  const r = await claude.beta.messages.create({
    model: MODEL,
    max_tokens: 2000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: {
      effort: "low",
      format: {
        type: "json_schema",
        schema: { type: "object", properties: { etapes: { type: "array", items: { type: "string" } } }, required: ["etapes"], additionalProperties: false },
      },
    },
    messages: [{ role: "user", content: prompt }],
  });
  if (r.stop_reason === "refusal") throw Object.assign(new Error("refus"), { status: 422 });
  const text = r.content.filter(b => b.type === "text").map(b => b.text).join("");
  const arr = JSON.parse(text).etapes;
  return (Array.isArray(arr) ? arr : []).filter(x => typeof x === "string" && x.trim()).slice(0, 8).map(x => x.trim().slice(0, 160));
}

/* ---------- HTTP ---------- */
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json", ".json": "application/json" };

function authorized(req) {
  if (!PASSWORD) return true;
  const m = /^Basic (.+)$/.exec(req.headers.authorization || "");
  if (!m) return false;
  const pass = Buffer.from(m[1], "base64").toString().split(":").slice(1).join(":");
  const a = crypto.createHash("sha256").update(pass).digest(), b = crypto.createHash("sha256").update(PASSWORD).digest();
  return crypto.timingSafeEqual(a, b);
}

function send(res, code, body, type = "application/json") {
  res.writeHead(code, { "content-type": type, "cache-control": "no-store" });
  res.end(body === undefined ? "" : type === "application/json" ? JSON.stringify(body) : body);
}

async function readBody(req, max = 1_000_000) {
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > max) throw Object.assign(new Error("trop gros"), { status: 413 }); chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString() || "null"); }
  catch { throw Object.assign(new Error("JSON invalide"), { status: 400 }); }
}

async function api(req, res, parts) {
  if (parts[0] === "config" && req.method === "GET") return send(res, 200, { steps: !!claude });
  if (parts[0] === "export" && req.method === "GET") {
    res.setHeader("content-disposition", `attachment; filename="toutou-${new Date().toISOString().slice(0, 10)}.json"`);
    return send(res, 200, db);
  }
  if (parts[0] === "steps" && req.method === "POST") {
    if (!claude) return send(res, 404, { error: "désactivé" });
    const b = await readBody(req, 20_000);
    const title = String(b?.title || "").slice(0, 300).trim(), note = String(b?.note || "").slice(0, 2000).trim();
    if (!title) return send(res, 400, { error: "titre manquant" });
    try { return send(res, 200, await steps(title, note)); }
    catch (e) { console.error("Claude :", e.message); return send(res, e.status === 429 ? 429 : 502, { error: "échec" }); }
  }
  const [col, id] = parts;
  if (!COLLECTIONS.has(col)) return send(res, 404, { error: "inconnu" });
  if (!id && req.method === "GET") return send(res, 200, db[col]);
  if (!id || id.length > 200) return send(res, 400, { error: "id manquant" });
  if (req.method === "PUT") {
    const doc = await readBody(req);
    if (!doc || typeof doc !== "object" || Array.isArray(doc)) return send(res, 400, { error: "document invalide" });
    db[col][id] = doc; await save(); return send(res, 204);
  }
  if (req.method === "DELETE") { delete db[col][id]; await save(); return send(res, 204); }
  return send(res, 405, { error: "méthode" });
}

async function serveFile(req, res, url) {
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(PUBLIC, path.normalize(p).replace(/^(\.\.[/\\])+/, ""));
  if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, "Interdit", "text/plain");
  try {
    const data = await fs.readFile(file);
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
    res.end(data);
  } catch { send(res, 404, "Introuvable", "text/plain; charset=utf-8"); }
}

await load();
http.createServer(async (req, res) => {
  try {
    if (!authorized(req)) {
      res.writeHead(401, { "www-authenticate": 'Basic realm="Toutou", charset="UTF-8"', "content-type": "text/plain; charset=utf-8" });
      return res.end("Mot de passe requis");
    }
    const url = new URL(req.url, "http://x");
    const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
    if (parts[0] === "api") return await api(req, res, parts.slice(1));
    if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, { error: "méthode" });
    return await serveFile(req, res, url);
  } catch (e) {
    send(res, e.status || 500, { error: e.status ? e.message : "erreur serveur" });
    if (!e.status) console.error(e);
  }
}).listen(PORT, () => {
  console.log(`Toutou tourne sur le port ${PORT} — données : ${DATA_FILE}`);
  console.log(PASSWORD ? "Protégé par mot de passe." : "Attention : aucun mot de passe (TOUTOU_PASSWORD).");
  console.log(claude ? `Découpage en étapes : activé (${MODEL}).` : "Découpage en étapes : désactivé (pas de ANTHROPIC_API_KEY).");
});
