// Registro previo del Lector: nombre, correo y país (y cómo nos conoció, opcional). Se pide una vez por dispositivo.
// Se envía a la función de Netlify /api/registro (panel privado /panel-usuarios). Sin conexión se guarda y se reintenta al volver a abrir.
(function(){
  var EP = "https://conociendo-descargas.netlify.app/api/registro";
  var K = "lector-registro";
  var PAISES = ["Chile","Argentina","Bolivia","Colombia","Costa Rica","Cuba","Ecuador","El Salvador","España","Estados Unidos","Guatemala","Honduras","México","Nicaragua","Panamá","Paraguay","Perú","Puerto Rico","República Dominicana","Uruguay","Venezuela","Brasil","Canadá","Israel","Otro"];
  var COMO = ["Instagram","YouTube","Un amigo o familiar","Mi iglesia","Buscando en internet","Otro"];
  var guardado = null;
  try { guardado = JSON.parse(localStorage.getItem(K) || "null"); } catch(e) {}

  function enviar(d){
    return fetch(EP, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) })
      .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(j){ if(!r.ok) { var e = new Error(j.error || "Error"); e.usuario = r.status === 422; throw e; } return j; }); });
  }
  // Reintento de un registro que quedó pendiente (sin conexión o servidor no disponible)
  // Si lo omitió («Ahora no», solo iPhone), se vuelve a ofrecer pasados 7 días
  if (guardado && guardado.omitido && !guardado.correo && Date.now() - new Date(guardado.omitido).getTime() > 7 * 864e5) guardado = null;
  if (guardado) {
    if (guardado.pendiente) enviar(guardado.datos).then(function(){ guardado.pendiente = false; localStorage.setItem(K, JSON.stringify(guardado)); }).catch(function(){});
    return;
  }

  var opc = function(l){ return l.map(function(x){ return '<option>' + x + '</option>'; }).join(""); };
  var div = document.createElement("div");
  div.id = "registro";
  div.setAttribute("role", "dialog");
  div.setAttribute("aria-modal", "true");
  div.setAttribute("aria-labelledby", "rg-tit");
  div.innerHTML =
    '<div class="rg-caja">' +
    '<p class="rg-heb" lang="he" dir="rtl">יָדַע</p>' +
    '<h1 id="rg-tit">Bienvenido</h1>' +
    '<p class="rg-sub">Antes de entrar, cuéntanos quién eres. Así te avisamos de nuevos estudios y novedades de la app.</p>' +
    '<form novalidate>' +
    '<label for="rg-n">Nombre</label><input id="rg-n" name="nombre" autocomplete="name" required maxlength="120" placeholder="Tu nombre y apellido">' +
    '<label for="rg-c">Correo electrónico</label><input id="rg-c" name="correo" type="email" inputmode="email" autocomplete="email" required maxlength="200" placeholder="tu@correo.com">' +
    '<label for="rg-p">País</label><select id="rg-p" name="pais" required><option value="">Elige tu país</option>' + opc(PAISES) + '</select>' +
    '<label for="rg-m">¿Cómo nos conociste? <small>(opcional)</small></label><select id="rg-m" name="como"><option value="">Elige una opción</option>' + opc(COMO) + '</select>' +
    '<input class="rg-trampa" name="sitio" tabindex="-1" autocomplete="off" aria-hidden="true">' +
    '<label class="rg-chk"><input type="checkbox" name="avisos" checked> Quiero recibir por correo los nuevos estudios y novedades.</label>' +
    '<button type="submit">Entrar al Lector</button>' +
    (window.LECTOR_NATIVO && window.LECTOR_NATIVO.plataforma === "ios" ? '<button type="button" class="rg-omitir">Ahora no</button>' : '') +
    '<p class="rg-err" aria-live="polite"></p>' +
    '</form>' +
    '<p class="rg-pie">Tus datos solo los usa Conociendo y no se comparten. <a href="../privacidad.html">Privacidad</a></p>' +
    '</div>';
  document.body.appendChild(div);
  document.documentElement.style.overflow = "hidden";

  var f = div.querySelector("form"), err = div.querySelector(".rg-err"), btn = div.querySelector("button");
  function entrar(){ document.documentElement.style.overflow = ""; div.classList.add("fuera"); setTimeout(function(){ div.remove(); }, 380); }
  f.addEventListener("input", function(){ err.textContent = ""; });
  // En iPhone el registro no puede ser obligatorio (regla 5.1.1 de Apple): «Ahora no» entra sin registrarse y se vuelve a ofrecer otro día.
  var om = div.querySelector(".rg-omitir");
  if (om) om.addEventListener("click", function(){ try { localStorage.setItem(K, JSON.stringify({ omitido: new Date().toISOString() })); } catch(e) {} entrar(); });
  f.addEventListener("submit", function(ev){
    ev.preventDefault();
    var d = {
      nombre: f.nombre.value.trim(), correo: f.correo.value.trim(), pais: f.pais.value,
      como: f.como.value, avisos: f.avisos.checked, sitio: f.sitio.value, plataforma: (window.LECTOR_NATIVO && window.LECTOR_NATIVO.plataforma) || "web"
    };
    if (d.nombre.length < 2) { err.textContent = "Escribe tu nombre."; f.nombre.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.correo)) { err.textContent = "Revisa el correo."; f.correo.focus(); return; }
    if (!d.pais) { err.textContent = "Elige tu país."; f.pais.focus(); return; }
    err.textContent = ""; btn.disabled = true; btn.textContent = "Entrando…";
    var reg = { nombre: d.nombre, correo: d.correo, fecha: new Date().toISOString(), datos: d, pendiente: true };
    enviar(d).then(function(){ reg.pendiente = false; })
      .catch(function(e){ if (e.usuario) { reg = null; err.textContent = e.message; btn.disabled = false; btn.textContent = "Entrar al Lector"; } })
      .then(function(){ if (!reg) return; try { localStorage.setItem(K, JSON.stringify(reg)); } catch(e) {} entrar(); });
  });
})();
