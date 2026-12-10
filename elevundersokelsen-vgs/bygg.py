#!/usr/bin/env python3
"""Pakker rådata fra hent_data.py til kompakte JSON-filer som nettsiden leser.

Bruk:  python3 bygg.py <mappe med rådata> <utmappe, f.eks. nettside/data>

Lager:
  oversikt.json      indikatorer, mobbing og deltakelse for alle enheter (lastes ved oppstart)
  sp_<fylke>.json    enkeltspørsmål for skolene i ett fylke (lastes ved behov)
  sp_felles.json     enkeltspørsmål for hele landet og fylkene
"""
import collections
import glob
import gzip
import json
import sys
from pathlib import Path

REKKEFOLGE = ["Trivsel", "Motivasjon", "Mestring", "Faglig utfordring", "Støtte fra lærer", "Støtte hjemmefra",
              "Læringskultur", "Vurdering for læring", "Elevdemokrati og medvirkning", "Felles regler"]
UTELAT = "Utdanning og yrkesveiledning"   # tas ikke med, verken som indikator eller i snittet
MIN_I_SNITT = 8   # snittet regnes bare ut når minst så mange av indikatorene har tall
PROG = {"Alle utdanningsprogram": "A", "Studieforberedende": "S", "Yrkesfaglig": "Y"}


def tall(s):
    """'4,5' -> 4.5. Skjermede ('*') og tomme verdier -> None."""
    if s is None:
        return None
    s = "".join(str(s).split()).replace("\u00a0", "").replace(",", ".")
    if s in ("", "*"):
        return None
    try:
        return float(s)
    except ValueError:
        return None


def les(raa, tabell):
    for fil in sorted(glob.glob(str(raa / f"{tabell}_*.json.gz"))):
        with gzip.open(fil, "rt", encoding="utf-8") as f:
            yield from json.load(f)


def enhet_id(r):
    if r["EnhetNivaa"] == 3:
        return str(r["Organisasjonsnummer"]).strip()
    if r["EnhetNivaa"] == 2:
        return "F" + str(r["Fylkekode"]).strip()
    return "I"


