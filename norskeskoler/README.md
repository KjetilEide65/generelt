# Forslag til nye norskeskoler.no

Et klikkbart designutkast som kan deles og kommenteres. Alle skoler, steder og tall i utkastet er
oppdiktet. Navnene er sjekket mot Nasjonalt skoleregister 18.12.2026, slik at ingen av dem er navnet
på en virkelig skole.

- `nettside/index.html` er introduksjonen til kommentarrunden («Om forslaget»).
- `nettside/forside.html`, `skole.html`, `lister.html`, `sammenlign.html`, `kommune.html` og
  `om-tallene.html` er selve utkastet.
- `nettside/dataforslag.html` er forslaget til hvilke tall nettstedet skal vise.
- `nettside/assets/data.js` lager eksempeldataene. `app.js` har ramme, søk og diagrammer, `sider.js`
  tegner sidene, og `stil.css` er hele designet.

## Se utkastet lokalt

```bash
cd norskeskoler/nettside && python3 -m http.server 8000
```

## Publisering

Arbeidsflyten `.github/workflows/publiser-nettside.yml` legger Elevundersøkelsen-siden på roten av
GitHub Pages som før, og dette utkastet i undermappen `norskeskoler/`.

## Kommentarfunksjonen

Hver del av en side som er merket med `data-km`, får en gul «Kommenter»-knapp. Kommentarene lagres i
nettleseren til den som skriver, og leveres slik `nettside/assets/kommentar-oppsett.js` sier.

**E-post (standard).** Alle kommentarene samles i én e-post med emnet
`[norskeskoler-forslag] Kommentarer fra <navn>`. Står `epost.til` tom, skriver avsenderen selv inn
mottakeren. «Kopier alle» virker uansett.

**Google-skjema.** Hver kommentar sendes rett inn i det den lagres, uten innlogging:

1. Lag et Google-skjema med sju kortsvarfelt: Navn, Side, Seksjon, Type, Kommentar, Lenke, Versjon.
2. Under Innstillinger: slå av innsamling av e-postadresser og begrensning til egen organisasjon.
3. Velg «Få forhåndsutfylt lenke», skriv noe i hvert felt og kopier lenken. Den inneholder ett
   feltnavn per felt, på formen `entry.123456789`.
4. Sett `levering: "skjema"` i `kommentar-oppsett.js`. `skjema.url` er skjemaets adresse med
   `/formResponse` til slutt i stedet for `/viewform`, og `skjema.felt` er feltnavnene fra punkt 3.

Svarene havner i regnearket som hører til skjemaet.

## Skrifter

Inter og Source Serif 4 ligger lokalt i `nettside/assets/fonter/` under SIL Open Font License.
