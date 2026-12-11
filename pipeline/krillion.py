#!/usr/bin/env python3
"""Build the offline Krillion answer bank from openfootball's CC0 datasets.

Read-only with respect to js/data.js: this script never writes to it. The generated
js/krillion-data.js is a separate, dated historical snapshot used only by the new
Krillion mode. Current-club facts still come from the Wikidata-backed block in
js/data.js -- do not change that block here.

Question pattern (Krillion/Footbillion style): every prompt is a WIDE "name a ..."
set with a large pool of valid answers. Famous answers are the cheap ones; deep
cuts score high. Narrow one-year filters are deliberately NOT used.

Run:  python pipeline/krillion.py
      python pipeline/krillion.py --offline   # reuse pipeline/data/openfootball
"""
import argparse
import datetime as dt
import hashlib
import json
import re
import unicodedata
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "pipeline" / "data" / "openfootball"
OUT = ROOT / "js" / "krillion-data.js"
MANIFEST = CACHE / "manifest.json"
UA = {"User-Agent": "YouKnowBall-data-build/1.0 (offline educational quiz)"}

# (continent, folder, file code, label, adjective)
COUNTRIES = [
    ("europe", "england", "eng", "England", "English"),
    ("europe", "scotland", "sco", "Scotland", "Scottish"),
    ("europe", "spain", "es", "Spain", "Spanish"),
    ("europe", "italy", "it", "Italy", "Italian"),
    ("europe", "germany", "de", "Germany", "German"),
    ("europe", "france", "fr", "France", "French"),
    ("europe", "netherlands", "nl", "Netherlands", "Dutch"),
    ("europe", "portugal", "pt", "Portugal", "Portuguese"),
    ("europe", "belgium", "be", "Belgium", "Belgian"),
    ("south-america", "brazil", "br", "Brazil", "Brazilian"),
    ("south-america", "argentina", "ar", "Argentina", "Argentine"),
    ("north-america", "mexico", "mx", "Mexico", "Mexican"),
    ("europe", "austria", "at", "Austria", "Austrian"),
    ("europe", "denmark", "dk", "Denmark", "Danish"),
    ("europe", "norway", "no", "Norway", "Norwegian"),
    ("europe", "sweden", "se", "Sweden", "Swedish"),
    ("europe", "switzerland", "ch", "Switzerland", "Swiss"),
    ("europe", "poland", "pl", "Poland", "Polish"),
    ("europe", "ukraine", "ua", "Ukraine", "Ukrainian"),
    ("europe", "croatia", "hr", "Croatia", "Croatian"),
    ("europe", "serbia", "rs", "Serbia", "Serbian"),
    ("europe", "czech-republic", "cz", "Czechia", "Czech"),
    ("europe", "greece", "gr", "Greece", "Greek"),
    ("europe", "turkey", "tr", "Turkey", "Turkish"),
    ("europe", "ireland", "ie", "Ireland", "Irish"),
    ("europe", "finland", "fi", "Finland", "Finnish"),
    ("south-america", "uruguay", "uy", "Uruguay", "Uruguayan"),
    ("south-america", "chile", "cl", "Chile", "Chilean"),
    ("south-america", "colombia", "co", "Colombia", "Colombian"),
    ("south-america", "peru", "pe", "Peru", "Peruvian"),
    ("south-america", "paraguay", "py", "Paraguay", "Paraguayan"),
    ("africa", "nigeria", "ng", "Nigeria", "Nigerian"),
    ("africa", "ghana", "gh", "Ghana", "Ghanaian"),
    ("africa", "egypt", "eg", "Egypt", "Egyptian"),
    ("africa", "morocco", "ma", "Morocco", "Moroccan"),
    ("africa", "senegal", "sn", "Senegal", "Senegalese"),
    ("africa", "cameroon", "cm", "Cameroon", "Cameroonian"),
    ("asia", "japan", "jp", "Japan", "Japanese"),
    ("asia", "south-korea", "kr", "South Korea", "South Korean"),
    ("pacific", "australia", "au", "Australia", "Australian"),
]
TIERS = [10, 15, 30, 60, 85, 100]
BANDS = [0, 25, 45, 65, 80, 92, 101]
MAX_ANSWERS = 100
MIN_ANSWERS = 12
MIN_POOL = 24                 # a Krillion prompt needs a genuinely wide answer pool
POS = {"G": "goalkeeper", "D": "defender", "M": "midfielder", "F": "forward"}
ERAS = [(None, 1900, "founded before 1900"), (1900, 1950, "founded between 1900 and 1949"),
        (1950, 2000, "founded between 1950 and 1999"), (2000, None, "founded after 1999")]


