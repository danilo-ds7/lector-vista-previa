// Une cada palabra del original con la que la traduce, por su número Strong (no por parecido).
// Etiquetas: strong/valera (RV1909, módulo SpaRV1909, Rubén Gómez, con su permiso) y strong/kjv (módulo KJV de CrossWire).
// Cada etiqueta es [palabra, código] o [palabra, código, 1] cuando empieza otra palabra del original con el mismo código.
(function (raiz) {
  "use strict";
  var GR = [[1, 5], [6, 12], [13, 17], [18, 22], [23, 27], [28, 39], [40, 44], [45, 66]], mem = {};
  var VACIAS = {};
  ("a á al ante bajo con contra de del desde en entre hacia hasta para por según sin sobre tras y é e o ó u ú ni que qué el la lo los las un una unos unas se me te le les nos os mi mis tu tus su sus nuestro nuestra nuestros nuestras vuestro vuestra vuestros vuestras yo tú él ella ellos ellas nosotros vosotros mí ti sí si no más mas ya pues porque como cuando cual cuales cuyo cuya cuyos cuyas quien quienes este esta estos estas esto ese esa esos esas eso aquel aquella aquellos aquellas aquello he ha han has hemos habéis había habían hube hubo hubieron haya hayan hubiere hubiese es son era eran fué fue fueron ser sea sean será serán sido siendo soy eres está están estaba estaban estoy oh todo toda todos todas también así entonces aun aún muy donde do tan " +
   "the of and to in that he shall unto for i his a they be is him not them it with all thou thy was which my me said but ye their have will thee from as are when this out were upon by you up there had into so or her on your one we before then us if an also she hath am o at who do now its these those than our thine no been may did let mine").split(" ").forEach(function (w) { VACIAS[w] = 1; });
  // Mismos vocablos con dos números (nombre divino con «Adonai», formas de los pronombres y del verbo «ser» en griego…)
  var IGUAL = {};
  ("G1473 G3450 G3165 G3427 G1698 G1691 G1700 G2248 G2249 G2254 G2257|G4771 G4675 G4571 G4671 G5210 G5213 G5216 G5209|G3004 G2036 G2046 G4483 G5346|G3708 G1492 G2400 G3700|G1510 G1488 G1511 G1526 G2070 G2071 G2075 G2076 G2077 G2252 G2258 G2468 G5600 G5607|G846 G848|G2419 G2414|" +
   "H5127 H5251|H2896 H2869|H3068 H3069|H376 H582|H7489 H3415").split("|").forEach(function (g) { g = g.split(" "); g.forEach(function (c) { IGUAL[c] = g[0]; }); });

  function base(c) { return String(c || "").split("/")[0].replace(/[a-z]+$/, ""); }
  function palabras(t) { var re = /\p{L}+/gu, m, l = []; while ((m = re.exec(t))) l.push({ w: m[0], a: m.index, b: m.index + m[0].length }); return l; }
  function vacia(w) { return !!VACIAS[w.toLowerCase()]; }
  function bloques(pares) {
    var act = {}, l = [];
    (pares || []).forEach(function (p) { var b = act[p[1]]; if (!b || p[2]) { b = act[p[1]] = { c: p[1], ws: [] }; l.push(b); } b.ws.push(p[0]); });
    return l;
  }
  // Empareja dos listas de {c: código, p: posición de 0 a 1}. Devuelve, para cada elemento de A, los índices de B.
  function casar(A, B, LX) {
    var m = A.map(function () { return []; }), ga = {}, gb = {}, usadoB = {}, anclas = [[0, 0], [1, 1]];
    A.forEach(function (x, i) { if (x.c) { var c = IGUAL[x.c] || x.c; (ga[c] = ga[c] || []).push(i); } });
    B.forEach(function (x, i) { if (x.c) { var c = IGUAL[x.c] || x.c; (gb[c] = gb[c] || []).push(i); } });
    Object.keys(ga).forEach(function (c) { if (gb[c] && ga[c].length === 1 && gb[c].length === 1) anclas.push([A[ga[c][0]].p, B[gb[c][0]].p]); });
    anclas.sort(function (x, y) { return x[0] - y[0]; });
    // Lugar esperado en B de una posición de A, según las palabras que solo aparecen una vez
    function lugar(p) { for (var i = 1; i < anclas.length; i++) { if (p <= anclas[i][0]) { var u = anclas[i - 1], v = anclas[i]; return v[0] === u[0] ? v[1] : u[1] + (p - u[0]) / (v[0] - u[0]) * (v[1] - u[1]); } } return 1; }
    function une(i, j) { m[i].push(j); usadoB[j] = 1; }
    Object.keys(ga).forEach(function (c) {
      var x = ga[c], y = gb[c]; if (!y) return;
      if (x.length === y.length) { x.forEach(function (i, k) { une(i, y[k]); }); return; }
      // Cantidades distintas: se conserva el orden y se elige la combinación más cercana
      var corta = x.length < y.length, P = corta ? x : y, Q = corta ? y : x, n = P.length, k = Q.length, i, j, D = [], inf = 1e9;
      function costo(a, b) { var u = corta ? a : b, v = corta ? b : a; return Math.abs(lugar(A[u].p) - B[v].p); }
      for (i = 0; i <= n; i++) { D.push([]); for (j = 0; j <= k; j++) D[i][j] = i === 0 ? 0 : j < i ? inf : Math.min(D[i][j - 1], D[i - 1][j - 1] + costo(P[i - 1], Q[j - 1])); }
      i = n; j = k; while (i > 0) { if (j > i && D[i][j] === D[i][j - 1]) { j--; continue; } if (corta) une(P[i - 1], Q[j - 1]); else une(Q[j - 1], P[i - 1]); i--; j--; }
    });
    // Palabras que quedaron sin pareja: misma raíz (p. ej. la forma con otro número de Strong) y lugar cercano
    if (LX) {
      var libresB = B.map(function (x, j) { return j; }).filter(function (j) { return B[j].c && !usadoB[j]; });
      A.forEach(function (x, i) {
        if (!x.c || m[i].length) return; var e = LX[x.c]; if (!e) return; var r = e.rz || x.c, mejor = -1, d = .34;
        libresB.forEach(function (j) { if (usadoB[j]) return; var f = LX[B[j].c]; if (!f || (f.rz || B[j].c) !== r) return; var q = Math.abs(lugar(x.p) - B[j].p); if (q < d) { d = q; mejor = j; } });
        if (mejor >= 0) une(i, mejor);
      });
    }
    return m;
  }
  function puntos(toks) { var n = toks.length; return toks.map(function (t, i) { return { c: base(t[1]), p: n > 1 ? i / (n - 1) : .5 }; }); }
  // Original ↔ traducción etiquetada. t[i] = palabras de la traducción para la palabra i del original; w[j] = palabra del original de la palabra j.
  function enlazar(toks, pares, texto, LX) {
    var pal = palabras(texto), n = pal.length, bl = bloques(pares), B = bl.map(function (b) { return { c: b.c, p: n > 1 ? (b.ws[0] + b.ws[b.ws.length - 1]) / 2 / (n - 1) : .5 }; });
    var m = casar(puntos(toks), B, LX), r = { pal: pal, t: [], w: {}, c: {} };
    bl.forEach(function (b) { b.ws.forEach(function (j) { if (!(j in r.c)) r.c[j] = b.c; }); });
    m.forEach(function (js, i) {
      var ws = []; js.forEach(function (j) { ws = ws.concat(bl[j].ws); });
      ws = ws.filter(function (j, k) { return pal[j] && ws.indexOf(j) === k; }).sort(function (a, b) { return a - b; });
      var llenas = ws.filter(function (j) { return !vacia(pal[j].w); });
      // Si comparte una palabra con otro término, no pierde la suya
      r.t.push({ todas: ws, ws: llenas.length ? llenas : ws });
    });
    r.t.forEach(function (x, i) { x.ws.forEach(function (j) { if (!(j in r.w) || r.t[r.w[j]].ws.length > x.ws.length) r.w[j] = i; }); });
    r.t.forEach(function (x, i) { x.todas.forEach(function (j) { if (!(j in r.w)) r.w[j] = i; }); });
    return r;
  }
  function glosa(r, i) { var x = r && r.t[i]; return x && x.ws.length ? x.ws.map(function (j) { return r.pal[j].w.toLowerCase(); }).join(" ") : ""; }
  // Ortografía antigua y tildes: «sancto» = «santo», «dixo» = «dijo», «Iehoua» = «Jehová»
  function llano(s) {
    return s.toLowerCase().replace(/ç/g, "z").replace(/ñ/g, "nn").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ph/g, "f").replace(/ct/g, "t").replace(/x/g, "j").replace(/qu/g, "k").replace(/c(?=[ei])/g, "z").replace(/c/g, "k").replace(/g(?=[ei])/g, "j").replace(/h/g, "").replace(/[uv]/g, "b").replace(/[yj]/g, "i").replace(/(.)\1/g, "$1");
  }
  // Palabra de una versión sin etiquetas que coincide con alguna de las claves (en orden) y queda más cerca de su lugar
  function buscar(texto, claves, p) {
    var pal = palabras(texto), n = pal.length, ll = pal.map(function (x) { return llano(x.w); }), k, paso, j;
    for (paso = 0; paso < 2; paso++) for (k = 0; k < claves.length; k++) {
      var c = llano(claves[k]), mejor = -1, d = 2, r = c.slice(0, Math.max(4, c.length - 2)); if (paso && c.length < 5) continue;
      for (j = 0; j < n; j++) if (paso ? (ll[j].indexOf(r) === 0 && ll[j].length - c.length < 4) : ll[j] === c) { var q = Math.abs(j / Math.max(1, n - 1) - p); if (q < d) { d = q; mejor = j; } }
      if (mejor >= 0 && d < .5) return [mejor];
    }
    return [];
  }
  // Texto original sin etiquetas (Alepo, Textus Receptus, Tischendorf): la misma forma, o su comienzo, en el mismo lugar
  function letras(s) { return s.normalize("NFD").replace(/[^\u05d0-\u05ea\u03b1-\u03c9]/gi, "").toLowerCase().replace(/ς/g, "σ"); }
  function buscarForma(texto, forma, p) {
    var pal = [], re = /[\p{L}\p{M}'’]+/gu, m, f = letras(forma), mejor = -1, d = 0, i, k;
    while ((m = re.exec(texto))) pal.push({ w: m[0], a: m.index, b: m.index + m[0].length });
    pal.forEach(function (x, j) {
      var g = letras(x.w), n = Math.min(f.length, g.length), v; if (!n) return; for (k = 0; k < n && f[k] === g[k]; k++);
      v = f === g ? 1 : k / Math.max(f.length, g.length); if (v < .6) return; v -= Math.abs(j / Math.max(1, pal.length - 1) - p) * .8; if (v > d) { d = v; mejor = j; }
    });
    return { pal: pal, on: mejor < 0 ? [] : [mejor] };
  }
  function etiquetas(k, nl) {
    var g = 1; GR.forEach(function (x, i) { if (nl >= x[0] && nl <= x[1]) g = i + 1; }); var u = "strong/" + k + "/g" + g + ".json";
    if (!mem[u]) mem[u] = fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function () { delete mem[u]; return {}; });
    return mem[u].then(function (j) { return j[String(nl)] || {}; });
  }
  // Qué marcar en un texto cuando se elige la palabra b del original. x = {base, he, es, en, LX}: es y en son enlaces ya hechos con la RV1909 y la KJV.
  function equivalentes(x, b, k, lengua, texto) {
    var t = x.base[b], n = Math.max(1, x.base.length - 1), nada = { pal: [], on: [] }; if (!t) return nada;
    if (k === "valera") return { pal: x.es.pal, on: x.es.t[b].ws };
    if (k === "kjv") return { pal: x.en.pal, on: x.en.t[b].ws };
    if (lengua === "es" || lengua === "pt" || lengua === "en") {
      var L = lengua === "en" ? x.en : x.es, e = x.LX[base(t[1])] || {}, ws = L.t[b].ws, claves = ws.map(function (j) { return L.pal[j].w; }).filter(function (w) { return ws.length < 2 || !vacia(w); });
      var p = ws.length ? (ws[0] + ws[ws.length - 1]) / 2 / Math.max(1, L.pal.length - 1) : b / n;
      if (claves.length > 1) { var lx = (e.es || []).map(llano); claves.sort(function (u, v) { var i = lx.indexOf(llano(u)), j = lx.indexOf(llano(v)); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); }); }
      return { pal: palabras(texto), on: buscar(texto, claves.concat((lengua === "en" ? e.en : e.es) || []), p) };
    }
    if ((lengua === "he" && x.he) || (lengua === "grc" && !x.he)) return buscarForma(texto, t[0], b / n);
    return nada;
  }
  var API = { equivalentes: equivalentes, base: base, palabras: palabras, bloques: bloques, casar: casar, puntos: puntos, enlazar: enlazar, glosa: glosa, buscar: buscar, buscarForma: buscarForma, etiquetas: etiquetas, vacia: vacia, IGUAL: IGUAL };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else raiz.ENLACE = API;
})(typeof window !== "undefined" ? window : this);
