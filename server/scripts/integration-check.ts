/**
 * Integration check: spawns the real server on a scratch DATA_DIR (zero-config first-run flow, no env
 * secrets) and verifies the API-key integration API, its restricted DTO, and the standalone public quotes
 * page (the shared quotes view copied from SweevElements): markup, escaping, search wildcards, number-first
 * search, appearance settings, parameter handling, headers, no cookies, anonymous lockout and the 90/min rate limit.
 * Run from `server/`: node --import tsx scripts/integration-check.ts
 * Needs `npm run build -w shared` to have been run after pulling (the server imports @quotation/shared).
 */
import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const PORT = 18766;
const base = `http://127.0.0.1:${PORT}`;
const P = `${base}/public/quotes`;
const dataDir = mkdtempSync(path.join(tmpdir(), "quotation-check-"));
const PASSWORD = "check-password-123456";
let failures = 0;
let log = "";
let publicHits = 0;
let firstPublicHit = 0;

function check(name: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  ${detail}`}`);
  if (!ok) failures++;
}

const child = spawn(process.execPath, ["--import", "tsx", "src/index.ts"], {
  cwd: path.join(import.meta.dirname, ".."),
  env: { ...process.env, NODE_ENV: "test", PORT: String(PORT), DATA_DIR: dataDir },
  stdio: ["ignore", "pipe", "pipe"],
});
child.stdout?.on("data", (d: Buffer) => (log += d));
child.stderr?.on("data", (d: Buffer) => (log += d));