def norm(s):
    """Same normalisation the browser uses for Krillion answers (knorm)."""
    s = unicodedata.normalize("NFD", str(s or ""))
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"[^a-z0-9 ]", " ", s.lower())
    return re.sub(r"\s+", " ", s).strip()


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", norm(s)).strip("-") or "x"


def fetch(offline=False):
    CACHE.mkdir(parents=True, exist_ok=True)
    manifest = {"snapshot": dt.date.today().isoformat(), "files": {}}
    if offline and MANIFEST.exists():
        return json.loads(MANIFEST.read_text(encoding="utf-8"))
    for repo in ("clubs", "players"):
        for continent, folder, code, label, adj in COUNTRIES:
            path = f"{continent}/{folder}/{code}.{repo}.txt"
            dest = CACHE / f"{repo}__{continent}__{folder}__{code}.txt"
            if not dest.exists():
                url = f"https://raw.githubusercontent.com/openfootball/{repo}/master/{path}"
                try:
                    r = requests.get(url, headers=UA, timeout=30)
                    if r.status_code != 200:
                        print(f"  skip {path}: HTTP {r.status_code}")
                        continue
                    dest.write_bytes(r.content)
                except Exception as e:
                    print(f"  skip {path}: {e}")
                    continue
            manifest["files"][dest.name] = {
                "path": path,
                "sha256": hashlib.sha256(dest.read_bytes()).hexdigest(),
            }
    MANIFEST.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return manifest


def famous_sets():
    """Popularity hints already curated in the game (read-only)."""
    app = (ROOT / "js" / "app.js").read_text(encoding="utf-8")
    out = set()
    for key in ("HARD", "EASY"):
        m = re.search(r'const ' + key + r'=new Set\("([^"]+)"', app)
        if m:
            out.update(norm(x) for x in m.group(1).split(","))
    return out


def deck():
    """The current 306-player deck: names, aliases and club history (read-only)."""
    raw = (ROOT / "js" / "data.js").read_text(encoding="utf-8")
    out = []
    for line in raw.splitlines():
        if not line or "|" not in line or line.lstrip().startswith("//"):
            continue
        p = line.split("|")
        if len(p) < 5:
            continue
        clubs = [c.strip() for c in p[4].split(",") if c.strip()]
        aliases = {norm(p[0])}
        if len(p) > 6 and p[6].strip():
            aliases.update(norm(a) for a in p[6].split(",") if a.strip())
        words = p[0].split(" ")
        if len(words) > 1:
            aliases.add(norm(words[-1]))
        out.append({"n": p[0], "al": aliases, "cl": clubs, "yr": p[3], "r": p[7].strip() if len(p) > 7 else ""})
    return out


def parse_clubs():
    out = []
    for continent, folder, code, label, adj in COUNTRIES:
        f = CACHE / f"clubs__{continent}__{folder}__{code}.txt"
        if not f.exists():
            continue
        current = None
        for line in f.read_text(encoding="utf-8", errors="replace").splitlines():
            line = line.rstrip()
            if not line.strip() or line.lstrip().startswith(("#", "=")) or set(line.strip()) <= {"="}:
                continue
            if line.lstrip().startswith("|"):
                if current:
                    for a in line.split("|"):
                        a = a.split("#")[0].strip()
                        if a:
                            current["al"].add(norm(a))
                continue
            parts = [p.strip() for p in line.split("##")[0].split(",") if p.strip()]
            if not parts:
                continue
            year = next((int(p) for p in parts[1:] if re.fullmatch(r"(18|19|20)\d{2}", p)), None)
            stadium = next((p[1:].strip() for p in parts[1:] if p.startswith("@")), None)
            current = {"n": parts[0], "al": {norm(parts[0])}, "y": year,
                       "st": stadium, "c": label, "code": code, "p": 0.0}
            out.append(current)
    return out


def parse_players():
    out = []
    for continent, folder, code, label, adj in COUNTRIES:
        f = CACHE / f"players__{continent}__{folder}__{code}.txt"
        if not f.exists():
            continue
        for line in f.read_text(encoding="utf-8", errors="replace").splitlines():
            m = re.match(r"^(.+?),\s*([GKMD]+)\s*,.*?\bb\.\s*\d{1,2}\s+\w+\s+((?:18|19|20)\d{2})", line.strip())
            if not m:
                continue
            name, pos, yr = m.group(1).strip(), m.group(2)[0], int(m.group(3))
            if not name or len(name) > 40:
                continue
            out.append({"n": name, "pos": POS.get(pos, "player"), "y": yr,
                        "c": label, "adj": adj, "code": code})
    return out


