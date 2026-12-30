/* Brakvo — todo libre, perfil solo pa' comprar/vender (2026-12-28).
   Todo el mundo puede VER la plataforma completa sin registro. Usar código, jugar y mirar es libre sin registro. El perfil gratis
   se pide SOLO pa' COMPRAR y VENDER/publicar: ahí sí hace falta saber
   quién eres, porque tu perfil guarda tus compras y tus ventas.
   El dueño VIP entra con su enlace privado y su sesión pasa igual.
   Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
   © 2026 Israel Requena Arzuaga. Todos los derechos reservados. */
(function () {
  'use strict';
  var API = 'https://brakvo-cloud.shaseytheproducer.workers.dev';
  var ruta = location.pathname.replace(/\/+$/, '') || '/';
  // Link de afiliado: guarda el código 30 días pa' que la compra sepa
  // quién lo compartió (cobra 10% del neto si vende; registrado).
  try {
    var af = new URLSearchParams(location.search).get('af');
    if (af && /^af_[0-9a-f]{12}$/.test(af)) {
      localStorage.setItem('brakvo_afiliado', JSON.stringify({ codigo: af, guardado: Date.now() }));
    }
  } catch (e) {}
  // La principal y la cuenta SON el perfil: ahí no se pone aviso.
  if (/(^|\/)(index\.html|cuenta\.html|cuenta)?$/.test(ruta)) return;

  function cuenta() {
    try { return JSON.parse(localStorage.getItem('brakvo_cuenta') || 'null'); } catch (e) { return null; }
  }
  function tieneSesion(c) {
    return !!(c && (c.sesion || c.email || c.proveedor === 'vip' || c.proveedor === 'google'));
  }
  function enlacePerfil() {
    return 'index.html?volver=' + encodeURIComponent(location.pathname + location.search);
  }

  function esc(t){return String(t||'').replace(/[&<>"']/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m];});}
  function barraSesion(c){
    if(document.getElementById('brakvo-barra-sesion'))return;
    var dentro=tieneSesion(c);
    var nombre=dentro?String(c.nombre||c.email||'Mi cuenta').trim().split(/\s+/)[0]:'';
    var barra=document.createElement('nav');
    barra.id='brakvo-barra-sesion';
    barra.setAttribute('aria-label','Tu cuenta Brakvo');
    barra.style.cssText='position:fixed;top:10px;right:10px;z-index:2147483645;display:flex;gap:7px;align-items:center;max-width:calc(100vw - 20px);padding:6px;background:rgba(10,17,29,.92);border:1px solid #26374d;border-radius:999px;box-shadow:0 10px 30px rgba(0,0,0,.4);font:800 14px/1 system-ui,-apple-system,"Segoe UI",sans-serif';
    var btn='display:inline-flex;align-items:center;min-height:38px;padding:0 14px;border-radius:999px;text-decoration:none;white-space:nowrap;cursor:pointer;font:inherit';
    barra.innerHTML=dentro
      ? '<a href="perfil.html" style="'+btn+';background:#afff59;color:#16210d">👤 '+esc(nombre)+' · Mi panel</a><button type="button" id="brakvo-salir" style="'+btn+';background:transparent;color:#f4f7fa;border:1px solid #3b506b">Salir</button>'
      : '<a href="'+enlacePerfil()+'" style="'+btn+';background:#afff59;color:#16210d">Crear mi perfil gratis</a><a href="'+enlacePerfil()+'" style="'+btn+';background:transparent;color:#f4f7fa;border:1px solid #3b506b">Entrar</a>';
    function poner(){
      if(document.body&&!/plataformas\.html$/.test(ruta))document.body.style.paddingTop='68px';
      if(!document.getElementById('brakvo-barra-sesion'))(document.body||document.documentElement).appendChild(barra);
      var salir=document.getElementById('brakvo-salir');
      if(salir)salir.onclick=function(){
        try{localStorage.removeItem('brakvo_cuenta');sessionStorage.removeItem('brakvo_ver_libre');}catch(e){}
        location.href='index.html';
      };
    }
    if(document.body)poner();else document.addEventListener('DOMContentLoaded',poner);
  }

  var c = cuenta();
  barraSesion(c);
  if (tieneSesion(c)) {
    // Con sesión: todo abierto. Verificación suave; si venció, se limpia
    // y se avisa (sin bloquear la vista). Sin conexión no se toca nada.
    if (c.sesion && navigator.onLine !== false) {
      fetch(API + '/cuenta/perfil', { headers: { authorization: 'Bearer ' + c.sesion } })
        .then(function (r) {
          if (r.status === 401 || r.status === 403) {
            try { localStorage.removeItem('brakvo_cuenta'); } catch (e) {}
            var barra=document.getElementById('brakvo-barra-sesion'); if(barra)barra.remove(); barraSesion(null);
            avisoPerfil('Tu sesión venció. Entra otra vez solo si vas a comprar o vender.');
          }
        }).catch(function () {});
    }
    return;
  }

  /* Sin sesión: ver libre. Aviso abajo + perfil solo en las acciones. */
  function avisoPerfil(mensaje, vender) {
    var previa=document.getElementById('brakvo-perfil-aviso'); if(previa){ if(vender&&!document.getElementById('brakvo-acepta-15'))previa.remove(); else return; }
    var caja = document.createElement('div');
    caja.id = 'brakvo-perfil-aviso';
    caja.setAttribute('role', 'dialog');
    caja.setAttribute('aria-label', 'Crea tu perfil gratis en Brakvo');
    caja.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483647;' +
      'max-width:560px;margin:auto;background:linear-gradient(160deg,#101826,#0b1220);' +
      'border:1px solid #afff59;border-radius:18px;padding:16px 18px;color:#f4f7fa;' +
      'font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;' +
      'box-shadow:0 18px 50px rgba(0,0,0,.55);text-align:center';
    caja.innerHTML = vender ?
      '<p style="margin:0 0 4px;font-weight:950;font-size:1.05rem">💰 Pa’ vender, regístrate gratis</p>' +
      '<p style="margin:0 0 10px;color:#b9c7d8">Programar y usar la consola es <b style="color:#f4f7fa">gratis sin registro</b>. Tu perfil gratis guarda tus ventas y tus compras.</p>' +
      '<label style="display:flex;gap:10px;align-items:flex-start;text-align:left;background:#0b1220;border:1px solid #26374d;border-radius:12px;padding:12px;margin:0 0 12px;cursor:pointer"><input type="checkbox" id="brakvo-acepta-15" style="width:24px;height:24px;accent-color:#afff59;flex:none"><span>Acepto que la plataforma se queda con el <b>15%</b> del neto de cada venta y yo cobro el <b>85%</b>.</span></label>' +
      '<a id="brakvo-registrar-vender" aria-disabled="true" href="' + enlacePerfil() + '" style="display:block;min-height:52px;line-height:52px;pointer-events:none;opacity:.45;' +
      'border-radius:999px;background:#afff59;color:#16210d;font-weight:950;font-size:1.02rem;' +
      'text-decoration:none">✅ Marcar y crear mi perfil gratis</a>' +
      '<button type="button" id="brakvo-perfil-seguir" style="margin-top:10px;background:none;' +
      'border:0;color:#b9c7d8;font-weight:800;cursor:pointer;font:inherit">Seguir programando libre</button>'
      :
      '<p style="margin:0 0 4px;font-weight:950;font-size:1.05rem">👀 Estás viendo Brakvo libre</p>' +
      '<p style="margin:0 0 14px;color:#b9c7d8">' + (mensaje ||
        'Todo libre sin registro. Perfil gratis <b style="color:#f4f7fa">solo pa’ comprar y vender</b>.') + '</p>' +
      '<a href="' + enlacePerfil() + '" style="display:block;min-height:52px;line-height:52px;' +
      'border-radius:999px;background:#afff59;color:#16210d;font-weight:950;font-size:1.02rem;' +
      'text-decoration:none">Crear mi perfil gratis / Entrar</a>' +
      '<button type="button" id="brakvo-perfil-seguir" style="margin-top:10px;background:none;' +
      'border:0;color:#b9c7d8;font-weight:800;cursor:pointer;font:inherit">Seguir libre</button>';
    function poner() {
      if (!document.getElementById('brakvo-perfil-aviso')) (document.body || document.documentElement).appendChild(caja);
      var chk=document.getElementById('brakvo-acepta-15'), reg=document.getElementById('brakvo-registrar-vender');
      if(chk&&reg)chk.onchange=function(){reg.style.pointerEvents=chk.checked?'auto':'none';reg.style.opacity=chk.checked?'1':'.45';reg.setAttribute('aria-disabled',chk.checked?'false':'true');try{sessionStorage.setItem('brakvo_acepta_15',chk.checked?'1':'0')}catch(e){}};
      var seguir = document.getElementById('brakvo-perfil-seguir');
      if (seguir) seguir.onclick = function () {
        caja.remove();
        try { sessionStorage.setItem('brakvo_ver_libre', '1'); } catch (e) {}
      };
    }
    if (document.body) poner();
    else document.addEventListener('DOMContentLoaded', poner);
  }

  // Registro SOLO pa' comprar y vender/publicar (y cobrar). Usar código,
  // jugar, descargar gratis y mirar nunca piden perfil.
  var ACCIONES = [
    'a[href*="vender.html"]', '#publicar', '#suscribir', '.comprar',
    '#pedirPago', '#guardarPrecio', '[data-brakvo-comprar]', '[data-brakvo-vender]'
  ].join(',');
  var TEXTO_ACCION = /descargar el juego completo|descargar \$|comprar|pagar con|publicar mi|vender mi|pedir mi pago/i;

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('a,button') : null;
    if (!el || el.id === 'brakvo-perfil-seguir') return;
    var esAccion = false;
    try { esAccion = el.matches(ACCIONES); } catch (err) {}
    if (!esAccion && TEXTO_ACCION.test(el.textContent || '')) esAccion = true;
    if (!esAccion) return;
    e.preventDefault();
    e.stopPropagation();
    try { sessionStorage.removeItem('brakvo_ver_libre'); } catch (err) {}
    var esVenta=false;
    try{esVenta=el.matches('a[href*="vender.html"],#publicar,[data-brakvo-vender]')||/publicar mi|vender mi/i.test(el.textContent||'');}catch(err){}
    avisoPerfil(null, esVenta);
    var caja = document.getElementById('brakvo-perfil-aviso');
    if (caja) caja.scrollIntoView({ block: 'nearest' });
  }, true);

  var yaVio = false;
  try { yaVio = sessionStorage.getItem('brakvo_ver_libre') === '1'; } catch (e) {}
  if (!yaVio) avisoPerfil();
})();
