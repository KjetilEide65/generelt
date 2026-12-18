/* Felles for alle sidene i designutkastet: ramme (topp, bunn, utkast-stripe), søk, diagrammer og verktøytips. */
(function () {
  "use strict";
  const NS = (window.NS = window.NS || {});
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const klem = (v, a, b) => Math.max(a, Math.min(b, v));
  NS.$ = $; NS.$$ = $$; NS.esc = esc;

  NS.tall = function (v, des, fortegn) {
    if (v == null || isNaN(v)) return "–";
    const t = Math.abs(v).toLocaleString("nb-NO", { minimumFractionDigits: des || 0, maximumFractionDigits: des || 0 });
    return (v < 0 ? "−" : fortegn && v > 0 ? "+" : "") + t;
  };
  NS.verdi = function (s, k, medEnhet) {
    const d = NS.IND[k];
    if (!NS.harTall(s, k)) return "–";
    const t = NS.tall(s.v[k], d.des, d.fortegn);
    return medEnhet && d.enhet === "%" ? t + " %" : t;
  };

  /* Over, under eller på nivå med landet. Terskel: en halv standardspredning mellom skoler. */
  NS.sml = function (s, k) {
    const d = NS.IND[k];
    if (!NS.harTall(s, k)) return { kode: "ingen", tekst: "For få elever til å vise tall" };
    const diff = s.v[k] - d.land;
    if (Math.abs(diff) < d.sd * 0.5) return { kode: "lik", tegn: "=", tekst: "På nivå med landet" };
    return diff > 0 ? { kode: "over", tegn: "↑", tekst: (d.lavBedre ? "Høyere enn" : "Over") + " landet" } : { kode: "under", tegn: "↓", tekst: (d.lavBedre ? "Lavere enn" : "Under") + " landet" };
  };
  NS.bidragtekst = function (b) {
    if (!b) return { kode: "ingen", kort: "Ikke beregnet", lang: "Skolebidraget er ikke beregnet for denne skolen." };
    if (b.lo > 0) return { kode: "over", kort: "Over forventet", lang: "Elevene gjør det bedre enn forventet ut fra utgangspunktet sitt." };
    if (b.hi < 0) return { kode: "under", kort: "Under forventet", lang: "Elevene gjør det svakere enn forventet ut fra utgangspunktet sitt." };
    return { kode: "lik", kort: "Som forventet", lang: "Elevene gjør det omtrent som forventet ut fra utgangspunktet sitt." };
  };

  /* ---------- Ramme ---------- */
  NS.SIDER = [
    { id: "om", href: "index.html", navn: "Om forslaget" },
    { id: "forside", href: "forside.html", navn: "Forside" },
    { id: "skole", href: "skole.html", navn: "Skoleside" },
    { id: "lister", href: "lister.html", navn: "Lister" },
    { id: "sammenlign", href: "sammenlign.html", navn: "Sammenlign" },
    { id: "kommune", href: "kommune.html", navn: "Kommuneside" },
    { id: "omtallene", href: "om-tallene.html", navn: "Om tallene" },
    { id: "dataforslag", href: "dataforslag.html", navn: "Dataforslag" }
  ];
  const LOGO = '<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="8" fill="#1B4B8F"/><path d="M7.5 15.5 17 8l9.5 7.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="10" y="19" width="3.4" height="7" rx="1" fill="#fff"/><rect x="15.3" y="16.5" width="3.4" height="9.5" rx="1" fill="#fff"/><rect x="20.6" y="21" width="3.4" height="5" rx="1" fill="#fff"/></svg>';
  const SOKIKON = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="m14 14 4 4"/></svg>';
  NS.SOKIKON = SOKIKON;

  function ramme() {
    const side = document.body.dataset.side || "";
    const utkast = document.createElement("div");
    utkast.className = "utkast";
    utkast.innerHTML =
      '<div class="utkast__inn"><span class="utkast__merke">Utkast</span>' +
      '<span class="utkast__tekst"><strong>Forslag til nye norskeskoler.no</strong><span class="utkast__ekstra"> · Skoler, steder og tall er oppdiktet</span></span>' +
      '<nav class="utkast__nav" aria-label="Sidene i utkastet">' +
      NS.SIDER.map((s) => '<a href="' + s.href + '"' + (s.id === side ? ' aria-current="page"' : "") + ">" + s.navn + "</a>").join("") +
      '</nav><button type="button" class="utkast__km" data-km-apne>Kommentarer <span class="km-antall" data-km-antall>0</span></button></div>';
    document.body.prepend(utkast);
    const hopp = document.createElement("a"); hopp.className = "hopp"; hopp.href = "#innhold"; hopp.textContent = "Hopp til innholdet"; document.body.prepend(hopp);
    const maal = () => document.documentElement.style.setProperty("--utkast-h", utkast.offsetHeight + "px");
    maal(); window.addEventListener("resize", maal);

    const topp = $("[data-topp]");
    if (topp) {
      const meny = [["forside", "forside.html", "Finn skole"], ["lister", "lister.html", "Lister"], ["sammenlign", "sammenlign.html", "Sammenlign"], ["omtallene", "om-tallene.html", "Om tallene"]];
      const aktiv = side === "skole" || side === "kommune" ? "forside" : side;
      topp.className = "topp";
      topp.innerHTML = '<div class="ramme topp__inn"><a class="logo" href="forside.html">' + LOGO + "<span>Norske skoler</span></a>" +
        '<nav class="meny" aria-label="Hovedmeny">' + meny.map((m) => '<a href="' + m[1] + '"' + (m[0] === aktiv ? ' aria-current="page"' : "") + ">" + m[2] + "</a>").join("") + "</nav>" +
        (side === "forside" ? "" : '<a class="topp__sok" href="forside.html#sok">' + SOKIKON + "<span>Søk etter skole eller sted</span></a>") + "</div>";
    }
    const bunn = $("[data-bunn]");
    if (bunn) {
      bunn.className = "bunn";
      bunn.innerHTML = '<div class="ramme"><div class="rutenett" style="--min:190px;--gap:32px">' +
        '<div><a class="logo" href="forside.html" style="font-size:1.2rem">' + LOGO.replace(/34/g, "28").replace('viewBox="0 0 28 28"', 'viewBox="0 0 34 34"') + '<span>Norske skoler</span></a><p class="liten dempet" style="margin-top:10px;max-width:22em">Offentlige tall om norske skoler, samlet og forklart. Ingen annonser. Ingen betalt plassering.</p></div>' +
        '<div><h4>Finn skole</h4><ul><li><a href="lister.html?slag=gs">Grunnskoler</a></li><li><a href="lister.html?slag=vgs">Videregående skoler</a></li><li><a href="kommune.html">Kommuner og fylker</a></li><li><a href="sammenlign.html">Sammenlign skoler</a></li></ul></div>' +
        '<div><h4>Om tallene</h4><ul><li><a href="om-tallene.html#kilder">Kilder og oppdateringer</a></li><li><a href="om-tallene.html#lister">Slik lager vi listene</a></li><li><a href="om-tallene.html#usikkerhet">Usikkerhet og små skoler</a></li><li><a href="om-tallene.html#data">Last ned data</a></li></ul></div>' +
        '<div><h4>Om oss</h4><ul><li><a href="om-tallene.html#prinsipper">Prinsippene våre</a></li><li><a href="om-tallene.html#hvem">Hvem står bak</a></li><li><a href="om-tallene.html#feil">Meld feil</a></li><li><a href="om-tallene.html#personvern">Personvern og tilgjengelighet</a></li></ul></div>' +
        '</div><div class="bunn__under"><span>Inneholder data under Norsk lisens for offentlige data (NLOD), tilgjengeliggjort av Utdanningsdirektoratet, og data fra Statistisk sentralbyrå (CC BY 4.0).</span><span>Sist oppdatert ' + NS.OPPDATERT + "</span></div></div>";
    }
  }

  /* ---------- Verktøytips ---------- */
  let tips;
  function visTips(ev) {
    const el = ev.target.closest && ev.target.closest("[data-tips]");
    if (!el) { if (tips) tips.classList.remove("synlig"); return; }
    if (!tips) { tips = document.createElement("div"); tips.className = "tips"; tips.setAttribute("role", "tooltip"); document.body.appendChild(tips); }
    const deler = el.dataset.tips.split(";;");
    tips.innerHTML = "<b>" + esc(deler[0]) + "</b>" + deler.slice(1).map((r) => { const p = r.split("|"); return '<div class="tips__rad"><span>' + esc(p[0]) + "</span><span>" + esc(p[1] || "") + "</span></div>"; }).join("");
    tips.classList.add("synlig");
    const b = el.getBoundingClientRect();
    const x = ev.clientX != null && ev.type !== "focusin" ? ev.clientX : b.left + b.width / 2;
    const y = ev.clientY != null && ev.type !== "focusin" ? ev.clientY : b.top;
    const bredde = tips.offsetWidth, hoyde = tips.offsetHeight;
    tips.style.left = klem(x - bredde / 2, 8, window.innerWidth - bredde - 8) + "px";
    tips.style.top = (y - hoyde - 14 < 8 ? y + 18 : y - hoyde - 14) + "px";
  }
  document.addEventListener("mousemove", visTips);
  document.addEventListener("focusin", visTips);
  document.addEventListener("focusout", () => tips && tips.classList.remove("synlig"));
  document.addEventListener("scroll", () => tips && tips.classList.remove("synlig"), true);

  /* ---------- Diagram: skala med prikk ----------
     o = { def, prikker:[{v, farge, navn}], kommune, kommunenavn, ci:{lo,hi}, spenn:true, tittel } */
  NS.skala = function (o) {
    const d = o.def, pos = (v) => klem(((v - d.min) / (d.max - d.min)) * 100, 0, 100);
    const f = (v) => NS.tall(v, d.des, d.fortegn);
    const lav = d.land - 1.28 * d.sd, hoy = d.land + 1.28 * d.sd;
    const rader = [o.tittel || d.navn].concat(o.prikker.map((p) => p.navn + "|" + f(p.v)));
    if (o.ci) rader.push("Usikkerhet|" + f(o.ci.lo) + " til " + f(o.ci.hi));
    if (o.kommune != null) rader.push((o.kommunenavn || "Kommunen") + "|" + f(o.kommune));
    rader.push((d.fortegn ? "Forventet" : "Landet") + "|" + f(d.land));
    if (o.spenn !== false) rader.push("De fleste skoler|" + f(Math.max(lav, d.min)) + " til " + f(Math.min(hoy, d.max)));
    const label = rader.slice(1).map((r) => r.replace("|", " ")).join(", ");
    let h = '<div class="skala" tabindex="0" role="img" aria-label="' + esc(rader[0] + ": " + label) + '" data-tips="' + esc(rader.join(";;")) + '"><span class="skala__spor"></span>';
    if (o.spenn !== false) h += '<span class="skala__spenn" style="left:' + pos(lav) + "%;width:" + (pos(hoy) - pos(lav)) + '%"></span>';
    h += '<span class="skala__land" style="left:' + pos(d.land) + '%"><i>' + (d.fortegn ? "Forventet" : "Landet " + f(d.land)) + "</i></span>";
    if (o.kommune != null) h += '<span class="skala__kom" style="left:' + pos(o.kommune) + '%"></span>';
    if (o.ci) h += '<span class="skala__ci" style="left:' + pos(o.ci.lo) + "%;width:" + (pos(o.ci.hi) - pos(o.ci.lo)) + '%"></span>';
    o.prikker.forEach((p, i) => { const like = o.prikker.slice(0, i).filter((q) => Math.abs(pos(q.v) - pos(p.v)) < 1.2).length; h += '<span class="skala__prikk" style="left:' + pos(p.v) + "%;--f:" + (p.farge || "var(--skole)") + (like ? ";margin-top:" + like * -9 + "px" : "") + '"></span>'; });
    h += '<span class="skala__ende" style="left:0">' + f(d.min) + '</span><span class="skala__ende" style="right:0">' + f(d.max) + "</span></div>";
    return h;
  };

  /* ---------- Diagram: utvikling over tid ----------
     o = { def, aar, serier:[{navn, data, farge, stiplet}], hoyde } */
  NS.trend = function (o) {
    const B = 360, H = o.hoyde || 150, v = 14, hm = 58, t = 14, b = 24;
    const alle = o.serier.reduce((a, s) => a.concat(s.data.filter((x) => x != null)), []);
    let lav = Math.min.apply(null, alle), hoy = Math.max.apply(null, alle);
    const luft = Math.max((hoy - lav) * 0.25, o.def.sd * 0.6); lav -= luft; hoy += luft;
    const n = o.aar.length, x = (i) => v + (i * (B - v - hm)) / (n - 1), y = (val) => t + (1 - (val - lav) / (hoy - lav)) * (H - t - b);
    const f = (val) => NS.tall(val, o.def.des, o.def.fortegn);
    let s = '<svg viewBox="0 0 ' + B + " " + H + '" role="img" aria-label="' + esc(o.def.navn + " over tid. " + o.serier.map((r) => r.navn + ": " + r.data.map(f).join(", ")).join(". ")) + '">';
    s += '<line x1="' + v + '" x2="' + (B - hm) + '" y1="' + (H - b) + '" y2="' + (H - b) + '" stroke="#DCD7CB"/>';
    [0, n - 1].forEach((i) => { s += '<text x="' + x(i) + '" y="' + (H - 6) + '" font-size="11" fill="#5D6A7C" text-anchor="' + (i ? "end" : "start") + '">' + o.aar[i] + "</text>"; });
    const ender = [];
    o.serier.forEach((r) => {
      const pkt = r.data.map((val, i) => x(i) + "," + y(val)).join(" ");
      s += '<polyline points="' + pkt + '" fill="none" stroke="' + r.farge + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"' + (r.stiplet ? ' stroke-dasharray="4 4"' : "") + "/>";
      if (!r.stiplet) r.data.forEach((val, i) => { s += '<circle cx="' + x(i) + '" cy="' + y(val) + '" r="' + (i === n - 1 ? 4.5 : 3) + '" fill="' + r.farge + '" stroke="#fff" stroke-width="2"/>'; });
      ender.push({ y: y(r.data[n - 1]), tekst: f(r.data[n - 1]), navn: r.kort || r.navn, farge: r.stiplet ? "#5D6A7C" : "#13233A", fet: !r.stiplet });
    });
    ender.sort((a, c) => a.y - c.y);
    for (let i = 1; i < ender.length; i++) if (ender[i].y - ender[i - 1].y < 26) ender[i].y = ender[i - 1].y + 26;
    ender.forEach((e) => {
      s += '<text x="' + (B - hm + 9) + '" y="' + (e.y - 1) + '" font-size="13" font-weight="' + (e.fet ? 650 : 500) + '" fill="' + e.farge + '">' + e.tekst + "</text>";
      s += '<text x="' + (B - hm + 9) + '" y="' + (e.y + 11) + '" font-size="10" fill="#5D6A7C">' + esc(e.navn) + "</text>";
    });
    const felt = (B - v - hm) / (n - 1);
    o.aar.forEach((aar, i) => {
      const rader = [aar].concat(o.serier.map((r) => r.navn + "|" + f(r.data[i])));
      s += '<g class="aarsfelt" tabindex="0" data-tips="' + esc(rader.join(";;")) + '"><line x1="' + x(i) + '" x2="' + x(i) + '" y1="' + t + '" y2="' + (H - b) + '" stroke="#13233A" stroke-width="1"/><rect x="' + (x(i) - felt / 2) + '" y="0" width="' + felt + '" height="' + H + '" fill="transparent"/></g>';
    });
    return s + "</svg>";
  };

  /* ---------- Diagram: fordeling på mestringsnivå ---------- */
  const NIVAFARGER = { 3: ["#9DC8F7", "#338CED", "#0F4A96"], 5: ["#B6D5F8", "#84B9F3", "#338CED", "#1B64BE", "#0E3D7E"] };
  NS.nivaa = function (navn, andeler, landet) {
    const n = andeler.length;
    const rad = (tittel, p) => '<div class="nivaa__rad"><span class="nivaa__navn">' + esc(tittel) + '</span><div class="nivaa__stolpe" role="img" aria-label="' + esc(tittel + ": " + p.map((a, i) => "nivå " + (i + 1) + " " + a + " %").join(", ")) + '">' +
      p.map((a, i) => '<span style="flex:' + a + ";background:" + NIVAFARGER[n][i] + ";color:" + (i >= n / 2 ? "#fff" : "#13233A") + '" data-tips="' + esc(tittel + ";;Mestringsnivå " + (i + 1) + "|" + a + " %") + '">' + (a >= 9 ? a : "") + "</span>").join("") + "</div></div>";
    return '<div class="nivaa"><div class="nivaa__hode"><b>' + esc(navn) + '</b><span>Andel elever i prosent. Nivå 1 er lavest, nivå ' + n + " høyest.</span></div>" + rad("Skolen", andeler) + rad("Landet", landet) + "</div>";
  };
  NS.LANDNIVA = { 3: [24, 52, 24], 5: [9, 20, 40, 21, 10] };

  /* ---------- Skjematisk kart (oppdiktet geografi) ---------- */
  NS.kart = function (skoler, valgtId, hoyde) {
    const B = 320, H = hoyde || 200;
    const pos = (id) => { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973; return { x: 40 + (h % 230), y: 30 + ((h * 7) % (H - 70)) }; };
    let s = '<svg viewBox="0 0 ' + B + " " + H + '" role="img" aria-label="Skjematisk kart med ' + skoler.length + ' skoler"><rect width="' + B + '" height="' + H + '" fill="#EEF1EA"/>';
    s += '<path d="M-10 ' + (H * 0.82) + " C60 " + (H * 0.7) + " 90 " + (H * 0.95) + " 150 " + (H * 0.86) + " S250 " + (H * 0.6) + " 330 " + (H * 0.74) + " V" + (H + 10) + ' H-10Z" fill="#CFE0EE"/>';
    s += '<path d="M20 20 C80 60 120 40 180 90 S270 110 310 60" fill="none" stroke="#fff" stroke-width="5"/><path d="M90 0 C100 60 60 110 110 ' + H + '" fill="none" stroke="#fff" stroke-width="4"/><path d="M200 0 C210 50 250 90 240 ' + (H * 0.7) + '" fill="none" stroke="#fff" stroke-width="3"/>';
    s += '<circle cx="250" cy="42" r="26" fill="#DDE7D3"/><circle cx="52" cy="' + (H * 0.5) + '" r="20" fill="#DDE7D3"/>';
    skoler.forEach((sk) => {
      const p = pos(sk.id), valgt = sk.id === valgtId;
      s += '<a href="skole.html?id=' + sk.id + '" data-tips="' + esc(sk.navn + ";;" + NS.slagtekst(sk) + "|" + sk.elever + " elever") + '"><circle cx="' + p.x + '" cy="' + p.y + '" r="' + (valgt ? 9 : 6) + '" fill="' + (valgt ? "#1B4B8F" : sk.slag === "vgs" ? "#13233A" : "#fff") + '" stroke="' + (valgt ? "#fff" : "#13233A") + '" stroke-width="2"/>' + (valgt ? '<circle cx="' + p.x + '" cy="' + p.y + '" r="14" fill="none" stroke="#1B4B8F" stroke-width="1.5" opacity=".5"/>' : "") + "</a>";
    });
    return s + "</svg>";
  };

  /* ---------- Forklaringsdialog for en indikator ---------- */
  NS.forklar = function (nokkel) {
    const d = NS.IND[nokkel]; if (!d) return;
    let dlg = $("dialog.forklar");
    if (!dlg) { dlg = document.createElement("dialog"); dlg.className = "forklar"; document.body.appendChild(dlg); dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); }); }
    dlg.innerHTML = '<div class="inn"><div class="rad mellom"><span class="overlinje">Om tallet</span><button class="knapp knapp--tekst knapp--liten" type="button" data-lukk>Lukk</button></div><h3 style="margin-top:6px">' + esc(d.navn) + "</h3><dl>" +
      "<div><dt>Hva viser tallet?</dt><dd>" + esc(d.hva) + "</dd></div>" + (d.ikke ? "<div><dt>Hva viser det ikke?</dt><dd>" + esc(d.ikke) + "</dd></div>" : "") +
      "<div><dt>Slik leser du skalaen</dt><dd>Prikken er skolen. Streken er " + (d.fortegn ? "det som er forventet ut fra elevenes utgangspunkt" : "landet") + ". Det grå feltet viser hvor de fleste skolene ligger (åtte av ti).</dd></div>" +
      "<div><dt>Kilde</dt><dd>" + esc(d.kilde) + ". Skoleåret " + NS.AAR[4] + '. <a href="om-tallene.html#kilder">Mer om kildene</a></dd></div></dl></div>';
    $("[data-lukk]", dlg).addEventListener("click", () => dlg.close());
    dlg.showModal();
  };
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-forklar]"); if (b) NS.forklar(b.dataset.forklar); });

  /* ---------- Søk med forslag ---------- */
  NS.sok = function (rot) {
    const felt = $("input", rot), liste = $(".sok__liste", rot);
    if (!felt || !liste) return;
    let treff = [], aktiv = -1;
    const norm = (t) => t.toLowerCase().replace(/å/g, "a").replace(/ø/g, "o").replace(/æ/g, "ae");
    function oppdater() {
      const q = norm(felt.value.trim()); aktiv = -1;
      if (q.length < 2) { liste.hidden = true; return; }
      const skoler = NS.SKOLER.filter((s) => norm(s.navn + " " + s.kommunenavn).includes(q)).slice(0, 6);
      const steder = NS.KOMMUNER.filter((k) => norm(k.navn + " " + k.fylke).includes(q)).slice(0, 4);
      treff = skoler.map((s) => ({ href: "skole.html?id=" + s.id, navn: s.navn, meta: NS.slagtekst(s) + " · " + s.kommunenavn })).concat(steder.map((k) => ({ href: "kommune.html?id=" + k.id, navn: k.navn + " kommune", meta: k.fylke, sted: true })));
      let h = "";
      if (skoler.length) h += '<li class="sok__gruppe" role="presentation">Skoler</li>';
      treff.forEach((t, i) => { if (t.sted && (i === 0 || !treff[i - 1].sted)) h += '<li class="sok__gruppe" role="presentation">Kommuner</li>'; h += '<li class="sok__valg" role="option"><a href="' + t.href + '" data-i="' + i + '"><span>' + esc(t.navn) + "</span><span>" + esc(t.meta) + "</span></a></li>"; });
      if (!treff.length) h = '<li class="sok__tom">Ingen treff på «' + esc(felt.value) + '». Utkastet har bare oppdiktede skoler. Prøv «Tindvik», «Furulia» eller «Lysvik».</li>';
      liste.innerHTML = h; liste.hidden = false;
    }
    felt.addEventListener("input", oppdater);
    felt.addEventListener("focus", oppdater);
    felt.addEventListener("keydown", (e) => {
      if (liste.hidden || !treff.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); aktiv = (aktiv + (e.key === "ArrowDown" ? 1 : -1) + treff.length) % treff.length; $$("a", liste).forEach((a, i) => a.classList.toggle("aktiv", i === aktiv)); }
      else if (e.key === "Enter") { e.preventDefault(); location.href = treff[Math.max(aktiv, 0)].href; }
      else if (e.key === "Escape") liste.hidden = true;
    });
    const skjema = felt.closest("form"); if (skjema) skjema.addEventListener("submit", (e) => { e.preventDefault(); if (treff.length) location.href = treff[0].href; else oppdater(); });
    document.addEventListener("click", (e) => { if (!rot.contains(e.target)) liste.hidden = true; });
  };

  NS.param = (navn) => new URLSearchParams(location.search).get(navn);

  document.addEventListener("DOMContentLoaded", () => { ramme(); $$(".sok").forEach(NS.sok); if (NS.start) NS.start(); document.dispatchEvent(new Event("ns:klar")); });
})();