def pop_player(x, deck_names, famous):
    n = norm(x["n"])
    p = 5.0 if n in famous else 0.0
    if n in deck_names:
        p += 3.0
    if x["c"] in ("England", "Spain", "Italy", "Germany", "France", "Brazil", "Argentina"):
        p += 1.0
    if 1980 <= x["y"] <= 2005:
        p += 0.5
    return p


def article(adj):
    return "an" if adj.lower().startswith(("e", "i", "a")) else "a"


def pack(items, qid, q, min_pool=MIN_POOL):
    items = sorted(items, key=lambda x: (-x["p"], norm(x["n"])))
    n = len(items)
    if n < min_pool:
        return None
    # Stratify by popularity percentile: each tier band contributes answers from its
    # own part of the ranking. A plain even sample flattens the curve to one famous
    # name plus 39 obscure ones; here 10 pts really are the famous names and 100 pts
    # the deep cuts.
    pairs = []
    if n <= MAX_ANSWERS:
        pairs = [(it, TIERS[min(5, int(i / n * 6))]) for i, it in enumerate(items)]
    else:
        for k in range(6):
            lo = int(BANDS[k] / 100 * n)
            hi = max(lo + 1, int(BANDS[k + 1] / 100 * n))
            band = items[lo:min(hi, n)]
            if not band:
                continue
            want = min(max(2, round(MAX_ANSWERS * (BANDS[k + 1] - BANDS[k]) / 101)),
                       len(band), MAX_ANSWERS - len(pairs))
            if want <= 0:
                continue
            step = len(band) / want
            pairs += [(band[min(len(band) - 1, int(i * step))], TIERS[k]) for i in range(want)]
        if len(pairs) < MAX_ANSWERS:
            taken = {id(it) for it, _ in pairs}
            for it in items:
                if len(pairs) >= MAX_ANSWERS:
                    break
                if id(it) not in taken:
                    pct = (items.index(it) + 1) / n * 100
                    pairs.append((it, TIERS[min(5, next((k for k in range(6) if pct <= BANDS[k + 1]), 5))]))
    chosen, used = [], set()
    for it, pts in pairs:
        key = norm(it["n"])
        alts = [norm(a) for a in (it.get("al") or [key]) if norm(a) and norm(a) != key]
        alts = [a for a in alts if a not in used]
        if key in used:
            continue
        chosen.append((it, pts, alts))
        used.add(key)
        used.update(alts)
    if len(chosen) < MIN_ANSWERS:
        return None
    return {"id": qid, "q": q,
            "a": [[it["n"], pts, "|".join(alts)] for it, pts, alts in chosen]}


BIG = {"Manchester United","Man United","Real Madrid","Barcelona","Bayern","Bayern Munich",
       "Liverpool","Arsenal","Chelsea","Juventus","Inter","AC Milan","Milan","PSG",
       "Paris Saint-Germain","Tottenham","Atletico","Atlético Madrid","Man City","Manchester City"}


def player_clubs(row):
    """The signature TopBinz prompt: name one of a player's clubs. The answer set is
    deliberately small (4–10 clubs) -- rarity there is about which club you pick."""
    clubs = [c.strip() for c in row["cl"] if c.strip()]
    if len(clubs) < 4:
        return None
    seen, uniq = set(), []
    for c in clubs:
        k = norm(c)
        if k not in seen:
            seen.add(k)
            uniq.append(c)
    if len(uniq) < 4:
        return None
    uniq.sort(key=lambda c: (0 if norm(c) in BIG else 1, norm(c)))
    ladder = [10, 30, 60, 85, 100]
    answers = [[c, ladder[min(4, round(i / (len(uniq) - 1) * 4))], norm(c)] for i, c in enumerate(uniq)]
    return answers


