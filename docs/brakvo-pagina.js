/* Brakvo — anfitrión de página (etapa 79).
   Conecta el motor con el navegador: documento, red, portapapeles y arrancar.
   El motor no toca el DOM ni la red; todo pasa por este anfitrión, que es el
   único archivo con document/navigator/fetch. Así el playground, la consola y
   el binario siguen sin DOM y sin red.

   Uso mínimo:
     BrakvoPagina.montar(codigoBrakvo, document.getElementById('app'), {
       ancho: 360, alto: 640, lienzo: document.getElementById('lienzo')
     })

   Un programa de página:
     // brakvo:es
     usar "documento", "red", "portapapeles"
     arrancar(funcion(raiz) {
       sea titulo = documento.crear("h1")
       documento.texto(titulo, "Hola desde Brakvo")
       documento.agregar(raiz, titulo)
       sea boton = documento.crear("button")
       documento.texto(boton, "Copiar")
       documento.agregar(raiz, boton)
       documento.escuchar(boton, "clic", funcion(e) {
         portapapeles.copiar("copiado por Brakvo")
       })
     }) */
(function () {
  'use strict';

  function crear(opciones) {
    opciones = opciones || {};
    var raiz = opciones.raiz || null;
    var lienzo = opciones.lienzo || null;
    var ancho = opciones.ancho || 360;
    var alto = opciones.alto || 640;
    var arranques = [];
    var alError = typeof opciones.alError === 'function' ? opciones.alError : null;

    function avisar(mensaje) {
      if (alError) { try { alError(mensaje); } catch (e) {} }
      if (typeof console !== 'undefined' && console.error) console.error('Brakvo: ' + mensaje);
    }

    function pintar(res) {
      if (!res || !lienzo || !res.dibujos || !res.dibujos.length) return;
      if (typeof BrakvoLienzo === 'undefined' || !BrakvoLienzo.pintar) return;
      try {
        BrakvoLienzo.pintar(lienzo, res.dibujos, res.fondo, { ancho: ancho, alto: alto });
      } catch (e) {
        avisar('no pude pintar el lienzo: ' + (e && e.message ? e.message : e));
      }
    }

    /* Toda corrida que vuelve del motor (evento, red, arranque) se revisa
       aquí: un error se muestra en la página y los dibujos se pintan. */
    function revisar(res) {
      if (!res) return res;
      if (res.error) avisar(res.error);
      pintar(res);
      return res;
    }

    function info(ev) {
      var salida = { tipo: ev && ev.type ? String(ev.type) : '' };
      if (ev && ev.key !== undefined && ev.key !== null) salida.tecla = String(ev.key);
      var valor = null;
      if (ev && typeof ev.value === 'string') valor = ev.value;
      else if (ev && ev.target && typeof ev.target.value === 'string') valor = ev.target.value;
      if (valor !== null) salida.valor = valor;
      return salida;
    }

    function pedir(url, tipo, exito, fallo) {
      var pedirRed = typeof fetch === 'function' ? fetch : null;
      if (!pedirRed) { revisar(fallo('este navegador no tiene red')); return; }
      var acepta = tipo === 'json' ? 'application/json' : 'text/plain';
      pedirRed(url, { headers: { accept: acepta } })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status + ' en ' + url);
          return tipo === 'json' ? res.json() : res.text();
        })
        .then(function (datos) { revisar(exito(datos)); })
        .catch(function (e) { revisar(fallo(e && e.message ? e.message : String(e))); });
    }

    function copiar(texto) {
      var t = String(texto == null ? '' : texto);
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(t);
          return true;
        }
      } catch (e) {}
      try {
        var area = document.createElement('textarea');
        area.value = t;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.left = '-1000px';
        document.body.appendChild(area);
        area.select();
        var copiado = document.execCommand && document.execCommand('copy');
        document.body.removeChild(area);
        return !!copiado;
      } catch (e) {
        return false;
      }
    }

    function pegar(exito, fallo) {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText().then(function (t) { revisar(exito(t)); },
            function (e) { revisar(fallo(e && e.message ? e.message : String(e))); });
          return;
        }
      } catch (e) {}
      revisar(fallo('este navegador no deja leer el portapapeles'));
    }

    var pagina = {
      raiz: raiz,
      crear: function (etiqueta) { return document.createElement(String(etiqueta || 'div')); },
      agregar: function (padre, hijo) { if (padre && hijo && padre.appendChild) padre.appendChild(hijo); },
      texto: function (nodo, s) { if (nodo) nodo.textContent = String(s); },
      leer_texto: function (nodo) { return nodo ? String(nodo.textContent || '') : ''; },
      clase: function (nodo, c) { if (nodo && nodo.classList) nodo.classList.add(String(c)); },
      quitar_clase: function (nodo, c) { if (nodo && nodo.classList) nodo.classList.remove(String(c)); },
      atributo: function (nodo, nombre, valor) {
        if (!nodo) return null;
        if (valor === undefined) return nodo.getAttribute ? nodo.getAttribute(String(nombre)) : null;
        if (nodo.setAttribute) nodo.setAttribute(String(nombre), String(valor));
        return null;
      },
      estilo: function (nodo, prop, valor) {
        if (nodo && nodo.style && nodo.style.setProperty) nodo.style.setProperty(String(prop), String(valor));
      },
      valor: function (nodo, valor) {
        if (!nodo) return '';
        if (valor === undefined) return String(nodo.value === undefined ? '' : nodo.value);
        nodo.value = String(valor);
        return null;
      },
      quitar: function (nodo) { if (nodo && nodo.parentNode) nodo.parentNode.removeChild(nodo); },
      buscar: function (selector) { return raiz && raiz.querySelector ? raiz.querySelector(String(selector)) : null; },
      escuchar: function (nodo, evento, ejecutar) {
        if (!nodo || !nodo.addEventListener) return;
        nodo.addEventListener(String(evento), function (ev) { revisar(ejecutar(info(ev))); });
      },
      arrancar: function (ejecutar) { arranques.push(ejecutar); },
      correr_arranques: function () {
        for (var i = 0; i < arranques.length; i++) revisar(arranques[i](raiz));
        arranques.length = 0;
      },
      error: avisar,
      pintar: pintar,
      revisar: revisar,
      obtener_json: function (url, exito, fallo) { pedir(url, 'json', exito, fallo); },
      obtener_texto: function (url, exito, fallo) { pedir(url, 'texto', exito, fallo); },
      copiar: copiar,
      pegar: pegar
    };
    return pagina;
  }

  /* Monta un programa Brakvo como página: corre una vez, pinta el lienzo si
     dibujó y ejecuta los arrancar(funcion) en orden. Devuelve lo mismo que
     runBrakvo (output, error, dibujos...). */
  function montar(codigo, destino, opciones) {
    opciones = opciones || {};
    if (typeof BrakvoPlayground === 'undefined' || !BrakvoPlayground.runBrakvo) {
      throw new Error('falta docs/brakvo-engine.js antes de docs/brakvo-pagina.js');
    }
    var raiz = typeof destino === 'string' ? document.querySelector(destino) : destino;
    if (!raiz) throw new Error('BrakvoPagina.montar: no encuentro el destino ' + destino);
    var pagina = crear({
      raiz: raiz, lienzo: opciones.lienzo || null,
      ancho: opciones.ancho, alto: opciones.alto, alError: opciones.alError
    });
    var res = BrakvoPlayground.runBrakvo(codigo, {
      ancho: opciones.ancho || 360, alto: opciones.alto || 640, pagina: pagina
    });
    if (res.error) { pagina.error(res.error); return res; }
    pagina.pintar(res);
    pagina.correr_arranques();
    return res;
  }

  globalThis.BrakvoPagina = { montar: montar, crear: crear };
})();
