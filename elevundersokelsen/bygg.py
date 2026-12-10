#!/usr/bin/env python3
"""Pakker rådata fra hent_data.py til kompakte JSON-filer som nettsiden leser.

Bruk:  python3 bygg.py <vgs|grunnskole> <mappe med rådata> <utmappe, f.eks. nettside/data/vgs>

Lager, i utmappen:
  meta.json                 skoleår, trinn, mål, fylker, kommuner, skolegrupper og skoler (lastes ved oppstart)
  ind_<trinn>.json          indikatorer, snitt, mobbing og deltakelse for alle enheter på ett trinn
  sp_<fylke>_<trinn>.json   enkeltspørsmål for skolene (og kommunene) i ett fylke, lastes ved behov
  sp_felles_<trinn>.json    enkeltspørsmål for hele landet og fylkene
"""
import collections
import csv
import gzip
import json
import re
import sys
from pathlib import Path

REKKEFOLGE = ["Trivsel", "Motivasjon", "Mestring", "Faglig utfordring", "Støtte fra lærer", "Støtte hjemmefra",
              "Læringskultur", "Vurdering for læring", "Elevdemokrati og medvirkning", "Felles regler"]
RAADGIVNING = "Utdanning og yrkesveiledning"
MIN_I_SNITT = 8   # snittet regnes bare ut når minst så mange av indikatorene har tall
PROG = {"Alle utdanningsprogram": "A", "Studieforberedende": "S", "Yrkesfaglig": "Y"}
EIER = {"Offentlig skole": "O", "Privat eiet": "P"}

NIVAAER = {
    "vgs": {
        "ind": 152, "mob": 154, "delt": 243, "skolenivaa": 3, "tabellnavn": "EUV",
        "trinn": {"1": "Vg1", "2": "Vg2", "3": "Vg3"},
        "prog": [{"kode": "A", "navn": "Alle"}, {"kode": "S", "navn": "Studieforberedende"},
                 {"kode": "Y", "navn": "Yrkesfaglig"}],
        # Indikatoren handler om rådgivningen elevene fikk på ungdomsskolen, og er tatt helt ut.
        "raadgivning": "utelat",
        "kilde": "Utdanningsdirektoratet, statistikkbanken (åpne data, Elevundersøkelsen videregående)",
    },
    "grunnskole": {
        "ind": 148, "mob": 150, "delt": 151, "skolenivaa": 4, "tabellnavn": "EUG",
        "trinn": {str(t): f"{t}. trinn" for t in range(5, 11)},
        "prog": [],
        # Finnes bare på ungdomstrinnet. Vises, men holdes utenfor snittet, slik at snittet
        # bygger på de samme ti indikatorene på alle trinn og i videregående.
        "raadgivning": "utenfor snitt",
        "kilde": "Utdanningsdirektoratet, statistikkbanken (åpne data, Elevundersøkelsen grunnskole)",
    },
}


def tall(s):
    """'4,5' -> 4.5. Skjermede ('*') og tomme verdier -> None."""
    if s is None:
        return None
    s = "".join(str(s).split()).replace(" ", "").replace(",", ".")
    if s in ("", "*"):
        return None
    try:
        return float(s)
    except ValueError:
        return None


def les(raa, tabell):
    filer = sorted(raa.glob(f"{tabell}_*.csv.gz"))
    if not filer:
        sys.exit(f"Fant ingen rådata for tabell {tabell} i {raa}")
    for fil in filer:
        with gzip.open(fil, "rt", encoding="utf-8", newline="") as f:
            for r in csv.DictReader(f, delimiter=";"):
                if None in r:
                    sys.exit(f"Rad med for mange felt i {fil.name}: {r}")
                yield r


def rens(s):
    return " ".join((s or "").split())


def kort(kode):
    return kode.replace("EUIndeks_", "").replace("EUSpoersmaal_", "")


