// Guards the dependency-free quotes view module, which is copied byte for byte from SweevElements
// (packages/server/src/services/quotesPageView.ts) so both public quotes pages render identically.
// Line 1 of src/services/quotesPageView.ts is `// quotes-page-view v<VERSION> sha256:<hex>`; <hex> is the sha256 of everything after
// line 1 (CRLF normalised to LF). The module must also stay import-free and its header version must equal QUOTES_VIEW_VERSION.
// VERIFY ONLY here: never edit the module in this repo. To update it, copy the new file from SweevElements over it.
//   node --import tsx scripts/quotes-view-hash.ts   (exit 1 on a problem)
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { QUOTES_VIEW_VERSION } from "../src/services/quotesPageView.js";

const FILE = path.join(import.meta.dirname, "..", "src", "services", "quotesPageView.ts");
const HEADER = /^\/\/ quotes-page-view v(\d+) sha256:([0-9a-f]{64})$/;

const raw = readFileSync(FILE, "utf8").replace(/\r\n/g, "\n");
const nl = raw.indexOf("\n");
const first = raw.slice(0, nl);
const rest = raw.slice(nl + 1);
const hash = createHash("sha256").update(rest).digest("hex");
const imports = rest.split("\n").filter((l) => /^\s*(import\s|import\(|export\s.*\sfrom\s|require\()/.test(l));

const m = HEADER.exec(first);
const problems: string[] = [];
if (!m) problems.push(`line 1 is not a valid header: ${first.slice(0, 80)}`);
else {
  if (Number(m[1]) !== QUOTES_VIEW_VERSION) problems.push(`header says v${m[1]} but QUOTES_VIEW_VERSION is ${QUOTES_VIEW_VERSION}`);
  if (m[2] !== hash) problems.push(`checksum mismatch: header ${m[2]}, file ${hash} (edited locally? copy it again from SweevElements)`);
}
if (imports.length) problems.push(`the view module must have no imports: ${imports.join(" | ")}`);

if (problems.length) {
  for (const p of problems) console.error(`FAIL ${p}`);
  process.exit(1);
}
console.log(`ok   quotes view v${QUOTES_VIEW_VERSION} sha256:${hash.slice(0, 12)}…, import-free`);
