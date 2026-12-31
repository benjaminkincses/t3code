// e2eBb.mjs <port file> <identity file> <log>: read-only relay to public Bitbucket. GET only, no credential goes out, /user is a stand-in, people are renamed
import http from "node:http"; import fs from "node:fs"; import crypto from "node:crypto";
const [, , portFile, who, logFile] = process.argv, up = "https://api.bitbucket.org/2.0", seen = new Map();
const anon = (v) => { if (Array.isArray(v)) return v.map(anon); if (v && typeof v === "object") { const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, anon(x)])); if (v.type === "user" || v.type === "team" || v.type === "app_user" || v.type === "AppUser") { const n = "person-" + crypto.createHash("sha256").update(String(v.uuid)).digest("hex").slice(0, 5); o.display_name = n; o.nickname = n; delete o.links; } return o; } return v; };
http.createServer(async (q, r) => {
  const J = (c, o) => { r.writeHead(c, { "content-type": "application/json" }); r.end(JSON.stringify(o)); }, u = new URL(q.url, "http://x"), p = u.pathname.replace(/^\/2\.0/, "");
  const log = (o) => fs.appendFileSync(logFile, JSON.stringify({ p, q: u.searchParams.get("q"), state: u.searchParams.getAll("state"), ...o }) + "\n");
  if (q.method !== "GET") { log({ refused: q.method }); return J(405, { type: "error", error: { message: "read only" } }); }
  if (p === "/user") return J(200, JSON.parse(fs.readFileSync(who, "utf8")));
  if (!/^\/repositories\/atlassian\/aui(\/pullrequests)?\/?$/.test(p)) { log({ stub: 404 }); return J(404, { type: "error", error: { message: "not forwarded" } }); }
  const key = p + u.search; const disk = process.env.E2E_BB_CACHE && process.env.E2E_BB_CACHE + "/" + crypto.createHash("sha256").update(key).digest("hex"); const kept = (globalThis.kept ??= (() => { try { return JSON.parse(fs.readFileSync(new URL("./e2eBbCache.json", import.meta.url), "utf8")); } catch { return {}; } })()), hash = crypto.createHash("sha256").update(key).digest("hex"); let a = seen.get(key) ?? kept[hash] ?? (disk && fs.existsSync(disk) ? JSON.parse(fs.readFileSync(disk, "utf8")) : undefined);
  if (!a) { try { const f = await fetch(up + key, { headers: { accept: "application/json" } }); a = { status: f.status, body: await f.text() }; if (f.ok) { seen.set(key, a); if (disk) fs.writeFileSync(disk, JSON.stringify(a)); } log({ live: f.status }); if (f.status === 429) { log({ missing: key }); return J(404, { type: "error", error: { message: "limit" } }); } } catch (e) { log({ error: String(e) }); return J(502, { type: "error", error: { message: "upstream" } }); } }
  let b; try { b = anon(JSON.parse(a.body)); } catch { b = { type: "error", error: { message: a.body.slice(0, 200) } }; }
  if (typeof b.next === "string") b.next = b.next.replace(up, `http://${q.headers.host}/2.0`);
  const n = {}; for (const v of b.values ?? []) n[v.state] = (n[v.state] ?? 0) + 1; log({ status: a.status, size: b.size, states: n }); J(a.status, b);
}).listen(0, "127.0.0.1", function () { fs.writeFileSync(portFile, String(this.address().port)); });
