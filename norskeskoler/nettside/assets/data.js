/* Eksempeldata til designutkastet.
   ALT ER OPPDIKTET: skoler, kommuner, fylker og tall. Navnene er sjekket mot Nasjonalt skoleregister
   18.12.2026 slik at ingen av dem er navnet på en virkelig skole. Tallene lages av en fast
   tilfeldighetsgenerator, så de er like hver gang siden lastes. */
(function () {
  "use strict";
  const NS = (window.NS = window.NS || {});

  function lagRng(tekst) {
    let h = 1779033703 ^ tekst.length;
    for (let i = 0; i < tekst.length; i++) { h = Math.imul(h ^ tekst.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    let a = h >>> 0;
    return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const normal = (r) => { let u = 0; for (let i = 0; i < 6; i++) u += r(); return (u - 3) / 0.7071; };
  const klem = (v, a, b) => Math.max(a, Math.min(b, v));
  const rund = (v, d) => { const f = Math.pow(10, d); return Math.round(v * f) / f; };

  NS.AAR = ["2022–23", "2023–24", "2024–25", "2025–26", "2026–27"];
  NS.OPPDATERT = "17. desember 2026";

  NS.KOMMUNER = [
    { id: "tindvik", navn: "Tindvik", fylke: "Midtmark", innb: 58400 },
    { id: "havstad", navn: "Havstad", fylke: "Midtmark", innb: 21300 },
    { id: "rognes", navn: "Rognes", fylke: "Midtmark", innb: 6900 },
    { id: "lysvik", navn: "Lysvik", fylke: "Kystlandet", innb: 34800 },
    { id: "furuvik", navn: "Furuvik", fylke: "Kystlandet", innb: 12100 },
    { id: "vindnes", navn: "Vindnes", fylke: "Kystlandet", innb: 4300 },
    { id: "brattvoll", navn: "Brattvoll", fylke: "Fjellheim", innb: 27600 },
    { id: "slettmo", navn: "Slettmo", fylke: "Fjellheim", innb: 8200 }
  ];
  NS.FYLKER = ["Midtmark", "Kystlandet", "Fjellheim"];

  /* Indikatorregister. land = landstall, sd = spredning mellom skoler, min/max = skalaens ender. */
  NS.IND = {
    // Elevenes stemme (Elevundersøkelsen)
    trivsel:     { navn: "Trivsel", gruppe: "elev", land: 4.2, sd: 0.15, min: 3.4, max: 5, des: 1, enhet: "av 5", kilde: "Elevundersøkelsen, Udir", hva: "Hvor godt elevene sier at de trives på skolen.", ikke: "Sier ikke noe om hvorfor elevene trives eller mistrives." },
    stotte:      { navn: "Støtte fra lærerne", gruppe: "elev", land: 4.0, sd: 0.17, min: 3.2, max: 5, des: 1, enhet: "av 5", kilde: "Elevundersøkelsen, Udir", hva: "Om elevene opplever at lærerne bryr seg, har tro på dem og hjelper dem å forstå.", ikke: "Måler elevenes opplevelse, ikke lærernes kompetanse." },
    motivasjon:  { navn: "Motivasjon", gruppe: "elev", land: 3.6, sd: 0.18, min: 2.8, max: 5, des: 1, enhet: "av 5", kilde: "Elevundersøkelsen, Udir", hva: "Om elevene liker skolearbeidet og har lyst til å lære.", ikke: "Motivasjon faller ofte med alderen, så sammenlign samme trinn." },
    mestring:    { navn: "Mestring", gruppe: "elev", land: 3.9, sd: 0.13, min: 3.2, max: 5, des: 1, enhet: "av 5", kilde: "Elevundersøkelsen, Udir", hva: "Om elevene opplever at de får til skolearbeidet.", ikke: "Sier ikke noe om faglig nivå." },
    vfl:         { navn: "Vurdering for læring", gruppe: "elev", land: 3.4, sd: 0.19, min: 2.6, max: 5, des: 1, enhet: "av 5", kilde: "Elevundersøkelsen, Udir", hva: "Om elevene får tilbakemeldinger de kan bruke til å bli bedre.", ikke: "" },
    medvirkning: { navn: "Elevdemokrati og medvirkning", gruppe: "elev", land: 3.6, sd: 0.2, min: 2.8, max: 5, des: 1, enhet: "av 5", kilde: "Elevundersøkelsen, Udir", hva: "Om elevene får være med og bestemme, og om elevrådet blir hørt.", ikke: "" },
    miljo:       { navn: "Læringsmiljø samlet", gruppe: "elev", land: 3.78, sd: 0.14, min: 3.1, max: 4.7, des: 2, enhet: "av 5", kilde: "Elevundersøkelsen, Udir (egen beregning)", hva: "Snittet av de seks indikatorene trivsel, støtte fra lærerne, motivasjon, mestring, vurdering for læring og medvirkning.", ikke: "Et sammenslått tall skjuler forskjeller mellom indikatorene. Se alltid på enkeltindikatorene også." },
    mobbing:     { navn: "Opplever mobbing", gruppe: "elev", land: 5.1, sd: 2.1, min: 0, max: 14, des: 1, enhet: "%", lavBedre: true, kilde: "Elevundersøkelsen, Udir", hva: "Andel elever som sier at de blir mobbet to til tre ganger i måneden eller oftere.", ikke: "På små skoler kan én elev flytte tallet flere prosentpoeng. Tall under fem elever skjermes." },
    // Videregående
    standpunkt:  { navn: "Standpunktkarakterer", gruppe: "fag", slag: "vgs", land: 4.1, sd: 0.25, min: 3, max: 5.5, des: 1, enhet: "snitt", kilde: "Udir, statistikkbanken", hva: "Gjennomsnittet av standpunktkarakterene i fellesfagene.", ikke: "Henger tett sammen med hvilke elever skolen tar inn. Lærerne setter standpunkt, og praksis kan variere mellom skoler." },
    eksamen:     { navn: "Skriftlig eksamen", gruppe: "fag", slag: "vgs", land: 3.5, sd: 0.3, min: 2.4, max: 5.2, des: 1, enhet: "snitt", kilde: "Udir, statistikkbanken", hva: "Gjennomsnittskarakter på sentralt gitt skriftlig eksamen.", ikke: "Få elever trekkes ut i hvert fag, så tallet svinger fra år til år." },
    overgang:    { navn: "Gikk videre til neste trinn", gruppe: "fag", slag: "vgs", land: 88.4, sd: 5.2, min: 62, max: 100, des: 0, enhet: "%", kilde: "Udir, statistikkbanken (overganger)", hva: "Andel elever som året etter er på neste trinn eller i lære.", ikke: "Elever som bytter utdanningsprogram eller tar et år ekstra, teller ikke som videre." },
    sluttet:     { navn: "Sluttet i løpet av skoleåret", gruppe: "fag", slag: "vgs", land: 3.4, sd: 1.7, min: 0, max: 12, des: 1, enhet: "%", lavBedre: true, kilde: "Udir, statistikkbanken", hva: "Andel elever som sluttet på skolen før skoleåret var over.", ikke: "Skoler med mange elever på yrkesfag har ofte høyere tall. Sier ikke hvorfor elevene sluttet." },
    fravaer:     { navn: "Fravær", gruppe: "fag", land: 4.0, sd: 1.1, min: 0, max: 10, des: 1, enhet: "dager", lavBedre: true, kilde: "Udir, statistikkbanken", hva: "Antall dager en typisk elev var borte i løpet av skoleåret (medianen).", ikke: "Timefravær kommer i tillegg. Dokumentert fravær av helsegrunner er ikke tatt ut." },
    // Grunnskole
    gsp:         { navn: "Grunnskolepoeng", gruppe: "fag", slag: "gs", trinn: "u", land: 42.6, sd: 2.4, min: 32, max: 54, des: 1, enhet: "poeng", kilde: "Udir, statistikkbanken", hva: "Snittet av alle avsluttende karakterer på 10. trinn, ganget med ti.", ikke: "Henger tett sammen med foreldrenes utdanning. Sier lite om skolens bidrag." },
    eks10:       { navn: "Skriftlig eksamen 10. trinn", gruppe: "fag", slag: "gs", trinn: "u", land: 3.6, sd: 0.3, min: 2.4, max: 5.2, des: 1, enhet: "snitt", kilde: "Udir, statistikkbanken", hva: "Gjennomsnittskarakter på skriftlig eksamen.", ikke: "Elevene trekkes ut i ett fag, så tallet svinger fra år til år." },
    np5les:      { navn: "Lesing 5. trinn", gruppe: "np", slag: "gs", trinn: "b", land: 50, sd: 2.6, min: 38, max: 62, des: 0, enhet: "skalapoeng", kilde: "Nasjonale prøver, Udir", hva: "Resultat på nasjonal prøve i lesing. Landssnittet var 50 da skalaen ble laget.", ikke: "Prøven tas tidlig på høsten og viser mest hva elevene lærte på 1.–4. trinn." },
    np5reg:      { navn: "Regning 5. trinn", gruppe: "np", slag: "gs", trinn: "b", land: 50, sd: 2.8, min: 38, max: 62, des: 0, enhet: "skalapoeng", kilde: "Nasjonale prøver, Udir", hva: "Resultat på nasjonal prøve i regning.", ikke: "" },
    np5eng:      { navn: "Engelsk 5. trinn", gruppe: "np", slag: "gs", trinn: "b", land: 50, sd: 2.9, min: 38, max: 62, des: 0, enhet: "skalapoeng", kilde: "Nasjonale prøver, Udir", hva: "Resultat på nasjonal prøve i engelsk.", ikke: "" },
    np8les:      { navn: "Lesing 8. trinn", gruppe: "np", slag: "gs", trinn: "u", land: 50, sd: 2.5, min: 38, max: 62, des: 0, enhet: "skalapoeng", kilde: "Nasjonale prøver, Udir", hva: "Resultat på nasjonal prøve i lesing.", ikke: "Viser mest hva elevene hadde med seg fra barneskolen." },
    np8reg:      { navn: "Regning 8. trinn", gruppe: "np", slag: "gs", trinn: "u", land: 50, sd: 2.7, min: 38, max: 62, des: 0, enhet: "skalapoeng", kilde: "Nasjonale prøver, Udir", hva: "Resultat på nasjonal prøve i regning.", ikke: "" },
    np9les:      { navn: "Lesing 9. trinn", gruppe: "np", slag: "gs", trinn: "u", land: 54, sd: 2.6, min: 42, max: 66, des: 0, enhet: "skalapoeng", kilde: "Nasjonale prøver, Udir", hva: "Samme prøve som på 8. trinn, tatt ett år senere.", ikke: "" },
    bidragU:     { navn: "Skolebidrag, 8.–10. trinn", gruppe: "bidrag", slag: "gs", trinn: "u", land: 0, sd: 0.9, min: -4, max: 4, des: 1, enhet: "grunnskolepoeng", fortegn: true, kilde: "Udir, skolebidragsindikatorer", hva: "Om elevene går ut med flere eller færre grunnskolepoeng enn elever med samme utgangspunkt på andre skoler.", ikke: "Et anslag med usikkerhet, beregnet over to årskull. To av tre skoler kan ikke skilles sikkert fra landssnittet." },
    bidragB:     { navn: "Skolebidrag, 5.–7. trinn", gruppe: "bidrag", slag: "gs", trinn: "b", land: 0, sd: 1.1, min: -4.5, max: 4.5, des: 1, enhet: "skalapoeng", fortegn: true, kilde: "Udir, skolebidragsindikatorer", hva: "Framgangen fra nasjonale prøver på 5. trinn til 8. trinn, sett opp mot elevenes utgangspunkt.", ikke: "Et anslag med usikkerhet, særlig for små skoler." },
    laerertett:  { navn: "Elever per lærer", gruppe: "ressurs", slag: "gs", land: 15.8, sd: 2.2, min: 8, max: 24, des: 1, enhet: "elever", noytral: true, kilde: "GSI, Udir", hva: "Antall elever per lærer i ordinær undervisning.", ikke: "Lavt tall betyr ikke automatisk bedre undervisning." },
    kompetanse:  { navn: "Lærere med godkjent utdanning", gruppe: "ressurs", slag: "gs", land: 95.2, sd: 3.4, min: 75, max: 100, des: 0, enhet: "%", kilde: "GSI, Udir", hva: "Andel av undervisningen som gis av lærere som oppfyller kompetansekravene for tilsetting.", ikke: "" },
    spesund:     { navn: "Spesialundervisning", gruppe: "ressurs", slag: "gs", land: 7.9, sd: 2.4, min: 0, max: 18, des: 1, enhet: "%", noytral: true, kilde: "GSI, Udir", hva: "Andel elever med enkeltvedtak om spesialundervisning.", ikke: "Verken høyt eller lavt tall er bra eller dårlig i seg selv." }
  };
  NS.ELEVIND = ["trivsel", "stotte", "motivasjon", "mestring", "vfl", "medvirkning"];

  const PROGRAM = {
    ST: "Studiespesialisering", ID: "Idrettsfag", MK: "Medier og kommunikasjon", MDD: "Musikk, dans og drama", KDA: "Kunst, design og arkitektur",
    HO: "Helse- og oppvekstfag", TP: "Teknologi- og industrifag", EL: "Elektro og datateknologi", BA: "Bygg- og anleggsteknikk",
    SR: "Salg, service og reiseliv", RM: "Restaurant- og matfag", NA: "Naturbruk", IM: "Informasjonsteknologi og medieproduksjon"
  };
  NS.PROGRAM = PROGRAM;

  // [id, navn, kommune, eier, elever, målform, programmer, miljø, faglig, bidrag, inntak]
  const VGS = [
    ["tindvik-vgs", "Tindvik videregående skole", "tindvik", "off", 842, "Bokmål", ["ST", "ID", "MK"], 0.6, 0.5, 0.9, 0.7],
    ["bjornevik-vgs", "Bjørnevik videregående skole", "tindvik", "off", 1120, "Bokmål", ["HO", "TP", "EL", "BA", "SR"], -0.2, -0.6, 0.7, -1.0],
    ["steinvoll-gym", "Steinvoll gymnas", "tindvik", "priv", 312, "Bokmål", ["ST"], 1.4, 1.3, 0.3, 1.5],
    ["furulia-vgs", "Furulia videregående skole", "tindvik", "off", 688, "Bokmål", ["ST", "MDD", "KDA"], 0.3, 0.8, -0.4, 1.1],
    ["havstad-vgs", "Havstad videregående skole", "havstad", "off", 930, "Bokmål", ["ST", "HO", "EL", "IM", "RM"], -0.5, -0.2, -0.9, -0.3],
    ["asgrenda-vgs", "Åsgrenda videregående skole", "havstad", "off", 415, "Bokmål", ["ST", "ID"], 0.9, 0.1, 0.2, 0.0],
    ["rognhaug-vgs", "Rognhaug vidaregåande skule", "rognes", "off", 228, "Nynorsk", ["ST", "HO", "NA"], 1.1, -0.1, 1.2, -0.6],
    ["kvitnes-real", "Kvitnes realfagsgymnas", "lysvik", "priv", 264, "Bokmål", ["ST"], 1.0, 1.6, 0.8, 1.8],
    ["djupasen-vgs", "Djupåsen videregående skole", "lysvik", "off", 1040, "Bokmål", ["ST", "HO", "TP", "EL", "BA", "SR"], -0.8, -0.4, -0.3, -0.5],
    ["lovlia-vgs", "Løvlia videregående skole", "lysvik", "off", 590, "Bokmål", ["ST", "MK", "ID"], 0.1, 0.4, 0.1, 0.6],
    ["sjobakken-vgs", "Sjøbakken videregående skole", "furuvik", "off", 470, "Bokmål", ["ST", "HO", "TP"], 0.2, -0.3, 0.5, -0.4],
    ["makeskjaer-mar", "Måkeskjær maritime videregående skole", "vindnes", "off", 164, "Nynorsk", ["TP", "NA"], 1.3, -0.7, 1.5, -1.2],
    ["elvenes-vgs", "Elvenes vidaregåande skule", "furuvik", "off", 352, "Nynorsk", ["ST", "HO", "EL"], 0.4, 0.0, -0.1, -0.1],
    ["blafjell-vgs", "Blåfjell videregående skole", "brattvoll", "off", 780, "Bokmål", ["ST", "ID", "HO", "BA"], -0.1, 0.2, 0.4, 0.2],
    ["nordtangen-vgs", "Nordtangen videregående skole", "brattvoll", "off", 905, "Bokmål", ["TP", "EL", "BA", "RM", "SR", "HO"], -1.1, -1.0, -0.6, -1.3],
    ["sorasen-vgs", "Søråsen videregående skole", "brattvoll", "off", 610, "Bokmål", ["ST", "MDD"], 0.5, 0.9, 0.0, 1.0],
    ["vikebukt-vgs", "Vikebukt videregående skole", "slettmo", "off", 296, "Bokmål", ["ST", "HO", "NA"], 0.7, -0.2, 0.6, -0.5],
    ["tjernli-vgs", "Tjernli videregående skole", "slettmo", "off", 388, "Bokmål", ["ST", "TP", "EL"], -0.3, 0.1, -1.1, 0.1],
    ["ospelund-gym", "Ospelund kristne gymnas", "havstad", "priv", 186, "Bokmål", ["ST", "HO"], 1.5, 0.3, 0.4, 0.2],
    ["hegrenes-vgs", "Hegrenes videregående skole", "lysvik", "off", 720, "Bokmål", ["ST", "KDA", "IM"], -0.4, 0.6, -0.5, 0.8],
    ["skarvoy-vgs", "Skarvøy vidaregåande skule", "vindnes", "off", 92, "Nynorsk", ["ST", "NA"], 0.8, -0.4, 0.3, -0.8],
    ["lomtjern-vgs", "Lomtjern videregående skole", "rognes", "off", 205, "Bokmål", ["HO", "BA", "TP"], 0.0, -0.9, 0.1, -1.4],
    ["rypefjell-vgs", "Rypefjell videregående skole", "brattvoll", "off", 540, "Bokmål", ["ST", "ID", "SR"], -0.6, -0.1, -0.2, 0.0],
    ["ternevik-tig", "Ternevik toppidrettsgymnas", "lysvik", "priv", 148, "Bokmål", ["ID", "ST"], 1.2, 0.4, 0.6, 0.5]
  ];
  // [id, navn, kommune, eier, elever, målform, trinn, miljø, faglig, bidrag, bakgrunn]
  const GS = [
    ["tindvik-us", "Tindvik ungdomsskole", "tindvik", "off", 486, "Bokmål", "8–10", 0.2, 0.6, 0.5, 0.6],
    ["havnes-skole", "Havnes skole", "tindvik", "off", 412, "Bokmål", "1–7", 0.7, 0.4, 0.3, 0.5],
    ["lyngasen-skole", "Lyngåsen skole", "tindvik", "off", 638, "Bokmål", "1–10", -0.3, -0.5, 0.8, -0.9],
    ["fururabben-bs", "Fururabben barneskole", "tindvik", "off", 296, "Bokmål", "1–7", 1.0, 0.9, -0.2, 1.2],
    ["steinvika-us", "Steinvika ungdomsskole", "tindvik", "off", 372, "Bokmål", "8–10", -0.6, 0.2, -0.7, 0.7],
    ["lovnes-mont", "Løvnes Montessoriskole", "tindvik", "priv", 118, "Bokmål", "1–10", 1.4, 0.5, 0.4, 0.8],
    ["makevik-skole", "Måkevik skole", "havstad", "off", 344, "Bokmål", "1–7", 0.1, -0.2, 0.2, -0.3],
    ["bjorkenes-skole", "Bjørkenes skole", "havstad", "off", 520, "Bokmål", "1–10", -0.4, -0.3, -0.5, -0.2],
    ["asvoll-skole", "Åsvoll skole", "havstad", "off", 188, "Bokmål", "1–7", 0.9, 0.1, 0.9, -0.4],
    ["storneset-us", "Storneset ungdomsskole", "havstad", "off", 402, "Bokmål", "8–10", 0.0, -0.6, 0.1, -0.8],
    ["rognlia-skule", "Rognlia skule", "rognes", "off", 142, "Nynorsk", "1–10", 1.1, 0.0, 1.1, -0.5],
    ["djupnes-opp", "Djupnes oppvekstsenter", "rognes", "off", 38, "Nynorsk", "1–7", 1.3, 0.3, 0.0, 0.0],
    ["kvitasen-skole", "Kvitåsen skole", "lysvik", "off", 560, "Bokmål", "1–7", -0.2, 0.7, 0.1, 1.0],
    ["sjovoll-skole", "Sjøvoll skole", "lysvik", "off", 455, "Bokmål", "1–10", -0.9, -0.8, -0.3, -1.1],
    ["nordasen-us", "Nordåsen ungdomsskole", "lysvik", "off", 510, "Bokmål", "8–10", 0.4, 0.9, 0.6, 0.9],
    ["lomvik-int", "Lomvik internasjonale skole", "lysvik", "priv", 204, "Engelsk", "1–10", 0.8, 1.2, 0.2, 1.6],
    ["elvelia-skule", "Elvelia skule", "furuvik", "off", 226, "Nynorsk", "1–7", 0.5, -0.1, 0.4, -0.3],
    ["blavika-skole", "Blåvika skole", "furuvik", "off", 318, "Bokmål", "1–10", -0.1, 0.1, -0.9, 0.3],
    ["skarvnes-skole", "Skarvnes skole", "vindnes", "off", 96, "Nynorsk", "1–10", 0.6, -0.4, 0.7, -0.7],
    ["sorvoll-skole", "Sørvoll skole", "brattvoll", "off", 430, "Bokmål", "1–7", 0.3, 0.3, -0.1, 0.4],
    ["hegrelia-us", "Hegrelia ungdomsskole", "brattvoll", "off", 468, "Bokmål", "8–10", -0.7, -0.2, -0.4, 0.0],
    ["tjernvik-skole", "Tjernvik skole", "brattvoll", "off", 276, "Bokmål", "1–7", -0.5, -0.7, 0.5, -1.0],
    ["ospenes-skole", "Ospenes skole", "slettmo", "off", 164, "Bokmål", "1–10", 0.2, 0.0, 0.3, -0.2],
    ["rypelia-skole", "Rypelia skole", "slettmo", "off", 232, "Bokmål", "1–7", -1.0, -0.5, -0.6, -0.6]
  ];

  const ADRESSER = ["Skolegata 12", "Fjordveien 48", "Kirkebakken 3", "Lyngveien 21", "Strandgata 7", "Åsveien 15", "Elvegata 30", "Parkveien 9", "Bryggeveien 4", "Myrveien 62"];

  function historikk(r, sluttverdi, sd, def) {
    const ut = [sluttverdi];
    for (let i = 0; i < 4; i++) ut.unshift(ut[0] - normal(r) * sd * 0.6 - (def.trend || 0));
    return ut.map((v) => rund(klem(v, def.min, def.max), def.des));
  }

  function bygg(rad, slag) {
    const [id, navn, kommune, eier, elever, maalform, ekstra, zM, zF, zB, zG] = rad;
    const r = lagRng(id);
    const kom = NS.KOMMUNER.find((k) => k.id === kommune);
    const s = { id, navn, slag, kommune, kommunenavn: kom.navn, fylke: kom.fylke, eier, elever, maalform, v: {}, hist: {}, bidrag: {}, skjermet: {} };
    s.adresse = ADRESSER[Math.floor(r() * ADRESSER.length)] + ", " + (1000 + Math.floor(r() * 8000)) + " " + kom.navn;
    s.orgnr = "9" + String(10000000 + Math.floor(r() * 89999999));
    s.nettsted = "www." + id.replace(/-/g, "") + ".example";
    if (slag === "vgs") { s.programmer = ekstra; s.trinn = "Vg1–Vg3"; } else { s.trinn = ekstra + ". trinn"; s.harB = /^1/.test(ekstra); s.harU = /10$/.test(ekstra); }
    s.elevhist = [0, 0, 0, 0, elever]; for (let i = 3; i >= 0; i--) s.elevhist[i] = Math.round(s.elevhist[i + 1] * (1 - normal(r) * 0.025 - 0.004));
    const liten = elever < 60;

    const sett = (nokkel, z, stoy) => {
      const d = NS.IND[nokkel];
      const retning = d.lavBedre ? -1 : 1;
      const v = klem(d.land + retning * d.sd * (z + normal(r) * (stoy == null ? 0.45 : stoy)), d.min + (d.max - d.min) * 0.03, d.max - (d.max - d.min) * 0.02);
      s.v[nokkel] = rund(v, d.des);
      s.hist[nokkel] = historikk(r, s.v[nokkel], d.sd, d);
    };
    const settBidrag = (nokkel, z) => {
      const d = NS.IND[nokkel];
      const est = d.sd * (z + normal(r) * 0.3);
      const bredde = d.sd * klem(22 / Math.sqrt(elever), 0.55, 2.6);
      s.bidrag[nokkel] = { est: rund(est, d.des), lo: rund(est - bredde, d.des), hi: rund(est + bredde, d.des) };
      s.v[nokkel] = s.bidrag[nokkel].est;
      s.hist[nokkel] = historikk(r, s.v[nokkel], d.sd * 1.4, d);
    };

    NS.ELEVIND.forEach((k) => sett(k, zM));
    s.v.miljo = rund(NS.ELEVIND.reduce((a, k) => a + s.v[k], 0) / NS.ELEVIND.length, 2);
    s.hist.miljo = [0, 1, 2, 3, 4].map((i) => rund(NS.ELEVIND.reduce((a, k) => a + s.hist[k][i], 0) / NS.ELEVIND.length, 2));
    sett("mobbing", zM, 0.7);
    s.svarprosent = Math.round(klem(86 + normal(r) * 6, 62, 99));
    if (slag === "vgs") {
      sett("standpunkt", zF * 0.6 + zG * 0.5); sett("eksamen", zF * 0.6 + zG * 0.5, 0.6);
      sett("overgang", zF * 0.6 + zG * 0.3); sett("sluttet", zF * 0.5 + zG * 0.4, 0.6); sett("fravaer", zM * 0.3 + zF * 0.3, 0.7);
      s.poenggrenser = s.programmer.map((p) => {
        const grunn = { ST: 41, ID: 43, MK: 40, MDD: 42, KDA: 39, HO: 36, TP: 33, EL: 40, BA: 31, SR: 30, RM: 29, NA: 32, IM: 41 }[p];
        const alle = eier === "priv" ? false : r() < 0.18 && zG < 0;
        return { kode: p, navn: PROGRAM[p], plasser: Math.round((elever / s.programmer.length / 3) / 15) * 15 || 15, grense: alle ? null : rund(klem(grunn + zG * 3.4 + normal(r) * 1.2, 24, 54), 1) };
      });
    } else {
      if (s.harU) { sett("fravaer", zM * 0.3 + zF * 0.3, 0.7); sett("gsp", zF * 0.6 + zG * 0.6); sett("eks10", zF * 0.5 + zG * 0.5, 0.7); sett("np8les", zG * 0.8 + zF * 0.2); sett("np8reg", zG * 0.8 + zF * 0.2); sett("np9les", zG * 0.6 + zF * 0.4); settBidrag("bidragU", zB); }
      if (s.harB) { sett("np5les", zG * 0.7 + zF * 0.3); sett("np5reg", zG * 0.7 + zF * 0.3); sett("np5eng", zG * 0.7 + zF * 0.3); settBidrag("bidragB", zB * 0.9); }
      sett("laerertett", -0.3 + (elever < 150 ? -0.9 : 0.3), 0.6); sett("kompetanse", zF * 0.3, 0.7); sett("spesund", -zG * 0.4, 0.8);
      // Mestringsnivåer på nasjonale prøver (andeler i prosent, summerer til 100)
      const niva = (z, n) => { const basis = n === 3 ? [24, 52, 24] : [9, 20, 40, 21, 10]; const vekt = basis.map((b, i) => b * Math.exp(z * 0.42 * (i - (n - 1) / 2))); const sum = vekt.reduce((a, b) => a + b, 0); const p = vekt.map((v) => Math.round((v / sum) * 100)); p[Math.floor(n / 2)] += 100 - p.reduce((a, b) => a + b, 0); return p; };
      if (s.harB) s.niva5 = { les: niva(zG * 0.7 + zF * 0.3, 3), reg: niva(zG * 0.6 + zF * 0.4, 3) };
      if (s.harU) s.niva8 = { les: niva(zG * 0.8 + zF * 0.2, 5), reg: niva(zG * 0.7 + zF * 0.3, 5) };
      if (liten) { ["np5les", "np5reg", "np5eng", "mobbing", "bidragB"].forEach((k) => (s.skjermet[k] = true)); s.niva5 = null; }
    }
    if (slag === "vgs") { const g = s.poenggrenser.filter((p) => p.grense != null); s.grunnlag = g.length ? rund(g.reduce((x, p) => x + p.grense, 0) / g.length, 1) : 30; }
    if (elever < 100 && slag === "vgs") { s.skjermet.eksamen = true; s.skjermet.mobbing = true; }
    return s;
  }

  NS.SKOLER = VGS.map((r) => bygg(r, "vgs")).concat(GS.map((r) => bygg(r, "gs")));
  NS.skole = (id) => NS.SKOLER.find((s) => s.id === id);
  NS.kommune = (id) => NS.KOMMUNER.find((k) => k.id === id);
  NS.harTall = (s, k) => s.v[k] != null && !s.skjermet[k];

  /* Kommunesnitt: elevvektet snitt av eksempelskolene i kommunen. */
  NS.kommunesnitt = function (kommuneId, slag, nokkel) {
    const liste = NS.SKOLER.filter((s) => s.kommune === kommuneId && s.slag === slag && NS.harTall(s, nokkel));
    if (liste.length < 2) return null;
    const vekt = liste.reduce((a, s) => a + s.elever, 0);
    return rund(liste.reduce((a, s) => a + s.v[nokkel] * s.elever, 0) / vekt, NS.IND[nokkel].des);
  };
  NS.landhist = function (nokkel) { const d = NS.IND[nokkel]; const r = lagRng("land-" + nokkel); return historikk(r, d.land, d.sd * 0.25, d); };

  /* Lignende skoler: samme skoleslag, nærmest i elevgrunnlag og størrelse. */
  NS.lignende = function (s, antall) {
    const g = (x) => (x.slag === "vgs" ? x.grunnlag : x.harU ? x.v.np8les : x.v.np5les) || 0;
    return NS.SKOLER.filter((x) => x.slag === s.slag && x.id !== s.id && (s.slag === "vgs" || x.harU === s.harU || x.harB === s.harB))
      .map((x) => ({ x, d: Math.abs(g(x) - g(s)) / 3 + Math.abs(Math.log(x.elever / s.elever)) }))
      .sort((a, b) => a.d - b.d).slice(0, antall || 4).map((o) => o.x);
  };

  NS.eiertekst = (s) => (s.eier === "priv" ? "Privat" : s.slag === "vgs" ? "Offentlig (fylkeskommunal)" : "Offentlig (kommunal)");
  NS.slagtekst = (s) => (s.slag === "vgs" ? "Videregående skole" : s.harB && s.harU ? "Barne- og ungdomsskole" : s.harU ? "Ungdomsskole" : "Barneskole");
})();
