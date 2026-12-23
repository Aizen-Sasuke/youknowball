#!/usr/bin/env python3
"""Build the offline Krillion answer bank from Wikidata (CC0) + openfootball (CC0).

This replaces the old broad-nationality/position/decade generator. The new bank is
built around the two prompts that actually make a rare-answer game work:

  fc-  "Name a club <player> has played for"   (short, ranked set)
  pc-  "Name a player who has played for <club>" (wide, ranked set)

Prominence comes from Wikidata sitelinks, adjusted per club by how much of a
player's senior career was actually spent there. A short stop at a club ranks
below a long spell even if the player is world-famous elsewhere.
Current-club facts still live in js/data.js; this file never writes to it.

Run:  py -3 pipeline/krillion.py            # fetch and rebuild
      py -3 pipeline/krillion.py --offline  # rebuild from cached snapshots
"""
import argparse
import datetime as dt
import json
import hashlib
import re
import time
import unicodedata
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "pipeline" / "data" / "openfootball"
WDCACHE = ROOT / "pipeline" / "data" / "wikidata"
OUT = ROOT / "js" / "krillion-data.js"
URL = "https://query.wikidata.org/sparql"
HEADERS = {"User-Agent": "YouKnowBall-data/2.0 (offline educational quiz)",
           "Accept": "application/sparql-results+json"}
TIERS = [10, 15, 30, 60, 85, 100]
BANDS = [0, 18, 28, 50, 72, 90, 101]
MAX_ANSWERS = 100
MIN_PC_POOL = 14
MIN_SUBJECT_SL = 70   # prompt subjects must be broadly recognisable players
MIN_CLUB_SL = 50      # answer clubs must be broadly recognisable too
MIN_PC_CLUB_SL = 80   # clubs that headline their own prompt must be widely known
AFFINITY_FLOOR = 0.2  # global prominence never fully disappears, only fades


FEATURED = {
    # Popular modern players whose Wikidata sitelink count is below the top-1200 cutoff.
    "Q64736321": {"q": "Q64736321", "n": "Rayan Cherki", "nat": "France", "pos": "midfielder", "yr": 2003, "sl": 95,
                  "cl": ["Manchester City F.C.", "Olympique Lyonnais"],
                  "stints": [["Olympique Lyonnais", 2019, 2025], ["Manchester City F.C.", 2025, None]]},
    "Q110644260": {"q": "Q110644260", "n": "Endrick", "nat": "Brazil", "pos": "forward", "yr": 2006, "sl": 95,
                   "cl": ["Real Madrid Club de Fútbol", "Sociedade Esportiva Palmeiras"],
                   "stints": [["Sociedade Esportiva Palmeiras", 2022, 2024], ["Real Madrid Club de Fútbol", 2024, None]]},
}
# Curated supplement fetched from Wikidata: footballers in js/data.js whose sitelink
# count is too low for the main query. Each entry carries their dated club stints.
FEATURED_FILE = ROOT / "pipeline" / "featured-players.json"
# Known damaged Wikidata labels (homoglyphs / stray words) in the cached snapshot.
NAME_FIX = {
    "Q22082505": "Marc Cucurella",
    "Q108159340": "Arda Güler",
}


def add_featured(players, memberships, stints):
    """Merge curated additions (inline + featured-players.json) into the fetched cache."""
    known = {p["q"] for p in players}
    for qid, obj in FEATURED.items():
        if qid not in known:
            players.append({k: obj[k] for k in ("q", "n", "nat", "pos", "yr", "sl")})
            known.add(qid)
        memberships[qid] = list(obj["cl"])
        stints[qid] = [list(x) for x in obj["stints"]]
    if FEATURED_FILE.exists():
        extra = json.loads(FEATURED_FILE.read_text(encoding="utf-8"))
        for qid, obj in extra.items():
            if qid not in known:
                players.append({"q": qid, **{k: obj[k] for k in ("n", "nat", "pos", "yr", "sl")},
                                "data": obj.get("data", "")})
                known.add(qid)
            if not stints.get(qid):
                stints[qid] = [list(x) for x in obj.get("stints", [])]
                memberships[qid] = list(dict.fromkeys(x[0] for x in stints[qid]))
    return players, memberships, stints


