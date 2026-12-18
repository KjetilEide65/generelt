/* Oppsett for kommentarfunksjonen i høringsrunden.

   levering: "epost"  – kommentarene samles i nettleseren og sendes som én e-post når man er ferdig.
                        Står epost.til tom, må avsenderen selv skrive inn mottakeren.
   levering: "skjema" – hver kommentar sendes rett til et Google-skjema (svarene havner i et regneark).
                        Fyll inn skjema.url (slutter på /formResponse) og feltnavnene (entry.123456).
                        Oppskrift står i norskeskoler/README.md.
*/
window.KOMMENTAR_OPPSETT = {
  versjon: "utkast-1",
  levering: "epost",
  epost: { til: "" },
  skjema: {
    url: "",
    felt: { navn: "", side: "", seksjon: "", type: "", tekst: "", lenke: "", versjon: "" }
  }
};