def build(manifest):
    deck_rows = deck()
    famous = famous_sets()
    deck_names = set().union(*(r["al"] for r in deck_rows)) if deck_rows else set()
    clubs, players = parse_clubs(), parse_players()

    HINTS = {
        "p": "Name a player who has played for {x}",
        "n": "Name {art} {adj} footballer",
        "pos": "Name {art} {adj} {x}",
        "dec": "Name {art} {adj} footballer born in the {x}s",
        "club": "Name a football club from {x}",
        "era": "Name a club {x}",
        "fc": "Name a club {x} has played for",
    }
    prompts = []

    # 1. Canonical Krillion prompt: a broad club-history player set.
    byclub = {}
    for row in deck_rows:
        for c in row["cl"]:
            byclub.setdefault(norm(c), []).append({
                "n": row["n"], "al": row["al"],
                "p": (5.0 if norm(row["n"]) in famous else 0.0) + (3.0 if row["r"] == "1" else 2.0),
            })
    for key, group in sorted(byclub.items()):
        if len(group) < 14:
            continue
        label = next((c for c in {c for r in deck_rows for c in r["cl"]} if norm(c) == key), key)
        p = pack(group, "pc-" + slug(key), HINTS["p"].format(x=label), min_pool=14)
        if p:
            prompts.append(p)

    # 1b. Signature prompt: "Name a club <player> has played for" -- a short, ranked
    # answer set where the famous club is the tap-in and the obscure loan is the gem.
    for row in sorted(deck_rows, key=lambda r: r["n"]):
        answers = player_clubs(row)
        if answers:
            prompts.append({"id": "fc-" + slug(row["n"]), "q": HINTS["fc"].format(x=row["n"]), "a": answers})

    # 2. Wide nationality / position / decade player sets from openfootball.
    for continent, folder, code, label, adj in COUNTRIES:
        group = [dict(x, p=pop_player(x, deck_names, famous)) for x in players if x["code"] == code]
        p = pack(group, "pn-" + code, HINTS["n"].format(adj=adj, art=article(adj)))
        if p:
            prompts.append(p)
        for pos in ("goalkeeper", "defender", "midfielder", "forward"):
            sub = [x for x in group if x["pos"] == pos]
            p = pack(sub, "pp-" + code + "-" + pos[:3], HINTS["pos"].format(adj=adj, art=article(adj), x=pos))
            if p:
                prompts.append(p)
        for decade in (1970, 1980, 1990, 2000):
            sub = [x for x in group if decade <= x["y"] < decade + 10]
            p = pack(sub, "pd-" + code + str(decade), HINTS["dec"].format(adj=adj, art=article(adj), x=decade))
            if p:
                prompts.append(p)

    # 3. Wide club sets: country and broad founding eras.
    for continent, folder, code, label, adj in COUNTRIES:
        group = [dict(c, p=(3.0 if c["st"] else 0.0) + min(len(c["al"]), 5) / 5.0)
                 for c in clubs if c["code"] == code]
        p = pack(group, "cc-" + code, HINTS["club"].format(x=label))
        if p:
            prompts.append(p)
    for lo, hi, text in ERAS:
        group = [dict(c, p=(3.0 if c["st"] else 0.0) + min(len(c["al"]), 5) / 5.0)
                 for c in clubs if c["y"] and (lo is None or c["y"] >= lo) and (hi is None or c["y"] < hi)]
        p = pack(group, "ce-" + slug(text), HINTS["era"].format(x=text))
        if p:
            prompts.append(p)

    return {
        "v": 2,
        "source": "openfootball/players + openfootball/clubs (CC0 public domain); club-history hints from js/data.js",
        "snapshot": manifest["snapshot"],
        "tiers": TIERS,
        "pattern": "Wide 'Name a ...' prompts: many valid answers, famous ones cheap, deep cuts worth 100.",
        "note": "Historical answer bank from a dated snapshot. Tiers are fixed editorial scores, not live player statistics. Current-club facts live in js/data.js and are untouched by this file.",
        "prompts": prompts,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--offline", action="store_true")
    args = ap.parse_args()
    manifest = fetch(args.offline)
    data = build(manifest)
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    header = (
        "/* Krillion answer bank — GENERATED FILE, do not hand-edit.\n"
        "   Source: openfootball/players + openfootball/clubs (CC0 1.0, public domain),\n"
        "   with read-only club-history hints from js/data.js.\n"
        "   Snapshot: " + data["snapshot"] + ". Rebuild: python pipeline/krillion.py\n"
        "   Wide 'Name a ...' prompts only. Tiers are fixed editorial scores, not live\n"
        "   player statistics. This file never touches CURRENT/DATA_UPDATED in js/data.js. */\n"
        "window.KDATA="
    )
    OUT.write_text(header + payload + ";\n", encoding="utf-8")
    counts = {}
    for p in data["prompts"]:
        k = p["id"].split("-")[0]
        counts[k] = counts.get(k, 0) + 1
    print("wrote", OUT.relative_to(ROOT), ":", len(data["prompts"]), "prompts,", len(payload), "bytes of JSON", counts)


if __name__ == "__main__":
    main()