def norm(s):
    s = unicodedata.normalize("NFD", str(s or ""))
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"[^a-z0-9 ]", " ", s.lower())
    return re.sub(r"\s+", " ", s).strip()


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", norm(s)).strip("-") or "x"


def sparql(query, attempts=6):
    for i in range(attempts):
        try:
            r = requests.get(URL, params={"query": query, "format": "json"},
                             headers=HEADERS, timeout=180)
            if r.status_code == 200:
                return r.json()["results"]["bindings"]
            if r.status_code in (429, 500, 502, 503, 504):
                print(f"  Wikidata busy ({r.status_code}), retry {i+1}/{attempts}")
                time.sleep(8 * (i + 1))
                continue
            r.raise_for_status()
        except Exception as e:
            print("  Wikidata error:", e)
            time.sleep(8 * (i + 1))
    raise SystemExit("Wikidata unavailable; try again later or use --offline")


def qid(uri):
    return uri.rsplit("/", 1)[-1]


def value(row, key):
    return row.get(key, {}).get("value", "")


PLAYERS_Q = """
SELECT ?p ?pLabel ?sitelinks ?natLabel ?posLabel ?dob WHERE {
  ?p wdt:P106 wd:Q937857 ; wikibase:sitelinks ?sitelinks .
  FILTER(?sitelinks >= 25)
  OPTIONAL { ?p wdt:P27 ?nat . }
  OPTIONAL { ?p wdt:P413 ?pos . }
  OPTIONAL { ?p wdt:P569 ?dob . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
ORDER BY DESC(?sitelinks) LIMIT 1200
"""
CLUB_Q = """
SELECT DISTINCT ?p ?clubLabel WHERE {
  VALUES ?p { %s }
  ?p p:P54 ?stmt . ?stmt ps:P54 ?club .
  ?club rdfs:label ?clubLabel . FILTER(LANG(?clubLabel) = "en")
}
"""
CLUBS_Q = """
SELECT ?clubLabel ?sitelinks WHERE {
  ?club wdt:P31/wdt:P279* wd:Q476028 ; wikibase:sitelinks ?sitelinks .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
ORDER BY DESC(?sitelinks) LIMIT 800
"""
STINT_Q = """
SELECT ?p ?clubLabel ?start ?end WHERE {
  VALUES ?p { %s }
  ?p p:P54 ?st . ?st ps:P54 ?club .
  OPTIONAL { ?st pq:P580 ?start } OPTIONAL { ?st pq:P582 ?end }
  ?club rdfs:label ?clubLabel . FILTER(LANG(?clubLabel) = "en")
}
"""


