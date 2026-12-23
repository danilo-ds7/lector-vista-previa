// Asistente de estudio del Lector (app web): lo mejor del Asistente de Estudio de Logos con el método y las fuentes de Conociendo.
// - Pestaña «Preguntar»: modo estudio y modo investigación, fuentes elegibles, preguntas sugeridas, historial (Reciente / Nuevo),
//   copiar y compartir, fuentes consultadas [F#] y citas bíblicas que abren el pasaje.
// - En cada pasaje del Estudio: «✦ Explicar» y «✦ Preguntar» (como el menú del versículo de Logos).
// La IA es Claude (API de Anthropic) a través de la función de Netlify netlify/functions/asistente.mjs (config.js → ia.proxy), como el chat de DSDATA: la clave nunca está en la página.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var IA = ((window.LECTOR_CONFIG || {}).ia || {});
  var PROXY = IA.proxy || "";
  var MODELO = IA.modelo || "claude-haiku-5-5";
  var ORDEN = ["Génesis","Éxodo","Levítico","Números","Deuteronomio","Josué","Jueces","Rut","1 Samuel","2 Samuel","1 Reyes","2 Reyes","1 Crónicas","2 Crónicas","Esdras","Nehemías","Ester","Job","Salmos","Proverbios","Eclesiastés","Cantares","Isaías","Jeremías","Lamentaciones","Ezequiel","Daniel","Oseas","Joel","Amós","Abdías","Jonás","Miqueas","Nahúm","Habacuc","Sofonías","Hageo","Zacarías","Malaquías","Mateo","Marcos","Lucas","Juan","Hechos","Romanos","1 Corintios","2 Corintios","Gálatas","Efesios","Filipenses","Colosenses","1 Tesalonicenses","2 Tesalonicenses","1 Timoteo","2 Timoteo","Tito","Filemón","Hebreos","Santiago","1 Pedro","2 Pedro","1 Juan","2 Juan","3 Juan","Judas","Apocalipsis"];
  var ABREV = { gn:1, gen:1, ex:2, exo:2, lv:3, lev:3, nm:4, num:4, dt:5, deut:5, jos:6, jue:7, rt:8, "1 s":9, "2 s":10, "1 r":11, "2 r":12, "1 cr":13, "2 cr":14, esd:15, neh:16, est:17, sal:19, salmo:19, pr:20, prov:20, ec:21, ecl:21, cnt:22, cant:22, is:23, isa:23, jer:24, lm:25, lam:25, ez:26, dn:27, dan:27, os:28, jl:29, am:30, abd:31, jon:32, mi:33, nah:34, hab:35, sof:36, hag:37, zac:38, mal:39, mt:40, mr:41, mc:41, lc:42, jn:43, hch:44, ro:45, rom:45, "1 co":46, "2 co":47, ga:48, gal:48, ef:49, fil:50, col:51, "1 ts":52, "2 ts":53, "1 ti":54, "2 ti":55, tit:56, flm:57, heb:58, stg:59, "1 p":60, "2 p":61, "1 jn":62, "2 jn":63, "3 jn":64, jud:65, ap:66, apoc:66 };
  var GRUPOS = [[1,5],[6,12],[13,17],[18,22],[23,27],[28,39],[40,44],[45,66]];
  function grupo(nl) { for (var i = 0; i < GRUPOS.length; i++) if (nl >= GRUPOS[i][0] && nl <= GRUPOS[i][1]) return i + 1; return 1; }
  function sinT(s) { return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function norm(s) { return sinT(s).replace(/\./g, "").replace(/\s+/g, " ").trim(); }
  function libro(n) { var nb = norm(n).replace(/^([1-3])\s*/, "$1 "); var i = ORDEN.findIndex(function (x) { return norm(x) === nb; }); if (i >= 0) return i + 1; if (ABREV[nb]) return ABREV[nb]; if (nb.length >= 3) { i = ORDEN.findIndex(function (x) { return norm(x).indexOf(nb) === 0; }); if (i >= 0) return i + 1; } return 0; }
  /** «Juan 1:1», «Sal 23», «Pr 8:22-31» → {nl, cap, ver} */
  function leerCita(s) { var m = /^\s*([1-3]?\s*[^\d:]+?)\s*(\d+)(?:\s*[:.,]\s*(\d+)(?:\s*[-–]\s*\d+)?)?\s*$/.exec(s || ""); if (!m) return null; var nl = libro(m[1]); return nl ? { nl: nl, cap: +m[2], ver: m[3] ? +m[3] : null } : null; }
  function textoCita(r) { return ORDEN[r.nl - 1] + " " + r.cap + (r.ver ? ":" + r.ver : ""); }
  var cache = {};
  function json(ruta) { if (!cache[ruta]) cache[ruta] = fetch(ruta).then(function (r) { if (!r.ok) throw new Error(ruta); return r.json(); }); return cache[ruta]; }
  function limpiar(s) { return (s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ---------- Fuentes de Conociendo ----------
  var NOMBRE = { biblia: "Biblia RV1909", original: "Original y léxicos", diccionarios: "Diccionarios", paralelos: "Paralelos (TSK)" };
  var VACIAS = new Set("que cual cuales como cuando donde quien quienes por para con sin sobre entre desde hasta del de la las los el en un una unos unas y o ni no si se su sus mi tu es son fue era ser hay dice dicen biblia biblico biblica texto pasaje versiculo explica explicame significa significado dios atributo revela revelan contexto historico historica palabras clave original pasajes iluminan ilumina resume resumen ideas tres investiga miradas cuatro armoniza escritura usan usa toda todo".split(" "));
  function claves(q, max) { var v = sinT(q).replace(/[^a-zñ\s]/g, " ").split(/\s+/).filter(function (w) { return w.length > 3 && !VACIAS.has(w); }); return Array.from(new Set(v)).slice(0, max || 3); }
  function citaDe(nl, cap, ver) { return ORDEN[nl - 1] + " " + cap + ":" + ver; }

  function textoRV(r) { return json("biblias/valera/g" + grupo(r.nl) + ".json").then(function (d) { var c = ((d[r.nl] || {})[r.cap]) || {}; if (r.ver) return limpiar(c[r.ver]); return Object.keys(c).sort(function (a, b) { return a - b; }).slice(0, 40).map(function (v) { return v + " " + limpiar(c[v]); }).join("\n"); }); }
  function pasaje(cita) { var r = leerCita(cita); if (!r) return Promise.resolve(null); return textoRV(r).then(function (t) { return t ? { tipo: "pasaje", titulo: textoCita(r) + " (RV1909)", texto: t.slice(0, 2500), cita: textoCita(r) } : null; }).catch(function () { return null; }); }
  var todaBiblia = null;
  function versiculos(palabra, max) {
    todaBiblia = todaBiblia || Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map(function (g) { return json("biblias/valera/g" + g + ".json").catch(function () { return {}; }); }));
    var w = sinT(palabra);
    return todaBiblia.then(function (gs) {
      var out = [];
      for (var nl = 1; nl <= 66 && out.length < max; nl++) { var L = gs[grupo(nl) - 1][nl]; if (!L) continue;
        for (var c in L) { for (var v in L[c]) { if (out.length >= max) break; if (sinT(L[c][v]).indexOf(w) >= 0) out.push({ tipo: "biblia", titulo: citaDe(nl, c, v) + " (RV1909)", texto: limpiar(L[c][v]), cita: citaDe(nl, c, v) }); } if (out.length >= max) break; } }
      return out;
    });
  }
  function termino(s) {
    s = s.toUpperCase(); var p = s[0] === "G" ? "g" : "h";
    return Promise.all([json("morfo/lex-" + p + ".json").catch(function () { return {}; }), json("../datos/strong-" + p + "-es.json").catch(function () { return {}; }), json("estudio/concordancia-" + p + ".json").catch(function () { return {}; })]).then(function (r) {
      var e = r[0][s]; if (!e) return null; var es = r[1][s], u = r[2][s];
      var t = [(e.x || "") + " · " + s + " · " + (e.l || "")];
      if (es) t.push("Strong (trad. Conociendo): " + String(es).slice(0, 500));
      if (e.es && e.es.length) t.push("Traducciones en la RV1909: " + e.es.slice(0, 6).map(function (w, i) { return w + (e.n && e.n[i] ? " (" + e.n[i] + ")" : ""); }).join(", "));
      if (u) t.push(u[0] + " apariciones; por ejemplo: " + u[1].slice(0, 8).map(function (x) { var q = x.split(".").map(Number); return citaDe(q[0], q[1], q[2]); }).join("; "));
      return { tipo: "original", titulo: (e.x || s) + " · " + s + " · " + (e.l || ""), texto: t.join("\n"), strong: s };
    });
  }
  function fon(w) { return sinT(w).replace(/[^a-z]/g, "").replace(/ch|kh|j|x/g, "h").replace(/ph/g, "f").replace(/c/g, "s").replace(/(.)\1/g, "$1"); }
  /** Palabra escrita por el usuario → número Strong: por transliteración («jésed», «ekklesía») o por la traducción principal en la RV1909 («misericordia»). */
  function porTranslit(w) {
    var k = fon(w), n = sinT(w); if (k.length < 3) return Promise.resolve(null);
    return Promise.all([json("morfo/lex-h.json").catch(function () { return {}; }), json("morfo/lex-g.json").catch(function () { return {}; })]).then(function (r) {
      var mejor = null, nmax = 0;
      for (var i = 0; i < 2; i++) { for (var s in r[i]) { var e = r[i][s]; if (e.x && fon(e.x) === k) return s; if (e.es && sinT(e.es[0]) === n && (e.n ? e.n[0] : 0) > nmax) { nmax = e.n ? e.n[0] : 1; mejor = s; } } }
      return mejor;
    });
  }
  function temas(palabras) {
    return json("temas/indice.json").then(function (ix) {
      var porTitulo = {}; ix.indice.forEach(function (e) { (porTitulo[e[2]] = porTitulo[e[2]] || []).push(e); });
      var titulos = Object.keys(porTitulo), tareas = [];
      palabras.forEach(function (p) { var n = norm(p); var t = titulos.find(function (x) { return norm(x) === n; }) || titulos.find(function (x) { return norm(x).indexOf(n) === 0; }); if (t) porTitulo[t].slice(0, 2).forEach(function (e) { tareas.push(json("temas/" + e[0] + "-es.json").then(function (d) { var x = d[e[1]]; return x ? { tipo: "diccionarios", titulo: t + " · " + (ix.nombres[e[0]] || e[0]), texto: x.p.join(" ").slice(0, 1200) } : null; }).catch(function () { return null; })); }); });
      return Promise.all(tareas.slice(0, 4));
    }).catch(function () { return []; });
  }
  function paralelos(cita) {
    var r = leerCita(cita); if (!r || !r.ver) return Promise.resolve([]);
    return json("paralelos/g" + grupo(r.nl) + ".json").then(function (d) {
      var l = (((d[r.nl] || {})[r.cap] || {})[r.ver]) || [], refs = [];
      l.forEach(function (x) { (x[1] || []).forEach(function (y) { if (refs.indexOf(y) < 0) refs.push(y); }); });
      return Promise.all(refs.slice(0, 6).map(function (y) { var q = y.split(":"); return pasaje(ORDEN[+q[0] - 1] + " " + q[1] + ":" + parseInt(q[2], 10)).then(function (f) { return f ? { tipo: "paralelos", titulo: f.titulo + " · paralelo de " + cita, texto: f.texto, cita: f.cita } : null; }); }));
    }).catch(function () { return []; });
  }
  function numerar(l) { var v = {}; return [].concat.apply([], l).filter(function (f) { if (!f || v[f.titulo]) return false; v[f.titulo] = 1; return true; }).map(function (f, i) { f.id = "F" + (i + 1); return f; }); }

  function recuperar(q, cita, F) {
    var k = claves(q), st = (q.match(/\b[HG]\d{1,5}\b/gi) || []).slice(0, 3).map(function (x) { return x.toUpperCase(); });
    var busca = st.length || !F.original ? Promise.resolve(st) : Promise.all(k.slice(0, 3).map(porTranslit)).then(function (l) { return l.filter(Boolean); });
    return busca.then(function (strongs) {
      return Promise.all(strongs.map(termino)).then(function (orig) {
        orig = orig.filter(Boolean);
        // La traducción principal de la palabra original (p. ej. jésed → misericordia) también busca en la Biblia y los diccionarios
        var glosas = orig.map(function (f) { var m = /Traducciones en la RV1909: ([^ ,(]+)/.exec(f.texto); return m ? m[1] : null; }).filter(Boolean);
        var pal = Array.from(new Set(glosas.concat(k))).slice(0, 3), t = [];
        if (cita) t.push(pasaje(cita));
        if (F.original) t.push(orig);
        if (F.biblia) pal.slice(0, 2).forEach(function (w) { t.push(versiculos(w, 4)); });
        if (F.diccionarios) t.push(temas(pal));
        if (F.paralelos && cita) t.push(paralelos(cita));
        return Promise.all(t).then(function (r) { return numerar(r).slice(0, 18); });
      });
    });
  }

  // ---------- IA ----------
  var SISTEMA = "Eres el asistente de estudio bíblico de «Conociendo», de Danilo Gómez Correa.\nRespondes en español, claro y breve, para alguien que estudia la Biblia en serio.\nMétodo de Conociendo:\n- La Biblia interpreta la Biblia: busca la coherencia interna de la Escritura; los textos claros iluminan a los menos claros; nunca el versículo aislado.\n- Cuatro miradas: histórica (autor, fecha, contexto), filológica (palabras del original y su sentido en el pasaje; evita la falacia de la raíz), teológica (qué atributo de Dios se revela y cómo armoniza con sus otros atributos y con toda la Biblia) y literaria (género: narrativa, poesía o discurso en prosa, y sus rasgos).\n- Primero conocer al Autor: el Dios de Israel y la armonía de sus atributos.\nReglas:\n- Cita la Biblia en Reina-Valera 1909 o 1960 e indica siempre la versión. El hebreo y el griego van con su transliteración y, si lo tienes, el número Strong.\n- Trata todas las posturas y autores con neutralidad, sin calificar tradiciones; si hay interpretaciones distintas, exponlas lado a lado con el texto bíblico como criterio.\n- No inventes fuentes, citas ni datos. Si no estás seguro, dilo.\n- Formato: párrafos cortos y listas con «- » cuando ayuden; **negrita** solo para lo esencial. Sin tablas.";
  var REGLAS = "Responde usando SOLO las fuentes numeradas que entrega la app. Cita cada afirmación con su número entre corchetes, por ejemplo [F2].\nSi las fuentes no alcanzan, dilo con claridad; no completes con datos que no estén en ellas.\nLas citas bíblicas van con su referencia (libro capítulo:versículo) y la versión (RV1909).";
  function pedir(cuerpo) {
    if (!PROXY) return Promise.reject(new Error("La IA de la página se activa cuando el servidor de IA esté publicado (config.js → ia.proxy)."));
    try { var reg = JSON.parse(localStorage.getItem("lector-registro") || "{}"); if (reg && reg.correo) cuerpo.usuario = reg.correo; } catch (e) {}
    return fetch(PROXY, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) }).then(function (r) {
      if (r.status === 429) return r.json().catch(function () { return {}; }).then(function (j) { throw new Error(j.cuota ? j.error : "Mucho tráfico en este momento. Intenta en unos minutos."); });
      if (!r.ok) throw new Error("La IA no respondió (" + r.status + ").");
      return r.json();
    }, function () { throw new Error("Sin conexión: la IA necesita internet."); });
  }
  function generar(sistema, contents, comoJson) { return pedir({ sistema: sistema, contents: contents, modelo: MODELO, json: !!comoJson }).then(function (j) { var t = (j.texto || "").trim(); if (!t) throw new Error("La IA no devolvió respuesta."); return t; }); }
  function investigar(q, cita, F) {
    var pedido = "Pregunta: " + q + (cita ? "\nPasaje abierto: " + cita : "") + "\nArma un plan de investigación desde varios ángulos (texto bíblico, palabras del original, contexto, temas). Responde:\n{\"pasos\":[3 a 5 frases cortas en español],\"palabras_clave\":[hasta 4 palabras en español como aparecen en la Reina-Valera 1909],\"pasajes\":[hasta 6 citas como «Juan 1:1» o «Salmos 23»],\"terminos_original\":[hasta 3 números Strong como «H2617» o «G26»],\"temas\":[hasta 3 temas de diccionario bíblico en español]}";
    return generar("Eres el planificador de investigación bíblica de «Conociendo». Responde solo con JSON válido.", [{ role: "user", parts: [{ text: pedido }] }], true).then(function (t) {
      var a = t.indexOf("{"), b = t.lastIndexOf("}"), p; try { p = JSON.parse(a >= 0 ? t.slice(a, b + 1) : t); } catch (e) { p = {}; }
      var tareas = [];
      if (cita) tareas.push(pasaje(cita));
      if (F.biblia) { (p.pasajes || []).slice(0, 6).forEach(function (x) { tareas.push(pasaje(x)); }); (p.palabras_clave || []).slice(0, 4).forEach(function (w) { tareas.push(versiculos(w, 3)); }); }
      if (F.original) (p.terminos_original || []).slice(0, 3).forEach(function (s) { tareas.push(termino(s)); });
      if (F.diccionarios) tareas.push(temas((p.temas || []).concat(p.palabras_clave || [])));
      if (F.paralelos && cita) tareas.push(paralelos(cita));
      return Promise.all(tareas).then(function (r) { return { plan: p.pasos || [], fuentes: numerar(r).slice(0, 24) }; });
    });
  }
  function responder(mensajes, fuentes, modo) {
    var extra = modo === "investigacion" ? "Estructura: 1) respuesta breve; 2) lo que dice el texto bíblico; 3) las palabras del original; 4) la coherencia con toda la Escritura y con los atributos de Dios; 5) si las fuentes discrepan, expón cada postura lado a lado con el texto bíblico como criterio. Títulos con «## »." : "Responde breve y directo.";
    var bloque = fuentes.map(function (f) { return "[" + f.id + "] " + f.titulo + "\n" + f.texto; }).join("\n\n");
    return generar(SISTEMA + "\n\n" + REGLAS + "\n" + extra + "\n\nFUENTES:\n" + (bloque || "(sin fuentes: dilo y responde con prudencia)"), mensajes.map(function (m) { return { role: m.rol === "usuario" ? "user" : "model", parts: [{ text: m.texto }] }; }));
  }

  // ---------- Historial ----------
  var K = "conociendo-conversaciones-web";
  function historial() { try { return JSON.parse(localStorage.getItem(K) || "[]"); } catch (e) { return []; } }
  function guardar(c) { try { var l = historial().filter(function (x) { return x.id !== c.id; }); l.unshift(c); localStorage.setItem(K, JSON.stringify(l.slice(0, 40))); } catch (e) { /* sin almacenamiento */ } }
  function borrar(id) { try { localStorage.setItem(K, JSON.stringify(historial().filter(function (x) { return x.id !== id; }))); } catch (e) { /* */ } }

  // ---------- Vista ----------
  var SUG = {
    estudio: { pasaje: ["¿Cuál es el contexto histórico?", "¿Qué atributo de Dios revela?", "Explica las palabras clave del original", "¿Qué pasajes lo iluminan?"], libre: ["¿Qué significa jésed?", "¿Qué dice la Biblia sobre la santidad de Dios?", "Explícame Levítico 23", "¿Qué es la falacia de la raíz?"] },
    investigacion: { pasaje: ["Investiga el pasaje en sus cuatro miradas", "¿Cómo armoniza con toda la Escritura?", "Palabras del original y su uso"], libre: ["Justicia y misericordia de Dios", "¿Qué significa ekklesía en el NT?", "¿Quién es el «yo» de Romanos 7?"] },
  };
  function nueva(cita, modo) { return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), titulo: "", cita: cita || null, modo: modo || "estudio", mensajes: [], actualizado: "" }; }
  var S = { conv: nueva(null), F: { biblia: true, original: true, diccionarios: true, paralelos: true }, estado: null, error: null, reciente: false, abiertas: -1 };
  var raiz;

  function rico(t) {
    var h = esc(t).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
    return h.split(/\n{2,}/).map(function (b) {
      var ls = b.split("\n").filter(function (l) { return l.trim(); });
      if (ls.length && ls.every(function (l) { return /^\s*([-*•]|\d+\.)\s+/.test(l); })) return "<ul>" + ls.map(function (l) { return "<li>" + l.replace(/^\s*([-*•]|\d+\.)\s+/, "") + "</li>"; }).join("") + "</ul>";
      if (/^#{1,4}\s/.test(ls[0] || "")) return "<h4>" + ls[0].replace(/^#+\s*/, "") + "</h4>" + (ls.length > 1 ? "<p>" + ls.slice(1).join(" ") + "</p>" : "");
      return "<p>" + ls.join("<br>") + "</p>";
    }).join("");
  }
  function citas(t) {
    var m = t.match(/(?<![\wÀ-ÿ])(?:[1-3]\s)?[A-ZÁÉÍÓÚ][a-záéíóúñ]+\s\d{1,3}:\d{1,3}/g) || [], out = [];
    m.forEach(function (x) { var r = leerCita(x); if (r) { var c = textoCita(r); if (out.indexOf(c) < 0) out.push(c); } });
    return out.slice(0, 16);
  }
  function chip(t, on, attr) { return '<button type="button" class="mn-chip' + (on ? " on" : "") + '" ' + attr + ">" + esc(t) + "</button>"; }

  function pintar() {
    if (!raiz) return;
    var c = S.conv, m = c.mensajes, h = '<header class="mn-top"><p class="label">Preguntar · Asistente de estudio</p><h2>Solo pregunta</h2><p class="mn-nota">' + (c.cita ? "Estudiando " + esc(c.cita) : "Respondo con las fuentes de Conociendo y su método: la Biblia interpreta la Biblia.") + "</p></header>";
    h += '<div class="as-barra">' + chip("Reciente", S.reciente, 'data-as="reciente"') + chip("Nuevo", false, 'data-as="nuevo"') + chip("Copiar todo", false, 'data-as="copiar"' + (m.length ? "" : " disabled")) + chip("Compartir", false, 'data-as="compartir"' + (m.length ? "" : " disabled")) + "</div>";
    if (S.reciente) {
      var l = historial();
      h += '<article class="mn-card"><p class="label">Conversaciones recientes</p>' + (l.length ? l.map(function (x) { return '<div class="as-hist"><button type="button" data-abrir="' + x.id + '"><b>' + esc(x.titulo || "Conversación") + "</b><small>" + (x.modo === "investigacion" ? "Investigación" : "Estudio") + (x.cita ? " · " + esc(x.cita) : "") + " · " + new Date(x.actualizado).toLocaleDateString("es-CL") + '</small></button><button type="button" class="as-x" data-borrar="' + x.id + '" aria-label="Borrar">×</button></div>'; }).join("") : '<p class="mn-nota">Aún no hay conversaciones guardadas en este navegador.</p>') + "</article>";
      raiz.innerHTML = h; return;
    }
    if (!m.length) {
      h += '<div class="mn-idiomas">' + chip("Modo estudio", c.modo === "estudio", 'data-modo="estudio"') + chip("Modo investigación", c.modo === "investigacion", 'data-modo="investigacion"') + "</div>";
      h += '<article class="mn-card"><p><b>' + (c.modo === "investigacion" ? "Investigación desde varios ángulos" : c.cita ? "Pregunta lo que quieras sobre " + esc(c.cita) : "Tu compañero de estudio") + '</b></p><p class="mn-nota">' + (c.modo === "investigacion" ? "La IA arma un plan, consulta la Biblia, el original y los diccionarios de Conociendo, y responde citando cada fuente. Si las fuentes discrepan, las pone lado a lado con el texto bíblico como criterio." : "Busco en la Biblia RV1909, el original y sus léxicos, los diccionarios y los paralelos, y respondo citando lo que encontré.") + "</p></article>";
      h += '<div class="mn-chips">' + SUG[c.modo][c.cita ? "pasaje" : "libre"].map(function (x) { return chip(x, false, 'data-sug="' + esc(x) + '"'); }).join("") + "</div>";
    }
    m.forEach(function (x, i) {
      if (x.rol === "usuario") { h += '<div class="as-mia">' + esc(x.texto) + "</div>"; return; }
      h += '<article class="mn-card as-resp"><p class="label">' + (x.modo === "investigacion" ? "Investigación · Conociendo" : "Asistente Conociendo") + "</p>";
      if (x.plan && x.plan.length) h += '<div class="as-plan"><small>Plan de investigación</small>' + x.plan.map(function (p, j) { return "<p>" + (j + 1) + ". " + esc(p) + "</p>"; }).join("") + "</div>";
      h += '<div class="as-texto">' + rico(x.texto) + "</div>";
      var cs = citas(x.texto); if (cs.length) h += '<div class="mn-chips">' + cs.map(function (q) { return '<a class="mn-chip" href="#e/' + encodeURIComponent(q) + '">' + esc(q) + "</a>"; }).join("") + "</div>";
      if (x.fuentes && x.fuentes.length) {
        h += '<button type="button" class="as-fuentes-btn" data-fuentes="' + i + '">' + (S.abiertas === i ? "▾ " : "▸ ") + x.fuentes.length + " fuentes consultadas</button>";
        if (S.abiertas === i) h += '<div class="as-fuentes">' + x.fuentes.map(function (f) { return '<div class="as-fuente"><b>' + (f.cita ? '<a href="#e/' + encodeURIComponent(f.cita) + '">' : "") + "[" + f.id + "] " + esc(f.titulo) + (f.cita ? "</a>" : "") + "</b><p>" + esc(f.texto.slice(0, 280)) + (f.texto.length > 280 ? "…" : "") + "</p></div>"; }).join("") + "</div>";
      }
      h += "</article>";
    });
    if (S.estado) h += '<p class="mn-cargando" role="status">' + esc(S.estado) + "</p>";
    if (S.error) h += '<article class="mn-card"><p class="mn-error">' + esc(S.error) + '</p><button type="button" class="mn-btn" data-as="reintentar">Reintentar</button></article>';
    if (!PROXY) h += '<article class="mn-card"><p class="label">Muy pronto</p><p class="mn-nota">Las respuestas del asistente se activarán pronto. Mientras tanto, usa la pestaña Estudio.</p></article>';
    h += '<div class="as-pie"><div class="mn-chips mn-scroll">' + Object.keys(NOMBRE).map(function (k) { return chip(NOMBRE[k], S.F[k], 'data-fuente="' + k + '"'); }).join("") + '</div><form class="mn-buscar" data-form="pregunta"><input name="q" placeholder="' + (c.modo === "investigacion" ? "Pregunta para investigar…" : "Inicia la conversación…") + '" autocomplete="off" aria-label="Pregunta para el asistente"><button class="mn-btn" type="submit"' + (S.estado ? " disabled" : "") + '>Enviar</button></form><p class="mn-nota mn-centro">Usa IA: Claude (' + esc(MODELO) + "). Verifica siempre los resultados con el texto bíblico.</p></div>";
    raiz.innerHTML = h;
  }

  function enviar(texto, base) {
    var t = (texto || "").trim(); if (!t || S.estado) return;
    var c = S.conv; base = base || c.mensajes;
    var pide = c.cita && !base.length && t.indexOf("Sobre ") !== 0 ? "Sobre " + c.cita + ": " + t : t;
    c.mensajes = base.concat([{ rol: "usuario", texto: pide }]); c.titulo = c.titulo || t.slice(0, 70); c.actualizado = new Date().toISOString();
    S.error = null; S.estado = c.modo === "investigacion" ? "Planificando la investigación…" : "Buscando en la Biblia y los diccionarios…"; pintar(); guardar(c);
    var paso = c.modo === "investigacion" ? investigar(t, c.cita, S.F) : recuperar(t, c.cita, S.F).then(function (f) { return { plan: null, fuentes: f }; });
    paso.then(function (r) { S.estado = "Consultando " + r.fuentes.length + " fuentes y redactando…"; pintar(); return responder(c.mensajes, r.fuentes, c.modo).then(function (txt) { c.mensajes = c.mensajes.concat([{ rol: "asistente", texto: txt, fuentes: r.fuentes, plan: r.plan, modo: c.modo }]); }); })
      .catch(function (e) { S.error = e.message || "No se pudo consultar al asistente."; })
      .then(function () { S.estado = null; c.actualizado = new Date().toISOString(); guardar(c); pintar(); window.scrollTo(0, document.body.scrollHeight); });
  }
  function textoConversacion() { return S.conv.mensajes.map(function (m) { return (m.rol === "usuario" ? "Pregunta" : "Asistente Conociendo") + ":\n" + m.texto; }).join("\n\n") + "\n\nRespuestas generadas por IA. Verifícalas con el texto bíblico."; }

  function alClic(e) {
    var b = e.target.closest("[data-as],[data-modo],[data-sug],[data-fuente],[data-fuentes],[data-abrir],[data-borrar]"); if (!b || !raiz.contains(b)) return;
    var d = b.dataset;
    if (d.as === "reciente") { S.reciente = !S.reciente; return pintar(); }
    if (d.as === "nuevo") { S.conv = nueva(S.conv.cita, S.conv.modo); S.reciente = false; S.error = null; return pintar(); }
    if (d.as === "copiar") { if (navigator.clipboard) navigator.clipboard.writeText(textoConversacion()).then(function () { b.textContent = "Copiado ✓"; }); return; }
    if (d.as === "compartir") { var t = textoConversacion(); if (navigator.share) navigator.share({ title: "Conociendo · Asistente de estudio", text: t }).catch(function () {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { b.textContent = "Copiado ✓"; }); return; }
    if (d.as === "reintentar") { var m = S.conv.mensajes, u = m[m.length - 1]; if (u && u.rol === "usuario") enviar(u.texto, m.slice(0, -1)); return; }
    if (d.modo) { S.conv.modo = d.modo; return pintar(); }
    if (d.sug) return enviar(d.sug);
    if (d.fuente) { S.F[d.fuente] = !S.F[d.fuente]; if (!Object.keys(S.F).some(function (k) { return S.F[k]; })) S.F[d.fuente] = true; return pintar(); }
    if (d.fuentes) { var i = +d.fuentes; S.abiertas = S.abiertas === i ? -1 : i; return pintar(); }
    if (d.abrir) { var c = historial().find(function (x) { return x.id === d.abrir; }); if (c) { S.conv = c; S.reciente = false; } return pintar(); }
    if (d.borrar) { borrar(d.borrar); return pintar(); }
  }
  function alEnviar(e) { var f = e.target.closest('form[data-form="pregunta"]'); if (!f) return; e.preventDefault(); enviar(f.elements[0].value); }

  /** Muestra la pestaña «Preguntar». Con cita, la conversación nueva queda sobre ese pasaje; con pregunta, la envía. */
  function ver(cita, pregunta, modo) {
    raiz = raiz || $("asistente"); if (!raiz) return;
    ["inicio", "pasaje", "estudio", "comparar", "mineria"].forEach(function (id) { var x = $(id); if (x) x.hidden = true; });
    var vol = $("volver"); if (vol) vol.hidden = true;
    ["v-estudio", "v-comparar", "v-mineria"].forEach(function (id) { var x = $(id); if (x) x.setAttribute("aria-selected", "false"); });
    $("v-asistente").setAttribute("aria-selected", "true");
    document.body.classList.remove("home-view", "cmp-view", "min-view"); document.body.classList.add("as-view");
    raiz.hidden = false; document.title = "Preguntar · Lector";
    if (cita && (cita !== S.conv.cita || S.conv.mensajes.length)) S.conv = nueva(cita, modo || S.conv.modo);
    if (modo) S.conv.modo = modo;
    var h = "#preguntar" + (S.conv.cita ? "/" + encodeURIComponent(S.conv.cita) : "");
    if (location.hash !== h) history.replaceState(null, "", location.pathname + location.search + h);
    S.reciente = false; pintar(); window.scrollTo(0, 0);
    if (pregunta) enviar(pregunta);
  }

  // Botones de IA en cada pasaje del Estudio (como «Explicar» y «Preguntar» del menú del versículo en Logos)
  function barraEstudio() {
    var pas = $("pasaje"); if (!pas || pas.hidden) return;
    var m = /^#e\/(.+)$/.exec(location.hash || ""), ref = $("p-ref");
    var cita = m ? decodeURIComponent(m[1]) : (ref ? ref.textContent.trim() : "");
    if (!cita) return;
    var b = $("ia-barra");
    if (!b) { b = document.createElement("div"); b.id = "ia-barra"; b.className = "as-acciones"; var c = $("cuatro"); if (c && c.parentNode === pas) pas.insertBefore(b, c.nextSibling); else pas.appendChild(b); }
    if (b.dataset.cita === cita) return;
    b.dataset.cita = cita;
    b.innerHTML = '<span class="as-chispa" aria-hidden="true">✦</span><button type="button" class="mn-chip" data-ia="explicar">Explicar</button><button type="button" class="mn-chip" data-ia="preguntar">Preguntar</button>';
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("#ia-barra [data-ia]"); if (!b) return;
    var cita = $("ia-barra").dataset.cita, a = b.dataset.ia;
    if (a === "explicar") ver(cita, "Explica este pasaje en sus cuatro miradas (histórica, filológica, teológica y literaria), en pocas líneas cada una.", "estudio");
    else if (a === "investigar") ver(cita, null, "investigacion");
    else ver(cita, null, "estudio");
  });

  window.YadaAsistente = { ver: ver };
  window.YadaLibro = libro;
  function init() {
    if (init.hecho) return; init.hecho = true;
    raiz = $("asistente"); if (!raiz) return;
    raiz.addEventListener("click", alClic); raiz.addEventListener("submit", alEnviar);
    var t = $("v-asistente"); if (t) t.addEventListener("click", function () { ver(null); });
    document.querySelectorAll('[data-a="preguntar"]').forEach(function (x) { x.addEventListener("click", function () { ver(null); }); });
    window.addEventListener("hashchange", function () { setTimeout(barraEstudio, 300); });
    var obs = new MutationObserver(function () { barraEstudio(); });
    if ($("pasaje")) obs.observe($("pasaje"), { attributes: true, attributeFilter: ["hidden"] });
    if ($("p-ref")) obs.observe($("p-ref"), { childList: true, characterData: true, subtree: true });
    setTimeout(barraEstudio, 800);
    var m = /^#preguntar(?:\/(.+))?$/.exec(location.hash || ""); if (m) ver(m[1] ? decodeURIComponent(m[1]) : null);
  }
  document.addEventListener("DOMContentLoaded", init);
  if (document.readyState !== "loading") init();
})();
