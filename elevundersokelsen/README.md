# Elevundersøkelsen

En nettside for å se på de offentlige resultatene fra Elevundersøkelsen for grunnskoler og
videregående skoler, basert på åpne data fra Utdanningsdirektoratets statistikkbank.

- `hent_data.py` laster ned rådata fra Udirs API (alle skoleår, alle skoler, kommuner, fylker og landet).
- `bygg.py` pakker rådataene til kompakte filer i `nettside/data/<skoleslag>/`.
- `nettside/` er selve siden (`index.html` + data). Den må åpnes via en webserver.

## Oppdatere tallene

Gjøres én gang per skoleslag (`vgs` og `grunnskole`). Grunnskole er om lag 2,5 millioner rader
og tar noen minutter.

```bash
python3 hent_data.py grunnskole /tmp/eu-raadata/grunnskole
```

```bash
python3 bygg.py grunnskole /tmp/eu-raadata/grunnskole nettside/data/grunnskole
```

```bash
python3 hent_data.py vgs /tmp/eu-raadata/vgs
```

```bash
python3 bygg.py vgs /tmp/eu-raadata/vgs nettside/data/vgs
```

## Se siden lokalt

```bash
cd nettside && python3 -m http.server 8000
```

Videregående ligger på `#videregaende` og grunnskole på `#grunnskole`.

## Utsnitt og valg

- Alle kjønn og eierformer samlet, hvert trinn for seg. For videregående også utdanningsprogram
  samlet og delt i studieforberedende og yrkesfaglig.
- Snittet per skole er et uvektet gjennomsnitt av ti indikatorer, og regnes bare ut når minst
  åtte av dem har tall. Mobbing og deltakelse er ikke med.
- Indikatoren «Utdanning og yrkesveiledning» er tatt helt ut for videregående. For grunnskole
  vises den (den finnes bare på ungdomstrinnet), men er holdt utenfor snittet.
- For grunnskole kan 5.–7., 8.–10. og 7.–10. trinn velges som samlede trinngrupper. Tallene slås da
  sammen på siden, vektet etter antall svar. Udir publiserer ikke slike samlede tall.
- Tall Udir har skjermet av personvernhensyn vises som «–».

## Skolegrupper

`grupper.json` definerer gruppene som kan velges i listen «Alle skoler» (Akademiet, Danielsen, NTG,
Wang, Montessori, Steiner osv.). En skole er med hvis navnet passer med gruppens mønster eller
organisasjonsnummeret står i listen. «Kristne friskoler (KFF)» er medlemmene i Kristne Friskolers
Forbund, koblet for hånd mot medlemslisten på kff.no 10.12.2026; den må oppdateres når listen
endres. Kjør `bygg.py` på nytt etter endringer.

## Publisere som nettside (GitHub Pages)

Arbeidsflyten `.github/workflows/publiser-nettside.yml` legger ut `nettside/` på GitHub Pages
hver gang noe i mappen endres, eller manuelt fra Actions-fanen.
