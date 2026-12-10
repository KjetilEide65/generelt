# Elevundersøkelsen i videregående

En nettside for å se på de offentlige resultatene fra Elevundersøkelsen for videregående skoler,
basert på åpne data fra Utdanningsdirektoratets statistikkbank.

- `hent_data.py` laster ned rådata fra Udirs API (alle skoleår, alle skoler, fylker og landet).
- `bygg.py` pakker rådataene til kompakte filer i `nettside/data/`.
- `nettside/` er selve siden (`index.html` + data). Den må åpnes via en webserver.

## Oppdatere tallene

```bash
python3 hent_data.py /tmp/euv-raadata
```

```bash
python3 bygg.py /tmp/euv-raadata nettside/data
```

## Se siden lokalt

```bash
cd nettside && python3 -m http.server 8000
```

## Utsnitt

Alle kjønn samlet, alle eierformer, utdanningsprogram samlet og delt i studieforberedende og
yrkesfaglig, hvert trinn for seg. Tall Udir har skjermet av personvernhensyn vises som «–».

## Publisere som nettside (GitHub Pages)

Arbeidsflyten `.github/workflows/publiser-nettside.yml` legger ut `nettside/` på GitHub Pages.
Slå på Pages én gang under Settings → Pages → Source: «GitHub Actions». Deretter publiseres
siden automatisk når noe i `nettside/` endres, eller manuelt fra Actions-fanen.
