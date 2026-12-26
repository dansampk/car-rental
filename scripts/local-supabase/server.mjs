/**
 * Runs the project's real migrations on a throwaway local Postgres, behind
 * PostgREST and a small gateway that covers the Supabase auth and storage
 * endpoints this app uses. For development and testing only.
 *
 *   npm run db:local            start (data persists in .local/)
 *   npm run db:local -- --reset start from a clean database
 */
import { spawn, execFileSync } from "node:child_process";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import pg from "pg";

const root = path.resolve(import.meta.dirname, "../..");
const local = path.join(root, ".local");
const PORT = 54321, PG_PORT = 54329, REST_PORT = 54330;
const SECRET = "local-development-secret-that-is-at-least-32-chars";
const ADMIN = { email: "admin@local.test", password: "local-admin-pass" };
const reset = process.argv.includes("--reset");
if (reset) fs.rmSync(local + "/pg", { recursive: true, force: true });
fs.mkdirSync(local + "/storage", { recursive: true });

const b64 = (v) => Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64url");
function sign(claims, seconds) {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ iat: now, exp: now + seconds, ...claims })}`;
  return `${body}.${createHmac("sha256", SECRET).update(body).digest("base64url")}`;
}
function verify(token = "") {
  const [h, p, s] = token.split(".");
  if (!s) return null;
  const expected = createHmac("sha256", SECRET).update(`${h}.${p}`).digest("base64url");
  if (s.length !== expected.length || !timingSafeEqual(Buffer.from(s), Buffer.from(expected))) return null;
  const claims = JSON.parse(Buffer.from(p, "base64url"));
  return claims.exp > Date.now() / 1000 ? claims : null;
}
const hash = (pw, salt = randomBytes(8).toString("hex")) => `${salt}:${scryptSync(pw, salt, 32).toString("hex")}`;

let closing = false;

// -------------------------------------------------------------- postgres
const db = new EmbeddedPostgres({
  databaseDir: local + "/pg", user: "postgres", password: "postgres", port: PG_PORT, persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"], onLog: (m) => process.env.DEBUG_DB && console.log(String(m)), onError: (e) => e && console.error(String(e)),
});
// Written once setup has finished, so an interrupted first run starts over.
const ready = local + "/ready";
const fresh = !fs.existsSync(ready) || !fs.existsSync(local + "/pg/PG_VERSION");
if (fresh) {
  fs.rmSync(ready, { force: true });
  fs.rmSync(local + "/pg", { recursive: true, force: true });
  await db.initialise();
}
await db.start();
const url = `postgres://postgres:postgres@127.0.0.1:${PG_PORT}/postgres`;
const pool = new pg.Pool({ connectionString: url });
if (fresh) {
  const run = (f) => pool.query(fs.readFileSync(f, "utf8"));
  await run(path.join(import.meta.dirname, "bootstrap.sql"));
  const dir = path.join(root, "supabase/migrations");
  for (const f of fs.readdirSync(dir).sort()) await run(path.join(dir, f));
  await run(path.join(root, "supabase/seed.sql"));
  const { rows } = await pool.query("insert into auth.users (email, password_hash) values ($1, $2) returning id", [ADMIN.email, hash(ADMIN.password)]);
  await pool.query("insert into public.admins (user_id) values ($1)", [rows[0].id]);
  await pool.query("insert into auth.users (email, password_hash) values ($1, $2)", ["visitor@local.test", hash("local-visitor-pass")]);
  fs.writeFileSync(ready, "");
}

// ------------------------------------------------------------- postgrest
const exe = path.join(local, process.platform === "win32" ? "postgrest.exe" : "postgrest");
if (!fs.existsSync(exe)) {
  const asset = { win32: "windows-x86-64.zip", darwin: "macos-aarch64.tar.xz", linux: "linux-static-x86-64.tar.xz" }[process.platform];
  const archive = path.join(local, asset);
  console.log("Downloading PostgREST…");
  const res = await fetch(`https://github.com/PostgREST/postgrest/releases/download/v14.0/postgrest-v14.0-${asset}`);
  if (!res.ok) throw new Error(`PostgREST download failed: ${res.status}`);
  fs.writeFileSync(archive, Buffer.from(await res.arrayBuffer()));
  // Windows ships bsdtar in System32, which reads zip files.
  const tar = process.platform === "win32" ? path.join(process.env.SystemRoot, "System32", "tar.exe") : "tar";
  execFileSync(tar, ["-xf", archive, "-C", local]);
}
const native = path.join(root, "node_modules/@embedded-postgres/windows-x64/native/bin");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toLowerCase() !== "path"));
const rest = spawn(exe, [], {
  stdio: ["ignore", "ignore", "inherit"],
  env: {
    ...env, PATH: `${native}${path.delimiter}${process.env.PATH}`,
    PGRST_DB_URI: `postgres://authenticator:postgres@127.0.0.1:${PG_PORT}/postgres`, PGRST_DB_SCHEMAS: "public",
    PGRST_DB_ANON_ROLE: "anon", PGRST_JWT_SECRET: SECRET, PGRST_SERVER_PORT: String(REST_PORT), PGRST_SERVER_HOST: "127.0.0.1", PGRST_LOG_LEVEL: "error",
  },
});
rest.on("exit", (code) => { if (!closing) { console.error(`PostgREST stopped unexpectedly (code ${code})`); stop(1); } });

