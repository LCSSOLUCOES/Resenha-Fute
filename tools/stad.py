# Busca na ESPN onde cada clube mandou seus jogos (estádio mais usado como mandante)
import json, urllib.request, unicodedata, re, collections, concurrent.futures as cf, difflib, sys
B = "https://site.api.espn.com/apis/site/v2/sports/soccer/"
SLUG = {"A": ["bra.1"], "B": ["bra.2"], "C": ["bra.3"], "D": [], "ENG1": ["eng.1"], "ENG2": ["eng.2"], "ESP1": ["esp.1"], "ESP2": ["esp.2"], "GER1": ["ger.1"], "GER2": ["ger.2"],
  "ITA1": ["ita.1"], "ITA2": ["ita.2"], "FRA1": ["fra.1"], "FRA2": ["fra.2"], "POR1": ["por.1"], "ARG1": ["arg.1"], "ARG2": ["arg.2"], "URU1": ["uru.1"], "PAR1": ["par.1"],
  "CHI1": ["chi.1"], "COL1": ["col.1"], "ECU1": ["ecu.1"], "PER1": ["per.1"], "BOL1": ["bol.1"], "VEN1": ["ven.1"], "NED1": ["ned.1"], "BEL1": ["bel.1"], "TUR1": ["tur.1"],
  "SCO1": ["sco.1"], "GRE1": ["gre.1"], "SUI1": ["sui.1"], "AUT1": ["aut.1"], "DEN1": ["den.1"], "MEX1": ["mex.1"], "USA1": ["usa.1"], "KSA1": ["ksa.1"], "JPN1": ["jpn.1"]}
CC = {}  # todas as ligas do país (clube pode ter subido/caído)
for k, v in SLUG.items(): CC.setdefault(re.sub(r"\d", "", k) if k not in "ABCD" else "BRA", []).extend(v)
def get(u):
    try:
        with urllib.request.urlopen(u, timeout=25) as r: return json.load(r)
    except Exception as e: return None
def norm(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\b(fc|cf|sc|ac|cd|ca|club|clube|de|da|do|futebol|futbol|football|calcio|sporting|ssc|as|rc|ud|sd|afc|1\.|vfb|vfl|tsg|sv|fk|if|bk|cr|ec|se|esporte|atletico)\b", " ", s)
    return re.sub(r"[^a-z0-9]+", " ", s).strip()
teams = {}
def load_league(slug):
    d = get(B + slug + "/teams")
    if not d: return slug, []
    try: T = d["sports"][0]["leagues"][0]["teams"]
    except Exception: return slug, []
    return slug, [(t["team"]["id"], t["team"]["displayName"], t["team"].get("shortDisplayName", "")) for t in T]
slugs = sorted({s for v in SLUG.values() for s in v})
with cf.ThreadPoolExecutor(6) as ex:
    for slug, T in ex.map(load_league, slugs): teams[slug] = T; print(slug, len(T), file=sys.stderr)
clubs = json.load(open("/tmp/espn/clubs.json"))
match = {}
for c in clubs:
    div = c["div"]; cc = "BRA" if div in "ABCD" else re.sub(r"\d", "", div)
    cand = [(s, t) for s in (SLUG.get(div, []) + [x for x in CC.get(cc, []) if x not in SLUG.get(div, [])]) for t in teams.get(s, [])]
    if not cand: continue
    n = norm(c["name"]); best = None; bs = 0
    for s, t in cand:
        for nm in (t[1], t[2]):
            r = difflib.SequenceMatcher(None, n, norm(nm)).ratio()
            if norm(nm) and (norm(nm) == n or (len(n) > 3 and (n in norm(nm) or norm(nm) in n))): r = max(r, 0.93)
            if r > bs: bs, best = r, (s, t)
    if best and bs >= 0.72: match[c["id"]] = (best[0], best[1][0], best[1][1], round(bs, 2))
print("casados", len(match), "de", len(clubs), file=sys.stderr)
def venue(item):
    cid, (slug, tid, tname, sc) = item; cnt = collections.Counter()
    for season in ("2025", "2024"):
        d = get(f"{B}{slug}/teams/{tid}/schedule?season={season}")
        for e in (d or {}).get("events", []):
            try:
                co = e["competitions"][0]; h = [x for x in co["competitors"] if x["homeAway"] == "home"][0]["team"]["id"]
                v = (co.get("venue") or {}).get("fullName")
                if h == tid and v: cnt[v] += 1
            except Exception: pass
        if sum(cnt.values()) >= 6: break
    return cid, tname, (cnt.most_common(1)[0] if cnt else None)
out = {}
with cf.ThreadPoolExecutor(6) as ex:
    for cid, tname, v in ex.map(venue, match.items()):
        if v: out[cid] = {"espn": tname, "venue": v[0], "jogos": v[1]}
json.dump(out, open("/tmp/espn/venues.json", "w"), ensure_ascii=False, indent=0)
print("com estádio", len(out), file=sys.stderr)
