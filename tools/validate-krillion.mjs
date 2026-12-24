/* CI validator for the generated Krillion answer bank.
   Run: node tools/validate-krillion.mjs */
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const file = path.join(root, "js", "krillion-data.js");
const raw = fs.readFileSync(file, "utf8");
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(raw, sandbox, { filename: "js/krillion-data.js" });
const D = sandbox.window.KDATA;
let bad = 0;
const ok = (cond, msg, extra = "") => {
  console.log((cond ? "PASS" : "FAIL") + "  " + msg + (extra ? "  — " + extra : ""));
  if (!cond) bad++;
};
const norm = s => {
  const t = String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return t.replace(/[^a-z0-9]/g, " ").replace(/\s+/g, " ").trim();
};

ok(D && D.v === 2, "KDATA version is 2");
ok(/openfootball/.test(D.source) && /CC0/.test(D.source), "source is credited with its CC0 licence", D.source);
ok(/^\d{4}-\d{2}-\d{2}$/.test(D.snapshot), "snapshot date is ISO", D.snapshot);
ok(JSON.stringify(D.tiers) === JSON.stringify([10, 15, 30, 60, 85, 100]), "six editorial tiers");
ok(D.prompts.length >= 80, "prompt bank is substantial", D.prompts.length + " prompts");
ok(D.pattern && /Wide/.test(D.pattern), "question pattern is documented in the bank");
// Guard the actual fix: no narrow one-year prompts, and player-by-club prompts exist.
const narrow = D.prompts.filter(p => /\bborn in (?:18|19|20)\d{2}\b/.test(p.q) || /\bfounded in (?:18|19|20)\d{2}\b/.test(p.q));
const clubPrompts = D.prompts.filter(p => p.id.startsWith("pc-") && /^Name a player who has played for /.test(p.q));
const wide = D.prompts.filter(p => p.a.length >= 20).length;
ok(narrow.length === 0, "no narrow single-year trivia prompts", narrow.length + " found");
const clubOfPlayer = D.prompts.filter(p => p.id.startsWith("fc-") && /^Name a club .+ has played for$/.test(p.q));
ok(clubOfPlayer.length >= 40, "signature player-to-clubs prompts exist", clubOfPlayer.length + " prompts");
ok(clubPrompts.length >= 10, "player-by-club Krillion prompts exist", clubPrompts.length + " prompts");
ok(wide + D.prompts.filter(p => p.id.startsWith("fc-")).length >= D.prompts.length * 0.7, "most prompts have a wide answer pool", wide + "/" + D.prompts.length);
ok(raw.length < 1200000, "generated file stays within the size budget", raw.length + " bytes");

