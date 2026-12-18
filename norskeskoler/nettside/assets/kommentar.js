/* Kommentarfunksjon for høringsrunden. Ikke en del av designet.
   Hver seksjon som er merket med data-km får en «Kommenter»-knapp. Kommentarene lagres i nettleseren
   til den som skriver, og leveres slik kommentar-oppsett.js sier: til et skjema, som e-post, eller ved kopiering. */
(function () {
  "use strict";
  const O = Object.assign({ versjon: "utkast-1", levering: "epost", epost: { til: "" }, skjema: { url: "", felt: {} } }, window.KOMMENTAR_OPPSETT || {});
  const NOKKEL = "ns-forslag-kommentarer-v1", NAVN = "ns-forslag-navn";
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const side = document.body.dataset.side || "ukjent";
  const SIDENAVN = { om: "Om forslaget", forside: "Forside", skole: "Skoleside", lister: "Lister", sammenlign: "Sammenlign", kommune: "Kommuneside", omtallene: "Om tallene", dataforslag: "Dataforslag" };
  const TYPER = { ros: "Dette liker jeg", forslag: "Forslag", sporsmal: "Spørsmål", feil: "Feil eller mangel" };
  const skjemaKlart = O.levering === "skjema" && O.skjema && O.skjema.url;

  let minne = [];
  function hent() { try { return JSON.parse(localStorage.getItem(NOKKEL) || "[]"); } catch (e) { return minne; } }
  function lagre(l) { minne = l; try { localStorage.setItem(NOKKEL, JSON.stringify(l)); } catch (e) {} }
  function hentNavn() { try { return localStorage.getItem(NAVN) || ""; } catch (e) { return ""; } }

  let panel, valgt = "", redigerer = null;

  function seksjoner() { return $$("[data-km]").map((el) => ({ id: el.dataset.km, tittel: el.dataset.kmTittel || el.dataset.km, el })); }

  function merk() {
    const alle = hent(), her = alle.filter((k) => k.side === side);
    seksjoner().forEach((s) => {
      let b = $(":scope > .km-knapp", s.el);
      if (!b) {
        b = document.createElement("button"); b.type = "button"; b.className = "km-knapp"; b.dataset.kmFor = s.id;
        b.setAttribute("aria-label", "Kommenter: " + s.tittel);
        b.innerHTML = '<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h14v10H9l-4 3v-3H3Z"/></svg><span class="km-tekst">Kommenter</span><span class="km-n" hidden></span>';
        s.el.appendChild(b);
      }
      const n = her.filter((k) => k.seksjon === s.id).length, merke = $(".km-n", b);
      merke.hidden = !n; merke.textContent = n; b.classList.toggle("har", n > 0);
    });
    $$("[data-km-antall]").forEach((el) => (el.textContent = alle.length));
  }

  function byggPanel() {
    panel = document.createElement("aside");
    panel.className = "km-panel"; panel.setAttribute("aria-label", "Kommentarer til utkastet"); panel.hidden = true;
    panel.innerHTML =
      '<header><h2>Kommentarer til utkastet</h2><button type="button" data-km-lukk aria-label="Lukk">×</button></header>' +
      '<div class="km-kropp">' +
      '<form class="km-skjema" novalidate>' +
      '<div class="felt"><label for="km-navn">Navnet ditt</label><input type="text" id="km-navn" autocomplete="name" required></div>' +
      '<div class="felt"><label for="km-seksjon">Hva gjelder det?</label><select id="km-seksjon"></select></div>' +
      '<div class="felt"><span class="etikett">Type</span><div class="km-typer">' + Object.keys(TYPER).map((k, i) => '<label><input type="radio" name="km-type" value="' + k + '"' + (i === 1 ? " checked" : "") + "><span>" + TYPER[k] + "</span></label>").join("") + "</div></div>" +
      '<div class="felt"><label for="km-tekst">Kommentar</label><textarea id="km-tekst" required placeholder="Hva tenker du? Skriv så kort eller langt du vil."></textarea></div>' +
      '<div class="rad" style="--gap:8px"><button class="knapp knapp--primar knapp--liten" type="submit" id="km-lagre">Lagre kommentar</button><button class="knapp knapp--tekst knapp--liten" type="button" id="km-avbryt" hidden>Avbryt</button></div>' +
      '<p class="km-melding" role="status" aria-live="polite"></p></form>' +
      '<div><h3 style="font-size:.95rem;margin-bottom:10px">Dine kommentarer <span class="mikro" id="km-teller"></span></h3><ul class="km-liste"></ul><p class="mikro" id="km-tom">Du har ikke skrevet noen kommentarer ennå. Hold pekeren over en del av siden og trykk «Kommenter», eller skriv om hele siden her.</p></div>' +
      "</div>" +
      '<div class="km-fot"><p class="liten" id="km-hvordan"></p><div class="rad"><button class="knapp knapp--primar knapp--liten" type="button" id="km-send"></button><button class="knapp knapp--sekundar knapp--liten" type="button" id="km-kopier">Kopier alle</button></div><p class="km-melding" id="km-fotmelding" role="status" aria-live="polite"></p></div>';
    document.body.appendChild(panel);

    $("[data-km-lukk]", panel).addEventListener("click", lukk);
    $(".km-skjema", panel).addEventListener("submit", lagreKommentar);
    $("#km-avbryt", panel).addEventListener("click", () => { redigerer = null; $("#km-tekst", panel).value = ""; tegnPanel(); });
    $("#km-seksjon", panel).addEventListener("change", (e) => { valgt = e.target.value; marker(); });
    $("#km-kopier", panel).addEventListener("click", kopier);
    $("#km-send", panel).addEventListener("click", send);
    $(".km-liste", panel).addEventListener("click", (e) => {
      const b = e.target.closest("button[data-id]"); if (!b) return;
      const alle = hent(), k = alle.find((x) => x.id === b.dataset.id); if (!k) return;
      if (b.dataset.h === "slett") { lagre(alle.filter((x) => x.id !== k.id)); if (redigerer === k.id) redigerer = null; tegnPanel(); merk(); }
      else if (b.dataset.h === "endre") { redigerer = k.id; if (k.side === side) valgt = k.seksjon; tegnPanel(); $("#km-tekst", panel).value = k.tekst; const r = $('input[name="km-type"][value="' + k.type + '"]', panel); if (r) r.checked = true; $("#km-tekst", panel).focus(); }
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && panel.classList.contains("apen")) lukk(); });
  }

  function marker() { $$("[data-km].km-aktiv").forEach((el) => el.classList.remove("km-aktiv")); if (!panel.classList.contains("apen")) return; const s = seksjoner().find((x) => x.id === valgt); if (s) s.el.classList.add("km-aktiv"); }

  function tegnPanel() {
    const alle = hent(), usendt = alle.filter((k) => !k.sendt);
    $("#km-navn", panel).value = $("#km-navn", panel).value || hentNavn();
    $("#km-seksjon", panel).innerHTML = '<option value="">Hele siden: ' + esc(SIDENAVN[side] || side) + "</option>" + seksjoner().map((s) => '<option value="' + esc(s.id) + '"' + (s.id === valgt ? " selected" : "") + ">" + esc(s.tittel) + "</option>").join("");
    $("#km-lagre", panel).textContent = redigerer ? "Lagre endringen" : skjemaKlart ? "Send kommentar" : "Lagre kommentar";
    $("#km-avbryt", panel).hidden = !redigerer;
    $("#km-teller", panel).textContent = alle.length ? "(" + alle.length + ")" : "";
    $("#km-tom", panel).hidden = alle.length > 0;
    $(".km-liste", panel).innerHTML = alle.slice().reverse().map((k) =>
      '<li><div class="km-hvor"><span>' + esc((SIDENAVN[k.side] || k.side) + (k.seksjonstittel ? " › " + k.seksjonstittel : "")) + '</span><span class="km-status' + (k.sendt ? " km-status--sendt" : "") + '">' + (k.sendt ? "Sendt" : "Ikke sendt") + "</span></div>" +
      "<p><b>" + esc(TYPER[k.type] || "") + ":</b> " + esc(k.tekst) + '</p><div class="km-handl"><button type="button" data-h="endre" data-id="' + k.id + '">Endre</button><button type="button" data-h="slett" data-id="' + k.id + '">Slett</button></div></li>').join("");
    const send = $("#km-send", panel), hvordan = $("#km-hvordan", panel);
    if (skjemaKlart) { hvordan.textContent = "Kommentarene sendes inn med en gang du lagrer dem. Du trenger ikke gjøre noe mer."; send.hidden = usendt.length === 0; send.textContent = "Send " + usendt.length + " på nytt"; }
    else { hvordan.textContent = "Når du er ferdig, sender du alle kommentarene samlet som én e-post" + (O.epost.til ? "." : " til den som ba deg om innspill."); send.hidden = false; send.textContent = "Send på e-post (" + usendt.length + ")"; send.disabled = usendt.length === 0; }
    $("#km-kopier", panel).disabled = alle.length === 0;
    marker();
  }

  function apne(seksjonId) {
    valgt = seksjonId || ""; redigerer = null; panel.hidden = false;
    requestAnimationFrame(() => { panel.classList.add("apen"); document.body.classList.add("km-apen", "km-vis"); tegnPanel(); ($("#km-navn", panel).value ? $("#km-tekst", panel) : $("#km-navn", panel)).focus(); });
  }
  function lukk() { panel.classList.remove("apen"); document.body.classList.remove("km-apen", "km-vis"); marker(); setTimeout(() => { if (!panel.classList.contains("apen")) panel.hidden = true; }, 250); }

  function melding(sel, tekst, feil) { const el = $(sel, panel); el.textContent = tekst; el.classList.toggle("feil", !!feil); if (tekst) setTimeout(() => { if (el.textContent === tekst) el.textContent = ""; }, 6000); }

  function lagreKommentar(e) {
    e.preventDefault();
    const navn = $("#km-navn", panel).value.trim(), tekst = $("#km-tekst", panel).value.trim();
    if (!navn) { melding(".km-skjema .km-melding", "Skriv navnet ditt, så vi vet hvem innspillet kommer fra.", true); $("#km-navn", panel).focus(); return; }
    if (!tekst) { melding(".km-skjema .km-melding", "Skriv en kommentar først.", true); $("#km-tekst", panel).focus(); return; }
    try { localStorage.setItem(NAVN, navn); } catch (err) {}
    const type = ($('input[name="km-type"]:checked', panel) || {}).value || "forslag";
    const s = seksjoner().find((x) => x.id === valgt);
    const alle = hent();
    let k = redigerer && alle.find((x) => x.id === redigerer);
    if (k) { k.tekst = tekst; k.type = type; k.navn = navn; k.sendt = false; if (k.side === side) { k.seksjon = valgt; k.seksjonstittel = s ? s.tittel : ""; } }
    else { k = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), navn, side, seksjon: valgt, seksjonstittel: s ? s.tittel : "", type, tekst, tid: new Date().toISOString(), url: location.pathname.split("/").pop() + location.search, versjon: O.versjon, sendt: false }; alle.push(k); }
    lagre(alle); redigerer = null; $("#km-tekst", panel).value = "";
    if (skjemaKlart) sendSkjema([k]).then((ok) => { tegnPanel(); merk(); melding(".km-skjema .km-melding", ok ? "Takk! Kommentaren er sendt." : "Kommentaren er lagret her, men ble ikke sendt. Prøv «Send på nytt» nederst.", !ok); });
    else { tegnPanel(); merk(); melding(".km-skjema .km-melding", "Lagret. Husk å sende kommentarene når du er ferdig."); }
  }

  function somTekst(liste) {
    const navn = (liste[0] && liste[0].navn) || hentNavn();
    return "Kommentarer til forslaget for nye norskeskoler.no (" + O.versjon + ")\nFra: " + navn + "\n\n" +
      liste.map((k, i) => (i + 1) + ". [" + (SIDENAVN[k.side] || k.side) + (k.seksjonstittel ? " › " + k.seksjonstittel : "") + "] " + (TYPER[k.type] || "") + "\n" + k.tekst + "\n(" + k.url + ")").join("\n\n") + "\n";
  }

  function sendSkjema(liste) {
    const f = O.skjema.felt || {};
    return Promise.all(liste.map((k) => {
      const data = new URLSearchParams();
      const sett = (felt, verdi) => { if (felt) data.append(felt, verdi || ""); };
      sett(f.navn, k.navn); sett(f.side, SIDENAVN[k.side] || k.side); sett(f.seksjon, k.seksjonstittel || "Hele siden"); sett(f.type, TYPER[k.type] || k.type); sett(f.tekst, k.tekst); sett(f.lenke, k.url); sett(f.versjon, k.versjon);
      return fetch(O.skjema.url, { method: "POST", mode: "no-cors", body: data }).then(() => { k.sendt = true; return true; }).catch(() => false);
    })).then((svar) => { const alle = hent(); liste.forEach((k) => { const x = alle.find((y) => y.id === k.id); if (x) x.sendt = k.sendt; }); lagre(alle); return svar.every(Boolean); });
  }

  function send() {
    const alle = hent(), usendt = alle.filter((k) => !k.sendt);
    if (!usendt.length) return;
    if (skjemaKlart) { sendSkjema(usendt).then((ok) => { tegnPanel(); melding("#km-fotmelding", ok ? "Alt er sendt. Takk!" : "Noe ble ikke sendt. Sjekk nettforbindelsen og prøv igjen.", !ok); }); return; }
    const emne = "[norskeskoler-forslag] Kommentarer fra " + (usendt[0].navn || hentNavn());
    let kropp = somTekst(usendt);
    if (kropp.length > 1700) kropp = kropp.slice(0, 1650) + "\n\n[Teksten ble for lang for e-postlenken. Bruk «Kopier alle» og lim inn resten.]";
    location.href = "mailto:" + encodeURIComponent(O.epost.til || "") + "?subject=" + encodeURIComponent(emne) + "&body=" + encodeURIComponent(kropp);
    setTimeout(() => {
      if (confirm("Ble e-posten sendt?\n\nVelg OK for å merke kommentarene som sendt. Velg Avbryt hvis e-postprogrammet ikke åpnet seg. Da kan du bruke «Kopier alle» og lime dem inn i en e-post selv.")) { usendt.forEach((k) => (k.sendt = true)); lagre(alle); tegnPanel(); melding("#km-fotmelding", "Takk for innspillene!"); }
    }, 1200);
  }

  function kopier() {
    const tekst = somTekst(hent());
    const ferdig = () => melding("#km-fotmelding", "Kopiert. Lim inn i en e-post eller melding.");
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tekst).then(ferdig, reserve); else reserve();
    function reserve() { const t = document.createElement("textarea"); t.value = tekst; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); ferdig(); } catch (e) { melding("#km-fotmelding", "Klarte ikke å kopiere automatisk.", true); } t.remove(); }
  }

  function start() {
    if (panel) { merk(); return; }
    byggPanel(); merk();
    document.addEventListener("click", (e) => {
      const b = e.target.closest(".km-knapp"); if (b) { e.preventDefault(); e.stopPropagation(); apne(b.dataset.kmFor); return; }
      if (e.target.closest("[data-km-apne]")) { panel.classList.contains("apen") ? lukk() : apne(""); }
    });
  }
  document.addEventListener("ns:klar", start);
  document.addEventListener("ns:tegnet", () => panel && merk());
})();
