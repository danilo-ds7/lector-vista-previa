// Líneas de tiempo dentro de la app: Abraham, Moisés, jueces, David, reyes, profetas, Jesús y Pablo.
// Datos: lineas/*.json (los arma scripts/lineas_app.py desde las líneas del sitio). Todo ocurre dentro de la app, también el mapa.
(function(){
  "use strict";
  var ORDEN_L=[], NS="http://www.w3.org/2000/svg", CACHE="lineas-medios";
  var app={}, datos={}, idx=null, IX=null, D=null;
  var E={s:null, n:1, tab:"linea", lu:null, v:null, r:null, m:null};   // línea, momento, vista, lugar elegido, encuadre, pasaje en estudio, mapa en uso
  function $(id){ return document.getElementById(id); }
  function el(t,c,x){ var e=document.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; }
  function bt(c,x,f){ var b=el("button",c,x); b.type="button"; if(f) b.onclick=f; return b; }
  function sv(t,a,x){ var e=document.createElementNS(NS,t); for(var k in a) e.setAttribute(k,a[k]); if(x!=null) e.textContent=x; return e; }
  function json(u){ return fetch(u).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }); }
  function indice(){ if(!idx) idx=json("lineas/indice.json").then(function(j){ IX=j; ORDEN_L=Object.keys(j.lineas); return j; }).catch(function(e){ idx=null; throw e; }); return idx; }
  function cargar(s){ if(!datos[s]) datos[s]=json("lineas/"+s+".json").catch(function(e){ delete datos[s]; throw e; }); return datos[s]; }
  function ref(r){ return app.libros[r[0]-1]+" "+r[1]+":"+r[2]; }
  function refLarga(r){ return ref(r)+(r[3]>r[2]?"–"+r[3]:""); }
  function toca(r,q){ return r[0]===q[0] && r[1]===q[1] && r[2]<=q[3] && r[3]>=q[2]; }

  // ---------- Del pasaje al momento ----------
  // q=[libro,capítulo,desde,hasta]. Primero el versículo exacto; si no hay, el mismo capítulo.
  function buscar(q, cap){
    return indice().then(function(I){
      var ex={}, ce={};
      I.citas.forEach(function(c){
        if(c[0]!==q[0] || c[1]!==q[1]) return;
        var k=c[4]+"."+c[5], t=toca(c,q), o=t ? c[6] : Math.min(Math.abs(c[2]-q[3]),Math.abs(c[3]-q[2])), a=t?ex:ce;
        if(!a[k] || a[k].o>o) a[k]={s:c[4], n:c[5], o:o};
      });
      var hay=Object.keys(ex).length, a=hay?ex:ce;
      var l=Object.keys(a).map(function(k){ return a[k]; });
      l.sort(cap ? function(x,y){ return ORDEN_L.indexOf(x.s)-ORDEN_L.indexOf(y.s) || x.n-y.n; }
                 : function(x,y){ return (y.s===E.s&&y.n===E.n)-(x.s===E.s&&x.n===E.n) || x.o-y.o; });
      if(!cap){ var v={}; l=l.filter(function(x){ v[x.s]=(v[x.s]||0)+1; return v[x.s]<=2; }); }
      return {exacto:!!hay, lista:l.slice(0, cap?5:hay?3:2)};
    });
  }
  function enPasaje(caja, q, cap){
    caja.textContent="";
    return buscar(q,cap).then(function(R){
      caja.textContent=""; if(!R.lista.length) return;
      caja.append(el("h3","ltp-t", cap?"Este capítulo en la línea de tiempo":R.exacto?"En la línea de tiempo":"Del mismo capítulo, en la línea de tiempo"));
      R.lista.forEach(function(h){
        var L=IX.lineas[h.s], m=L.m[h.n-1], b=bt("ltp-b",null,function(){ abrir(h.s,h.n,q); }), t=el("span","ltp-c"); t.setAttribute("aria-hidden","true");
        L.caps.forEach(function(c){ t.append(el("i", h.n>=c[0]&&h.n<=c[1]?"on":"")); });
        b.append(el("small",null,L.n+" · momento "+h.n+" de "+L.m.length), el("b",null,m[0]), t, el("small",null,m[1]));
        caja.append(b);
      });
    }).catch(function(){ caja.textContent=""; });
  }

  // ---------- La línea ----------
  function abrir(s, n, q){
    var d=$("dlg-lt");
    if(E.s!==s || n) { E.s=s; E.n=n||1; E.lu=null; E.v=null; }
    if(q!==undefined) E.r=q; E.tab="linea";
    if(!d.open) d.showModal();
    pintar();
  }
  function cerrar(){ var d=$("dlg-lt"); if(d.open) d.close(); }
  function ir(n, foco){ E.n=n; E.lu=null; E.v=null; E.tab="linea"; pintar(); if(foco){ var o=document.querySelector("#lt-c .ltc-h.on"); if(o) o.focus({preventScroll:true}); } }
  function pintar(){
    var c=$("lt-c"), s=E.s;
    Promise.all([indice(), cargar(s)]).then(function(R){
      if(s!==E.s) return; D=R[1];
      cabecera(); musica(); if(E.tab==="mapa") vistaMapa(c); else vistaLinea(c);
    }).catch(function(){ c.textContent=""; c.append(el("p","ltc-err","No se pudo abrir la línea de tiempo. Conéctate a internet una vez para que quede guardada en la app.")); });
  }
  function cabecera(){
    var p=$("lt-pers"); p.textContent="";
    ORDEN_L.forEach(function(s){ var b=bt(null,IX.lineas[s].n,function(){ if(s!==E.s){ var t=E.tab; E.s=s; E.n=1; E.lu=null; E.v=null; E.tab=t; pintar(); } }); b.setAttribute("aria-pressed", s===E.s); p.append(b); });
    var o=p.querySelector('[aria-pressed="true"]'); p.scrollLeft=o.offsetLeft-p.clientWidth/2+o.offsetWidth/2;
    document.querySelectorAll("#lt-sg button").forEach(function(b){ b.setAttribute("aria-pressed", b.dataset.t===E.tab); });
  }
  function cabe(k,mp){ var m=IX.mapas[mp].caja, l=D.lugares[k].ll; return l[1]>m[0] && l[1]<m[1] && l[0]>m[2] && l[0]<m[3]; }
  function dentro(k){ return cabe(k,E.m); }
  function lugaresDe(m){ return (m.l||[]).filter(function(k){ return D.mapas.some(function(x){ return cabe(k,x); }); }); }
  // El mapa más cercano donde caben todos los lugares; si no hay lugares, el más amplio
  function mapaPara(ks){ var u=D.mapas[D.mapas.length-1]; return ks.length ? D.mapas.filter(function(x){ return ks.every(function(k){ return cabe(k,x); }); })[0]||u : u; }

  // Rey del otro reino en el año del momento: [nombre, desde, hasta, reino, momento]
  function reyDe(k,x){ var a=-x.y; return D.reyes.filter(function(r){ return r[3]===k && r[1]>=a && r[2]<=a; }).pop(); }
  function vistaLinea(c){
    var viejo=c.querySelector(".ltc-cinta"), sc=viejo && viejo.dataset.s===E.s ? viejo.scrollLeft : null;
    var m=D.momentos[E.n-1], lk=lugaresDe(m)[0];
    c.textContent="";
    var ci=el("div","ltc-cinta"), fila=el("div","ltc-fila"); ci.dataset.s=E.s;
    D.caps.forEach(function(k){
      var g=el("div","ltc-cap"), h=el("div","ltc-hs"+(D.reyes?" dos":"")), t=el("h4"); t.append(el("span",null,k[0]));
      for(var n=k[1]; n<=k[2]; n++) (function(n){
        var x=D.momentos[n-1], b=bt("ltc-h"+(x.r.length?" r":"")+(n===E.n?" on":""),null,function(){ ir(n,true); });
        b.append(el("i"), el("span",null,x.t)); if(n===E.n) b.setAttribute("aria-current","true");
        if(!D.reyes){ h.append(b); return; }
        var co=el("div","ltc-co"); b.classList.add("k"+x.k); co.append(b); h.append(co);
        if(x.k!=="u"){ var otro=reyDe(x.k==="n"?"s":"n",x), c=otro ? bt("ltc-ot",null,function(){ ir(otro[4],true); }) : el("div","ltc-ot");
          c.append(el("span",null,otro ? otro[0] : x.k==="s" ? "Israel, en la dispersión" : "")); if(otro) c.setAttribute("aria-label","Mientras tanto, en "+(x.k==="n"?"Judá":"Israel")+": "+otro[0]);
          if(x.k==="n") co.append(c); else co.prepend(c); }
      })(n);
      g.append(t,h); fila.append(g);
    });
    ci.append(fila); c.append(ci); ci.classList.toggle("reinos",!!D.reyes); ci.dataset.k=m.k||"";
    if(D.reyes){ var le=el("div","ltc-re"); le.setAttribute("aria-hidden","true"); le.append(el("span","n","Israel"), el("span","s","Judá")); ci.prepend(le); }
    ci.onkeydown=function(e){ var d=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0; if(d && D.momentos[E.n-1+d]){ e.preventDefault(); ir(E.n+d,true); } };

    var f=el("div","ltc-ficha"), tx=el("div","ltc-tx"), fo=null;
    if(m.i){
      fo=el("figure","ltc-fo"); var im=el("img"); im.alt=m.i.alt; im.src="lineas/"+m.i.s;
      im.onerror=function(){ fo.remove(); f.classList.add("sf"); }; fo.append(im, el("figcaption",null,m.i.c));
    } else if(lk){
      E.m=mapaPara([lk]); fo=el("div","ltc-fo"); var A=IX.mapas[E.m], hu=m.a||D.lugares[lk].du, p=xy(D.lugares[lk].ll), z=A.w*.33/(A.caja[1]-A.caja[0]), s=sv("svg",{viewBox:[p[0]-z,p[1]-z,2*z,2*z].join(" "),preserveAspectRatio:"xMidYMid slice","aria-hidden":"true"});
      s.append(sv("image",{href:"lineas/"+A.src,width:A.w,height:A.h}), sv("circle",{cx:p[0],cy:p[1],r:z*.08,fill:hu?"#fff":"#b3261e",stroke:hu?"#b3261e":"#fff","stroke-width":z*.03}));
      var bm=bt("ltc-mini",null,function(){ verLugar(lk); }); bm.setAttribute("aria-label","Ver "+D.lugares[lk].n+" en el mapa"); bm.append(s, el("span",null,D.lugares[lk].n+(m.a?" · sitio aproximado":hu?" · ubicación discutida o tradicional":""))); fo.append(bm);
    }
    if(fo) f.append(fo); else f.classList.add("sf");
    tx.append(el("span","ltc-f",m.f+(m.k==="n"?" · Reino de Israel":m.k==="s"?" · Reino de Judá":"")), el("h3",null,m.t), el("p",null,m.x));
    if(m.s) tx.append(verso(m.s));
    if(m.z) tx.append(epoca(m.z));
    var ac=el("div","ltc-ac"), act=E.r && m.r.filter(function(r){ return toca(r,E.r); })[0], otros=m.r.filter(function(r){ return r!==act; });
    if(act) ac.append(bt("p","Volver a "+app.libros[E.r[0]-1]+" "+E.r[1]+(E.r[3]>=999?"":":"+E.r[2]),cerrar));
    otros.slice(0,act?2:3).forEach(function(r,i){ ac.append(bt(!i&&!act?"p":"","Estudiar "+ref(r),function(){ cerrar(); app.estudiar(ref(r)); })); });
    if(lk) ac.append(bt("","Mapa: "+D.lugares[lk].n,function(){ verLugar(lk); }));
    tx.append(ac);
    if(/\*/.test(m.f)) tx.append(el("p","ltc-fu","* Fecha calculada. El texto bíblico no da el año."));
    if(m.d||m.v||m.b||m.i||otros.length>(act?2:3)){
      var de=el("details","ltc-de"); de.append(el("summary",null,"Más detalle"));
      if(m.d) m.d.split(/\n+/).forEach(function(q){ de.append(el("p",null,q)); });
      if(m.r.length){ var li=el("div","ltc-ac"); m.r.forEach(function(r,i){ li.append(bt("",refLarga(r),function(){ leer(m.r,i,this); })); }); de.append(el("h4",null,"Pasajes de este momento"), li); }
      if(m.v){ de.append(el("h4",null,"Voces")); m.v.forEach(function(v){ var q=el("p"); q.append(el("b",null,v[0]+". "), document.createTextNode(v[1])); de.append(q); }); }
      if(m.b){ de.append(el("h4",null,"Fuentes")); m.b.forEach(function(q){ de.append(el("p","ltc-fu",q)); }); }
      if(m.i) de.append(el("h4",null,"Foto"), el("p","ltc-fu",m.i.pie+" "+m.i.c+". "+m.i.u));
      tx.append(de);
    }
    var pie=el("div","ltc-pie"), a=bt("","‹ Anterior",function(){ ir(E.n-1); }), g=bt("","Siguiente ›",function(){ ir(E.n+1); });
    a.disabled=E.n===1; g.disabled=E.n===D.momentos.length; pie.append(a, el("span",null,E.n+" de "+D.momentos.length), g); tx.append(pie);
    botonDescarga(tx);
    f.append(tx); c.append(f);
    if(sc!==null) ci.scrollLeft=sc;
    var on=ci.querySelector(".on"), quieto=sc===null || matchMedia("(prefers-reduced-motion:reduce)").matches;
    ci.scrollTo({left:on.offsetLeft-(ci.clientWidth-on.offsetWidth)/2, behavior:quieto?"auto":"smooth"});
  }

  // Verso clave del momento: las palabras marcadas abren su ficha Strong en el diccionario de la app
  function verso(s){
    var f=el("figure","ltc-ve"), q=el("blockquote"), p=0;
    s.m.forEach(function(w){ q.append(s.tr.slice(p,w[0])); var b=bt("ltc-st",s.tr.slice(w[0],w[1]),function(){ app.strong(w[2]); }); b.setAttribute("aria-label",b.textContent+", palabra clave "+w[2]); q.append(b); p=w[1]; });
    q.append(s.tr.slice(p)); f.append(q, el("figcaption",null,s.c+" · Traducción propia desde el "+(s.g==="el"?"griego":"hebreo")+". Toca una palabra subrayada.")); return f;
  }
  // Enlaces entre reyes y profetas: [nombre, reino, línea, momento]
  function epoca(z){
    var d=el("div","ltc-ep"); d.append(el("span",null,E.s==="reyes" ? (z.length>1?"Profetas de la época:":"Profeta de la época:") : "En tiempos de:"));
    z.forEach(function(x){ var t=x[0]+(x[1]?" ("+x[1]+")":""); d.append(x[2] ? bt("",t,function(){ abrir(x[2],x[3]); }) : el("b",null,t)); }); return d;
  }

  // ---------- Lectura de un pasaje: ventana encima de la línea, sin salir de ella ----------
  var volverA=null;
  function leer(rs, i, desde){
    var p=$("lt-pop"), r=rs[i], t=$("lt-pt"), f=$("lt-pf");
    if(desde) volverA=desde;
    $("lt-pr").textContent=refLarga(r); t.textContent="Abriendo el pasaje…";
    f.textContent=""; f.hidden=rs.length<2;
    rs.forEach(function(x,k){ var b=bt("",refLarga(x),function(){ leer(rs,k); }); if(k===i) b.setAttribute("aria-current","true"); f.append(b); });
    var a=$("lt-pa"), n=$("lt-pn"); $("lt-pie").hidden=rs.length<2; $("lt-pc").textContent=(i+1)+" de "+rs.length;
    a.disabled=i===0; n.disabled=i===rs.length-1; a.onclick=function(){ leer(rs,i-1); }; n.onclick=function(){ leer(rs,i+1); };
    $("lt-pe").onclick=function(){ cerrarLectura(); cerrar(); app.estudiar(ref(r)); };
    p.hidden=false; fondo(true); panelMusica(false); if(desde) $("lt-px").focus({preventScroll:true}); else if(!$("lt-pop").contains(document.activeElement)||document.activeElement.disabled) f.children[i].focus({preventScroll:true});
    if(rs.length>1) f.scrollLeft=f.children[i].offsetLeft-f.offsetLeft-20;
    app.versos(r[0],r[1]).then(function(c){
      if($("lt-pr").textContent!==refLarga(r)) return; t.textContent=""; t.scrollTop=0;
      for(var v=r[2]; v<=r[3]; v++) if(c[v]) t.append(el("sup",null,v), c[v]+" ");
      t.append(el("small",null,"Reina-Valera 1909"));
    }).catch(function(){ t.textContent="No se pudo abrir el pasaje sin conexión."; });
  }
  function fondo(si){ document.querySelector("#dlg-lt .ltc-bar").inert=si; $("lt-c").inert=si; }
  function cerrarLectura(){ if($("lt-pop").hidden) return false; $("lt-pop").hidden=true; fondo(false); if(volverA&&volverA.isConnected) volverA.focus({preventScroll:true}); volverA=null; return true; }

  // ---------- Música: encendida al abrir la línea, con botón y volumen; la app recuerda la elección ----------
  var au=null, vol=.45, on=true;
  try{ on=localStorage.getItem("lector-lineas-musica")!=="no"; var g0=parseFloat(localStorage.getItem("lector-lineas-volumen")); if(g0>=0&&g0<=1) vol=g0; }catch(e){}
  function guarda(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  function musica(){
    var d=$("dlg-lt"), b=$("lt-mu");
    if(!au){ au=new Audio(); au.loop=true; au.preload="none"; }
    au.volume=vol; b.setAttribute("aria-pressed",on); $("lt-mt").textContent=on?"Apagar música":"Encender música";
    if(!on||!d.open||document.hidden){ au.pause(); return; }
    var u="lineas/"+D.musica.s; if(au.getAttribute("src")!==u) au.src=u;
    $("lt-mc").textContent=D.musica.c;
    var p=au.play(); if(p) p.catch(function(){});
  }
  function panelMusica(ver){ $("lt-mp").hidden=!ver; $("lt-mu").setAttribute("aria-expanded",ver); }

  // ---------- Fotos, mapas y música sin conexión (el texto ya queda guardado con la app) ----------
  function botonDescarga(donde){
    if(app.nativo || !window.caches) return;
    var firma=IX.firma, b=bt("ltc-des","Descargar fotos, mapas y música para usarlos sin conexión ("+String(IX.mb).replace(".",",")+" MB)");
    try{ if(localStorage.getItem("lector-lineas-medios")===firma){ return; } }catch(e){}
    b.onclick=function(){
      b.disabled=true; var hechos=0, pend=IX.medios.slice();
      caches.open(CACHE).then(function(k){
        function uno(){ var u=pend.shift(); if(!u) return Promise.resolve(); return k.add(new Request("lineas/"+u,{cache:"no-cache"})).then(function(){ hechos++; b.textContent="Descargando "+hechos+" de "+IX.medios.length+"…"; return uno(); }); }
        return Promise.all([uno(),uno(),uno(),uno()]);
      }).then(function(){ try{ localStorage.setItem("lector-lineas-medios",firma); }catch(e){} b.textContent="Fotos, mapas y música guardados en la app"; })
        .catch(function(){ b.disabled=false; b.textContent="No se completó la descarga. Toca para intentar de nuevo"; });
    };
    donde.append(b);
  }

  // ---------- El mapa ----------
  function merc(a){ return Math.log(Math.tan(Math.PI/4+a*Math.PI/360)); }
  function xy(ll){ var M=IX.mapas[E.m], c=M.caja; return [(ll[1]-c[0])/(c[1]-c[0])*M.w, (merc(c[3])-merc(ll[0]))/(merc(c[3])-merc(c[2]))*M.h]; }
  function verLugar(k){ E.lu=k; E.v=null; E.tab="mapa"; pintar(); }
  var movio=false;
  function vistaMapa(c){
    c.textContent=""; var w=el("div","ltc-mapa"), z=el("div","ltc-mz"), s=sv("svg",{id:"lt-sv",role:"img","aria-label":"Mapa de "+D.n}), zo=el("div","ltc-zo");
    z.id="lt-mz"; [["+","Acercar",1.5],["−","Alejar",.66]].forEach(function(x){ var b=bt(null,x[0],function(){ zoom(x[2]); mapa(); }); b.setAttribute("aria-label",x[1]); zo.append(b); });
    var cr=el("span","ltc-cr","Copernicus DEM · Natural Earth"), lu=el("div","ltc-lu"); lu.id="lt-lu";
    z.append(s,zo,cr); w.append(z,lu); c.append(w);
    if(!E.lu) E.lu=lugaresDe(D.momentos[E.n-1])[0]||null;
    if(!E.v){ var ls=lugaresDe(D.momentos[E.n-1]); E.m=mapaPara(E.lu&&ls.indexOf(E.lu)<0?[E.lu]:ls); encuadrar(); }
    mapa(); arrastre(z); lugar();
  }
  function encuadrar(){
    var b=$("lt-mz"), W=b.clientWidth, H=b.clientHeight, M=IX.mapas[E.m], ls=lugaresDe(D.momentos[E.n-1]);
    var ks=E.lu && ls.indexOf(E.lu)<0 ? [E.lu] : ls; if(!ks.length) ks=Object.keys(D.lugares).filter(dentro);
    var q=ks.map(function(k){ return xy(D.lugares[k].ll); }), xs=q.map(function(a){ return a[0]; }), ys=q.map(function(a){ return a[1]; });
    var x0=Math.min.apply(0,xs), x1=Math.max.apply(0,xs), y0=Math.min.apply(0,ys), y1=Math.max.apply(0,ys), w=Math.max((x1-x0)*1.5,(y1-y0)*1.6*W/H,M.w*Math.min(.22,2.4/(M.caja[1]-M.caja[0])));
    E.v=[(x0+x1)/2-w/2,(y0+y1)/2-w*H/W/2,w]; tope();
  }
  function tope(){
    var b=$("lt-mz"), M=IX.mapas[E.m], k=b.clientHeight/b.clientWidth, x=E.v[0], y=E.v[1], w=E.v[2], cx=x+w/2, cy=y+w*k/2;
    w=Math.max(M.w*Math.min(.03,.5/(M.caja[1]-M.caja[0])),Math.min(w,M.w,M.h/k)); E.v=[Math.max(0,Math.min(M.w-w,cx-w/2)),Math.max(0,Math.min(M.h-w*k,cy-w*k/2)),w];
  }
  // Al alejar más allá del borde, pasa al mapa más amplio de la línea (Abraham, reyes y profetas tienen dos)
  function ampliar(){
    var o=D.mapas[D.mapas.indexOf(E.m)+1], b=$("lt-mz"), A=IX.mapas[E.m], c=A.caja, v=E.v; if(!o) return false;
    if(v[2]<Math.min(A.w,A.h*b.clientWidth/b.clientHeight)-1) return false;
    var y=v[1]+v[2]*b.clientHeight/b.clientWidth/2, lo=c[0]+(v[0]+v[2]/2)/A.w*(c[1]-c[0]), me=merc(c[3])-y/A.h*(merc(c[3])-merc(c[2])), la=(Math.atan(Math.exp(me))-Math.PI/4)*360/Math.PI;
    var gr=v[2]/A.w*(c[1]-c[0])*1.6; E.m=o; var B=IX.mapas[o], p=xy([la,lo]), w=gr/(B.caja[1]-B.caja[0])*B.w;
    E.v=[p[0]-w/2,p[1]-w*b.clientHeight/b.clientWidth/2,w]; tope(); return true;
  }
  function zoom(f){ if(f<1 && ampliar()) return; var b=$("lt-mz"), k=b.clientHeight/b.clientWidth, v=E.v, n=v[2]/f; E.v=[v[0]+(v[2]-n)/2,v[1]+(v[2]-n)*k/2,n]; tope(); }
  function mapa(){
    var b=$("lt-mz"); if(!b) return;
    var W=b.clientWidth, H=b.clientHeight, M=IX.mapas[E.m], v=E.v, k=W/v[2], ls=lugaresDe(D.momentos[E.n-1]), s=$("lt-sv"), pts=sv("g",{}), txt=sv("g",{}), oc=[];
    function P(ll){ var a=xy(ll); return [(a[0]-v[0])*k,(a[1]-v[1])*k]; }
    s.textContent=""; s.append(sv("image",{href:"lineas/"+M.src,x:-v[0]*k,y:-v[1]*k,width:M.w*k,height:M.h*k,preserveAspectRatio:"none"}));
    D.caminos.forEach(function(t){ var d=t.map(function(p){ return P(p).map(function(n){ return n.toFixed(1); }).join(); }).join(" ");
      s.append(sv("polyline",{points:d,fill:"none",stroke:"#fff","stroke-width":5,opacity:.6}), sv("polyline",{points:d,fill:"none",stroke:"#1f4fa3","stroke-width":2.4,"stroke-dasharray":"7 5"})); });
    function peso(q){ return (q===E.lu?4:0)+(ls.indexOf(q)>=0?2:0)+(D.lugares[q].no?0:1); }
    Object.keys(D.lugares).filter(dentro).sort(function(a,c){ return peso(c)-peso(a); }).forEach(function(q){
      var p=D.lugares[q], a=P(p.ll), x=a[0], y=a[1]; if(x<-20||y<-20||x>W+20||y>H+20) return;
      var on=q===E.lu, im=ls.indexOf(q)>=0, r=on?10:im?8:5.5, hueco=p.du||(im&&D.momentos[E.n-1].a), col=on||im?"#b3261e":"#172a4d";
      var g=sv("g",{"data-l":q,style:"cursor:pointer"}); g.append(sv("circle",{cx:x,cy:y,r:20,fill:"transparent"}), sv("circle",{cx:x,cy:y,r:r,fill:hueco?"#fff":col,stroke:hueco?col:"#fff","stroke-width":hueco?3:2}));
      g.addEventListener("click",function(){ if(movio){ movio=false; return; } E.lu=q; mapa(); lugar(); });
      pts.insertBefore(g,pts.firstChild);
      var n=p.n.split(/ \(|:/)[0], fs=on||im?15:13, tw=n.length*fs*.56, iz=x+r+4+tw>W, x0=iz?x-r-4-tw:x+r+4, B=[x0,y-fs/2-2,x0+tw,y+fs/2+2];
      if(!oc.some(function(o){ return B[0]<o[2]&&B[2]>o[0]&&B[1]<o[3]&&B[3]>o[1]; })){ oc.push(B,[x-r,y-r,x+r,y+r]);
        txt.append(sv("text",{x:iz?x-r-4:x0,y:y+fs*.35,"text-anchor":iz?"end":"start","font-size":fs,"font-weight":on||im?700:600,fill:"#14203a",stroke:"#fff","stroke-width":3.5,"stroke-linejoin":"round","paint-order":"stroke","pointer-events":"none"},n)); }
    });
    s.append(pts,txt);
  }
  // Arrastrar y pellizcar; con la línea puesta de lado las coordenadas del dedo se giran
  function arrastre(z){
    var pt={}, d0=0;
    function loc(e){ var r=z.getBoundingClientRect(); return $("dlg-lt").classList.contains("lado") ? [e.clientY-r.top,r.right-e.clientX] : [e.clientX-r.left,e.clientY-r.top]; }
    z.onpointerdown=function(e){ if(e.target.closest("button")) return; pt[e.pointerId]=loc(e); movio=false; };
    z.onpointermove=function(e){
      var a=pt[e.pointerId], ks=Object.keys(pt); if(!a) return; var b=loc(e);
      if(ks.length===1 && !movio && Math.hypot(b[0]-a[0],b[1]-a[1])<4) return;
      movio=true; try{ z.setPointerCapture(e.pointerId); }catch(x){}
      pt[e.pointerId]=b; var k=E.v[2]/z.clientWidth;
      if(ks.length===1){ E.v[0]-=(b[0]-a[0])*k; E.v[1]-=(b[1]-a[1])*k; tope(); }
      else { var p=pt[ks[0]], q=pt[ks[1]], d=Math.hypot(p[0]-q[0],p[1]-q[1]); if(d0) zoom(d/d0); d0=d; }
      mapa();
    };
    z.onpointerup=z.onpointercancel=z.onpointerleave=function(e){ delete pt[e.pointerId]; d0=0; };
    z.onwheel=function(e){ e.preventDefault(); zoom(e.deltaY<0?1.2:1/1.2); mapa(); };
  }
  function lugar(){
    var b=$("lt-lu"), p=E.lu && D.lugares[E.lu], m=D.momentos[E.n-1]; b.textContent=""; b.scrollTop=0;
    if(!p){ b.append(el("h3",null,"Lugares de "+D.n), el("p",null,"Toca un punto para ver qué ocurrió allí."+(D.caminos.length?" El trazo azul es el camino, aproximado.":""))); return; }
    b.append(el("h3",null,p.n), p.hoy ? el("p",null,"Hoy: "+p.hoy) : "");
    if(m.a && (m.l||[]).indexOf(E.lu)>=0) b.append(el("p","ltc-du","El texto bíblico no da el sitio exacto de «"+m.t+"». El punto es aproximado."));
    else if(p.du) b.append(el("p","ltc-du","Ubicación discutida, aproximada o tradicional."));
    if(p.x||p.arq[0]) b.append(el("p",null,p.x||p.arq[0]));
    var u=el("ul");
    D.momentos.forEach(function(x,i){ if((x.l||[]).indexOf(E.lu)<0) return; var li=el("li"), q=bt(i+1===E.n?"on":"",null,function(){ ir(i+1); }); q.append(document.createTextNode(x.t), el("small",null,x.r[0]?refLarga(x.r[0]):x.f)); li.append(q); u.append(li); });
    if(u.children.length) b.append(el("h4",null,"Lo que pasó aquí"), u);
  }

  function deLado(){ var d=$("dlg-lt"), on=d.classList.toggle("lado"); $("lt-lado").setAttribute("aria-pressed",on); E.v=null; pintar(); }
  function iniciar(o){
    app=o;
    $("dlg-lt").addEventListener("cancel",function(e){ if(cerrarLectura()) e.preventDefault(); });
    $("lt-px").onclick=cerrarLectura; $("lt-pop").onclick=function(e){ if(e.target===this) cerrarLectura(); };
    $("dlg-lt").addEventListener("close",function(){ cerrarLectura(); if(au) au.pause(); panelMusica(false); });
    document.addEventListener("visibilitychange",function(){ if(D&&au) musica(); });
    $("lt-mu").onclick=function(){ panelMusica($("lt-mp").hidden); };
    $("lt-mt").onclick=function(){ on=!on; guarda("lector-lineas-musica",on?"si":"no"); musica(); };
    var vo=$("lt-vo"); vo.value=vol*100; vo.oninput=function(){ vol=vo.value/100; guarda("lector-lineas-volumen",vol); if(au) au.volume=vol; };
    $("dlg-lt").addEventListener("pointerdown",function(e){ if(!e.target.closest("#lt-mp,#lt-mu")) panelMusica(false); });
    $("lt-x").onclick=cerrar; $("lt-lado").onclick=deLado;
    document.querySelectorAll("#lt-sg button").forEach(function(b){ b.onclick=function(){ E.tab=b.dataset.t; E.v=null; pintar(); }; });
    var rz; addEventListener("resize",function(){ clearTimeout(rz); rz=setTimeout(function(){ var d=$("dlg-lt"); if(!d.open) return; if(innerWidth>innerHeight && d.classList.contains("lado")) deLado(); else if(E.tab==="mapa"){ E.v=null; pintar(); } },150); });
  }
  window.LINEAS={iniciar:iniciar, enPasaje:enPasaje, buscar:buscar, abrir:abrir, ultima:function(){ return E.s||"abraham"; }};
})();