def main():
    raa, ut = Path(sys.argv[1]), Path(sys.argv[2])
    ut.mkdir(parents=True, exist_ok=True)
    fv = json.loads((raa / "filterverdier.json").read_text(encoding="utf-8"))
    eksporter = json.loads((raa / "eksporter.json").read_text(encoding="utf-8"))
    aar = sorted(t["navn"] for t in fv["TidID"])
    ai = {a: i for i, a in enumerate(aar)}
    siste = aar[-1]

    enheter = {}      # id -> {navn, fylke, nivaa, sist}
    maal = collections.OrderedDict()   # id -> {navn, type, sp: {id: navn}}
    ind = collections.defaultdict(dict)   # enhet -> nokkel -> [verdier per år]
    svar = collections.defaultdict(dict)  # enhet -> "p.t" -> [antall svar per år]
    spm = collections.defaultdict(dict)   # enhet -> nokkel -> [verdier per år]
    sett = set()

    def registrer(r):
        e = enhet_id(r)
        a = ai[r["Skoleaarnavn"]]
        gammel = enheter.get(e)
        if gammel is None or a >= gammel["sist"]:
            enheter[e] = {
                "navn": ("Hele landet" if e == "I" else r["Fylke"] if e[0] == "F" else r["EnhetNavn"]).strip(),
                "fylke": str(r["Fylkekode"]).strip() if e != "I" else "",
                "fylkenavn": (r.get("Fylke") or "").strip() if e != "I" else "",
                "nivaa": r["EnhetNivaa"], "sist": a,
            }
        return e, a

    def sett_verdi(lager, e, nokkel, a, v):
        if v is None:
            return
        rad = lager[e].setdefault(nokkel, [None] * len(aar))
        rad[a] = v

    for tabell, felt, type_ in ((152, "Score", "ind"), (154, "AndelMobbet", "mob")):
        for r in les(raa, tabell):
            p = PROG.get(r["UtdanningstypeNavn"])
            if p is None or r["ProgramomraadeNivaa"] > 1 or r["KjoennNivaa"] != 0:
                continue
            if r["EnhetNivaa"] == 1 and r["Nasjonaltkode"] != "I":
                continue  # samlerad for norske skoler i utlandet
            e, a = registrer(r)
            t = str(r["TrinnKode"]).strip()
            g = r["Spoersmaalgruppekode"]
            if r["Indikator"].strip().startswith(UTELAT):
                continue
            m = maal.setdefault(g, {"navn": r["Indikator"].strip(), "type": type_, "sp": collections.OrderedDict(), "sist": -1})
            dup = (tabell, e, a, p, t, g, r["Spoersmaalkode"])
            if dup in sett:
                continue
            sett.add(dup)
            v = tall(r[felt])
            if r["SpoersmaalNivaa"] == 1:
                if a >= m["sist"]:
                    m["navn"], m["sist"] = r["Indikator"].strip(), a
                sett_verdi(ind, e, f"{g}.{p}.{t}", a, v)
                n = tall(r["AntallBesvart"])
                if n is not None and type_ == "ind":
                    rad = svar[e].setdefault(f"{p}.{t}", [None] * len(aar))
                    rad[a] = max(rad[a] or 0, int(n))
            else:
                q = r["Spoersmaalkode"]
                m["sp"][q] = r["Spoersmaalnavn"].strip()
                sett_verdi(spm, e, f"{q}.{p}.{t}", a, v)

    # Snitt per enhet: uvektet gjennomsnitt av indikatorene (ikke mobbing og deltakelse).
    ind_ider = [k for k, m in maal.items() if m["type"] == "ind"]
    for e, d in ind.items():
        grupper = collections.defaultdict(list)
        for nokkel, rad in d.items():
            g, p, t = nokkel.rsplit(".", 2)
            if g in ind_ider:
                grupper[(p, t)].append(rad)
        for (p, t), rader in grupper.items():
            snitt = []
            for a in range(len(aar)):
                verdier = [r[a] for r in rader if r[a] is not None]
                snitt.append(round(sum(verdier) / len(verdier), 2) if len(verdier) >= MIN_I_SNITT else None)
            if any(v is not None for v in snitt):
                d[f"SNITT.{p}.{t}"] = snitt
    maal["SNITT"] = {"navn": "Snitt av alle indikatorer", "type": "snitt", "sp": {}, "sist": 0}

    eier = {}
    maal["DELT"] = {"navn": "Deltakelse", "type": "del", "sp": {}, "sist": 0}
    for r in les(raa, 243):
        if r["EnhetNivaa"] == 1 and r["Nasjonaltkode"] != "I":
            continue
        e, a = registrer(r)
        if r["EierformNivaa"] == 0:
            sett_verdi(ind, e, f"DELT.A.{str(r['TrinnKode']).strip()}", a, tall(r["AndelDeltatt"]))
        elif r["EnhetNivaa"] == 3:
            eier[e] = r["EierformNavn"].strip()

    fylker = sorted(
        ({"id": e, "kode": d["fylke"], "navn": d["navn"], "aktiv": d["sist"] == ai[siste]}
         for e, d in enheter.items() if d["nivaa"] == 2), key=lambda f: f["navn"])
    skoler = sorted(
        ({"id": e, "navn": d["navn"], "fylke": d["fylke"], "fylkenavn": d["fylkenavn"],
          "eier": eier.get(e, ""), "sist": aar[d["sist"]]}
         for e, d in enheter.items() if d["nivaa"] == 3), key=lambda s: s["navn"])

    def plass(par):
        m = par[1]
        i = REKKEFOLGE.index(m["navn"]) if m["navn"] in REKKEFOLGE else len(REKKEFOLGE)
        return ({"snitt": -1, "ind": 0, "mob": 1, "del": 2}[m["type"]], i)
    maal = collections.OrderedDict(sorted(maal.items(), key=plass))

    oppdatert = max(x["OppdatertDatoTid"] for x in eksporter if x["Tabellnavn"] == "EUV")[:10]
    oversikt = {
        "kilde": "Utdanningsdirektoratet, statistikkbanken (åpne data, Elevundersøkelsen videregående)",
        "oppdatert": oppdatert, "aar": aar,
        "maal": [{"id": k, "navn": m["navn"], "type": m["type"],
                  "sp": [{"id": q, "navn": n} for q, n in m["sp"].items()]} for k, m in maal.items()],
        "fylker": fylker, "skoler": skoler, "v": ind, "n": svar,
    }
    skriv(ut / "oversikt.json", oversikt)

    per_fylke = collections.defaultdict(dict)
    for e, d in spm.items():
        per_fylke["felles" if enheter[e]["nivaa"] < 3 else enheter[e]["fylke"]][e] = d
    for k, d in per_fylke.items():
        skriv(ut / f"sp_{k}.json", d)
    print(f"{len(skoler)} skoler, {len(fylker)} fylker, {len(maal)} mål, år {aar[0]}–{siste}")


def skriv(fil, data):
    tekst = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    fil.write_text(tekst, encoding="utf-8")
    print(f"  {fil.name}: {len(tekst) / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