// --------------------------------------------------------------- gateway
const body = (req) => new Promise((ok) => { const c = []; req.on("data", (d) => c.push(d)).on("end", () => ok(Buffer.concat(c))); });
const json = (res, status, data) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(data)); };
const bearer = (req) => verify((req.headers.authorization ?? "").replace(/^Bearer /i, ""));
const userOf = (u) => ({ id: u.id, aud: "authenticated", role: "authenticated", email: u.email, app_metadata: {}, user_metadata: {}, created_at: new Date(0).toISOString() });
function session(u) {
  const expires_in = 3600;
  return { access_token: sign({ sub: u.id, role: "authenticated", aud: "authenticated", email: u.email }, expires_in), token_type: "bearer", expires_in,
    expires_at: Math.floor(Date.now() / 1000) + expires_in, refresh_token: sign({ sub: u.id, refresh: true }, 604800), user: userOf(u) };
}
/** Runs a statement as the caller, so storage goes through the real RLS policies. */
async function asCaller(claims, sql, args) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(claims ?? {})]);
    await c.query(`set local role ${claims?.sub ? "authenticated" : "anon"}`);
    const r = await c.query(sql, args);
    await c.query("commit");
    return r;
  } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
}
const file = (key) => path.join(local, "storage", createHmac("sha256", "key").update(key).digest("hex"));

async function handle(req, res) {
  const u = new URL(req.url, "http://x");
  if (u.pathname.startsWith("/rest/v1")) {
    const headers = { ...req.headers, host: "x" };
    const claims = bearer(req);
    if (!claims) delete headers.authorization;
    const up = http.request({ host: "127.0.0.1", port: REST_PORT, method: req.method, path: (u.pathname.slice(8) || "/") + u.search, headers },
      (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    up.on("error", () => json(res, 502, { message: "PostgREST is not ready" }));
    return req.pipe(up);
  }
  if (u.pathname === "/auth/v1/token") {
    const data = JSON.parse(await body(req));
    let row;
    if (u.searchParams.get("grant_type") === "password") {
      ({ rows: [row] } = await pool.query("select * from auth.users where email = $1", [data.email]));
      if (!row || hash(data.password ?? "", row.password_hash.split(":")[0]) !== row.password_hash)
        return json(res, 400, { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" });
    } else {
      const claims = verify(data.refresh_token);
      if (claims?.refresh) ({ rows: [row] } = await pool.query("select * from auth.users where id = $1", [claims.sub]));
      if (!row) return json(res, 400, { code: 400, error_code: "refresh_token_not_found", msg: "Invalid refresh token" });
    }
    return json(res, 200, session(row));
  }
  if (u.pathname === "/auth/v1/user") {
    const claims = bearer(req);
    return claims?.sub ? json(res, 200, userOf({ id: claims.sub, email: claims.email })) : json(res, 401, { code: 401, error_code: "bad_jwt", msg: "Invalid JWT" });
  }
  if (u.pathname === "/auth/v1/logout") return res.writeHead(204).end();
  const obj = u.pathname.match(/^\/storage\/v1\/object\/(public\/)?([^/]+)(?:\/(.+))?$/);
  if (obj) {
    const [, pub, bucket, raw] = obj;
    const name = raw && decodeURIComponent(raw);
    try {
      if (req.method === "GET" && pub) {
        const f = file(`${bucket}/${name}`);
        if (!fs.existsSync(f)) return json(res, 404, { message: "Object not found" });
        res.writeHead(200, { "content-type": fs.readFileSync(f + ".type", "utf8") });
        return fs.createReadStream(f).pipe(res);
      }
      if (req.method === "POST") {
        let data = await body(req), type = req.headers["content-type"] ?? "";
        if (type.startsWith("multipart/")) {
          const form = await new Response(data, { headers: { "content-type": type } }).formData();
          const part = [...form.values()].find((v) => typeof v !== "string");
          data = Buffer.from(await part.arrayBuffer()); type = part.type;
        }
        await asCaller(bearer(req), "insert into storage.objects (bucket_id, name) values ($1, $2)", [bucket, name]);
        fs.writeFileSync(file(`${bucket}/${name}`), data);
        fs.writeFileSync(file(`${bucket}/${name}`) + ".type", type);
        return json(res, 200, { Key: `${bucket}/${name}`, Id: randomBytes(8).toString("hex") });
      }
      if (req.method === "DELETE") {
        const { prefixes } = JSON.parse(await body(req));
        const { rows } = await asCaller(bearer(req), "delete from storage.objects where bucket_id = $1 and name = any($2) returning name", [bucket, prefixes]);
        for (const r of rows) fs.rmSync(file(`${bucket}/${r.name}`), { force: true });
        return json(res, 200, rows);
      }
    } catch (e) { return json(res, 403, { statusCode: "403", error: "Unauthorized", message: e.message }); }
  }
  json(res, 404, { message: "Not implemented locally" });
}
const server = http.createServer((q, s) => handle(q, s).catch((e) => json(s, 500, { message: String(e) })));
server.listen(PORT, "127.0.0.1", () => console.log(`Local database ready on http://127.0.0.1:${PORT}
Put these in .env.local:
  NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:${PORT}
  NEXT_PUBLIC_SUPABASE_ANON_KEY=local
Admin sign-in: ${ADMIN.email} / ${ADMIN.password}`));

async function stop(code = 0) {
  if (closing) return;
  closing = true;
  server.close(); rest.kill();
  await pool.end().catch(() => {});
  await db.stop().catch(() => {});
  process.exit(code);
}
process.on("SIGINT", () => stop()).on("SIGTERM", () => stop());