def main():
    if len(sys.argv) != 4 or sys.argv[1] not in NIVAAER:
        sys.exit(__doc__)
    nivaa, raa, ut = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
    K = NIVAAER[nivaa]
    ut.mkdir(parents=True, exist_ok=True)
    for gammel in ut.glob("*.json"):
        gammel.unlink()
    eksporter = json.loads((raa / "eksporter.json").read_text(encoding="utf-8"))
    aar = sorted(t["navn"] for t in json.loads((raa / "aar.json").read_text(encoding="utf-8")))
    ai = {a: i for i, a in enumerate(aar)}
    siste = len(aar) - 1
    skolenivaa = K["skolenivaa"]

    enheter = {}                       # id -> {navn, fylke, kommune, nivaa, sist}
    maal = collections.OrderedDict()   # id -> {navn, type, gruppe, sp: {id: navn}, sist}
    ny = lambda: collections.defaultdict(dict)
    ind = collections.defaultdict(ny)    # trinn -> enhet -> "mål.program" -> [verdi per år]
    svar = collections.defaultdict(ny)   # trinn -> enhet -> program -> [antall svar per år]
    spm = collections.defaultdict(ny)    # trinn -> enhet -> "spørsmål.program" -> [verdi per år]
    har_trinn = collections.defaultdict(set)   # skole -> trinn med tall

    def registrer(r):
        """Gir (enhet-id, årsindeks), eller None for rader som ikke skal med."""
        n = int(r["EnhetNivaa"])
        if n == 1:
            if r["Nasjonaltkode"] != "I":
                return None   # samlerad for norske skoler i utlandet
            e = "I"
        elif n == 2:
            e = "F" + r["Fylkekode"].strip()
        elif n == skolenivaa:
            e = r["Organisasjonsnummer"].strip()
        else:
            e = "K" + r["Kommunekode"].strip()
        a = ai[r["Skoleaarnavn"]]
        gammel = enheter.get(e)
        if gammel is None or a >= gammel["sist"]:
            # Kolonnenavnene varierer litt mellom tabellene (EnhetNavn/Skole, Indikator/Spoersmaalgruppe).
            skolenavn = r.get("EnhetNavn") or r.get("Skole")
            navn = "Hele landet" if n == 1 else r["Fylke"] if n == 2 else skolenavn if n == skolenivaa else r["Kommune"]
            enheter[e] = {"navn": rens(navn), "fylke": r["Fylkekode"].strip() if n > 1 else "",
                          "kommune": r.get("Kommunekode", "").strip() if n > 2 else "",
                          "nivaa": "land" if n == 1 else "fylke" if n == 2 else "skole" if n == skolenivaa else "kommune",
                          "sist": a}
        return e, a

    def sett_verdi(lager, t, e, nokkel, a, v):
        if v is None:
            return
        lager[t][e].setdefault(nokkel, [None] * len(aar))[a] = v

    for tabell, felt, type_ in ((K["ind"], "Score", "ind"), (K["mob"], "AndelMobbet", "mob")):
        for r in les(raa, tabell):
            if r["KjoennNivaa"] != "0" or r["EierformNivaa"] != "0":
                continue
            if K["prog"]:
                p = PROG.get(r["UtdanningstypeNavn"])
                if p is None or int(r["ProgramomraadeNivaa"]) > 1:
                    continue
            else:
                p = "A"
            navn = rens(r.get("Indikator") or r.get("Spoersmaalgruppe"))
            raadgivning = navn.startswith(RAADGIVNING)
            if raadgivning and K["raadgivning"] == "utelat":
                continue
            reg = registrer(r)
            if reg is None:
                continue
            e, a = reg
            t = r["TrinnKode"].strip()
            g = kort(r["Spoersmaalgruppekode"])
            m = maal.setdefault(g, {"navn": navn, "type": type_, "sp": collections.OrderedDict(), "sist": -1,
                                    "gruppe": "snitt" if type_ == "ind" and not raadgivning else "andre"})
            v = tall(r[felt])
            if r["SpoersmaalNivaa"] == "1":
                if a >= m["sist"]:
                    m["navn"], m["sist"] = navn, a
                sett_verdi(ind, t, e, f"{g}.{p}", a, v)
                n = tall(r["AntallBesvart"])
                if n is not None and type_ == "ind":
                    rad = svar[t][e].setdefault(p, [None] * len(aar))
                    rad[a] = max(rad[a] or 0, int(n))
                if v is not None and enheter[e]["nivaa"] == "skole":
                    har_trinn[e].add(t)
            else:
                q = kort(r["Spoersmaalkode"])
                m["sp"][q] = rens(r.get("Spoersmaalnavn") or r.get("Spørsmål"))
                sett_verdi(spm, t, e, f"{q}.{p}", a, v)

    # Snitt per enhet: uvektet gjennomsnitt av indikatorene i snittgruppen.
    i_snitt = {k for k, m in maal.items() if m["gruppe"] == "snitt"}
    for t, per_enhet in ind.items():
        for e, d in per_enhet.items():
            grupper = collections.defaultdict(list)
            for nokkel, rad in d.items():
                g, p = nokkel.rsplit(".", 1)
                if g in i_snitt:
                    grupper[p].append(rad)
            for p, rader in grupper.items():
                snitt = []
                for a in range(len(aar)):
                    verdier = [r[a] for r in rader if r[a] is not None]
                    snitt.append(round(sum(verdier) / len(verdier), 2) if len(verdier) >= MIN_I_SNITT else None)
                if any(v is not None for v in snitt):
                    d[f"SNITT.{p}"] = snitt
    maal["SNITT"] = {"navn": "Snitt av alle indikatorer", "type": "snitt", "gruppe": "snitt", "sp": {}, "sist": 0}

    eier = {}
    maal["DELT"] = {"navn": "Deltakelse", "type": "del", "gruppe": "andre", "sp": {}, "sist": 0}
    for r in les(raa, K["delt"]):
        reg = registrer(r)
        if reg is None:
            continue
        e, a = reg
        if r["EierformNivaa"] == "0":
            sett_verdi(ind, r["TrinnKode"].strip(), e, "DELT.A", a, tall(r["AndelDeltatt"]))
        elif enheter[e]["nivaa"] == "skole":
            eier[e] = EIER.get(r["EierformNavn"].strip(), "")

    def plass(par):
        m = par[1]
        i = REKKEFOLGE.index(m["navn"]) if m["navn"] in REKKEFOLGE else len(REKKEFOLGE)
        return ({"snitt": -1, "ind": 0, "mob": 1, "del": 2}[m["type"]], m["gruppe"] != "snitt", i)
    maal = collections.OrderedDict(sorted(maal.items(), key=plass))

    alle_trinn = [t for t in K["trinn"] if t in ind]
    fylker = sorted(({"id": e, "kode": d["fylke"], "navn": d["navn"], "aktiv": d["sist"] == siste}
                     for e, d in enheter.items() if d["nivaa"] == "fylke"), key=lambda f: f["navn"])
    kommuner = sorted(({"id": e, "navn": d["navn"], "f": d["fylke"]}
                       for e, d in enheter.items() if d["nivaa"] == "kommune" and d["sist"] == siste),
                      key=lambda k: k["navn"])
    skoler = sorted(({"id": e, "navn": d["navn"], "f": d["fylke"], "k": d["kommune"], "e": eier.get(e, ""),
                      "s": d["sist"], "t": [t for t in alle_trinn if t in har_trinn[e]]}
                     for e, d in enheter.items() if d["nivaa"] == "skole" and har_trinn[e]),
                    key=lambda s: (s["navn"], s["id"]))
    # Skolegrupper (kjeder, pedagogisk retning, livssyn) fra grupper.json.
    grupper = json.loads((Path(__file__).parent / "grupper.json").read_text(encoding="utf-8"))["grupper"]
    antall_i = collections.Counter()
    for g in grupper:
        monster = re.compile(g["monster"], re.I) if g.get("monster") else None
        orgnr = set(g.get("orgnr", []))
        for s in skoler:
            if s["id"] in orgnr or (monster and monster.search(s["navn"])):
                s.setdefault("g", []).append(g["id"])
                antall_i[g["id"]] += 1
    kommunenavn = {e[1:]: d["navn"] for e, d in enheter.items() if d["nivaa"] == "kommune"}
    for s in skoler:
        if s["k"]:
            s["kn"] = kommunenavn.get(s["k"], "")
        else:
            del s["k"]   # videregående har ikke kommunenivå

    oppdatert = max(x["OppdatertDatoTid"] for x in eksporter if x["Tabellnavn"] == K["tabellnavn"])[:10]
    skriv(ut / "meta.json", {
        "nivaa": nivaa, "kilde": K["kilde"], "oppdatert": oppdatert, "aar": aar,
        "trinn": [{"kode": t, "navn": K["trinn"][t]} for t in alle_trinn], "prog": K["prog"],
        "maal": [{"id": k, "navn": m["navn"], "type": m["type"], "gruppe": m["gruppe"],
                  "sp": [{"id": q, "navn": n} for q, n in m["sp"].items()]} for k, m in maal.items()],
        "fylker": fylker, "kommuner": kommuner,
        "grupper": [{"id": g["id"], "navn": g["navn"], "merknad": g.get("merknad", ""), "n": antall_i[g["id"]]}
                    for g in grupper if antall_i[g["id"]]],
        "skoler": skoler,
    })
    for t in alle_trinn:
        skriv(ut / f"ind_{t}.json", {"v": ind[t], "n": svar[t]})
        per_fylke = collections.defaultdict(dict)
        for e, d in spm[t].items():
            per_fylke["felles" if enheter[e]["nivaa"] in ("land", "fylke") else enheter[e]["fylke"]][e] = d
        for f, d in per_fylke.items():
            skriv(ut / f"sp_{f}_{t}.json", d, stille=True)
    filer = list(ut.glob("*.json"))
    print(f"{nivaa}: {len(skoler)} skoler, {len(kommuner)} kommuner, {len(fylker)} fylker, {len(maal)} mål, "
          f"år {aar[0]}–{aar[-1]}. {len(filer)} filer, {sum(f.stat().st_size for f in filer) / 1e6:.1f} MB")


def skriv(fil, data, stille=False):
    tekst = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    fil.write_text(tekst, encoding="utf-8")
    if not stille:
        print(f"  {fil.name}: {len(tekst) / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
