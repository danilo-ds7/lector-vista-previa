// «Palabras del capítulo»: nube de palabras y las más frecuentes del capítulo abierto en el Estudio (RV1909).
// Reemplaza la antigua pestaña Análisis: solo lo que sirve para leer (qué palabras se repiten), sin minería de texto.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var GRUPOS = [[1,5],[6,12],[13,17],[18,22],[23,27],[28,39],[40,44],[45,66]];
  function grupo(nl) { for (var i = 0; i < GRUPOS.length; i++) if (nl >= GRUPOS[i][0] && nl <= GRUPOS[i][1]) return i + 1; return 1; }
  var VACIAS = new Set(("a al ante bajo con contra de del desde en entre hacia hasta para por segun sin so sobre tras y e ni o u que pues porque como cuando donde mas pero sino aunque si no ya asi tambien tan muy el la lo los las un una unos unas este esta esto estos estas ese esa eso esos esas aquel aquella aquello aquellos aquellas yo tu el ella ello nosotros vosotros ellos ellas me te se nos os le les mi mis tu tus su sus nuestro nuestra nuestros nuestras vuestro vuestra vuestros vuestras cual cuales quien quienes cuyo todo toda todos todas otro otra otros otras es son era eran fue fueron sea sean ser sera seran ha han he has hay habia habian haber dijo dice dicen hizo hacer cosa cosas mismo misma pues aqui alli ahi entonces ahora aun dio dar tiene tenia estaba estaban esta estan sobre delante cada cual tanto tantos mucho muchos poco grande").split(" "));
  function sinT(s) { return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function leer() {
    var m = /^#e\/(.+)$/.exec(location.hash || ""), t = m ? decodeURIComponent(m[1]) : ($("p-ref") || {}).textContent || "";
    var r = /^\s*([1-3]?\s*[^\d:]+?)\s*(\d+)/.exec(t); if (!r) return null;
    var nl = window.YadaLibro ? window.YadaLibro(r[1]) : 0; return nl ? { nl: nl, cap: +r[2], nombre: r[1].trim() } : null;
  }
  function contar(cap) {
    var f = {}, forma = {};
    Object.keys(cap).forEach(function (v) {
      String(cap[v]).replace(/<[^>]+>/g, " ").split(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/).forEach(function (w) {
        var k = sinT(w); if (k.length < 3 || VACIAS.has(k)) return;
        f[k] = (f[k] || 0) + 1; if (!forma[k] || /^[A-ZÁÉÍÓÚÑ]/.test(w)) forma[k] = w;
      });
    });
    return Object.keys(f).map(function (k) { return { w: forma[k], n: f[k] }; }).filter(function (x) { return x.n > 1; }).sort(function (a, b) { return b.n - a.n; });
  }
  function pintar(caja, lista, ref) {
    if (!lista.length) { caja.innerHTML = '<p class="pl-nota">En este capítulo ninguna palabra se repite lo bastante para destacarla.</p>'; return; }
    var max = lista[0].n, nube = lista.slice(0, 40).slice().sort(function (a, b) { return a.w.localeCompare(b.w, "es"); });
    var h = '<div class="pl-nube" aria-label="Nube de palabras">' + nube.map(function (x) { var s = 0.85 + 1.5 * (x.n / max); return '<span style="font-size:' + s.toFixed(2) + 'rem;opacity:' + (0.55 + 0.45 * x.n / max).toFixed(2) + '">' + x.w + "</span>"; }).join(" ") + "</div>";
    h += '<ol class="pl-top">' + lista.slice(0, 10).map(function (x) { return '<li><span>' + x.w + '</span><i style="width:' + Math.round(100 * x.n / max) + '%"></i><b>' + x.n + "</b></li>"; }).join("") + "</ol>";
    h += '<p class="pl-nota">' + ref + " (RV1909). Sin artículos, preposiciones ni pronombres; solo palabras que se repiten.</p>";
    caja.innerHTML = h;
  }
  function montar() {
    var pas = $("pasaje"); if (!pas || pas.hidden) return;
    var r = leer(); if (!r) return;
    var clave = r.nl + ":" + r.cap, d = $("pl-caja");
    if (!d) {
      d = document.createElement("details"); d.id = "pl-caja"; d.className = "pl-caja";
      d.innerHTML = '<summary><span>Palabras del capítulo</span><small>nube y las más frecuentes</small></summary><div class="pl-cuerpo"></div>';
      var ancla = $("ia-barra") || $("cuatro"); if (ancla && ancla.parentNode === pas) pas.insertBefore(d, ancla.nextSibling); else pas.appendChild(d);
      d.addEventListener("toggle", function () { if (d.open) cargar(); });
    }
    if (d.dataset.clave !== clave) { d.dataset.clave = clave; d.dataset.cargado = ""; d.querySelector("summary span").textContent = "Palabras de " + r.nombre + " " + r.cap; if (d.open) cargar(); }
  }
  function cargar() {
    var d = $("pl-caja"); if (!d || d.dataset.cargado === d.dataset.clave) return;
    var p = d.dataset.clave.split(":"), nl = +p[0], cap = +p[1], caja = d.querySelector(".pl-cuerpo");
    caja.innerHTML = '<p class="pl-nota">Contando palabras…</p>';
    fetch("biblias/valera/g" + grupo(nl) + ".json").then(function (r) { return r.json(); }).then(function (g) {
      var c = (g[nl] || {})[cap]; if (!c) throw 0;
      d.dataset.cargado = d.dataset.clave; pintar(caja, contar(c), d.querySelector("summary span").textContent.replace(/^Palabras de /, ""));
    }).catch(function () { caja.innerHTML = '<p class="pl-nota">No se pudo leer el capítulo (¿sin conexión?).</p>'; });
  }
  function init() {
    var obs = new MutationObserver(function () { setTimeout(montar, 50); });
    if ($("pasaje")) obs.observe($("pasaje"), { attributes: true, attributeFilter: ["hidden"] });
    if ($("p-ref")) obs.observe($("p-ref"), { childList: true, characterData: true, subtree: true });
    window.addEventListener("hashchange", function () { setTimeout(montar, 300); });
    setTimeout(montar, 900);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
