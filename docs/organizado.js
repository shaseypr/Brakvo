/* Brakvo — recoge el texto largo en acordeones tocables.
   Nunca recoge formularios, canvas, editores ni botones de compra/pago:
   las funciones y las ventas quedan visibles tal cual. */
(function(){
'use strict';
function protegido(el){
  if(el.querySelector('form,canvas,textarea,select,iframe,video,input'))return true;
  var botones=el.querySelectorAll('a,button');
  for(var i=0;i<botones.length;i++){
    if(/\$\s?\d|comprar|pagar|paypal|descargar el juego/i.test(botones[i].textContent))return true;
  }
  return false;
}
var hechos=0;
function acordeon(tituloNodo,nodos,padre,antesDe){
  var d=document.createElement('details');d.className='org';
  if(hechos===0&&/(^|\/)(index\.html)?$/.test(location.pathname))d.open=true;
  var s=document.createElement('summary');
  if(typeof tituloNodo==='string')s.textContent=tituloNodo;else s.appendChild(tituloNodo);
  var cuerpo=document.createElement('div');cuerpo.className='org-cuerpo';
  nodos.forEach(function(n){cuerpo.appendChild(n);});
  d.appendChild(s);d.appendChild(cuerpo);
  padre.insertBefore(d,antesDe||null);
  hechos++;
  return d;
}
document.addEventListener('DOMContentLoaded',function(){
  /* 1) Secciones con título: el contenido largo se recoge bajo su h2. */
  document.querySelectorAll('section').forEach(function(sec){
    if(sec.closest('details'))return;
    var h2=sec.querySelector(':scope > h2');
    if(!h2)return;
    if((sec.textContent||'').trim().length<420)return;
    if(protegido(sec))return;
    var nodos=[].slice.call(sec.childNodes).filter(function(n){return n!==h2;});
    acordeon(h2,nodos,sec,null);
  });
  /* 2) h2 sueltos con mucho texto detrás (sin sección que los agrupe). */
  document.querySelectorAll('h2').forEach(function(h2){
    if(h2.closest('details,section,header,nav,footer'))return;
    var nodos=[],n=h2.nextSibling;
    while(n&&!(n.nodeType===1&&/^(H1|H2|FOOTER)$/.test(n.tagName))){
      var sig=n.nextSibling;nodos.push(n);n=sig;
    }
    var texto=nodos.map(function(x){return x.textContent||'';}).join('').trim();
    if(texto.length<420)return;
    var caja=document.createElement('div');
    nodos.forEach(function(x){if(x.nodeType===1)caja.appendChild(x.cloneNode(true));});
    if(protegido(caja))return;
    acordeon(h2,nodos,h2.parentNode,n);
  });
  /* 3) Bloques de texto/código gigantes (ej. licencia): recogidos con aviso. */
  document.querySelectorAll('pre').forEach(function(pre){
    if(pre.closest('details'))return;
    if((pre.textContent||'').length<2200)return;
    acordeon('Ver texto completo',[],pre.parentNode,pre);
    var d=pre.previousSibling;
    d.querySelector('.org-cuerpo').appendChild(pre);
    d.open=false;
  });
});
})();
