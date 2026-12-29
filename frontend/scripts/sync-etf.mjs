/**
 * Refreshes src/data/etf-holdings.json: funds followed through an ETF that
 * publishes its own holdings, rather than through a 13F. Kept apart from the
 * Google Sheet, which holds the quarterly filings.
 *
 * Usage:  npm run sync-etf
 *         npm run sync-etf -- path/to/file.csv   (parse a local copy instead)
 *
 * One snapshot is kept per calendar quarter: a refresh replaces the current
 * quarter's rows and leaves earlier quarters alone. Any problem with the
 * download leaves the committed file untouched.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv, toNumber } from "./csv.mjs";

const FUND = "AdvisorShares Focused Equity ETF";
const URL =
  "https://advisorshares.com/wp-content/uploads/csv/holdings/AdvisorShares_CWS_Holdings_File.csv";
const OUT = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "src",
  "data",
  "etf-holdings.json",
);

/** The issuer's file prints names in capitals; new tickers fall back to that. */
const NAMES = {
  ABT: "Abbott Laboratories", ALSN: "Allison Transmission", APH: "Amphenol",
  BR: "Broadridge Financial", CASY: "Casey's General Stores", COR: "Cencora",
  FIX: "Comfort Systems USA", FDS: "FactSet Research", HEI: "HEICO",
  HSIC: "Henry Schein", IESC: "IES Holdings", ICE: "Intercontinental Exchange",
  KNSL: "Kinsale Capital", MCK: "McKesson", MCO: "Moody's",
  MLI: "Mueller Industries", PDEX: "Pro-Dex", RMD: "ResMed",
  SAIC: "Science Applications International", SFM: "Sprouts Farmers Market",
  SYK: "Stryker", TMO: "Thermo Fisher Scientific", UFPT: "UFP Technologies",
  USLM: "United States Lime & Minerals", V: "Visa",
};

const quarterOf = (iso) =>
  `${iso.slice(0, 4)}-${Math.ceil(Number(iso.slice(5, 7)) / 3)}`;

try {
  let csv;
  if (process.argv[2]) {
    csv = readFileSync(process.argv[2], "utf8");
  } else {
    const res = await fetch(URL, { redirect: "follow" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    csv = await res.text();
  }

  const rows = parseCsv(csv.replace(/^\uFEFF/, ""));
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name) => {
    const i = header.findIndex((h) => h.startsWith(name));
    if (i === -1) throw new Error(`no "${name}" column`);
    return i;
  };
  const c = {
    date: col("date"), ticker: col("stock ticker"), name: col("security description"),
    shares: col("shares/par"), value: col("traded market value"),
    weight: col("portfolio weight"), group: col("asset group"),
  };

  // Only the first row carries the date.
  const m = rows
    .slice(1)
    .map((r) => (r[c.date] ?? "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))
    .find(Boolean);
  if (!m) throw new Error("no holdings date");
  const snapshot = `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;

  // Asset group S = stocks; the money-market fund and cash lines are left out.
  const stocks = rows
    .slice(1)
    .filter((r) => (r[c.group] ?? "").trim() === "S" && (r[c.ticker] ?? "").trim())
    .map((r) => ({
      ticker: r[c.ticker].trim(),
      name: (r[c.name] ?? "").trim(),
      shares: toNumber(r[c.shares]),
      value: toNumber(r[c.value]),
      weight: toNumber(r[c.weight]),
    }));
  const total = stocks.reduce((s, r) => s + (r.weight ?? 0), 0);
  if (stocks.length < 20 || total < 85 || total > 105)
    throw new Error(`looks incomplete: ${stocks.length} stocks, ${total.toFixed(1)}% of the fund`);
  if (stocks.some((r) => !r.shares || !r.value || !r.weight))
    throw new Error("a stock is missing its shares, value or weight");

  const committed = JSON.parse(readFileSync(OUT, "utf8"));
  const newest = committed
    .filter((r) => r.fund === FUND)
    .reduce((max, r) => (r.snapshot > max ? r.snapshot : max), "");
  if (snapshot < newest) throw new Error(`older than the committed ${newest}`);

  const kept = committed.filter(
    (r) => r.fund !== FUND || quarterOf(r.snapshot) !== quarterOf(snapshot),
  );
  const before = kept.filter((r) => r.fund === FUND).map((r) => r.snapshot).sort().at(-1);
  const held = new Set(
    kept.filter((r) => r.fund === FUND && r.snapshot === before).map((r) => r.ticker),
  );

  const [, mm, dd] = snapshot.split("-").map(Number);
  const fresh = stocks.map((r) => {
    const isNew = !!before && !held.has(r.ticker);
    return {
      ticker: r.ticker,
      company: NAMES[r.ticker] ?? r.name,
      valueMM: Number((r.value / 1e6).toFixed(4)),
      weightPct: r.weight,
      shares: r.shares,
      // Share counts of names it keeps move with money entering and leaving
      // the ETF and with the yearly reset, so they are not called buys or sells.
      sharesChange: isNew ? r.shares : null,
      sharesChangePct: isNew ? 100 : null,
      pctOutstanding: null,
      holdingsDate: `${mm}/${dd}/${snapshot.slice(2, 4)}`,
      filingType: "ETF holdings",
      fund: FUND,
      snapshot,
    };
  });

  writeFileSync(OUT, JSON.stringify([...kept, ...fresh], null, 2) + "\n");
  console.log(
    `Wrote ${fresh.length} ${FUND} holdings as of ${snapshot} (${fresh.filter((r) => r.sharesChange).length} new since ${before ?? "—"})`,
  );
} catch (e) {
  console.error(`::warning::ETF holdings not refreshed (${e.message}) — keeping the committed etf-holdings.json`);
}
