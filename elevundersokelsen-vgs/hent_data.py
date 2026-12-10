#!/usr/bin/env python3
"""Henter åpne resultater fra Elevundersøkelsen (videregående) fra Udirs statistikk-API.

Kilde: https://api.statistikkbanken.udir.no/api/rest/v2/Eksport
Tabeller: 152 (indikatorer og spørsmål), 154 (mobbing), 243 (deltakelse).

Utsnitt: alle kjønn, alle eierformer, utdanningsprogram = alle / studieforberedende /
yrkesfaglig, alle trinn, alle skoler, fylker og hele landet, alle tilgjengelige skoleår.

Bruk:  python3 hent_data.py <mappe for rådata> [--arbeidere 3]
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
FELLES = "KjoennID(-10)_EierformID(-10)_ProgramomraadeID(-10_-12_-13)"
TABELLER = {
    152: FELLES,              # indikatorer og enkeltspørsmål
    154: FELLES,              # mobbing
    243: "TrinnID(10_11_12)", # deltakelse (alle eierformer, gir også skolens eierform)
}
# NB: APIet blar bare riktig når antallRader er lik den sidestørrelsen det selv oppgir
# (JSONMaksRaderPrSide). Med andre verdier returnerer det side 2 om igjen for side 3 og utover.


def hent(url, forsok=8):
    for i in range(forsok):
        try:
            req = urllib.request.Request(url, headers={"Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=120) as r:
                data = json.loads(r.read().decode("utf-8"))
            return data
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError) as e:
            vent = min(60, 5 * (i + 1))
            print(f"  feil ({e}); prøver igjen om {vent}s", file=sys.stderr, flush=True)
            time.sleep(vent)
    raise RuntimeError(f"Ga opp: {url}")


def hent_side(mappe, tabell, tid, side, filt, storrelse):
    fil = mappe / f"{tabell}_{tid}_{side:03d}.json.gz"
    if fil.exists():
        return
    url = f"{BASE}/{tabell}/data?filter=TidID({tid})_{filt}&format=0&sideNummer={side}&antallRader={storrelse}"
    for _ in range(5):
        rader = hent(url)
        if rader and rader[0].get("Sidenummer") == side:
            break
        time.sleep(5)
    else:
        raise RuntimeError(f"Fikk feil side tilbake for {url}")
    tmp = fil.with_suffix(".tmp")
    with gzip.open(tmp, "wt", encoding="utf-8") as f:
        json.dump(rader, f, ensure_ascii=False)
    tmp.rename(fil)
    print(f"  {fil.name}: {len(rader)} rader", flush=True)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("mappe", type=Path)
    p.add_argument("--arbeidere", type=int, default=3)
    a = p.parse_args()
    a.mappe.mkdir(parents=True, exist_ok=True)

    filterverdier = hent(f"{BASE}/152/filterVerdier")
    (a.mappe / "filterverdier.json").write_text(json.dumps(filterverdier, ensure_ascii=False), encoding="utf-8")
    eksporter = hent(BASE)
    (a.mappe / "eksporter.json").write_text(json.dumps(eksporter, ensure_ascii=False), encoding="utf-8")
    aar = [t["id"] for t in filterverdier["TidID"]]

    jobber, antall = [], {}
    for tabell, filt in TABELLER.items():
        for tid in aar:
            info = hent(f"{BASE}/{tabell}/sideData?filter=TidID({tid})_{filt}&antallRader=10000")
            n, sider, storrelse = info[0]["Antall"], info[0]["JSONSider"], info[0]["JSONMaksRaderPrSide"]
            antall[f"{tabell}_{tid}"] = n
            print(f"tabell {tabell}, {tid}: {n} rader, {sider} sider", flush=True)
            jobber += [(a.mappe, tabell, tid, s, filt, storrelse) for s in range(1, sider + 1)]
    (a.mappe / "antall.json").write_text(json.dumps(antall), encoding="utf-8")

    with ThreadPoolExecutor(a.arbeidere) as ex:
        for f in [ex.submit(hent_side, *j) for j in jobber]:
            f.result()
    for nokkel, n in antall.items():
        funnet = 0
        for fil in a.mappe.glob(f"{nokkel}_*.json.gz"):
            with gzip.open(fil, "rt", encoding="utf-8") as f:
                funnet += len(json.load(f))
        if funnet != n:
            print(f"ADVARSEL: {nokkel} har {funnet} rader, ventet {n}", flush=True)
    print("Ferdig.", flush=True)


if __name__ == "__main__":
    main()