def fetch_stints(ids):
    print("  fetching club stint years...")
    stints = {}
    for i in range(0, len(ids), 40):
        batch = ids[i:i + 40]
        q = STINT_Q % " ".join("wd:" + x for x in batch)
        for row in sparql(q):
            k = qid(row["p"]["value"])
            label = value(row, "clubLabel").strip()
            if not label:
                continue
            def yr(key):
                v = value(row, key)[:4]
                return int(v) if v.isdigit() else None
            entry = [label, yr("start"), yr("end")]
            if entry not in stints.setdefault(k, []):
                stints[k].append(entry)
        if (i // 40) % 5 == 0:
            print(f"    {min(i + 40, len(ids))}/{len(ids)}")
    return stints


def fetch(offline=False):
    WDCACHE.mkdir(parents=True, exist_ok=True)
    files = {k: WDCACHE / (k + ".json") for k in ("players", "memberships", "clubs", "stints")}
    if offline:
        if not all(files[k].exists() for k in ("players", "memberships", "clubs")):
            raise SystemExit("No cached Wikidata snapshot; run once without --offline.")
        return tuple(json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
                     for f in files.values())

    print("  fetching footballers from Wikidata...")
    players, seen = [], set()
    for row in sparql(PLAYERS_Q):
        q = qid(row["p"]["value"])
        if q in seen:
            continue
        seen.add(q)
        name = value(row, "pLabel")
        if not name or name.startswith("Q") or len(name) > 48:
            continue
        yr = value(row, "dob")[:4]
        if not yr.isdigit() or int(yr) < 1900:
            continue
        players.append({"q": q, "n": name, "nat": value(row, "natLabel"),
                        "pos": value(row, "posLabel"), "yr": int(yr),
                        "sl": int(value(row, "sitelinks") or 0)})
    print(f"    {len(players)} players")

    print("  fetching club histories in batches...")
    memberships = {}
    ids = [p["q"] for p in players]
    for i in range(0, len(ids), 40):
        batch = ids[i:i + 40]
        q = CLUB_Q % " ".join("wd:" + x for x in batch)
        for row in sparql(q):
            k = qid(row["p"]["value"])
            label = value(row, "clubLabel").strip()
            if label and label not in memberships.setdefault(k, []):
                memberships[k].append(label)
        if (i // 40) % 5 == 0:
            print(f"    {min(i + 40, len(ids))}/{len(ids)}")

    print("  fetching club prominence...")
    clubs, clubseen = {}, set()
    for row in sparql(CLUBS_Q):
        label = value(row, "clubLabel").strip()
        if not label or label in clubseen:
            continue
        clubseen.add(label)
        clubs[label] = int(value(row, "sitelinks") or 0)
    print(f"    {len(clubs)} clubs")

    stints = fetch_stints(ids)

    for name, obj in (("players", players), ("memberships", memberships),
                      ("clubs", clubs), ("stints", stints)):
        files[name].write_text(json.dumps(obj, ensure_ascii=False), encoding="utf-8")
    return players, memberships, clubs, stints


BAD_CLUB = re.compile(
    r"national|\bolympic\b|\bu\d{2}\b|under-?\d|women's soccer|youth|academy|reserve"
    r"|castilla|juvenil|\bjong\b|next gen|mestalla|atl[èe]tic|\bb team\b|\bii\b|\b[bc]\b$",
    re.I)


GENERIC_ALIAS = {"futbol", "football", "club", "fc", "cf", "soccer", "team"}


def clean_clubs(labels):
    out, seen = [], set()
    for label in labels:
        if BAD_CLUB.search(label):
            continue
        k = norm(label)
        if k and k not in seen:
            seen.add(k)
            out.append(label.strip())
    return out


def openfootball_aliases():
    """CC0 openfootball club names: every alias maps to every sibling name."""
    aliases = {}
    if not CACHE.exists():
        return aliases
    for f in CACHE.glob("clubs__*.txt"):
        groups, current, names = [], None, set()
        for line in f.read_text(encoding="utf-8", errors="replace").splitlines():
            line = line.rstrip()
            if not line.strip() or line.lstrip().startswith("#"):
                continue
            if line.lstrip().startswith("|"):
                if current:
                    for a in line.split("|"):
                        a = norm(a.split("#")[0].strip())
                        if a:
                            names.add(a)
                continue
            parts = [p.strip() for p in line.split("##")[0].split(",") if p.strip()]
            if parts:
                if current:
                    groups.append(names)
                current = parts[0]
                names = {norm(current)}
        if current:
            groups.append(names)
        for group in groups:
            for name in group:
                aliases.setdefault(name, set()).update(group)
    return aliases


def deck_aliases():
    aliases = {}
    raw = (ROOT / "js" / "data.js").read_text(encoding="utf-8")
    for line in raw.splitlines():
        if not line or "|" not in line:
            continue
        p = line.split("|")
        if len(p) < 5:
            continue
        a = {norm(p[0])}
        if len(p) > 6 and p[6].strip():
            a.update(norm(x) for x in p[6].split(","))
        w = p[0].split(" ")
        if len(w) > 1:
            a.add(norm(w[-1]))
        aliases[norm(p[0])] = a
    return aliases


def tier_for(i, n):
    if n <= 1:
        return 100
    q = i / (n - 1) * 100
    k = next((k for k in range(6) if q <= BANDS[k + 1]), 5)
    return TIERS[k]


def pack_answers(items, aliases, maxn=MAX_ANSWERS):
    """items: list of (name, prominence). Sorted by prominence, stratified into tiers."""
    items = sorted(items, key=lambda x: (-x[1], norm(x[0])))
    if len(items) > maxn:
        top = items[:3]
        rest = items[3:]
        step = len(rest) / (maxn - 3)
        items = top + [rest[min(len(rest) - 1, int(i * step))] for i in range(maxn - 3)]
    n = len(items)
    chosen, used = [], set()
    for i, (name, _) in enumerate(items):
        key = norm(name)
        if key in used:
            continue
        pts = tier_for(i, n)
        alts = [a for a in (aliases.get(key) or set()) if a and a != key and a not in used]
        chosen.append([name, pts, "|".join(sorted(alts)[:8])])
        used.add(key)
        used.update(alts)
    if len(chosen) < 3 or not any(a[1] == 100 for a in chosen):
        return None
    return chosen


def build(players, memberships, club_prom, stints):
    fam = openfootball_aliases()
    used_ids = set()

    def uid(prefix, name, extra=""):
        base = prefix + slug(name)
        if base in used_ids:
            base += "-" + hashlib.md5((name + extra).encode("utf-8")).hexdigest()[:4]
        used_ids.add(base)
        return base
    for p in players:
        if p["q"] in NAME_FIX:
            p["n"] = NAME_FIX[p["q"]]
    deck = deck_aliases()
    prompts = []
    byclub = {}

    # Dated senior club years: the basis for club affinity (share of a career spent there).
    now = dt.date.today().year
    club_years, totals = {}, {}
    for p in players:
        d = {}
        for name, start, end in stints.get(p["q"], []):
            if not start or BAD_CLUB.search(name):
                continue
            d[name] = d.get(name, 0.0) + max(1.0, (end or now) - start)
        club_years[p["q"]] = d
        totals[p["q"]] = sum(d.values())

    def affinity(qid, club):
        tot = totals.get(qid, 0.0)
        if tot <= 0:
            return 0.6
        return AFFINITY_FLOOR + (1 - AFFINITY_FLOOR) * (club_years[qid].get(club, 0.0) / tot)

    def player_clubs(p):
        # Only dated senior clubs count; undated claims are mostly youth/celebrity noise.
        return clean_clubs(club_years.get(p["q"], {}).keys())

    # fc-: one player, a ranked list of the clubs he played for.
    for p in players:
        clubs = player_clubs(p)
        for c in clubs:
            byclub.setdefault(c, []).append(p)
        clubs = [c for c in clubs if club_prom.get(c, 0) >= MIN_CLUB_SL]
        if p["sl"] < MIN_SUBJECT_SL or len(clubs) < 3:
            continue
        clubs = sorted(clubs, key=lambda c: (-club_prom.get(c, 0) * affinity(p["q"], c), norm(c)))
        if len(clubs) > 12:
            clubs = clubs[:3] + clubs[-9:]
        items = [(c, club_prom.get(c, 0) * affinity(p["q"], c)) for c in clubs]
        aliases = {}
        for c in clubs:
            a = set(x for x in fam.get(norm(c), set()) if x not in GENERIC_ALIAS and len(x) >= 5)
            w = c.split()
            if len(w) > 1 and norm(w[-1]) not in GENERIC_ALIAS:
                a.add(norm(w[-1]))
            aliases[norm(c)] = a
        answers = pack_answers(items, aliases, maxn=12)
        if answers:
            prompts.append({"id": uid("fc-", p["n"], p["q"]),
                            "q": "Name a club " + p["n"] + " has played for",
                            "a": answers})

    # pc-: one club, a wide ranked list of the players who played there.
    for club, group in byclub.items():
        if club_prom.get(club, 0) < MIN_PC_CLUB_SL or len(group) < MIN_PC_POOL:
            continue
        items, aliases = [], {}
        for p in group:
            items.append((p["n"], p["sl"] * affinity(p["q"], club)))
            a = set(deck.get(norm(p["n"]), set()))
            if p.get("data"):
                a |= deck.get(norm(p["data"]), set())
            w = p["n"].split()
            if len(w) > 1:
                a.add(norm(w[-1]))
            aliases[norm(p["n"])] = a
        answers = pack_answers(items, aliases)
        if answers and len(answers) >= 12:
            prompts.append({"id": uid("pc-", club),
                            "q": "Name a player who has played for " + club,
                            "a": answers})

    return {
        "v": 2,
        "source": "Wikidata (CC0) player club histories, stint years and prominence, with a curated featured-player supplement (pipeline/featured-players.json); openfootball (CC0) club aliases; js/data.js aliases read-only",
        "snapshot": dt.date.today().isoformat(),
        "tiers": TIERS,
        "pattern": "Wide 'Name a ...' prompts built around real player-to-club histories: famous answers cheap, deep cuts worth 100.",
        "note": "Historical answer bank from a dated CC0 snapshot. Tiers are fixed editorial scores from club-weighted Wikidata prominence and stint years, not live player statistics. Current-club facts live in js/data.js and are untouched by this file.",
        "prompts": prompts,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--offline", action="store_true")
    args = ap.parse_args()
    print("Krillion bank: Wikidata + openfootball (CC0)")
    players, memberships, clubs, stints = fetch(args.offline)
    players, memberships, stints = add_featured(players, memberships, stints)
    data = build(players, memberships, clubs, stints)
    used = set()
    for p in data["prompts"]:
        if p["id"].startswith("fc-"):
            used.add(norm(p["q"][len("Name a club "):-len(" has played for")]))
        elif p["id"].startswith("pc-"):
            for a in p["a"]:
                used.add(norm(a[0]))
    for qid, obj in FEATURED.items():
        if norm(obj["n"]) not in used:
            print("warning: featured player not in bank:", qid, obj["n"])
    if FEATURED_FILE.exists():
        for qid, obj in json.loads(FEATURED_FILE.read_text(encoding="utf-8")).items():
            if norm(obj["n"]) not in used:
                print("warning: featured player not in bank:", qid, obj["n"])
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    header = (
        "/* Krillion answer bank — GENERATED FILE, do not hand-edit.\n"
        "   Source: Wikidata (CC0) club histories, stint years and prominence + openfootball (CC0) aliases;\n"
        "   curated supplement: pipeline/featured-players.json; club/player aliases from js/data.js are read only.\n"
        "   Snapshot: " + data["snapshot"] + ". Rebuild: py -3 pipeline/krillion.py\n"
        "   Tiers come from club-weighted Wikidata prominence and stint years, not live player statistics.\n"
        "   This file never touches CURRENT/DATA_UPDATED in js/data.js. */\n"
        "window.KDATA="
    )
    OUT.write_text(header + payload + ";\n", encoding="utf-8")
    counts = {}
    for p in data["prompts"]:
        k = p["id"].split("-")[0]
        counts[k] = counts.get(k, 0) + 1
    print("wrote", OUT.relative_to(ROOT), ":", len(data["prompts"]), "prompts,",
          len(payload), "bytes of JSON", counts)


if __name__ == "__main__":
    main()
