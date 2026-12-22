// Pestaña «Análisis» del Lector (app web): minería de texto con el mismo motor de la app móvil (mineria-core.js,
// generado desde movil/src/data/mineria-core.ts) y el marco «Arquitecturas de atención y Transformers» (Gómez, 2026).
// En español (Reina-Valera 1909) y en el original (hebreo de Leningrado o griego SBL, por lema).
// Clásica: nube, frecuencia/TF-IDF, n-gramas, red de co-ocurrencia, LDA. Transformers (Gemini por el Worker de
// config.js → ia.proxy): mapa de embeddings (t-SNE), clusters semánticos (BERTopic) y mapa de atención.
// Cada análisis se muestra solo cuando es coherente con el texto elegido.
(function () {
  "use strict";
  var M = window.MineriaCore;
  if (!M) return;
  var $ = function (id) { return document.getElementById(id); };
  var IA = ((window.LECTOR_CONFIG || {}).ia || {});
  var PROXY = IA.proxy || "";
  var MODELO = IA.modelo || "gemini-flash-latest";
  var MODELO_EMB = IA.embeddings || "gemini-embedding-001";

  var ORDEN = ["Génesis","Éxodo","Levítico","Números","Deuteronomio","Josué","Jueces","Rut","1 Samuel","2 Samuel","1 Reyes","2 Reyes","1 Crónicas","2 Crónicas","Esdras","Nehemías","Ester","Job","Salmos","Proverbios","Eclesiastés","Cantares","Isaías","Jeremías","Lamentaciones","Ezequiel","Daniel","Oseas","Joel","Amós","Abdías","Jonás","Miqueas","Nahúm","Habacuc","Sofonías","Hageo","Zacarías","Malaquías","Mateo","Marcos","Lucas","Juan","Hechos","Romanos","1 Corintios","2 Corintios","Gálatas","Efesios","Filipenses","Colosenses","1 Tesalonicenses","2 Tesalonicenses","1 Timoteo","2 Timoteo","Tito","Filemón","Hebreos","Santiago","1 Pedro","2 Pedro","1 Juan","2 Juan","3 Juan","Judas","Apocalipsis"];
  var ABREV = { gn:"Génesis", gen:"Génesis", ex:"Éxodo", exo:"Éxodo", lv:"Levítico", lev:"Levítico", nm:"Números", num:"Números", dt:"Deuteronomio", deut:"Deuteronomio", jos:"Josué", jue:"Jueces", rt:"Rut", "1 s":"1 Samuel", "2 s":"2 Samuel", "1 r":"1 Reyes", "2 r":"2 Reyes", "1 cr":"1 Crónicas", "2 cr":"2 Crónicas", esd:"Esdras", neh:"Nehemías", est:"Ester", sal:"Salmos", salmo:"Salmos", pr:"Proverbios", prov:"Proverbios", ec:"Eclesiastés", ecl:"Eclesiastés", cnt:"Cantares", cant:"Cantares", is:"Isaías", isa:"Isaías", jer:"Jeremías", lm:"Lamentaciones", lam:"Lamentaciones", ez:"Ezequiel", dn:"Daniel", dan:"Daniel", os:"Oseas", jl:"Joel", am:"Amós", abd:"Abdías", jon:"Jonás", mi:"Miqueas", nah:"Nahúm", hab:"Habacuc", sof:"Sofonías", hag:"Hageo", zac:"Zacarías", mal:"Malaquías", mt:"Mateo", mr:"Marcos", mc:"Marcos", lc:"Lucas", jn:"Juan", hch:"Hechos", ro:"Romanos", rom:"Romanos", "1 co":"1 Corintios", "2 co":"2 Corintios", ga:"Gálatas", gal:"Gálatas", ef:"Efesios", fil:"Filipenses", col:"Colosenses", "1 ts":"1 Tesalonicenses", "2 ts":"2 Tesalonicenses", "1 ti":"1 Timoteo", "2 ti":"2 Timoteo", tit:"Tito", flm:"Filemón", heb:"Hebreos", stg:"Santiago", "1 p":"1 Pedro", "2 p":"2 Pedro", "1 jn":"1 Juan", "2 jn":"2 Juan", "3 jn":"3 Juan", jud:"Judas", ap:"Apocalipsis", apoc:"Apocalipsis" };
  var GRUPOS = [[1,5],[6,12],[13,17],[18,22],[23,27],[28,39],[40,44],[45,66]];
  function grupo(nl) { for (var i = 0; i < GRUPOS.length; i++) if (nl >= GRUPOS[i][0] && nl <= GRUPOS[i][1]) return i + 1; return 1; }
  function norm(s) { return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\./g, "").replace(/\s+/g, " ").trim(); }
  function libroDe(nombre) {
    var nb = norm(nombre).replace(/^([1-3])\s*/, "$1 ");
    var l = ORDEN.find(function (x) { return norm(x) === nb; }) || ABREV[nb] || (nb.length >= 3 ? ORDEN.find(function (x) { return norm(x).indexOf(nb) === 0; }) : null);
    return l ? ORDEN.indexOf(l) + 1 : 0;
  }
  function leerCorpus(q) {
    var m = /^\s*([1-3]?\s*[^\d:]+?)\s*(\d+)?(?:\s*[:.,]\s*\d+)?\s*$/.exec(q || "");
    if (!m) return null;
    var nl = libroDe(m[1]);
    return nl ? { nl: nl, libro: ORDEN[nl - 1], cap: m[2] ? +m[2] : null } : null;
  }
  var cache = {};
  function json(ruta) { if (!cache[ruta]) cache[ruta] = fetch(ruta).then(function (r) { if (!r.ok) throw new Error(ruta); return r.json(); }); return cache[ruta]; }
  function limpiar(s) { return (s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(); }
  function segPrincipal(m) { var s = (m || "").slice(1).split("/"); return s.find(function (x) { return /^[NVA]/.test(x); }) || s[s.length - 1] || ""; }
  function contenido(t, he) { if (!t[1]) return false; return he ? /^(N[cg]|V|A)/.test(segPrincipal(t[2])) : /^(N-(?!PRI)|V-|A-)/.test(t[2] || ""); }
  function tokOr(t, he, lx) { var s = (t[1] || "").split("/")[0].replace(/[a-z]+$/, ""); var e = lx[s] || {}; return { f: t[0].replace(/[׃׀,.;:·]+$/, ""), s: s, l: e.l, x: e.x, c: contenido(t, he) }; }
  function nums(o) { return Object.keys(o || {}).map(Number).sort(function (a, b) { return a - b; }); }

  function cargarCorpus(q) {
    var c = leerCorpus(q); if (!c) return Promise.resolve(null);
    var he = c.nl <= 39, g = grupo(c.nl);
    return Promise.all([json("biblias/valera/g" + g + ".json"), json("morfo/" + (he ? "he" : "sbl") + "/g" + g + ".json").catch(function () { return {}; }), json("morfo/lex-" + (he ? "h" : "g") + ".json").catch(function () { return {}; })]).then(function (r) {
      var rv = r[0][c.nl] || {}, mo = r[1][c.nl] || {}, lx = r[2], docs;
      if (c.cap) {
        var cap = rv[c.cap] || {};
        docs = nums(cap).map(function (v) { return { id: String(v), etiqueta: "v. " + v, cita: c.libro + " " + c.cap + ":" + v, es: limpiar(cap[v]), or: ((mo[c.cap] || {})[v] || []).map(function (t) { return tokOr(t, he, lx); }) }; });
      } else {
        docs = nums(rv).map(function (k) { var vs = nums(rv[k]); return { id: String(k), etiqueta: "cap. " + k, cita: c.libro + " " + k, es: vs.map(function (v) { return limpiar(rv[k][v]); }).join(" "), or: [].concat.apply([], vs.map(function (v) { return ((mo[k] || {})[v] || []).map(function (t) { return tokOr(t, he, lx); }); })) }; });
      }
      if (!docs.length) return null;
      return { titulo: c.cap ? c.libro + " " + c.cap : c.libro, nl: c.nl, he: he, unidad: c.cap ? "versículo" : "capítulo", docs: docs };
    });
  }

  // ---------- IA (Gemini por el Worker) ----------
  function pedirIA(cuerpo) {
    if (!PROXY) return Promise.reject(new Error("La capa Transformer necesita el servidor de IA (config.js → ia.proxy)."));
    return fetch(PROXY, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) }).then(function (r) {
      if (r.status === 429) throw new Error("Se alcanzó el límite gratuito de consultas por ahora. Intenta en unos minutos.");
      if (!r.ok) throw new Error("La IA no respondió (" + r.status + ").");
      return r.json();
    });
  }
  function generarJson(pedido) {
    return pedirIA({ sistema: M.SISTEMA_MINERIA, contents: [{ role: "user", parts: [{ text: pedido }] }], modelo: MODELO, json: true }).then(function (j) {
      var t = j.texto || "", a = t.indexOf("{"), b = t.lastIndexOf("}");
      try { return JSON.parse(a >= 0 && b > a ? t.slice(a, b + 1) : t); } catch (e) { throw new Error("La IA respondió en un formato que no se pudo leer."); }
    });
  }
  function embeddings(textos) {
    var lotes = []; for (var i = 0; i < textos.length; i += 100) lotes.push(textos.slice(i, i + 100));
    return lotes.reduce(function (p, lote) { return p.then(function (acc) { return pedirIA({ tipo: "embed", textos: lote, modelo: MODELO_EMB }).then(function (j) { return acc.concat(j.vectores || []); }); }); }, Promise.resolve([]));
  }

  // ---------- Estado ----------
  var MIN_TEMAS = 8, MIN_EMB = 6;
  var S = { q: "Juan 1", corpus: null, idioma: "es", o: { stop: true, dominio: true }, sec: "clasica", emb: null, sel: 0, temas: null, k: 4, modo: "frec", rel: null, cargando: null, error: null };
  var raiz;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function vista() { var cp = S.corpus; return { idioma: S.idioma, he: cp.he, lemas: lemas(cp.docs), formas: S._formas || (S._formas = M.formasEs(cp.docs)) }; }
  function lemas(docs) { if (S._lemas) return S._lemas; var m = new Map(); docs.forEach(function (d) { d.or.forEach(function (o) { if (o.s && !m.has(o.s)) m.set(o.s, { l: o.l || o.f, x: o.x }); }); }); return (S._lemas = m); }
  function nom(t) { var v = vista(); if (v.idioma === "es") return { p: v.formas.get(t) || t }; var x = v.lemas.get(t); return { p: (x && x.l) || t, s: x && x.x ? x.x + " · " + t : t }; }
  function claseOr() { return S.idioma === "es" ? "" : S.corpus.he ? " mn-he" : " mn-gr"; }
  function T() { return M.terminos(S.corpus.docs, S.idioma, S.o); }
  function idiomaTxt() { return S.idioma === "es" ? "español (RV1909)" : S.corpus.he ? "hebreo (por lema)" : "griego (por lema)"; }
  function pct(x) { return Math.round(x * 100) + " %"; }

  function ficha(g, titulo, muestra, hallazgo, decision, cuerpo, color) {
    return '<article class="mn-ficha"' + (color ? ' style="--mn-c:' + color + '"' : "") + '><header><span class="mn-g">' + esc(g) + "</span><h3>" + esc(titulo) + "</h3></header>" + cuerpo +
      '<footer><p><b>Qué muestra:</b> ' + esc(muestra) + "</p>" + (hallazgo ? "<p><b>Hallazgo:</b> " + esc(hallazgo) + "</p>" : "") + (decision ? "<p><b>Para el estudio:</b> " + esc(decision) + "</p>" : "") + "</footer></article>";
  }
  function chip(txt, act, data, extra) { return '<button type="button" class="mn-chip' + (act ? " on" : "") + '" ' + data + (extra || "") + ">" + esc(txt) + "</button>"; }
  function barras(filas, opts) {
    opts = opts || {}; var max = Math.max.apply(null, [1e-9].concat(filas.map(function (f) { return f[1]; })));
    return '<div class="mn-barras">' + filas.map(function (f) {
      var n = opts.termino === false ? { p: f[0] } : nom(f[0]);
      return '<button type="button" class="mn-barra" ' + (opts.termino === false ? "disabled" : 'data-t="' + esc(f[0]) + '"') + '><span class="mn-bl"><span class="' + (opts.termino === false ? "" : claseOr()) + '">' + esc(n.p) + "</span>" + (n.s ? "<small>" + esc(n.s) + "</small>" : "") + '</span><span class="mn-bf"><i style="width:' + Math.max(3, f[1] / max * 100) + "%;" + (opts.color ? "background:" + opts.color : "") + '"></i></span><span class="mn-bv">' + esc(opts.formato ? opts.formato(f[1]) : f[1]) + "</span></button>";
    }).join("") + "</div>";
  }

  function clasica() {
    var cp = S.corpus, t = T(), frec = M.frecuencias(t);
    var limpieza = '<div class="mn-chips">' + chip("Quitar palabras vacías", S.o.stop, 'data-op="stop"') + (S.idioma === "es" ? chip("Quitar palabras del dominio", S.o.dominio, 'data-op="dominio"') : "") + "</div>";
    if (!frec.length) return limpieza + '<article class="mn-card"><p>No hay texto para analizar en este idioma.</p></article>';
    var tf = M.rankingTfidf(M.matrizTfidf(t)), bi = M.ngramas(t, 2), tri = M.ngramas(t, 3), red = M.redCoocurrencia(t, 14);
    var max = frec[0][1], col = ["var(--c-hist)", "var(--c-filo)", "var(--c-teo)", "var(--c-lit)", "var(--accent)"];
    var nube = frec.slice(0, 36).slice().sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }).map(function (f, i) { return '<button type="button" class="' + claseOr() + '" data-t="' + esc(f[0]) + '" style="font-size:' + M.tamanoNube(f[1], max, 14, 38) + "px;color:" + col[i % 5] + '">' + esc(nom(f[0]).p) + "</button>"; }).join("");
    var h = limpieza + ficha("G1", "Nube de palabras", "Las palabras más repetidas en " + idiomaTxt() + ". Tamaño = frecuencia.", "Domina «" + nom(frec[0][0]).p + "» (" + frec[0][1] + " veces)" + (frec[2] ? ", seguida de «" + nom(frec[1][0]).p + "» y «" + nom(frec[2][0]).p + "»." : "."), "Primera foto del texto: sirve para mirar, no para medir.", '<div class="mn-nube' + (S.idioma === "or" && cp.he ? " rtl" : "") + '">' + nube + "</div>");
    h += ficha("G2", "Barras de frecuencia o TF-IDF", "La versión cuantitativa de la nube. TF-IDF premia las palabras que distinguen a unos documentos de otros.", "Por frecuencia: «" + nom(frec[0][0]).p + "». Por TF-IDF: «" + nom(tf[0][0]).p + "».", "Las palabras con TF-IDF alto marcan lo propio de cada " + cp.unidad + "; las frecuentes, el tema común.",
      '<div class="mn-chips">' + chip("Frecuencia", S.modo === "frec", 'data-modo="frec"') + chip("TF-IDF", S.modo === "tfidf", 'data-modo="tfidf"') + "</div>" + barras((S.modo === "frec" ? frec : tf).slice(0, 12), { formato: S.modo === "frec" ? String : function (x) { return x.toFixed(2); } }));
    if (bi.length) h += ficha("G3", "N-gramas", "Frases de 2 y 3 términos que se repiten (después de limpiar).", bi[0] ? "La más repetida: «" + bi[0][0].map(function (x) { return nom(x).p; }).join(" ") + "» (" + bi[0][1] + " veces)." : "Ninguna frase se repite dos veces.", "Fórmulas y expresiones fijas del texto: pistas de estructura y de énfasis.",
      '<div class="mn-lista">' + tri.slice(0, 4).concat(bi.slice(0, 8)).map(function (g) { return '<div><span class="' + claseOr() + '">' + esc(g[0].map(function (x) { return nom(x).p; }).join(" ")) + "</span><b>" + g[1] + "</b></div>"; }).join("") + "</div>");
    if (red.aristas.length >= 2) h += ficha("G4", "Red de co-ocurrencia", "Qué términos aparecen en el mismo " + cp.unidad + ". Nodo grande = frecuente; línea gruesa = juntos muchas veces.", red.aristas[0] ? "La pareja más fuerte: «" + nom(red.nodos[red.aristas[0].a].t).p + "» – «" + nom(red.nodos[red.aristas[0].b].t).p + "» (" + red.aristas[0].w + " " + cp.unidad + "s)." : "Pocas co-ocurrencias repetidas.", "Ideas que el texto une: conexiones para seguir con pasajes paralelos.", svgRed(red));
    var claveT = cp.titulo + "|" + S.idioma + "|" + S.o.stop + "|" + S.o.dominio + "|" + S.k, tm = S.temas && S.temas.clave === claveT ? S.temas.t : null;
    if (cp.docs.length >= MIN_TEMAS) h += ficha("G5", "Temas con LDA", "Grupos de palabras que tienden a aparecer juntas, armados solo con conteos (cada " + cp.unidad + " mezcla temas).", tm ? tm.length + " temas; el mayor reúne el " + pct(tm[0].peso) + " de las palabras." : "", "Con textos cortos, contar no basta: para agrupar por significado están los embeddings (Transformers).",
      '<div class="mn-chips">' + [3, 4, 5].map(function (n) { return chip(n + " temas", S.k === n, 'data-k="' + n + '"'); }).join("") + "</div>" + (tm ? tm.map(function (x, i) { return '<p class="mn-sub">Tema ' + (i + 1) + " · " + pct(x.peso) + (x.docs.length ? " · " + x.docs.length + " " + cp.unidad + "s" : "") + '</p><div class="mn-chips">' + x.palabras.slice(0, 6).map(function (w) { return '<span class="mn-chip' + claseOr() + '">' + esc(nom(w[0]).p) + "</span>"; }).join("") + "</div>"; }).join("") : '<button type="button" class="mn-btn" data-acc="lda">Calcular temas</button>'));
    h += noAplica([!bi.length && "N-gramas: ninguna frase se repite en este texto.", red.aristas.length < 2 && "Red de co-ocurrencia: pocas palabras aparecen juntas en más de un " + cp.unidad + ".", cp.docs.length < MIN_TEMAS && "Temas con LDA: necesita al menos " + MIN_TEMAS + " " + cp.unidad + "s (hay " + cp.docs.length + "); prueba con un capítulo más largo o un libro."]);
    return h;
  }
  function noAplica(l) { l = l.filter(Boolean); return l.length ? '<article class="mn-card"><p class="label">No aplican a este texto</p>' + l.map(function (m) { return '<p class="mn-nota">• ' + esc(m) + "</p>"; }).join("") + "</article>" : ""; }
  function svgRed(red) {
    var W = Math.min(600, raiz.clientWidth - 40), H = Math.min(W, 380), pos = M.circulo(red.nodos.length).map(function (p) { return [p[0] * W, p[1] * H]; });
    var maxN = Math.max.apply(null, [1].concat(red.nodos.map(function (n) { return n.n; }))), maxW = Math.max.apply(null, [1].concat(red.aristas.map(function (e) { return e.w; })));
    var fam = S.idioma === "es" ? "var(--sans)" : S.corpus.he ? "var(--heb)" : "var(--grk)";
    return '<svg class="mn-svg" viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="Red de co-ocurrencia">' + red.aristas.map(function (e) { return '<line x1="' + pos[e.a][0] + '" y1="' + pos[e.a][1] + '" x2="' + pos[e.b][0] + '" y2="' + pos[e.b][1] + '" stroke="var(--accent)" stroke-opacity="' + (0.25 + 0.6 * e.w / maxW) + '" stroke-width="' + (1 + 4 * e.w / maxW) + '"/>'; }).join("") +
      red.nodos.map(function (n, i) { var r = 6 + 12 * Math.sqrt(n.n / maxN); return '<circle cx="' + pos[i][0] + '" cy="' + pos[i][1] + '" r="' + r + '" fill="var(--surface)" stroke="var(--c-filo)" stroke-width="2"/><text x="' + pos[i][0] + '" y="' + (pos[i][1] + r + 14) + '" text-anchor="middle" font-size="13" style="font-family:' + fam + '" fill="var(--ink)">' + esc(nom(n.t).p) + "</text>"; }).join("") + "</svg>";
  }

  function transformers() {
    var cp = S.corpus;
    if (!PROXY) return '<article class="mn-card"><p class="label">Transformers</p><p>El mapa de embeddings, los clusters semánticos y el mapa de atención usan Gemini a través del servidor de IA del sitio. Se activan poniendo la dirección del Worker (<code>movil/servidor</code>) en <code>config.js → ia.proxy</code>.</p><p class="mn-nota">En la app móvil funcionan con la clave de Gemini.</p></article>';
    var clave = cp.titulo + "|" + S.idioma, E = S.emb && S.emb.clave === clave ? S.emb : null, t = T(), h = "";
    if (cp.docs.length >= MIN_EMB) {
      if (!E) h += '<article class="mn-card"><p>Cada ' + cp.unidad + " se convierte en un vector de significado (embedding, " + esc(MODELO_EMB) + ") en " + idiomaTxt() + '.</p><button type="button" class="mn-btn" data-acc="emb">Calcular embeddings (' + cp.docs.length + " " + cp.unidad + "s)</button></article>";
      else {
        var k = Math.max(2, Math.min(5, Math.round(cp.docs.length / 6))), gr = M.kmedias(E.E, k), desc = M.ctfidf(t, gr, k, 5);
        var tam = desc.map(function (_, j) { return gr.filter(function (g) { return g === j; }).length; });
        h += ficha("G6", "Mapa de embeddings (t-SNE)", "Cada punto es un " + cp.unidad + "; los de significado parecido quedan juntos aunque usen palabras distintas. Color = cluster.", cp.docs.length + " " + cp.unidad + "s en " + k + " clusters de significado.", "Ver el texto como territorios: qué partes hablan de lo mismo.", svgMapa(E.Y, gr));
        h += ficha("G7", "Clusters semánticos (BERTopic)", "Los grupos del mapa (embeddings agrupados con k-medias), descritos con sus palabras más representativas (c-TF-IDF).", "El mayor reúne " + Math.max.apply(null, tam) + " " + cp.unidad + "s.", "Temas más coherentes que LDA: secciones del texto por significado.", desc.map(function (w, j) { var mi = cp.docs.filter(function (_, i) { return gr[i] === j; }); return '<p class="mn-sub">Cluster ' + (j + 1) + " · " + mi.length + " " + cp.unidad + "s: " + mi.slice(0, 10).map(function (d) { return d.id; }).join(", ") + (mi.length > 10 ? "…" : "") + '</p><div class="mn-chips">' + w.map(function (x) { return '<span class="mn-chip' + claseOr() + '">' + esc(nom(x[0]).p) + "</span>"; }).join("") + "</div>"; }).join(""));
      }
    }
    if (cp.unidad === "versículo") {
      var sel = Math.min(S.sel, cp.docs.length - 1), cr = clave + "|" + sel, r = S.rel && S.rel.clave === cr ? S.rel.r : null;
      h += ficha("G8", "Mapa de atención", "Qué palabras del versículo pesan al entender cada palabra. Fila = palabra que consulta; columna = palabra consultada.", r && r.pares[0] ? r.tokens[r.pares[0].de] + " → " + r.tokens[r.pares[0].a] + ": " + r.pares[0].motivo : "", "Pesos estimados por el modelo de lenguaje a partir del texto; no son los pesos internos ni una explicación causal.",
        '<div class="mn-chips mn-scroll">' + cp.docs.slice(0, 200).map(function (d, i) { return chip(d.etiqueta, i === sel, 'data-sel="' + i + '"'); }).join("") + '</div><p class="mn-or' + claseOr() + '">' + esc(textoDoc(cp.docs[sel])) + "</p>" +
        (r ? svgMatriz(r) + r.pares.slice(0, 6).map(function (p) { return '<p class="mn-nota">' + esc(r.tokens[p.de]) + " → " + esc(r.tokens[p.a]) + " (" + (+p.peso).toFixed(2) + "): " + esc(p.motivo) + "</p>"; }).join("") : '<button type="button" class="mn-btn" data-acc="rel">Calcular el mapa de atención</button>'));
    }
    h += noAplica([cp.docs.length < MIN_EMB && "Mapa de embeddings y clusters: necesitan al menos " + MIN_EMB + " " + cp.unidad + "s (hay " + cp.docs.length + ").", cp.unidad !== "versículo" && "Mapa de atención: se calcula por versículo; elige un capítulo (por ejemplo «Juan 1»)."]);
    h += '<p class="mn-nota mn-centro">Transformers: ' + esc(MODELO_EMB) + " (embeddings) y " + esc(MODELO) + " (atención). Resultados generados por IA: verifícalos con el texto bíblico.</p>";
    return h;
  }
  function textoDoc(d) { return S.idioma === "es" ? d.es : d.or.map(function (t) { return t.f; }).join(" "); }
  function svgMapa(pts, gr) {
    var W = Math.min(600, raiz.clientWidth - 40), H = Math.min(W, 340), xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), col = ["var(--c-hist)", "var(--c-filo)", "var(--c-teo)", "var(--c-lit)", "var(--accent)"];
    var px = function (x) { return 20 + (x - x0) / ((x1 - x0) || 1) * (W - 40); }, py = function (y) { return 20 + (y - y0) / ((y1 - y0) || 1) * (H - 40); };
    return '<svg class="mn-svg" viewBox="0 0 ' + W + " " + H + '" width="100%" role="img" aria-label="Mapa de embeddings"><rect width="' + W + '" height="' + H + '" rx="12" fill="var(--bg)"/>' + pts.map(function (p, i) { return '<circle data-sel="' + i + '" cx="' + px(p[0]) + '" cy="' + py(p[1]) + '" r="' + (i === S.sel ? 9 : 6) + '" fill="' + col[gr[i] % 5] + '" fill-opacity=".85"' + (i === S.sel ? ' stroke="var(--ink)" stroke-width="2"' : "") + ' style="cursor:pointer"><title>' + esc(S.corpus.docs[i].cita) + "</title></circle>" + (pts.length <= 40 ? '<text x="' + (px(p[0]) + 8) + '" y="' + (py(p[1]) + 4) + '" font-size="10" fill="var(--muted)">' + esc(S.corpus.docs[i].id) + "</text>" : ""); }).join("") + "</svg>";
  }
  function svgMatriz(r) {
    var n = r.tokens.length, izq = 96, c = Math.max(16, Math.min(28, (Math.min(600, raiz.clientWidth - 40) - izq) / Math.max(1, n))), Mx = [];
    for (var i = 0; i < n; i++) { Mx.push(new Array(n).fill(0)); }
    r.pares.forEach(function (p) { if (Mx[p.de] && p.a < n) Mx[p.de][p.a] = Math.max(Mx[p.de][p.a], Math.min(1, Math.max(0, +p.peso))); });
    var fam = S.idioma === "es" ? "var(--sans)" : S.corpus.he ? "var(--heb)" : "var(--grk)";
    return '<div class="mn-scroll"><svg width="' + (izq + n * c) + '" height="' + (n * c + 4) + '">' + r.tokens.map(function (t, i) { return '<text x="' + (izq - 6) + '" y="' + (i * c + c * 0.68) + '" text-anchor="end" font-size="12" style="font-family:' + fam + '" fill="var(--ink)">' + esc(String(t).slice(0, 14)) + "</text>"; }).join("") + Mx.map(function (f, i) { return f.map(function (w, j) { return '<rect x="' + (izq + j * c) + '" y="' + i * c + '" width="' + (c - 2) + '" height="' + (c - 2) + '" rx="3" fill="var(--c-filo)" fill-opacity="' + (0.06 + 0.9 * w) + '"/>'; }).join(""); }).join("") + "</svg></div>";
  }
  // ---------- Pintar ----------
  function pintar() {
    if (!raiz) return;
    var cp = S.corpus, h = '<header class="mn-top"><p class="label">Análisis · minería de texto</p><h2>Del texto al conocimiento</h2><p class="mn-nota">Un capítulo o un libro, en español y en el idioma original.</p></header>';
    h += '<form class="mn-buscar" data-form="corpus"><input name="q" value="' + esc(S.q) + '" placeholder="Capítulo (Juan 1) o libro (Rut)" autocomplete="off" aria-label="Capítulo o libro para analizar"><button class="mn-btn" type="submit">Analizar</button></form>';
    h += '<div class="mn-chips">' + ["Juan 1", "Salmos 23", "Levítico 23", "Rut", "Romanos 8", "Isaías 53"].map(function (e) { return chip(e, S.q === e, 'data-q="' + e + '"'); }).join("") + "</div>";
    if (S.error) h += '<p class="mn-error">' + esc(S.error) + "</p>";
    if (!cp) { h += S.cargando === "corpus" ? '<article class="mn-card"><p>Cargando el texto…</p></article>' : '<article class="mn-card"><p>No reconozco ese texto. Escribe un capítulo («Juan 1», «Sal 23») o un libro completo («Rut», «Romanos»).</p></article>'; raiz.innerHTML = h; return; }
    h += '<article class="mn-card"><h3 class="mn-titulo">' + esc(cp.titulo) + '</h3><p class="mn-nota">' + cp.docs.length + " " + cp.unidad + "s · cada " + cp.unidad + ' es un documento</p><div class="mn-idiomas" role="tablist">' + chip("Español · RV1909", S.idioma === "es", 'data-idioma="es" role="tab" aria-selected="' + (S.idioma === "es") + '"') + chip(cp.he ? "Hebreo · עִבְרִית" : "Griego · ἑλληνική", S.idioma === "or", 'data-idioma="or" role="tab" aria-selected="' + (S.idioma === "or") + '"') + "</div></article>";
    h += '<nav class="mn-secciones" role="tablist">' + [["clasica", "Clásica"], ["transformers", "Transformers"]].map(function (x) { return chip(x[1], S.sec === x[0], 'data-sec="' + x[0] + '" role="tab" aria-selected="' + (S.sec === x[0]) + '"'); }).join("") + "</nav>";
    h += S.sec === "clasica" ? clasica() : transformers();
    if (S.cargando && S.cargando !== "corpus") h += '<p class="mn-cargando" role="status">Procesando con IA…</p>';
    h += '<p class="mn-nota">Marco: «Arquitecturas de atención y Transformers» (Gómez, 2026). Textos de dominio público: Reina-Valera 1909, Códice de Leningrado, SBL Greek New Testament.</p>';
    raiz.innerHTML = h;
  }
  function ia(que, f) {
    S.cargando = que; S.error = null; pintar();
    return f().catch(function (e) { S.error = e.message || "No se pudo completar."; }).then(function () { S.cargando = null; pintar(); });
  }
  function abrirCorpus(q) {
    S.q = q; S.corpus = null; S.cargando = "corpus"; S.error = null; S.sel = 0; S._lemas = null; S._formas = null; pintar();
    cargarCorpus(q).then(function (cp) {
      S.corpus = cp; S.cargando = null; pintar();
    }).catch(function () { S.cargando = null; S.error = "No se pudo cargar el texto (¿sin conexión?)."; pintar(); });
  }

  function alClic(e) {
    var b = e.target.closest("[data-q],[data-idioma],[data-sec],[data-op],[data-modo],[data-k],[data-acc],[data-sel]");
    if (!b || !raiz.contains(b)) return;
    var d = b.dataset;
    if (d.q) return abrirCorpus(d.q);
    if (d.idioma) { S.idioma = d.idioma; return pintar(); }
    if (d.sec) { S.sec = d.sec; return pintar(); }
    if (d.op) { S.o[d.op] = !S.o[d.op]; return pintar(); }
    if (d.modo) { S.modo = d.modo; return pintar(); }
    if (d.k) { S.k = +d.k; return pintar(); }
    if (d.sel) { S.sel = +d.sel; return pintar(); }
    var cp = S.corpus, clave = cp.titulo + "|" + S.idioma;
    if (d.acc === "lda") { S.temas = { clave: cp.titulo + "|" + S.idioma + "|" + S.o.stop + "|" + S.o.dominio + "|" + S.k, t: M.lda(T(), S.k, cp.docs.length > 60 ? 120 : 200) }; return pintar(); }
    if (d.acc === "emb") return ia("emb", function () { return embeddings(cp.docs.map(textoDoc)).then(function (E) { S.emb = { clave: clave, E: E, Y: M.tsne2(E) }; }); });
    if (d.acc === "rel") { var sel = Math.min(S.sel, cp.docs.length - 1); return ia("rel", function () { return generarJson(M.pedidoRelaciones(cp.docs[sel], S.idioma)).then(function (r) { var n = (r.tokens || []).length; S.rel = { clave: clave + "|" + sel, r: { tokens: r.tokens || [], pares: (r.pares || []).filter(function (p) { return p.de < n && p.a < n; }) } }; }); }); }
  }
  function alEnviar(e) {
    var f = e.target.closest("form[data-form]"); if (!f) return;
    e.preventDefault();
    var v = (f.elements[0].value || "").trim(); if (v) abrirCorpus(v);
  }

  // ---------- Vista (pestaña «Minería» del Lector) ----------
  function ver(q) {
    raiz = raiz || $("mineria");
    if (!raiz) return;
    ["inicio", "pasaje", "estudio", "comparar", "asistente"].forEach(function (id) { var x = $(id); if (x) x.hidden = true; });
    var vol = $("volver"); if (vol) vol.hidden = true;
    var va = $("v-asistente"); if (va) va.setAttribute("aria-selected", "false"); document.body.classList.remove("as-view");
    ["v-estudio", "v-comparar"].forEach(function (id) { var x = $(id); if (x) x.setAttribute("aria-selected", "false"); });
    $("v-mineria").setAttribute("aria-selected", "true");
    document.body.classList.remove("home-view", "cmp-view"); document.body.classList.add("min-view");
    raiz.hidden = false; document.title = "Análisis · Lector";
    var h = "#analisis" + (q ? "/" + encodeURIComponent(q) : "");
    if (location.hash !== h) history.replaceState(null, "", location.pathname + location.search + h);
    if (q && q !== S.q) abrirCorpus(q); else if (!S.corpus && S.cargando !== "corpus") abrirCorpus(S.q); else pintar();
    window.scrollTo(0, 0);
  }
  window.YadaMineria = { ver: ver };
  document.addEventListener("DOMContentLoaded", init);
  if (document.readyState !== "loading") init();
  function init() {
    if (init.hecho) return; init.hecho = true;
    raiz = $("mineria"); if (!raiz) return;
    raiz.addEventListener("click", alClic); raiz.addEventListener("submit", alEnviar);
    var b = $("v-mineria"); if (b) b.addEventListener("click", function () { ver(null); });
    document.querySelectorAll('[data-a="mineria"]').forEach(function (x) { x.addEventListener("click", function () { ver(null); }); });
    var m = /^#analisis(?:\/(.+))?$/.exec(location.hash || ""); if (m) ver(m[1] ? decodeURIComponent(m[1]) : null);
  }
})();
