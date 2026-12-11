/**
 * Pulls fund holdings from the Google Sheet and regenerates
 * src/data/holdings.json. The site only ever displays each fund's most
 * recent snapshot; older snapshots are kept so quarter-over-quarter
 * change and the portfolio trend can be computed.
 *
 * Usage:  npm run sync-data
 *         npm run sync-data -- path/to/export.csv   (parse a local CSV instead)
 *         npm run sync-data -- - path/to/history.csv   (holdings untouched; local 13F history)
 *
 * The sheet must be shared as "Anyone with the link can view" for the
 * CSV export endpoint to work without credentials.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SHEET_ID = "1cMno13PITLQpnIyl7fCKT436nDSC26X51fGdMur9eGI";
const GID = "0";
const URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${GID}`;

// Tab "History (13F filings)": every manager's 13F, quarter by quarter, written
// by the holdings collector straight from the filings. Feeds the Activity pages.
const HISTORY_GID = "133867380";
const HISTORY_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${HISTORY_GID}`;
const HISTORY_OUT = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "src",
  "data",
  "history.json",
);

const OUT = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "src",
  "data",
  "holdings.json",
);

/** Minimal CSV parser handling quoted fields with commas and newlines. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

const MONTHS = {
  Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6,
  Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12,
};

function toNumber(s) {
  const t = (s ?? "").replace(/[$,%\s]/g, "");
  if (t === "" || t === "-") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** "30-Dec-25" -> "2025-12-30" */
function toIsoDate(s) {
  const m = (s ?? "").trim().match(/^(\d{1,2})-([A-Za-z]{3})-(\d{2})$/);
  if (!m || !MONTHS[m[2]]) return null;
  return `20${m[3]}-${String(MONTHS[m[2]]).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

const localPath = process.argv[2];
if (localPath !== "-") {
let csv;
if (localPath) {
  csv = readFileSync(localPath, "utf8");
} else {
  const res = await fetch(URL, { redirect: "follow" });
  if (!res.ok) {
    console.error(
      `Failed to fetch sheet (HTTP ${res.status}). ` +
        "Make sure the sheet is shared as 'Anyone with the link can view'.",
    );
    process.exit(1);
  }
  csv = await res.text();
}
const rows = parseCsv(csv);

const header = rows[0].map((h) => h.trim().toLowerCase());
const col = (name) => header.findIndex((h) => h.startsWith(name));
const idx = {
  ticker: col("name"),
  company: col("ticker"),
  valueMM: col("reported value"),
  weightPct: col("this holding"),
  shares: col("# shares held"),
  sharesChange: col("change in #"),
  sharesChangePct: col("% change"),
  pctOutstanding: col("% of shares outstanding"),
  holdingsDate: col("holdings date"),
  filingType: col("filing type"),
  fund: col("fund name"),
  snapshot: col("snapshot date"),
};
const missing = Object.entries(idx).filter(([, i]) => i === -1);
if (missing.length) {
  console.error(
    `Sheet header changed; could not locate columns: ${missing.map(([k]) => k).join(", ")}`,
  );
  process.exit(1);
}

const records = [];
for (const r of rows.slice(1)) {
  const fund = (r[idx.fund] ?? "").trim();
  const snapshot = toIsoDate(r[idx.snapshot]);
  // Every row of the Main tab is kept. Most fund labels carry a trailing
  // " Investments" from the Dataroma page heading, but some (ETFs, funds
  // added by hand) do not — filtering on that suffix silently dropped them.
  if (!fund || !snapshot) continue;
  // Dual-ticker cells (e.g. "PRM\nPRMB" after a symbol change) keep the
  // current symbol, which is listed last.
  const ticker = (r[idx.ticker] ?? "").trim().split(/\s+/).pop() ?? "";
  if (!ticker) continue;
  records.push({
    ticker,
    company: (r[idx.company] ?? "").trim(),
    valueMM: toNumber(r[idx.valueMM]),
    weightPct: toNumber(r[idx.weightPct]),
    shares: toNumber(r[idx.shares]),
    sharesChange: toNumber(r[idx.sharesChange]),
    sharesChangePct: toNumber(r[idx.sharesChangePct]),
    pctOutstanding: toNumber(r[idx.pctOutstanding]),
    holdingsDate: (r[idx.holdingsDate] ?? "").trim(),
    filingType: (r[idx.filingType] ?? "").trim(),
    fund: fund.replace(/\s+Investments$/, ""),
    snapshot,
  });
}

if (records.length === 0) {
  console.error("No holdings rows found — refusing to overwrite holdings.json");
  process.exit(1);
}

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(records, null, 2) + "\n");

const funds = new Map();
for (const r of records) {
  funds.set(r.fund, (funds.get(r.fund) ?? new Set()).add(r.snapshot));
}
console.log(`Wrote ${records.length} rows to src/data/holdings.json`);
for (const [fund, snaps] of funds) {
  console.log(`  ${fund}: ${[...snaps].sort().join(", ")}`);
}
}

/* ------------------------------------------------------------------ */
/* 13F history (Activity pages)                                        */
/* ------------------------------------------------------------------ */

/**
 * Usage: a second argument parses a local history CSV instead of the sheet
 * tab. Any failure here keeps the history.json already in the repo — the
 * holdings above are never blocked by it.
 */
try {
  let hcsv;
  if (process.argv[3]) {
    hcsv = readFileSync(process.argv[3], "utf8");
  } else if (localPath) {
    hcsv = null; // local holdings run: leave history alone
  } else {
    const res = await fetch(HISTORY_URL, { redirect: "follow" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    hcsv = await res.text();
  }
  if (hcsv != null) {
    const hrows = parseCsv(hcsv);
    const hh = hrows[0].map((h) => h.trim().toLowerCase());
    const hc = (name) => {
      const i = hh.indexOf(name);
      if (i === -1) throw new Error(`history tab: no "${name}" column`);
      return i;
    };
    const c = {
      fund: hc("fund name"), period: hc("period"), ticker: hc("ticker"),
      company: hc("company"), value: hc("value (mm)"), weight: hc("weight %"),
      shares: hc("shares"), change: hc("change in shares"), pct: hc("change %"),
      action: hc("action"), note: hc("note"),
    };
    const ACTIONS = new Set(["baseline", "first filing", "new", "add", "trim", "exit", "unchanged"]);
    const out = [];
    let noTicker = 0;
    for (const r of hrows.slice(1)) {
      const period = (r[c.period] ?? "").trim();
      const action = (r[c.action] ?? "").trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(period) || !ACTIONS.has(action)) continue;
      const ticker = (r[c.ticker] ?? "").trim();
      if (!ticker) {
        noTicker++;
        continue;
      }
      out.push([
        (r[c.fund] ?? "").trim().replace(/\s+Investments$/, ""),
        period,
        ticker,
        (r[c.company] ?? "").trim(),
        toNumber(r[c.value]),
        toNumber(r[c.weight]),
        toNumber(r[c.shares]),
        toNumber(r[c.change]),
        toNumber(r[c.pct]),
        action,
        (r[c.note] ?? "").trim(),
      ]);
    }
    if (out.length < 1000) throw new Error(`only ${out.length} usable rows`);
    writeFileSync(HISTORY_OUT, JSON.stringify(out) + "\n");
    console.log(
      `Wrote ${out.length} rows to src/data/history.json (${noTicker} lines without a ticker left out)`,
    );
  }
} catch (e) {
  console.error(`::warning::13F history not refreshed (${e.message}) — keeping the committed history.json`);
}
