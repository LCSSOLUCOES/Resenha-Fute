# Elencos reais dos clubes brasileiros que estavam "a definir": junta o elenco cadastrado na ESPN
# e os jogadores que entraram em campo (escalações) em 2026 nas competições que a ESPN cobre.
import json, urllib.request, unicodedata, re, collections, concurrent.futures as cf, difflib, sys
B = "https://site.api.espn.com/apis/site/v2/sports/soccer/"
LEAGUES = ["bra.copa_do_brazil", "bra.copa_do_nordeste", "bra.camp.paulista", "bra.camp.carioca", "bra.camp.mineiro", "bra.camp.gaucho", "bra.1", "bra.2"]
def get(u):
    for _ in range(2):
        try:
            with urllib.request.urlopen(u, timeout=25) as r: return json.load(r)
        except Exception: pass
    return None
def norm(s):
    s = unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\b(fc|ec|sc|ac|clube|club|esporte|futebol|de|do|da|u20|sub 20)\b", " ", s)
    return re.sub(r"[^a-z0-9]+", " ", s).strip()
UFN = {"AC": "acre", "AL": "alagoas", "AM": "amazonas", "AP": "amapa", "BA": "bahia", "CE": "ceara", "DF": "brasilia", "ES": "espirito santo", "GO": "goias", "MA": "maranhao", "MG": "mineiro", "MS": "ms", "MT": "mt", "PA": "para", "PB": "pb", "PE": "pe", "PI": "pi", "PR": "pr", "RJ": "rj", "RN": "rn", "RO": "ro", "RR": "rr", "RS": "rs", "SC": "sc", "SE": "se", "SP": "sp", "TO": "to"}
ph = json.load(open("/tmp/espn/ph.json"))
teams = {}
for lg in LEAGUES:
    d = get(B + lg + "/teams")
    try:
        for t in d["sports"][0]["leagues"][0]["teams"]:
            t = t["team"]; teams.setdefault(t["id"], {"name": t["displayName"], "lgs": []})["lgs"].append(lg)
    except Exception: pass
print("times ESPN", len(teams), file=sys.stderr)
# casamento nome do clube -> time da ESPN (sigla do estado ajuda: "Botafogo PB", "Operário MS")
match = {}; used = {}
for c in ph:
    n = norm(c["name"]); nuf = norm(c["name"] + " " + c["uf"]); best, bs = None, 0
    for tid, t in teams.items():
        tn = norm(t["name"]); r = max(difflib.SequenceMatcher(None, n, tn).ratio(), difflib.SequenceMatcher(None, nuf, tn).ratio())
        if tn == n or tn == nuf: r = 1.0
        if r > bs: bs, best = r, tid
    if best and bs >= 0.86:
        if best in used and used[best][1] >= bs: continue
        if best in used: match.pop(used[best][0], None)
        match[c["id"]] = best; used[best] = (c["id"], bs)
print("clubes casados", len(match), "de", len(ph), file=sys.stderr)
def lpos(p, generic):
    p = (p or "").upper()
    if p in ("G", "GK"): return "G"
    if p in ("LB", "RB", "LWB", "RWB", "WB"): return "L"
    if p.startswith("CD") or p in ("CB", "SW", "D", "DF"): return "Z" if p != "D" else "D"
    if p in ("F", "CF", "ST", "LW", "RW", "CF-L", "CF-R", "FW", "S"): return "F"
    if p.startswith("A") or p.startswith("F"): return "F"
    if p in ("M", "DM", "CM", "AM", "LM", "RM", "CM-L", "CM-R", "AM-L", "AM-R", "DM-L", "DM-R"): return "M"
    return generic or "M"
def collect(item):
    cid, tid = item; P = {}
    def add(name, pos, age, num, w):
        if not name or len(name) < 2: return
        k = norm(name); x = P.setdefault(k, {"n": name, "pos": collections.Counter(), "age": None, "num": None, "w": 0})
        x["pos"][pos] += w; x["w"] += w
        if age and not x["age"]: x["age"] = age
        if num and not x["num"]: x["num"] = num
    for lg in teams[tid]["lgs"]:
        r = get(f"{B}{lg}/teams/{tid}/roster")
        for a in (r or {}).get("athletes", []):
            add(a.get("displayName"), lpos((a.get("position") or {}).get("abbreviation"), None), a.get("age"), a.get("jersey"), 1)
        for season in ("2026",):
            s = get(f"{B}{lg}/teams/{tid}/schedule?season={season}")
            for e in (s or {}).get("events", [])[:30]:
                if not e.get("competitions") or (e["competitions"][0].get("status") or {}).get("type", {}).get("completed") is False: continue
                sm = get(f"{B}{lg}/summary?event={e['id']}")
                for ro in (sm or {}).get("rosters", []):
                    if str((ro.get("team") or {}).get("id")) != str(tid): continue
                    for pl in ro.get("roster", []):
                        a = pl.get("athlete") or {}
                        add(a.get("displayName"), lpos((pl.get("position") or {}).get("abbreviation"), None), a.get("age"), pl.get("jersey"), 3 if pl.get("starter") else 2)
    return cid, P
out = {}
with cf.ThreadPoolExecutor(5) as ex:
    for cid, P in ex.map(collect, match.items()):
        L = sorted(P.values(), key=lambda x: -x["w"])[:30]
        rows = []
        for x in L:
            pos = x["pos"].most_common(1)[0][0]
            if pos == "D": pos = "Z"
            rows.append(f'{x["n"].replace("|", " ").replace(";", " ")}|{pos}|{x["age"] or ""}|{x["num"] or ""}')
        if len(rows) >= 14: out[cid] = ";".join(rows)
        print(cid, teams[match[cid]]["name"], len(P), file=sys.stderr)
json.dump({"match": {k: teams[v]["name"] for k, v in match.items()}, "squads": out}, open("/tmp/espn/squads.json", "w"), ensure_ascii=False)
print("elencos prontos", len(out), file=sys.stderr)
