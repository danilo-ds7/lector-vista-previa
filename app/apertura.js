// Apertura animada de la app web. Se muestra una vez por visita (sesión del navegador).
(function(){
  var a=document.getElementById('apertura'); if(!a) return;
  try{ if(sessionStorage.getItem('lector-apertura')){ a.remove(); return; } sessionStorage.setItem('lector-apertura','1'); }catch(e){}
  function az(n){var x=Math.sin(n*9301+49297)*233280;return x-Math.floor(x);}
  var h='',i,m=Math.max(innerWidth,innerHeight);
  h+='<div class="ap-est">';for(i=0;i<40;i++){var s=1+az(i+900)*1.6;h+='<i style="left:'+(az(i+300)*100)+'%;top:'+(az(i+600)*100)+'%;width:'+s+'px;height:'+s+'px;opacity:'+(.3+az(i+1200)*.6)+'"></i>';}h+='</div>';
  h+='<div class="ap-c"><div class="ap-rayos">';for(i=0;i<14;i++)h+='<b style="transform:rotate('+(360/14*i)+'deg)"></b>';h+='</div>';
  h+='<div class="ap-onda"></div><div class="ap-onda dos"></div><div class="ap-ch">';
  for(i=0;i<28;i++){var g=i/28*Math.PI*2+az(i)*.4,d=m*(.22+az(i+50)*.32),t=2+az(i+99)*4;h+='<i style="width:'+t+'px;height:'+t+'px;--x:'+(Math.cos(g)*d).toFixed(0)+'px;--y:'+(Math.sin(g)*d).toFixed(0)+'px"></i>';}
  h+='</div><div class="ap-sol"></div>';
  h+='<div class="ap-sube"><div class="ap-heb" lang="he" dir="rtl">יָדַע</div></div>';
  h+='<div class="ap-marca">';'Conociendo'.split('').forEach(function(l,k){h+='<span style="animation-delay:'+(1.55+k*.068).toFixed(2)+'s">'+l+'</span>';});
  h+='<div class="ap-lema">Conocer a Dios como Él se dio a conocer</div></div></div><div class="ap-flash"></div>';
  a.innerHTML=h;
  var hecho=false;
  function cerrar(){ if(hecho) return; hecho=true; a.classList.add('fuera'); setTimeout(function(){a.remove();},450); }
  a.addEventListener('click',cerrar);
  setTimeout(cerrar, matchMedia('(prefers-reduced-motion: reduce)').matches?900:3100);
})();