async function waitUp(): Promise<void> {
  for (let i = 0; i < 150; i++) {
    if (child.exitCode !== null) throw new Error(`server exited early:\n${log.slice(-800)}`);
    try {
      if ((await fetch(`${base}/api/auth/me`)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`server did not start within 30 s:\n${log.slice(-800)}`);
}

/** Every request to the public page goes through here so the rate-limit check can count them. */
async function pf(url: string, init?: RequestInit): Promise<Response> {
  if (url.startsWith(P)) {
    if (!firstPublicHit) firstPublicHit = Date.now();
    publicHits++;
  }
  return fetch(url, init);
}
const status = async (url: string, init?: RequestInit) => (await pf(url, init)).status;
const stripNonce = (s: string) => s.replace(/nonce="[^"]*"/g, "").replace(/'nonce-[^']*'/g, "");
const rows = (html: string) => (html.match(/<li class="q-item q-box" id="q/g) ?? []).length;
const count = (html: string, needle: string) => html.split(needle).length - 1;
/** Quotes-view CSP the page must send, for a given nonce (kept literal on purpose: it is the contract with SweevElements). */
const expectedCsp = (nonce: string) =>
  ["default-src 'none'", "img-src 'self' data:", `style-src 'nonce-${nonce}'`, `script-src 'nonce-${nonce}'`, "form-action 'self'", "base-uri 'none'", "frame-ancestors 'none'"].join("; ");

try {
  // The shared view must still be byte-identical to the copy SweevElements published (verify only).
  try {
    execFileSync(process.execPath, ["--import", "tsx", "scripts/quotes-view-hash.ts"], { cwd: path.join(import.meta.dirname, ".."), stdio: "pipe" });
    check("quotes view checksum header matches the file (quotes-view-hash.ts)", true);
  } catch (err) {
    check("quotes view checksum header matches the file (quotes-view-hash.ts)", false, String((err as { stderr?: Buffer }).stderr ?? err));
  }
  await waitUp();

  // First run: the first visitor creates the password (zero-config).
  const H = { "content-type": "application/json", "x-requested-with": "quotation" };
  const me = (await (await fetch(`${base}/api/auth/me`)).json()) as { needsSetup: boolean };
  check("fresh install asks for first-run setup", me.needsSetup === true);
  const setup = await fetch(`${base}/api/auth/setup`, { method: "POST", headers: H, body: JSON.stringify({ password: PASSWORD, confirm: PASSWORD }) });
  const cookie = setup.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  check("first-run setup creates the owner and a session", setup.ok && cookie.length > 0, String(setup.status));
  check("setup refuses once a password exists", (await fetch(`${base}/api/auth/setup`, { method: "POST", headers: H, body: JSON.stringify({ password: PASSWORD, confirm: PASSWORD }) })).status === 409);
  const admin = (p: string, init: RequestInit = {}) => fetch(`${base}${p}`, { ...init, headers: { ...H, cookie, ...(init.headers ?? {}) } });

  const mk = async (text: string, author: string, game: string | null = null) => {
    const r = await admin("/api/quotes", { method: "POST", body: JSON.stringify({ text, author, game }) });
    return (await r.json()) as { id: number };
  };
  const hostile = await mk("Hello <script>alert(1)</script> & \"q\" 's", "A<b>uth</b>", "G<i>ame</i>");
  const pct = await mk("fifty 100% sure", "PctGuy");
  const und = await mk("snake_case thing", "UndGuy");
  const back = await mk("back\\slash here", "BackGuy");
  const plain = await mk("plain quote number four", "Plain");
  for (let i = 0; i < 30; i++) await mk(`filler ${i}`, "Filler");
  check("quotes created", [hostile, pct, und, back, plain].every((q) => typeof q.id === "number"));

  // Integration API
  check("integration 401 with no key", (await fetch(`${base}/api/integration/v1/ping`)).status === 401);
  const keyRes = await admin("/api/settings/integration/key", { method: "POST" });
  const { apiKey } = (await keyRes.json()) as { apiKey: string };
  check("key generated once", keyRes.ok && apiKey.startsWith("qtn_"));
  const settings = (await (await admin("/api/settings/integration")).json()) as Record<string, unknown>;
  check("settings never return the key", !JSON.stringify(settings).includes(apiKey) && settings.hasApiKey === true);
  const auth = { authorization: `Bearer ${apiKey}` };
  check("wrong key -> 401", (await fetch(`${base}/api/integration/v1/ping`, { headers: { authorization: "Bearer nope" } })).status === 401);
  check("empty bearer -> 401", (await fetch(`${base}/api/integration/v1/ping`, { headers: { authorization: "Bearer " } })).status === 401);
  const ping = await fetch(`${base}/api/integration/v1/ping`, { headers: auth });
  const pingBody = (await ping.json()) as { app: string; count: number };
  check("ping ok with Bearer", ping.ok && pingBody.app === "quotation" && pingBody.count === 35);
  check("X-Api-Key accepted", (await fetch(`${base}/api/integration/v1/ping`, { headers: { "x-api-key": apiKey } })).ok);
  const list = await fetch(`${base}/api/integration/v1/quotes?pageSize=100`, { headers: auth });
  const listBody = (await list.json()) as { items: Record<string, unknown>[]; total: number };
  check("list returns every quote", list.ok && listBody.total === 35);
  check("DTO is restricted (no addedBy/edited*)", listBody.items.every((q) => Object.keys(q).sort().join(",") === "author,createdAt,game,id,text"), Object.keys(listBody.items[0] ?? {}).join(","));
  check("single quote 404", (await fetch(`${base}/api/integration/v1/quotes/9999`, { headers: auth })).status === 404);
  check("pageSize above 100 -> 400", (await fetch(`${base}/api/integration/v1/quotes?pageSize=101`, { headers: auth })).status === 400);
  check("page above 100000 -> 400 (SweevElements clamps to this cap)", (await fetch(`${base}/api/integration/v1/quotes?page=100001`, { headers: auth })).status === 400);

  // Anonymous lockout
  check("anonymous /api/quotes -> 401", (await fetch(`${base}/api/quotes`)).status === 401);
  check("anonymous /api/settings/integration -> 401", (await fetch(`${base}/api/settings/integration`)).status === 401);
  check("admin write without the X-Requested-With header -> 403", (await fetch(`${base}/api/quotes`, { method: "POST", headers: { "content-type": "application/json", cookie }, body: JSON.stringify({ text: "x", author: "y" }) })).status === 403);

  // Public page: off by default, identical 404.
  const off = await pf(P);
  const offBody = stripNonce(await off.text());
  check("public page 404 while disabled", off.status === 404);
  check("disabled list and unknown id share one 404 body", offBody === stripNonce(await (await pf(`${P}/abc`)).text()));

  await admin("/api/settings/integration", { method: "PUT", body: JSON.stringify({ publicPageEnabled: true }) });
  const on = await pf(P);
  const html = await on.text();
  const hd = (n: string) => on.headers.get(n) ?? "";
  const nonce = /<style nonce="([^"]+)">/.exec(html)?.[1] ?? "";
  check("public page renders when enabled (25 rows, default title, newest first)", on.ok && html.includes('<h1 class="q-title">Quotes</h1>') && rows(html) === 25 && html.indexOf(`id="q${plain.id + 30}"`) < html.indexOf(`id="q${plain.id + 29}"`));
  check("CSP equals the shared quotesCsp(nonce): nonce styles + scripts, img-src self data:, same-origin forms", nonce.length > 8 && hd("content-security-policy") === expectedCsp(nonce), hd("content-security-policy"));
  check("script nonce matches the CSP nonce", html.includes(`<script nonce="${nonce}">`));
  check("no-store, nosniff, no-referrer, COOP; Permissions-Policy does not deny clipboard-write", hd("cache-control") === "no-store" && hd("x-content-type-options") === "nosniff" && hd("referrer-policy") === "no-referrer" && hd("permissions-policy").includes("camera=()") && !/clipboard/.test(hd("permissions-policy")) && hd("cross-origin-opener-policy") === "same-origin", `${hd("cache-control")} | ${hd("permissions-policy")} | ${hd("cross-origin-opener-policy")}`);
  check("no Set-Cookie, no CORS header for a foreign Origin", on.headers.getSetCookie().length === 0 && !(await pf(P, { headers: { origin: "https://evil.example" } })).headers.get("access-control-allow-origin"));
  check("one <script and two <style blocks, no inline style attributes, handlers or external refs", count(html, "<script") === 1 && count(html, "<style") === 2 && !/ style=/i.test(html) && !/ on[a-z]+=/i.test(html) && !/(src|href)="https?:\/\//i.test(html));
  check("rows are quote cards: class names q-item q-box", rows(html) === 25 && html.includes('<ol class="q-list">') && html.includes('class="q-num"') && html.includes('class="q-meta"'));
  check("exactly one search form, one field, one decorative magnifier, no separate number form", count(html, "<form") === 1 && count(html, 'class="q-field"') === 1 && count(html, 'class="q-ic q-ic-mag"') === 1 && html.includes('aria-hidden="true"') && !html.includes('name="n"') && html.includes('placeholder="Search quotes, or type a number"'));
  check("default settings: comfortable density, initials hero, default intro chip, author/game/date", html.includes('class="quotes q-comfortable"') && html.includes("avatar-initials") && html.includes('<code class="q-cmd">!quote ') && html.includes("q-author") && html.includes('data-theme="dark"'));
  check("pager hrefs are present and keep the language", /href="\/public\/quotes\?page=2&amp;lang=en"/.test(html) && html.includes('aria-label="Quote pages"'));
  const fr = await (await pf(`${P}?lang=fr`)).text();
  check("?lang=fr renders French; an unknown lang falls back to English", fr.includes('lang="fr"') && fr.includes("Rechercher des citations ou saisir un numéro") && (await (await pf(`${P}?lang=xx`)).text()).includes('lang="en"'));
  check("public page leaks no admin fields", !/addedBy|added_by|edited|apiKey|webui|qtn_[0-9a-f]{8}/i.test(html));

  // Escaping of stored data (the hostile quote is #1, so it is found by search / its own page, not on page 1)
  for (const [label, t] of [["search list", await (await pf(`${P}?q=Hello`)).text()], ["single quote page", await (await pf(`${P}/${hostile.id}`)).text()]] as const) {
    check(`text, author and game are HTML-escaped on the ${label}`, t.includes("&lt;script&gt;alert(1)&lt;/script&gt;") && !t.includes("<script>alert(1)") && !t.includes("<b>uth") && !t.includes("<i>ame") && t.includes("A&lt;b&gt;uth&lt;/b&gt;") && t.includes("G&lt;i&gt;ame&lt;/i&gt;") && t.includes("&amp; &quot;q&quot; &#39;s"));
  }
  const marker = encodeURIComponent('"><zzmark onerror=zz>');
  const reflected = await (await pf(`${P}?q=${marker}`)).text();
  check("search term is reflected escaped, no raw tag, no attribute break", !reflected.includes("<zzmark") && reflected.includes("&lt;zzmark") && !/value="[^"]*"[^>]*onerror=zz/.test(reflected));
  check("pager hrefs keep the search term encoded", /href="\/public\/quotes\?q=filler&amp;page=2&amp;lang=en"/.test(await (await pf(`${P}?q=filler`)).text()));

  // LIKE wildcards are literal
  const hits = async (q: string) => rows(await (await pf(`${P}?q=${encodeURIComponent(q)}`)).text());
  check("search '%' matches only a literal %", (await hits("%")) === 1);
  check("search '_' matches only a literal _", (await hits("_")) === 1);
  check("search '\\' matches only a literal backslash", (await hits("\\")) === 1);
  check("SQL-looking search is harmless", (await hits("' OR 1=1 --")) === 0);
  check("normal search works", (await hits("snake")) === 1);

  // Number-first search: one bar, a number opens the quote.
  const loc = async (qs: string) => {
    const r = await pf(`${P}?q=${qs}`, { redirect: "manual" });
    return { status: r.status, location: r.headers.get("location") };
  };
  for (const qs of [String(plain.id), `%23${plain.id}`, `%20%23${plain.id}%20`, `00${plain.id}`]) {
    const r = await loc(qs);
    check(`?q=${qs} (existing quote) -> 302 to that quote`, r.status === 302 && r.location === `/public/quotes/${plain.id}?lang=en`, `${r.status} ${r.location}`);
  }
  const missing = await pf(`${P}?q=9999`);
  const missingHtml = await missing.text();
  check("?q=9999 (missing) -> 200 'There is no quote #9999' card, no list, no intro, value kept", missing.status === 200 && missingHtml.includes('class="q-empty q-box"') && missingHtml.includes("There is no quote <strong>#9999</strong>.") && !missingHtml.includes('class="q-list"') && !missingHtml.includes('class="q-how"') && missingHtml.includes('value="9999"'));
  for (const qs of ["1234567890", "42abc", "%230"]) {
    const r = await loc(qs);
    check(`?q=${qs} is a text search (200, no redirect)`, r.status === 200 && !r.location, `${r.status} ${r.location}`);
  }

  // Appearance settings (admin API, own X-Requested-With guard) and their effect on the page
  check("public-page settings need a session", (await fetch(`${base}/api/settings/public-page`)).status === 401);
  check("public-page settings write needs X-Requested-With", (await fetch(`${base}/api/settings/public-page`, { method: "PUT", headers: { "content-type": "application/json", cookie }, body: "{}" })).status === 403);
  const getPP = async () => (await (await admin("/api/settings/public-page")).json()) as Record<string, unknown>;
  const putPP = (body: unknown) => admin("/api/settings/public-page", { method: "PUT", body: JSON.stringify(body) });
  const defaults = { title: "", intro: "", density: "comfortable", showAuthor: true, showGame: true, showDate: true, showHeaderImage: true, showAvatar: true, theme: "dark" };
  check("fresh install returns the defaults", JSON.stringify(await getPP()) === JSON.stringify(defaults), JSON.stringify(await getPP()));
  const before = JSON.stringify(await getPP());
  const bad: [string, unknown][] = [
    ["title of 51 characters", { title: "x".repeat(51) }],
    ["intro of 301 characters", { intro: "x".repeat(301) }],
    ["density 'x'", { density: "x" }],
    ["theme 'blue'", { theme: "blue" }],
    ["showAuthor 'yes'", { showAuthor: "yes" }],
    ["unknown key foo", { foo: 1 }],
    ["a non-object body", [1, 2]],
  ];
  for (const [label, body] of bad) check(`PUT ${label} -> 400`, (await putPP(body)).status === 400);
  check("a 400 changes nothing stored", JSON.stringify(await getPP()) === before);

  const pageWith = async (url = P) => (await pf(url)).text();
  await putPP({ density: "compact", theme: "light" });
  const compact = await pageWith();
  check("density compact + theme light", compact.includes('class="quotes q-compact"') && compact.includes('data-theme="light"'));
  await putPP({ density: "comfortable", theme: "dark", title: "<b>Hi</b>" });
  const titled = await pageWith();
  check("hostile title is escaped in the h1 and the <title>", titled.includes('<h1 class="q-title">&lt;b&gt;Hi&lt;/b&gt;</h1>') && titled.includes("<title>&lt;b&gt;Hi&lt;/b&gt; · ") && !titled.includes("<b>Hi"));
  await putPP({ title: "", intro: "<img src=x onerror=alert(1)> {cmd} and {cmd}" });
  const introPage = await pageWith();
  const how = /<p class="q-how">(.*?)<\/p>/.exec(introPage)?.[1] ?? "";
  check("hostile intro is escaped; {cmd} becomes the chip, every occurrence", !introPage.includes("<img src=x") && how.includes("&lt;img") && count(how, '<code class="q-cmd">!quote ') === 2, how);
  await putPP({ intro: "Best moments" });
  const plainIntro = [await pageWith(), await pageWith(`${P}?q=zzzz`), await pageWith(`${P}?page=1000`)];
  check("a custom intro without {cmd} shows on list, empty search and empty page", plainIntro.every((h) => h.includes('<p class="q-how">Best moments</p>')));
  check("the number-miss page never shows an intro", !(await pageWith(`${P}?q=9999`)).includes('class="q-how"'));
  await putPP({ intro: "Say {cmd} now" });
  check("an intro with {cmd} needs a quote: hidden on an empty search", !(await pageWith(`${P}?q=zzzz`)).includes('class="q-how"') && (await pageWith()).includes('<p class="q-how">Say <code class="q-cmd">!quote '));
  await putPP({ intro: "" });
  await putPP({ showAuthor: false });
  check("showAuthor false hides authors", !(await pageWith()).includes('class="q-author"'));
  await putPP({ showAuthor: true, showGame: false });
  check("showGame false hides games", !(await pageWith()).includes('class="q-game"'));
  await putPP({ showGame: true, showDate: false });
  check("showDate false hides dates", !(await pageWith()).includes('<time class="q-date"'));
  await putPP({ showAuthor: false, showGame: false, showDate: false });
  const noMeta = [await pageWith(), await pageWith(`${P}/${hostile.id}`)];
  check("all three off removes the meta line on list and single page", noMeta.every((h) => !h.includes('class="q-meta"')));
  await putPP({ showAuthor: true, showGame: true, showDate: true, showAvatar: false });
  const noAvatar = await pageWith();
  check("showAvatar false: no avatar wrap, identity-solo", !noAvatar.includes('<div class="avatar-wrap">') && noAvatar.includes('class="identity identity-solo"'));
  await putPP({ showAvatar: true });
  const single = await pf(`${P}/${plain.id}`);
  const singleHtml = await single.text();
  check("single quote page: shared markup, one script, two styles", single.ok && singleHtml.includes('class="q-feature-text"') && singleHtml.includes('<h1 class="q-title q-title-sm">Quote #' + plain.id + "</h1>") && count(singleHtml, "<script") === 1 && count(singleHtml, "<style") === 2 && !/ style=/.test(singleHtml));
  check("avatar route answers the page's identical 404 when there is no Twitch profile", stripNonce(await (await pf(`${P}/avatar`)).text()) === offBody && (await status(`${P}/avatar`)) === 404);
  check("page above Quotation's cap still 404s (spec: Differs)", (await status(`${P}?page=1001`)) === 404);

  // Parameters, paths, methods
  check("page=0, page=1001, page=abc -> 404", (await status(`${P}?page=0`)) === 404 && (await status(`${P}?page=1001`)) === 404 && (await status(`${P}?page=abc`)) === 404);
  check("page=1000 (the cap) -> 200 empty state", (await status(`${P}?page=1000`)) === 200);
  check("q as an array or over 100 chars -> 404", (await status(`${P}?q=a&q=b`)) === 404 && (await status(`${P}?q=${"A".repeat(101)}`)) === 404);
  const jump = await pf(`${P}?n=${plain.id}`, { redirect: "manual" });
  check("legacy ?n= redirects to the same-origin path (and wins over q)", jump.status === 302 && jump.headers.get("location") === `/public/quotes/${plain.id}?lang=en` && (await pf(`${P}?n=${plain.id}&q=Plain`, { redirect: "manual" })).headers.get("location") === `/public/quotes/${plain.id}?lang=en`);
  const evil = await pf(`${P}?n=${encodeURIComponent("//evil.example")}`, { redirect: "manual" });
  check("n=//evil.example does not redirect off-site", evil.status === 404 && !evil.headers.get("location"));
  for (const id of ["abc", "-1", "0", "1e3", "0x1", "99999999999999999999", "1%27%20OR%201=1--", "%2e%2e%2fapi", "1%0d%0aX-Injected:1"]) {
    const s = await status(`${P}/${id}`);
    check(`/public/quotes/${id} -> 404/400`, s === 404 || s === 400, String(s));
  }
  check("single quote page renders", (await status(`${P}/${plain.id}`)) === 200);
  check("unknown id 404 body matches the disabled one", stripNonce(await (await pf(`${P}/999999`)).text()) === offBody);
  check("POST/PUT/DELETE are not served", (await status(P, { method: "POST" })) === 404 && (await status(P, { method: "PUT" })) === 404 && (await status(P, { method: "DELETE" })) === 404);

  // Rate limit: 90 requests per minute, counted across everything sent to /public/quotes so far in this run.
  let firstLimited = 0;
  for (let i = 0; i < 100 && !firstLimited; i++) if ((await status(`${P}?page=1`)) === 429) firstLimited = publicHits;
  const limited = await pf(P);
  check("request #91 inside the minute is the first 429", firstLimited === 91 && Date.now() - firstPublicHit < 55_000, `first 429 at request ${firstLimited}`);
  check("429 carries Retry-After and no-store", limited.status === 429 && !!limited.headers.get("retry-after") && limited.headers.get("cache-control") === "no-store");

  // Revoking the key locks the integration API out again.
  await admin("/api/settings/integration/key", { method: "DELETE" });
  check("revoked key -> 401", (await fetch(`${base}/api/integration/v1/ping`, { headers: auth })).status === 401);
} catch (err) {
  console.error(err);
  failures++;
} finally {
  child.kill();
  await new Promise((r) => setTimeout(r, 300));
  rmSync(dataDir, { recursive: true, force: true });
}

console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
