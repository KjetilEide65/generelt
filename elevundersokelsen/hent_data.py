#!/usr/bin/env python3
"""Henter åpne resultater fra Elevundersøkelsen fra Udirs statistikk-API.

Kilde: https://api.statistikkbanken.udir.no/api/rest/v2/Eksport

Utsnitt: alle kjønn samlet, alle eierformer samlet, hvert trinn for seg, alle skoler, kommuner
(grunnskole), fylker og hele landet, alle tilgjengelige skoleår. For videregående hentes
utdanningsprogram samlet og delt i studieforberedende og yrkesfaglig.

Bruk:  python3 hent_data.py <vgs|grunnskole> <mappe for rådata> [--arbeidere 4]
Skriptet kan avbrytes og startes på nytt; sider som alt er lastet ned, hoppes over.
"""
import argparse
import gzip
import json
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

BASE = "https://api.statistikkbanken.udir.no/api/rest/v2/Eksport"
SAMLET = "KjoennID(-10)_EierformID(-10)"
# Tabell-ID -> filter (i tillegg til skoleår). Deltakelsestabellen hentes uten filter på
# eierform, fordi den også brukes til å finne skolens eierform.
NIVAAER = {
    "vgs": {
        152: SAMLET + "_ProgramomraadeID(-10_-12_-13)",   # indikatorer og enkeltspørsmål
        154: SAMLET + "_ProgramomraadeID(-10_-12_-13)",   # mobbing
        243: "",                                          # deltakelse
    },
    "grunnskole": {
        148: SAMLET,   # indikatorer og enkeltspørsmål
        150: SAMLET,   # mobbing
        151: "",       # deltakelse
    },
}
CSV = 5   # format=5 gir semikolonseparert CSV i UTF-16
# NB: APIet blar bare riktig når antallRader er lik den sidestørrelsen det selv oppgir
# (CSVMaksRaderPrSide). Med andre verdier returnerer det side 2 om igjen for side 3 og utover.


def hent(url, forsok=8):
    for i in range(forsok):
        try:
            with urllib.request.urlopen(url, timeout=180) as r:
                return r.read()
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            vent = min(60, 5 * (i + 1))
            print(f"  feil ({e}); prøver igjen om {vent}s", file=sys.stderr, flush=True)
            time.sleep(vent)
    raise RuntimeError(f"Ga opp: {url}")


def filtertekst(tid, filt):
    return "_".join(d for d in (f"TidID({tid})", filt) if d)


def hent_side(mappe, tabell, tid, side, filt, storrelse):
    fil = mappe / f"{tabell}_{tid}_{side:03d}.csv.gz"
    if fil.exists():
        return
    url = (f"{BASE}/{tabell}/data?filter={filtertekst(tid, filt)}&format={CSV}"
           f"&sideNummer={side}&antallRader={storrelse}")
    for _ in range(5):
        tekst = hent(url).decode("utf-16")
        linjer = tekst.splitlines()
        kol = linjer[0].split(";")
        if len(linjer) > 1 and "Sidenummer" in kol and linjer[1].split(";")[kol.index("Sidenummer")] == str(side):
            break
        time.sleep(5)
    else:
        raise RuntimeError(f"Fikk feil side tilbake for {url}")
    tmp = fil.with_suffix(".tmp")
    with gzip.open(tmp, "wt", encoding="utf-8", newline="") as f:
        f.write(tekst)
    tmp.rename(fil)
    print(f"  {fil.name}: {len(linjer) - 1} rader", flush=True)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("nivaa", choices=sorted(NIVAAER))
    p.add_argument("mappe", type=Path)
    p.add_argument("--arbeidere", type=int, default=4)
    a = p.parse_args()
    a.mappe.mkdir(parents=True, exist_ok=True)
    tabeller = NIVAAER[a.nivaa]

    forste = next(iter(tabeller))
    filterverdier = json.loads(hent(f"{BASE}/{forste}/filterVerdier"))
    eksporter = json.loads(hent(BASE))
    (a.mappe / "eksporter.json").write_text(json.dumps(eksporter, ensure_ascii=False), encoding="utf-8")
    aar = filterverdier["TidID"]
    (a.mappe / "aar.json").write_text(json.dumps(aar, ensure_ascii=False), encoding="utf-8")

    jobber, antall = [], {}
    for tabell, filt in tabeller.items():
        for t in aar:
            tid = t["id"]
            info = json.loads(hent(f"{BASE}/{tabell}/sideData?filter={filtertekst(tid, filt)}&antallRader=10000"))[0]
            antall[f"{tabell}_{tid}"] = info["Antall"]
            print(f"tabell {tabell}, {t['navn']}: {info['Antall']} rader, {info['CSVSider']} sider", flush=True)
            jobber += [(a.mappe, tabell, tid, s, filt, info["CSVMaksRaderPrSide"]) for s in range(1, info["CSVSider"] + 1)]
    (a.mappe / "antall.json").write_text(json.dumps(antall), encoding="utf-8")

    with ThreadPoolExecutor(a.arbeidere) as ex:
        for f in [ex.submit(hent_side, *j) for j in jobber]:
            f.result()

    # Kontroll: riktig antall rader, og ingen side levert to ganger.
    ok = True
    for nokkel, n in antall.items():
        rader = set()
        funnet = 0
        for fil in sorted(a.mappe.glob(f"{nokkel}_*.csv.gz")):
            with gzip.open(fil, "rt", encoding="utf-8", newline="") as f:
                linjer = f.read().splitlines()[1:]
            funnet += len(linjer)
            rader.update(hash(l.rsplit(";", 3)[0]) for l in linjer)
        like = funnet - len(rader)
        if funnet != n or like > 100:
            ok = False
            print(f"ADVARSEL: {nokkel} har {funnet} rader ({len(rader)} unike), ventet {n}", flush=True)
        elif like:
            # Enkelte rader ligger dobbelt i Udirs egne data. En side levert to ganger ville gitt tusenvis.
            print(f"Merk: {nokkel} har {like} like rader i kilden", flush=True)
    print("Ferdig." if ok else "Ferdig, men med avvik.", flush=True)


if __name__ == "__main__":
    main()
