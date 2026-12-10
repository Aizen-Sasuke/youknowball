#!/usr/bin/env python3
"""Build the offline Krillion answer bank from openfootball's CC0 datasets.

Read-only with respect to js/data.js: this script never writes to it. The generated
js/krillion-data.js is a separate, dated historical snapshot used only by the new
Krillion mode. Current-club facts still come from the Wikidata-backed block in
js/data.js -- do not change that block here.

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

# A deliberately small, football-rich snapshot: major leagues only, so the bank
# stays reviewable and the shipped file stays small. (country slug, code, label, adjective)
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
]
TIERS = [10, 15, 30, 60, 85, 100]
BANDS = [0, 25, 45, 65, 80, 92, 101]
MAX_ANSWERS = 40
MIN_ANSWERS = 12
POS = {"G": "goalkeeper", "D": "defender", "M": "midfielder", "F": "forward"}


def norm(s):
    """Same normalisation the browser uses for Krillion answers (knorm)."""
    s = unicodedata.normalize("NFD", str(s or ""))
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"[^a-z0-9 ]", " ", s.lower())
    return re.sub(r"\s+", " ", s).strip()


def fetch(offline=False):
    CACHE.mkdir(parents=True, exist_ok=True)
    manifest = {"snapshot": dt.date.today().isoformat(), "files": {}}
    if offline and MANIFEST.exists():
        return json.loads(MANIFEST.read_text(encoding="utf-8"))
    for repo in ("clubs", "players"):
        for continent, slug, code, label, adj in COUNTRIES:
            path = f"{continent}/{slug}/{code}.{repo}.txt"
            dest = CACHE / f"{repo}__{continent}__{slug}__{code}.txt"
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


def deck_names():
    """Names + club tokens already in the current game, used only as a prominence hint."""
    raw = (ROOT / "js" / "data.js").read_text(encoding="utf-8")
    names, clubs = set(), set()
    for line in raw.splitlines():
        if not line or "|" not in line or line.lstrip().startswith("//"):
            continue
        parts = line.split("|")
        if len(parts) >= 5:
            names.add(norm(parts[0]))
            for c in parts[4].split(","):
                if c.strip():
                    clubs.add(norm(c))
    return names, clubs


def parse_clubs(fnames, known_clubs):
    out = []
    for (continent, slug, code, label, adj) in COUNTRIES:
        f = CACHE / f"clubs__{continent}__{slug}__{code}.txt"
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
            head = line.split("##")[0].strip()
            parts = [p.strip() for p in head.split(",") if p.strip()]
            if not parts:
                continue
            name = parts[0]
            year = None
            stadium = None
            for p in parts[1:]:
                if year is None and re.fullmatch(r"(18|19|20)\d{2}", p):
                    year = int(p)
                if stadium is None and p.startswith("@"):
                    stadium = p[1:].strip()
            aliases = {norm(name)}
            current = {"n": name, "a": aliases, "al": aliases, "y": year,
                       "st": stadium, "c": label, "p": 0.0}
            out.append(current)
    for c in out:
        c["p"] = (4.0 if (c["n"].lower() in known_clubs or bool(c["al"] & known_clubs)) else 0.0)
        c["p"] += min(len(c["al"]), 5) / 5.0
        c["p"] += 1.0 if c["st"] else 0.0
        c["p"] += 0.5 if (c["y"] and 1900 <= c["y"] <= 1990) else 0.0
        c["al"] = sorted(x for x in c["al"] if x)
    return out


def parse_players(fnames, known_names):
    out = []
    for (continent, slug, code, label, adj) in COUNTRIES:
        f = CACHE / f"players__{continent}__{slug}__{code}.txt"
        if not f.exists():
            continue
        for line in f.read_text(encoding="utf-8", errors="replace").splitlines():
            m = re.match(r"^(.+?),\s*([GKMD]+)\s*,.*?\bb\.\s*\d{1,2}\s+\w+\s+((?:18|19|20)\d{2})", line.strip())
            if not m:
                continue
            name, pos, yr = m.group(1).strip(), m.group(2)[0], int(m.group(3))
            if not name or len(name) > 40:
                continue
            p = (4.0 if norm(name) in known_names else 0.0)
            p += 1.0 if label in ("England", "Spain", "Italy", "Germany", "France", "Brazil", "Argentina") else 0.0
            p += 0.5 if 1980 <= yr <= 2000 else 0.0
            out.append({"n": name, "y": yr, "pos": POS.get(pos, "player"), "c": label, "adj": adj, "p": p})
    return out


def tier_for(i, total):
    pct = (i + 1) / total * 100
    for k in range(6):
        if pct <= BANDS[k + 1]:
            return TIERS[k]
    return 100


def pack(items, qid, q):
    items = sorted(items, key=lambda x: (-x["p"], norm(x["n"])))
    if len(items) > MAX_ANSWERS:
        # keep the spread across the ranking so every tier survives the cap
        step = len(items) / MAX_ANSWERS
        items = [items[min(len(items) - 1, int(i * step))] for i in range(MAX_ANSWERS)]
    distinct = {}
    for it in items:
        distinct.setdefault(norm(it["n"]), it)
    items = list(distinct.values())
    # One accepted name may only score once per prompt: drop aliases that belong to
    # another answer, and drop answers whose name is already taken as an alias.
    chosen, used = [], set()
    for it in items:
        name_key = norm(it["n"])
        alts = [norm(a) for a in (it.get("al") or [name_key]) if norm(a) and norm(a) != name_key]
        alts = [a for a in alts if a not in used]
        if name_key in used:
            continue
        chosen.append((it, alts))
        used.add(name_key)
        used.update(alts)
    items = [c[0] for c in chosen]
    if len(items) < MIN_ANSWERS:
        return None
    answers = []
    for i, (it, alts) in enumerate(chosen):
        answers.append([it["n"], tier_for(i, len(items)), "|".join(alts)])
    return {"id": qid, "q": q, "a": answers}


def build(manifest):
    known_names, known_clubs = deck_names()
    clubs = parse_clubs(manifest["files"], known_clubs)
    players = parse_players(manifest["files"], known_names)
    prompts = []

    for continent, slug, code, label, adj in COUNTRIES:
        group = [c for c in clubs if c["c"] == label]
        p = pack([dict(c) for c in group], "cc-" + code, f"Name a football club from {label} (any era)")
        if p:
            prompts.append(p)

    byyear = {}
    for c in clubs:
        if c["y"]:
            byyear.setdefault(c["y"], []).append(c)
    for year in sorted(byyear):
        p = pack([dict(c) for c in byyear[year]], "cy-" + str(year), f"Name a club founded in {year}")
        if p:
            prompts.append(p)

    bycy = {}
    for pl in players:
        bycy.setdefault((pl["c"], pl["y"]), []).append(pl)
    for (label, year), group in sorted(bycy.items()):
        adj = next((a for _, _, _, l, a in COUNTRIES if l == label), label)
        p = pack([dict(x) for x in group], "py-" + label.lower().replace(" ", "") + str(year),
                 f"Name a {adj} footballer born in {year}")
        if p:
            prompts.append(p)

    return {
        "v": 1,
        "source": "openfootball/players + openfootball/clubs (CC0 public domain)",
        "snapshot": manifest["snapshot"],
        "tiers": TIERS,
        "note": "Historical answer bank from a dated snapshot. Tiers are editorial scores, not live player statistics. Current-club facts live in js/data.js and are untouched by this file.",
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
        "   Source: openfootball/players + openfootball/clubs (CC0 1.0, public domain).\n"
        "   Snapshot: " + data["snapshot"] + ". Rebuild: python pipeline/krillion.py\n"
        "   Tiers are fixed editorial scores, not live player percentages. This file never\n"
        "   touches the Wikidata-backed CURRENT/DATA_UPDATED block in js/data.js.\n"
        "   Answers are historical: a defunct club or an old ground is valid for its era. */\n"
        "window.KDATA="
    )
    OUT.write_text(header + payload + ";\n", encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)}: {len(data['prompts'])} prompts, {len(payload)} bytes of JSON")


if __name__ == "__main__":
    main()
