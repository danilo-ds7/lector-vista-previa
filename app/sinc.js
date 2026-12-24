// Comparación sincronizada (idea tomada de MyBible): hasta 3 versiones apiladas con el capítulo completo,
// que se mueven juntas al mismo versículo; cada panel puede soltarse («Libre»). Al tocar una palabra del
// original se abre abajo el diccionario de su número Strong (Strong, BDB, Abbott-Smith, Thayer… de diccionarios.js).
// La vista anterior, palabra por palabra de un versículo, sigue disponible en la pestaña «Versículo».
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var ORDEN = ["Génesis","Éxodo","Levítico","Números","Deuteronomio","Josué","Jueces","Rut","1 Samuel","2 Samuel","1 Reyes","2 Reyes","1 Crónicas","2 Crónicas","Esdras","Nehemías","Ester","Job","Salmos","Proverbios","Eclesiastés","Cantares","Isaías","Jeremías","Lamentaciones","Ezequiel","Daniel","Oseas","Joel","Amós","Abdías","Jonás","Miqueas","Nahúm","Habacuc","Sofonías","Hageo","Zacarías","Malaquías","Mateo","Marcos","Lucas","Juan","Hechos","Romanos","1 Corintios","2 Corintios","Gálatas","Efesios","Filipenses","Colosenses","1 Tesalonicenses","2 Tesalonicenses","1 Timoteo","2 Timoteo","Tito","Filemón","Hebreos","Santiago","1 Pedro","2 Pedro","1 Juan","2 Juan","3 Juan","Judas","Apocalipsis"];
  var GRUPOS = [[1,5],[6,12],[13,17],[18,22],[23,27],[28,39],[40,44],[45,66]];
  function grupo(nl) { for (var i = 0; i < GRUPOS.length; i++) if (nl >= GRUPOS[i][0] && nl <= GRUPOS[i][1]) return i + 1; return 1; }
  var VERS = [
    { k: "orig", n: "Original (hebreo / griego)", c: "orig" },
    { k: "valera", n: "Reina-Valera 1909", c: "es" },
    { k: "vm", n: "Versión Moderna 1929", c: "es" },
    { k: "rv1862", n: "Reina-Valera 1862", c: "es" },
    { k: "sse", n: "Biblia del Oso 1569", c: "es" },
    { k: "kjv", n: "King James 1769", c: "en" },
    { k: "asv", n: "American Standard 1901", c: "en" },
    { k: "vulgate", n: "Vulgata Clementina", c: "la" },
    { k: "textusreceptus", n: "Textus Receptus 1550/1894", c: "grc", nt: true },
    { k: "byzantine", n: "Texto bizantino 2013", c: "grc", nt: true },
    { k: "peshitta", n: "Peshitta (siríaco)", c: "syc", nt: true },
    { k: "rv1858", n: "Reina-Valera 1858 (NT)", c: "es", nt: true },
    { k: "lxx", n: "Septuaginta (griego, AT)", c: "grc", at: true },
    { k: "aleppo", n: "Códice de Alepo (hebreo, AT)", c: "he", at: true },
    { k: "westcotthort", n: "Westcott y Hort 1881", c: "grc", nt: true },
    { k: "tischendorf", n: "Tischendorf 8.ª ed.", c: "grc", nt: true },
    { k: "ylt", n: "Young's Literal Translation", c: "en" },
    { k: "tyndale", n: "Tyndale 1525/1530", c: "en" },
    { k: "almeida", n: "Almeida Atualizada (portugués)", c: "pt" }
  ];
  var CORTO = { orig: "Original", valera: "RV1909", vm: "VM 1929", rv1862: "RV1862", sse: "Oso 1569", kjv: "KJV", asv: "ASV", vulgate: "Vulgata", textusreceptus: "TR", byzantine: "Bizantino", peshitta: "Peshitta", rv1858: "RV1858", lxx: "LXX", aleppo: "Alepo", westcotthort: "WH", tischendorf: "Tisch.", web: "WEB", ylt: "YLT", akjv: "AKJV", wb: "Webster", basicenglish: "BBE", weymouth: "Weymouth", tyndale: "Tyndale", wycliffe: "Wycliffe", almeida: "Almeida" };
  var LANG = {}; VERS.forEach(function (x) { LANG[x.k] = x.c; });
  // Versiones con derechos (NVI, NTV, NBLA…) por API.Bible, a través del intermediario de config.js
  var AB = ((window.LECTOR_CONFIG || {}).apibible) || {};
  var USFM = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split(" ");
  if (AB.proxy && Array.isArray(AB.biblias)) AB.biblias.forEach(function (b, i) { var k = "ab:" + b.id; VERS.splice(2 + i, 0, { k: k, n: b.n, c: b.c || "es", at: !!b.at, nt: !!b.nt }); CORTO[k] = b.corto || b.n; });
  var mem = {};
  function json(u) { if (!mem[u]) mem[u] = fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function (e) { delete mem[u]; throw e; }); return mem[u]; }
  function limpio(t) { return String(t || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function guardado(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }

  var S = { strong: guardado("sinc-strong", false), nl: 43, cap: 1, v: 1, paneles: guardado("sinc-paneles", [{ k: "valera", sinc: true }, { k: "orig", sinc: true }, { k: "vm", sinc: true }]), dic: null, modo: guardado("sinc-modo", "sinc") };
  var raiz, cuerpo, bloqueo = false;

  function capitulo(k, nl, cap) {
    if (k === "orig") {
      var dir = nl <= 39 ? "morfo/he" : "morfo/sbl";
      return json(dir + "/g" + grupo(nl) + ".json").then(function (g) { return { orig: true, he: nl <= 39, d: ((g[nl] || {})[cap]) || {} }; });
    }
    if (k.indexOf("ab:") === 0) {
      var u = AB.proxy.replace(/\/$/, "") + "/v1/bibles/" + k.slice(3) + "/chapters/" + USFM[nl - 1] + "." + cap + "?content-type=text&include-notes=false&include-titles=false&include-chapter-numbers=false&include-verse-numbers=true&include-verse-spans=false";
      return json(u).then(function (j) {
        var t = ((j.data || {}).content || ""), d = {}, partes = t.split(/\[(\d+)\]/);
        for (var i = 1; i < partes.length; i += 2) d[partes[i]] = partes[i + 1].replace(/\s+/g, " ").trim();
        return { d: d, copy: (j.data || {}).copyright || "" };
      });
    }
    if (k === "valera" || k === "kjv") {
      return Promise.all([json("biblias/" + k + "/g" + grupo(nl) + ".json"), ENLACE.etiquetas(k, nl)]).then(function (x) { return { d: ((x[0][nl] || {})[cap]) || {}, tags: (x[1] || {})[cap] || {} }; });
    }
    return json("biblias/" + k + "/g" + grupo(nl) + ".json").then(function (g) { return { d: ((g[nl] || {})[cap]) || {} }; });
  }
  // RV1909 (etiquetas de Rubén Gómez, módulo SpaRV1909 de CrossWire, con su permiso) y KJV (módulo de CrossWire): cada palabra etiquetada es un botón
  function htmlEtiquetado(texto, pares) {
    var map = {}; (pares || []).forEach(function (p) { if (!(p[0] in map)) map[p[0]] = p[1]; });
    var i = 0, re = /\p{L}+/gu, out = "", last = 0, m;
    while ((m = re.exec(texto))) {
      out += esc(texto.slice(last, m.index));
      var c = map[i++];
      out += c ? '<button type="button" class="sn-w' + (S.strong ? " sn-es" : "") + '" data-j="' + (i - 1) + '" data-s="' + c + '">' + esc(m[0]) + (S.strong ? '<sup class="sn-s">' + esc(c) + "</sup>" : "") + "</button>" : esc(m[0]);
      last = m.index + m[0].length;
    }
    return out + esc(texto.slice(last));
  }
  // Al tocar una palabra se marca la misma en los demás paneles, por su número Strong y su lugar en el versículo
  function contexto() {
    var clave = S.nl + ":" + S.cap; if (S.ctx && S.ctx.clave === clave) return S.ctx.p;
    var he = S.nl <= 39, p = Promise.all([capitulo("orig", S.nl, S.cap), capitulo("valera", S.nl, S.cap), capitulo("kjv", S.nl, S.cap), json("morfo/lex-" + (he ? "h" : "g") + ".json")]).then(function (x) {
      var hechos = {};
      return function (v) { return hechos[v] || (hechos[v] = !x[0].d[v] ? null : { he: he, base: x[0].d[v], LX: x[3], es: ENLACE.enlazar(x[0].d[v], x[1].tags[v] || [], limpio(x[1].d[v]), x[3]), en: ENLACE.enlazar(x[0].d[v], x[2].tags[v] || [], limpio(x[2].d[v]), x[3]) }); };
    }).catch(function () { S.ctx = null; return function () { return null; }; });
    S.ctx = { clave: clave, p: p }; return p;
  }
  function desmarcar() {
    cuerpo.querySelectorAll(".sn-w.on").forEach(function (x) { x.classList.remove("on"); });
    cuerpo.querySelectorAll(".sn-c").forEach(function (x) { if (x.querySelector("mark")) x.textContent = x.textContent; });
  }
  function marcar(w) {
    var pv = w.closest("[data-v]"), v = pv.dataset.v, k = S.paneles[+w.closest("[data-i]").dataset.i].k;
    contexto().then(function (de) {
      var x = de(v); if (!x || !document.contains(w)) return;
      var b = k === "orig" ? +w.dataset.t : (k === "kjv" ? x.en : x.es).w[+w.dataset.j]; if (b == null) return;
      desmarcar(); if (k === "orig") w.classList.add("on");
      var s = ENLACE.base(x.base[b][1]); if (s && s !== S.dic) { S.dic = s; pintarDic(); }
      S.paneles.forEach(function (p, i) {
        var q = cuerpo.querySelector('[data-txt="' + i + '"] [data-v="' + v + '"]'); if (!q) return;
        if (p.k === "orig") { var o = q.querySelector('[data-t="' + b + '"]'); if (o) o.classList.add("on"); return; }
        var c = q.querySelector(".sn-c"), t = c.textContent;
        if (p.k === "valera" || p.k === "kjv") { (p.k === "kjv" ? x.en : x.es).t[b].ws.forEach(function (j) { var e = c.querySelector('[data-j="' + j + '"]'); if (e) e.classList.add("on"); }); return; }
        var eq = ENLACE.equivalentes(x, b, p.k, LANG[p.k], t), cur = 0, out = "";
        eq.on.forEach(function (j) { var z = eq.pal[j]; out += esc(t.slice(cur, z.a)) + "<mark>" + esc(t.slice(z.a, z.b)) + "</mark>"; cur = z.b; }); if (cur) c.innerHTML = out + esc(t.slice(cur));
      });
    });
  }
  var COPY = {};
  function derechos() {
    var d = raiz && raiz.querySelector(".sn-derechos"); if (!d) return;
    var ks = S.paneles.map(function (p) { return p.k; }).filter(function (k, i, a) { return COPY[k] && a.indexOf(k) === i; });
    d.innerHTML = ks.length ? '<b>Derechos de autor de las versiones con licencia</b>' + ks.map(function (k) { var v = VERS.filter(function (x) { return x.k === k; })[0]; return '<div class="der"><b>' + esc(v ? v.n : k) + ":</b> " + esc(COPY[k].replace(/\s+/g, " ").trim()) + " · API.Bible</div>"; }).join("") : "";
  }
  function htmlCap(r, k) {
    var vs = Object.keys(r.d).map(Number).sort(function (a, b) { return a - b; });
    if (!vs.length) return '<p class="sn-vacio">Esta versión no trae este capítulo.</p>';
    var lg = LANG[k], extra = lg === "syc" ? ' dir="rtl" lang="syc"' : lg === "grc" ? ' lang="grc"' : "";
    var par = r.par || {};
    var cab = '<header class="sn-cab"><p class="sn-libro">' + esc(ORDEN[S.nl - 1]) + '</p><p class="sn-capn">Capítulo ' + S.cap + "</p></header>";
    return cab + vs.map(function (v) {
      var t = r.d[v], cuerpo;
      if (r.orig) cuerpo = t.map(function (w, ti) { var s = String(w[1] || "").replace(/[a-z]+$/, ""); return s ? '<button type="button" class="sn-w" data-t="' + ti + '" data-s="' + s.split("/")[0] + '">' + esc(w[0]) + (S.strong ? '<sup class="sn-s">' + esc(s.split("/")[0]) + "</sup>" : "") + "</button>" : esc(w[0]); }).join(" ");
      else if (r.tags && r.tags[v]) cuerpo = htmlEtiquetado(limpio(t), r.tags[v]);
      else cuerpo = esc(limpio(t));
      if (!r.orig) cuerpo = '<span class="sn-c">' + cuerpo + "</span>";
      var nr = nRefs(par[v]), marca = nr ? ' <button type="button" class="sn-ref-x" data-refs="' + v + '" aria-label="' + nr + ' referencias cruzadas del versículo ' + v + '">⇅' + nr + "</button>" : "";
      return '<p class="sn-v" data-v="' + v + '"' + (r.orig && r.he ? ' dir="rtl" lang="he"' : r.orig ? ' lang="grc"' : extra) + '><button type="button" class="sn-n" data-todas="' + v + '" aria-label="Versículo ' + v + ' en todas las versiones">' + v + "</button> " + cuerpo + marca + "</p>";
    }).join("");
  }

  // Referencias cruzadas (Treasury of Scripture Knowledge, dominio público): ⇅N junto a cada versículo.
  function paralelos(nl, cap) { return json("paralelos/g" + grupo(nl) + ".json").then(function (g) { return ((g[nl] || {})[cap]) || {}; }).catch(function () { return {}; }); }
  function listaRefs(x) { var out = []; (x || []).forEach(function (f) { (f[1] || []).forEach(function (r) { if (out.indexOf(r) < 0) out.push(r); }); }); return out; }
  function nRefs(x) { return listaRefs(x).length; }
  function nombreRef(r) { var p = String(r).split(":"); return (ORDEN[+p[0] - 1] || "") + " " + p[1] + ":" + p[2]; }

  function pintar() {
    var ref = ORDEN[S.nl - 1] + " " + S.cap;
    raiz.querySelector(".sn-ref").value = ref;
    var h = "";
    S.paneles.forEach(function (p, i) {
      h += '<section class="sn-panel" data-i="' + i + '" aria-label="' + esc(CORTO[p.k]) + '"><div class="sn-h">' +
        '<label class="sn-vis"><span class="sn-oculto">Versión del panel ' + (i + 1) + '</span><select data-ver="' + i + '">' + VERS.filter(function (x) { return x.k === p.k || !((x.nt && S.nl <= 39) || (x.at && S.nl > 39)); }).map(function (x) { return '<option value="' + x.k + '"' + (x.k === p.k ? " selected" : "") + ">" + esc(CORTO[x.k]) + "</option>"; }).join("") + "</select></label>" +
        '<button type="button" class="sn-sinc" data-sinc="' + i + '" aria-pressed="' + (p.sinc ? "true" : "false") + '" title="' + (p.sinc ? "Se mueve con los demás paneles" : "Se mueve solo") + '">' + (p.sinc ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 15l6-6M10 6l1-1a4 4 0 0 1 6 6l-1 1M14 18l-1 1a4 4 0 0 1-6-6l1-1"/></svg>Sinc.' : "Libre") + "</button>" +
        '<span class="sn-pos" data-pos="' + i + '">' + esc(ORDEN[S.nl - 1]) + " " + S.cap + ":" + S.v + "</span>" +
        (S.paneles.length > 1 ? '<button type="button" class="sn-x" data-quitar="' + i + '" aria-label="Quitar este panel">×</button>' : "") +
        '</div><div class="sn-txt" data-txt="' + i + '"><p class="sn-vacio">Cargando…</p></div></section>';
    });
    cuerpo.innerHTML = h;
    raiz.querySelector('[data-sn="mas"]').hidden = S.paneles.length >= 3;
    S.paneles.forEach(function (p, i) {
      Promise.all([capitulo(p.k, S.nl, S.cap), paralelos(S.nl, S.cap)]).then(function (x) {
        var r = x[0]; r.par = x[1]; S.par = x[1];
        var box = cuerpo.querySelector('[data-txt="' + i + '"]'); if (!box) return;
        box.innerHTML = htmlCap(r, p.k);
        if (r.copy) { COPY[p.k] = r.copy; } derechos();
        box.addEventListener("scroll", function () { alMover(i); }, { passive: true });
        irA(box, S.v, true);
      }).catch(function () { var box = cuerpo.querySelector('[data-txt="' + i + '"]'); if (box) { var vv = VERS.filter(function (x) { return x.k === p.k; })[0]; box.innerHTML = '<p class="sn-vacio">' + (vv && ((vv.nt && S.nl <= 39) || (vv.at && S.nl > 39)) ? "Esta versión solo tiene el " + (vv.nt ? "Nuevo" : "Antiguo") + " Testamento." : "No se pudo cargar (¿sin conexión?).") + "</p>"; } });
    });
    pintarDic();
    guardar("sinc-paneles", S.paneles);
  }
  function irA(box, v, sinAnim) {
    var p = box.querySelector('[data-v="' + v + '"]') || box.querySelector("[data-v]"); if (!p) return;
    var primero = p === box.querySelector("[data-v]");
    bloqueo = true; box.scrollTop = primero ? 0 : p.offsetTop - box.offsetTop - 4; setTimeout(function () { bloqueo = false; }, sinAnim ? 60 : 120);
  }
  function primeroVisible(box) {
    var ps = box.querySelectorAll("[data-v]"), top = box.scrollTop + box.offsetTop + 8;
    for (var i = 0; i < ps.length; i++) if (ps[i].offsetTop + ps[i].offsetHeight > top) return +ps[i].dataset.v;
    return 1;
  }
  var tic = null;
  function alMover(i) {
    if (bloqueo) return;
    var box = cuerpo.querySelector('[data-txt="' + i + '"]'), v = primeroVisible(box), pos = cuerpo.querySelector('[data-pos="' + i + '"]');
    if (pos) pos.textContent = ORDEN[S.nl - 1] + " " + S.cap + ":" + v;
    if (!S.paneles[i].sinc) return;
    S.v = v;
    clearTimeout(tic);
    tic = setTimeout(function () {
      S.paneles.forEach(function (p, j) {
        if (j === i || !p.sinc) return;
        var b = cuerpo.querySelector('[data-txt="' + j + '"]'); if (!b) return;
        if (primeroVisible(b) !== v) irA(b, v);
        var ps = cuerpo.querySelector('[data-pos="' + j + '"]'); if (ps) ps.textContent = ORDEN[S.nl - 1] + " " + S.cap + ":" + v;
      });
    }, 40);
  }

  function pintarExtra() {
    var d = raiz.querySelector(".sn-extra");
    if (!S.extra) { d.hidden = true; if (!S.dic) raiz.classList.remove("con-dic"); return; }
    d.hidden = false; raiz.classList.add("con-dic");
    setTimeout(function () { d.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 30);
    var box = d.querySelector(".sn-dic-box"), tit = d.querySelector(".sn-extra-t"), ref = ORDEN[S.nl - 1] + " " + S.cap + ":" + S.extra.v;
    d.querySelector(".sn-dic-cod").textContent = ref;
    box.innerHTML = '<p class="sn-vacio">Cargando…</p>';
    if (S.extra.tipo === "refs") {
      tit.textContent = "Referencias cruzadas";
      var rs = listaRefs((S.par || {})[S.extra.v]);
      box.innerHTML = rs.length ? '<div class="sn-rlist">' + rs.map(function (r) { return '<button type="button" class="sn-rbtn" data-ir="' + esc(r) + '">' + esc(nombreRef(r)) + "</button>"; }).join("") + '</div><p class="sn-copy">Treasury of Scripture Knowledge (dominio público). Toca una referencia para ir a ella.</p>' : '<p class="sn-vacio">Sin referencias para este versículo.</p>';
      return;
    }
    tit.textContent = "En todas las versiones";
    var lista = VERS.filter(function (x) { return !(x.nt && S.nl <= 39) && !(x.at && S.nl > 39); }), v = S.extra.v, yo = S.extra;
    Promise.all(lista.map(function (x) { return capitulo(x.k, S.nl, S.cap).then(function (r) { return { x: x, r: r }; }).catch(function () { return { x: x, r: null }; }); })).then(function (res) {
      if (S.extra !== yo) return;
      box.innerHTML = res.map(function (o) {
        var t = o.r && o.r.d[v]; if (!t) return "";
        var lg = o.r.orig ? (o.r.he ? "he" : "grc") : LANG[o.x.k], dir = (lg === "he" || lg === "syc") ? ' dir="rtl"' : "";
        var txt = o.r.orig ? t.map(function (w) { return esc(w[0]); }).join(" ") : esc(limpio(t));
        return '<div class="sn-tv"><b class="sn-tv-n">' + esc(CORTO[o.x.k]) + '</b><p lang="' + lg + '"' + dir + ">" + txt + "</p></div>";
      }).join("") || '<p class="sn-vacio">Sin texto para este versículo.</p>';
    });
  }

  function pintarDic() {
    var d = raiz.querySelector(".sn-dicc");
    if (!S.dic) { d.hidden = true; if (!S.extra) raiz.classList.remove("con-dic"); return; }
    d.hidden = false; raiz.classList.add("con-dic");
    var pref = S.dic[0] === "G" ? "g" : "h";
    d.querySelector(".sn-dic-cod").textContent = S.dic;
    var cab = d.querySelector(".sn-dic-lema"), box = d.querySelector(".sn-dic-box");
    cab.textContent = "";
    json("morfo/lex-" + pref + ".json").then(function (L) {
      var e = L[S.dic]; if (!e) return;
      cab.innerHTML = '<span class="sn-lema" lang="' + (pref === "h" ? "he" : "grc") + '">' + esc(e.l || "") + "</span> <b>" + esc(e.x || "") + "</b>" + (e.es && e.es.length ? ' · RV1909: ' + esc(e.es.slice(0, 4).join(", ")) : "");
    }).catch(function () {});
    if (window.PLDic) window.PLDic.render(box, S.dic, { onStrong: function (c) { S.dic = c; pintarDic(); } });
    else box.textContent = "Diccionario no disponible.";
  }

  function leer(t) {
    var m = /^\s*([1-3]?\s*[^\d:]+?)\s*(\d+)(?:\s*[:.,]\s*(\d+))?/.exec(t || ""); if (!m) return null;
    var nl = window.YadaLibro ? window.YadaLibro(m[1]) : 0; return nl ? { nl: nl, cap: +m[2], v: m[3] ? +m[3] : 1 } : null;
  }
  function ir(nl, cap, v) { S.nl = nl; S.cap = Math.max(1, cap); S.v = v || 1; S.dic = null; S.extra = null; pintarExtra(); pintar(); }

  function modo(m) {
    S.modo = m; guardar("sinc-modo", m);
    var sec = $("comparar"); if (!sec) return;
    raiz.hidden = m !== "sinc";
    ["fc", "cmp", "cmp-ms"].forEach(function (id) { var x = $(id); if (x) x.classList.toggle("sn-fuera", m === "sinc"); });
    sec.querySelectorAll("details.fuentes:not(.sn-fuentes), .cmp-acc").forEach(function (x) { x.classList.toggle("sn-fuera", m === "sinc"); });
    sec.querySelectorAll(".cmp-par").forEach(function (x) { x.classList.toggle("sn-fuera", m === "sinc"); });
    sec.querySelectorAll(".sn-modo button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.m === m ? "true" : "false"); });
    var p = sec.querySelector(".p-hero p"); if (p) p.textContent = m === "sinc" ? "Hasta tres versiones del capítulo, una sobre otra, que avanzan juntas. Toca una palabra: se marca la misma en los demás paneles y se abre su diccionario." : "Elige un versículo y compáralo en el idioma original y en dos versiones. Toca una palabra en cualquier columna: se marca la misma en las otras y ves su análisis.";
    if (m === "sinc" && !cuerpo.children.length) pintar();
  }

  function init() {
    var sec = $("comparar"); if (!sec || $("sinc")) return;
    var sw = document.createElement("div"); sw.className = "sn-modo"; sw.setAttribute("role", "group"); sw.setAttribute("aria-label", "Tipo de comparación");
    sw.innerHTML = '<button type="button" data-m="sinc" aria-pressed="true">Capítulo sincronizado</button><button type="button" data-m="vers" aria-pressed="false">Versículo palabra por palabra</button><button type="button" class="sn-strong" data-m="strong" aria-pressed="' + (S.strong ? "true" : "false") + '" title="Mostrar el número Strong junto a cada palabra del original">Nº Strong</button>';
    sw.querySelector(".sn-strong").addEventListener("click", function () { S.strong = !S.strong; guardar("sinc-strong", S.strong); this.setAttribute("aria-pressed", S.strong ? "true" : "false"); if (S.modo === "sinc") pintar(); });
    var hero = sec.querySelector(".p-hero"); hero.parentNode.insertBefore(sw, hero.nextSibling);
    raiz = document.createElement("div"); raiz.id = "sinc"; raiz.className = "sn";
    raiz.innerHTML = '<form class="sn-bar" autocomplete="off"><button type="button" class="sn-nav" data-sn="ant" aria-label="Capítulo anterior">‹</button><label class="sn-oculto" for="sn-ref">Capítulo</label><input id="sn-ref" class="sn-ref" placeholder="Génesis 1"><button type="button" class="sn-nav" data-sn="sig" aria-label="Capítulo siguiente">›</button><button type="button" class="sn-mas" data-sn="mas">+ Versión</button></form>' +
      '<div class="sn-cuerpo"></div>' +
      '<details class="fuentes sn-fuentes"><summary>Fuentes y derechos de los textos</summary><p class="nt">Textos de dominio público (Reina-Valera 1909, Biblia del Oso, Versión Moderna, King James, Vulgata, originales de Open Scriptures y SBL, CC BY 4.0). Las versiones con licencia se leen en vivo por API.Bible y requieren conexión.</p><div class="sn-derechos"></div></details>' +
      '<section class="sn-dic sn-extra" hidden aria-label="Versículo"><div class="sn-dic-h"><b class="sn-extra-t">Versículo</b><span class="sn-dic-cod"></span><span class="sn-sp"></span><button type="button" class="sn-x" data-sn="cerrar-extra" aria-label="Cerrar">×</button></div><div class="sn-dic-box"></div></section>' +
      '<section class="sn-dic sn-dicc" hidden aria-label="Diccionario"><div class="sn-dic-h"><b>Diccionario</b><span class="sn-dic-cod"></span><span class="sn-sp"></span><button type="button" class="sn-x" data-sn="cerrar" aria-label="Cerrar diccionario">×</button></div><p class="sn-dic-lema"></p><div class="sn-dic-box"></div></section>';
    sw.parentNode.insertBefore(raiz, sw.nextSibling);
    cuerpo = raiz.querySelector(".sn-cuerpo");
    sw.addEventListener("click", function (e) { var b = e.target.closest("button[data-m]"); if (b && b.dataset.m !== "strong") modo(b.dataset.m); });
    raiz.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); var r = leer(raiz.querySelector(".sn-ref").value); if (r) ir(r.nl, r.cap, r.v); });
    raiz.addEventListener("change", function (e) { var s = e.target.closest("select[data-ver]"); if (s) { S.paneles[+s.dataset.ver].k = s.value; pintar(); } });
    raiz.addEventListener("click", function (e) {
      var w = e.target.closest(".sn-w"); if (w) { desmarcar(); w.classList.add("on"); S.dic = w.dataset.s; S.extra = null; pintarExtra(); pintarDic(); marcar(w); return; }
      var tv = e.target.closest("[data-todas],[data-refs]"); if (tv) { var vv = +(tv.dataset.todas || tv.dataset.refs); S.extra = { tipo: tv.dataset.refs ? "refs" : "todas", v: vv }; S.dic = null; pintarDic(); pintarExtra(); return; }
      var ri = e.target.closest("[data-ir]"); if (ri) { var q = String(ri.dataset.ir).split(":"); ir(+q[0], +q[1], parseInt(q[2], 10) || 1); return; }
      var b = e.target.closest("[data-sinc],[data-quitar],[data-sn]"); if (!b) return;
      if (b.dataset.sinc != null) { var p = S.paneles[+b.dataset.sinc]; p.sinc = !p.sinc; if (p.sinc) { var bx = cuerpo.querySelector('[data-txt="' + b.dataset.sinc + '"]'); if (bx) irA(bx, S.v); } b.setAttribute("aria-pressed", p.sinc ? "true" : "false"); b.innerHTML = p.sinc ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 15l6-6M10 6l1-1a4 4 0 0 1 6 6l-1 1M14 18l-1 1a4 4 0 0 1-6-6l1-1"/></svg>Sinc.' : "Libre"; guardar("sinc-paneles", S.paneles); return; }
      if (b.dataset.quitar != null) { S.paneles.splice(+b.dataset.quitar, 1); pintar(); return; }
      var a = b.dataset.sn;
      if (a === "mas" && S.paneles.length < 3) { var usadas = S.paneles.map(function (x) { return x.k; }), nueva = VERS.filter(function (x) { return usadas.indexOf(x.k) < 0; })[0]; S.paneles.push({ k: nueva ? nueva.k : "valera", sinc: true }); pintar(); }
      if (a === "ant") { if (S.cap > 1) ir(S.nl, S.cap - 1); else if (S.nl > 1) json("biblias/valera/g" + grupo(S.nl - 1) + ".json").then(function (g) { ir(S.nl - 1, Math.max.apply(null, Object.keys(g[S.nl - 1] || { 1: 1 }).map(Number))); }); }
      if (a === "sig") json("biblias/valera/g" + grupo(S.nl) + ".json").then(function (g) { if ((g[S.nl] || {})[S.cap + 1]) ir(S.nl, S.cap + 1); else if (S.nl < 66) ir(S.nl + 1, 1); });
      if (a === "cerrar-extra") { S.extra = null; pintarExtra(); }
      if (a === "cerrar") { S.dic = null; desmarcar(); pintarDic(); }
    });
    // Abre en el pasaje del Estudio si hay uno
    var m = /^#e\/(.+)$/.exec(location.hash || ""); var r0 = m && leer(decodeURIComponent(m[1])); if (r0) { S.nl = r0.nl; S.cap = r0.cap; S.v = r0.v; }
    new MutationObserver(function () { if (!sec.hidden && S.modo === "sinc" && !cuerpo.children.length) pintar(); }).observe(sec, { attributes: true, attributeFilter: ["hidden"] });
    modo(S.modo);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.YadaSinc = { ir: function (t) { var r = leer(t); if (r) ir(r.nl, r.cap, r.v); } };
})();