const ids = new Set();
let dupIds = 0, badShape = 0, dupNames = 0, aliasClash = 0, tierGap = 0, noHundred = 0, factLeak = 0;
let answerCount = 0;
for (const p of D.prompts) {
  if (ids.has(p.id)) dupIds++;
  ids.add(p.id);
  if (typeof p.q !== "string" || !p.q.trim() || !Array.isArray(p.a)) { badShape++; continue; }
  const small = p.id.startsWith("fc-");
  if (p.a.length < (small ? 3 : 12) || p.a.length > 120) badShape++;
  const seen = new Map();
  const tiers = new Set();
  for (const a of p.a) {
    answerCount++;
    if (!Array.isArray(a) || a.length !== 3 || !String(a[0]).trim() || !D.tiers.includes(a[1])) { badShape++; continue; }
    tiers.add(a[1]);
    const keys = [norm(a[0]), ...String(a[2] || "").split("|").map(norm).filter(Boolean)];
    for (const k of keys) {
      if (seen.has(k) && seen.get(k) !== a[0]) aliasClash++;
      seen.set(k, a[0]);
    }
    if (/(retired|current club|transfer)/i.test(a[0])) factLeak++;
  }
  const primaries = new Set(p.a.map(a => norm(a[0])));
  if (primaries.size !== p.a.length) dupNames++;
  if (tiers.size < 3) tierGap++;
  if (!tiers.has(100)) noHundred++;
}
ok(dupIds === 0, "prompt ids are unique", dupIds + " duplicates");
ok(badShape === 0, "every prompt has a well-formed answer set", badShape + " bad");
ok(dupNames === 0, "no answer/alias duplicates inside a prompt", dupNames + " prompts");
ok(aliasClash === 0, "no alias collides with a different answer", aliasClash + " collisions");
ok(tierGap === 0, "each prompt spans at least three tiers", tierGap + " thin prompts");
ok(noHundred === 0, "each prompt has a 100-point answer", noHundred + " missing");
ok(factLeak === 0, "answer bank makes no current-club claims", factLeak + " suspicious");
ok(answerCount >= 1500, "answer bank has enough answers to play", answerCount + " answers");
// Guessed names and the curated supplement must actually survive the build.
const allNames = new Set(), playerNames = new Set();
for (const p of D.prompts) {
  if (p.id.startsWith("fc-")) {
    const m = /^Name a club (.+) has played for$/.exec(p.q);
    if (m) { allNames.add(m[1]); playerNames.add(m[1]); }
  } else if (p.id.startsWith("pc-")) {
    for (const a of p.a) { allNames.add(a[0]); playerNames.add(a[0]); }
  } else {
    for (const a of p.a) allNames.add(a[0]);
  }
}
const badScript = [...allNames].filter(n => /[\u0370-\u03ff\u0400-\u04ff]/.test(n));
ok(badScript.length === 0, "no Greek/Cyrillic homoglyphs in generated names", badScript.join(", "));
const feat = JSON.parse(fs.readFileSync(path.join(root, "pipeline", "featured-players.json"), "utf8"));
const seenPlayers = new Set([...playerNames].map(norm));
const deadFeat = Object.entries(feat).filter(([, o]) => !seenPlayers.has(norm(o.n)) && !seenPlayers.has(norm(o.data || ""))).map(([, o]) => o.n);
ok(deadFeat.length === 0, "every featured player appears in the generated bank", deadFeat.join(", "));
const payload = raw.slice(raw.indexOf("window.KDATA=") + 13);
ok(!/\bCURRENT\b|DATA_UPDATED/.test(payload), "generated data never touches the current-data block");

const JUNK_TOKENS = new Set([
  "f c", "s k", "j k", "f r", "k v", "f k", "a f c", "c f", "s c", "a c", "u d", "s v", "f f", "i f", "c p",
  "fc", "sk", "jk", "fr", "kv", "fk", "afc", "cf", "sc", "ac", "ud", "sv", "ff", "if", "cp",
  "04", "05", "29"
]);
let emptyClubAlias = 0, junkAlias = 0, langSuffixAlias = 0;
const junkSamples = [], langSamples = [];
for (const p of D.prompts) {
  if (!p.id.startsWith("fc-")) continue;
  for (const a of p.a) {
    const rawAl = String(a[2] || "").trim();
    const parts = rawAl ? rawAl.split("|").map(s => s.trim()).filter(Boolean) : [];
    if (!parts.length) emptyClubAlias++;
    for (const al of parts) {
      const n = norm(al);
      if (n === "ol" || n === "om") continue;
      if (n === "afc" && a[0] === "Arsenal F.C.") continue;
      if (JUNK_TOKENS.has(n) || /^\d{4}$/.test(n)) {
        junkAlias++;
        if (junkSamples.length < 5) junkSamples.push(`${a[0]}:"${al}"`);
      }
      if (/\s+(de|en|fr|es|it|pt|nl)$/i.test(n) && !/(^|\s)city\s+de$/.test(n)) {
        langSuffixAlias++;
        if (langSamples.length < 5) langSamples.push(`${a[0]}:"${al}"`);
      }
    }
  }
}
ok(emptyClubAlias === 0, "no empty club aliases in fc- prompts", emptyClubAlias + " empty");
ok(junkAlias === 0, "no junk/year fragment club aliases", junkAlias ? junkAlias + " found (" + junkSamples.join(", ") + ")" : "0 found");
ok(langSuffixAlias === 0, "no trailing language-suffix club aliases", langSuffixAlias ? langSuffixAlias + " found (" + langSamples.join(", ") + ")" : "0 found");

console.log(bad ? `\n${bad} Krillion data checks failed` : `\nAll Krillion data checks passed — ${D.prompts.length} prompts, ${answerCount} answers`);
process.exit(bad ? 1 : 0);
