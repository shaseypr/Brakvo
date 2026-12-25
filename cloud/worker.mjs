// Brakvo Cloud — API segura para ejecutar Brakvo en sandbox + venta automática.
// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados. Licencia Propietaria Brakvo.
//
// Sin archivos, sin red saliente, sin shell, sin entorno y sin eval para el
// código Brakvo: corre en el engine JS compartido (docs/brakvo-engine.js)
// con límites de tamaño, pasos, profundidad y salida.
//
// Endpoints:
//   GET  /salud                 estado del servicio
//   POST /ejecutar              { "codigo": "..." } + header X-Brakvo-Clave
//   POST /ordenes               { "paquete": "cloud10"|"cloud100", "email": "..." } (email OPCIONAL)
//                               -> orden pendiente + URL de pago PayPal + estado
//   GET  /ordenes/:id?token=..  estado; tras pago verificado entrega la clave
//                               brk_live UNA sola vez (luego no se puede recuperar)
//   POST /paypal/ipn            IPN de PayPal: verifica postback, receptor,
//                               monto exacto, USD, Completed y txn único.
//                               Un pago = una clave (idempotente ante reintentos).
//   POST /admin/claves          crea clave manual (header X-Brakvo-Admin)
//   POST /admin/recargar        suma ejecuciones a una clave existente
//   GET  /admin/stats           órdenes, ingresos, claves activas (admin)
//   GET  /admin/ordenes         últimas órdenes, email enmascarado (admin)
//
// Las claves se guardan SOLO como hash SHA-256 en D1 (binding DB), con
// descuento atómico de ejecuciones (metering exacto). La clave de una orden
// pagada se guarda cifrada AES-GCM (llave derivada del secreto admin) solo
// hasta su única entrega; después se borra el cifrado.
// El secreto admin vive en el entorno del Worker (BRAKVO_ADMIN_SECRETO),
// nunca en este repo. Variables públicas en wrangler.toml [vars]:
// PAYPAL_RECEPTOR (email que recibe), SITIO_URL (páginas), API_URL (este Worker).

import '../docs/brakvo-engine.js';

const VERSION = '0.4.0-dev.1';
const FRASE =
  'Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.';
const CLAVE_DEMO = 'brakvo-demo';
const DEMO_POR_DIA_IP = 20;
const DEMO_GLOBAL_DIA = 2000; // tope total demo/día aunque roten IPs
const MAX_CUERPO = 65536; // bytes del JSON recibido
const MAX_CODIGO = 20000; // caracteres de código Brakvo por ejecución
const MAX_SALIDA = 20000; // caracteres de salida devuelta
const RITMO_POR_MINUTO = 60; // ejecuciones por clave/IP por minuto
const ORDENES_POR_HORA_IP = 20; // órdenes nuevas por IP por hora (anti-spam)
const ORDEN_VENCE_DIAS = 7; // orden pendiente sin pagar expira a los 7 días

const PAQUETES = {
  cloud10: { ejecuciones: 10000, montoCentavos: 1000, nombre: 'Brakvo Cloud 10,000 ejecuciones' },
  cloud100: { ejecuciones: 100000, montoCentavos: 5000, nombre: 'Brakvo Cloud 100,000 ejecuciones' },
};

function config(env) {
  return {
    receptor: (env.PAYPAL_RECEPTOR || 'shaseytheproducer@gmail.com').toLowerCase(),
    sitio: (env.SITIO_URL || 'https://shaseypr.github.io/Brakvo').replace(/\/+$/, ''),
    api: (env.API_URL || 'https://brakvo-cloud.shaseytheproducer.workers.dev').replace(/\/+$/, ''),
    paypal: (env.PAYPAL_URL || 'https://www.paypal.com/cgi-bin/webscr').replace(/\/+$/, ''),
    ipnVerificacion:
      env.PAYPAL_IPN_VERIFICACION_URL || 'https://ipnpb.paypal.com/cgi-bin/webscr',
  };
}

function json(datos, estado = 200) {
  return new Response(JSON.stringify(datos), {
    status: estado,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'content-type, x-brakvo-clave',
      'x-content-type-options': 'nosniff',
      'cache-control': 'no-store',
    },
  });
}

async function sha256Hex(texto) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function igualSeguro(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
}

function aleatorioHex(bytes) {
  const b = new Uint8Array(bytes);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function claveNueva() {
  return 'brk_live_' + aleatorioHex(24);
}

async function leerJson(request) {
  const texto = await request.text();
  if (texto.length > MAX_CUERPO) return { error: 'Cuerpo demasiado grande (límite 64 KB)' };
  try {
    return { datos: JSON.parse(texto || '{}') };
  } catch {
    return { error: 'JSON inválido' };
  }
}

// Límite de ritmo con contador atómico en D1 (ventana en segundos).
async function limiteOk(db, id, limite, ventanaSegundos) {
  const ventana = Math.floor(Date.now() / (ventanaSegundos * 1000));
  const fila = await db
    .prepare(
      'INSERT INTO ritmo (llave, conteo) VALUES (?, 1) ON CONFLICT(llave) DO UPDATE SET conteo = conteo + 1 RETURNING conteo',
    )
    .bind(`ritmo:${id}:${ventanaSegundos}:${ventana}`)
    .first();
  return fila && fila.conteo <= limite;
}

const ritmoOk = (db, id) => limiteOk(db, id, RITMO_POR_MINUTO, 60);

// --- Cifrado de la clave de orden hasta su única entrega (AES-GCM) ---
async function llaveCifrado(env) {
  if (!env.BRAKVO_ADMIN_SECRETO) return null;
  const material = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(env.BRAKVO_ADMIN_SECRETO + ':brakvo-clave-orden-v1'),
  );
  return crypto.subtle.importKey('raw', material, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const deB64 = (texto) => Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));

async function cifrarClave(env, clave) {
  const llave = await llaveCifrado(env);
  if (!llave) return null;
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const cifrado = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    llave,
    new TextEncoder().encode(clave),
  );
  return b64(iv) + '.' + b64(cifrado);
}

async function descifrarClave(env, guardado) {
  const llave = await llaveCifrado(env);
  if (!llave || !guardado) return null;
  try {
    const [ivB64, datosB64] = guardado.split('.');
    const claro = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: deB64(ivB64) },
      llave,
      deB64(datosB64),
    );
    return new TextDecoder().decode(claro);
  } catch {
    return null;
  }
}

function log(evento, datos = {}) {
  // Logs operativos sin secretos ni emails completos.
  console.log(JSON.stringify({ servicio: 'brakvo-cloud', evento, ...datos }));
}

async function ejecutar(request, env) {
  const clave = request.headers.get('x-brakvo-clave') || '';
  if (!clave) {
    return json(
      {
        ok: false,
        error:
          'Falta el header X-Brakvo-Clave. Prueba con la clave demo pública "brakvo-demo" o compra automática en https://shaseypr.github.io/Brakvo/precios.html',
      },
      401,
    );
  }
  const { datos, error } = await leerJson(request);
  if (error) return json({ ok: false, error }, 400);
  const codigo = datos.codigo ?? datos.code;
  if (typeof codigo !== 'string' || codigo.trim() === '') {
    return json({ ok: false, error: 'Envía { "codigo": "..." } con código Brakvo' }, 400);
  }
  if (codigo.length > MAX_CODIGO) {
    return json(
      { ok: false, error: `Código demasiado largo (límite ${MAX_CODIGO} caracteres en Cloud)` },
      413,
    );
  }

  const db = env.DB;
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  let restantes = null;

  if (clave === CLAVE_DEMO) {
    if (!(await ritmoOk(db, `demo:${ip}`))) {
      return json({ ok: false, error: 'Límite de ritmo: espera un minuto' }, 429);
    }
    const dia = new Date().toISOString().slice(0, 10);
    const fila = await db
      .prepare(
        'INSERT INTO demo (llave, usadas) VALUES (?, 1) ON CONFLICT(llave) DO UPDATE SET usadas = usadas + 1 RETURNING usadas',
      )
      .bind(`demo:${ip}:${dia}`)
      .first();
    if (!fila || fila.usadas > DEMO_POR_DIA_IP) {
      return json(
        {
          ok: false,
          error: `Clave demo agotada por hoy (${DEMO_POR_DIA_IP}/día por IP). Compra automática: 10,000 ejecuciones $10 o 100,000 por $50 en https://shaseypr.github.io/Brakvo/precios.html`,
          ejecuciones_restantes: 0,
          demo: true,
        },
        429,
      );
    }
    const global = await db
      .prepare(
        'INSERT INTO demo (llave, usadas) VALUES (?, 1) ON CONFLICT(llave) DO UPDATE SET usadas = usadas + 1 RETURNING usadas',
      )
      .bind(`demo:global:${dia}`)
      .first();
    if (!global || global.usadas > DEMO_GLOBAL_DIA) {
      return json(
        {
          ok: false,
          error:
            'Demo global agotada por hoy. Compra automática: 10,000 ejecuciones $10 o 100,000 por $50 en https://shaseypr.github.io/Brakvo/precios.html',
          ejecuciones_restantes: 0,
          demo: true,
        },
        429,
      );
    }
    restantes = DEMO_POR_DIA_IP - fila.usadas;
  } else {
    const hash = await sha256Hex(clave);
    if (!(await ritmoOk(db, `clave:${hash.slice(0, 16)}`))) {
      return json({ ok: false, error: 'Límite de ritmo: espera un minuto' }, 429);
    }
    // Descuento atómico: solo cobra si quedan ejecuciones.
    const fila = await db
      .prepare(
        'UPDATE claves SET restantes = restantes - 1, ultimo_uso = ? WHERE hash = ? AND restantes > 0 RETURNING restantes',
      )
      .bind(new Date().toISOString(), hash)
      .first();
    if (!fila) {
      const existe = await db.prepare('SELECT restantes FROM claves WHERE hash = ?').bind(hash).first();
      if (!existe) return json({ ok: false, error: 'Clave inválida' }, 401);
      return json(
        {
          ok: false,
          error:
            'Paquete agotado. Compra otro paquete automático en https://shaseypr.github.io/Brakvo/precios.html (10,000 por $10 o 100,000 por $50).',
          ejecuciones_restantes: 0,
        },
        402,
      );
    }
    restantes = fila.restantes;
  }

  // La ejecución ya se cobró atómicamente al aceptarse, aunque el
  // código dé error: consumió sandbox igual. Validaciones previas no cobran.

  let resultado;
  try {
    resultado = globalThis.BrakvoPlayground.runBrakvo(codigo);
  } catch (e) {
    resultado = { output: '', error: 'Error interno del sandbox' };
  }
  const salida = String(resultado.output || '').slice(0, MAX_SALIDA);
  return json({
    ok: !resultado.error,
    salida,
    error: resultado.error || null,
    ejecuciones_restantes: restantes,
    ...(clave === CLAVE_DEMO ? { demo: true } : {}),
  });
}

// --- Órdenes automáticas + PayPal IPN ---

function paqueteDe(valor) {
  const v = String(valor || '').toLowerCase().replace(/[\s_-]/g, '');
  if (['cloud10', '10000', '10', 'inicial'].includes(v)) return 'cloud10';
  if (['cloud100', '100000', '50', 'crecimiento'].includes(v)) return 'cloud100';
  return null;
}

async function crearOrden(request, env) {
  const { datos, error } = await leerJson(request);
  if (error) return json({ ok: false, error }, 400);
  const paqueteId = paqueteDe(datos.paquete);
  if (!paqueteId) {
    return json(
      { ok: false, error: 'Paquete inválido. Usa "cloud10" (10,000/$10) o "cloud100" (100,000/$50).' },
      400,
    );
  }
  // Email OPCIONAL (solo soporte): el recibo PDF se genera en la página
  // al pagar, no depende del email. Solo se rechaza si viene mal formado.
  const email = String(datos.email || '').trim().toLowerCase();
  if (email && (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 160)) {
    return json(
      { ok: false, error: 'Email inválido. Corrígelo o déjalo vacío: no necesitas email, tu recibo PDF se genera en la página al pagar.' },
      400,
    );
  }
  const db = env.DB;
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  if (!(await limiteOk(db, `ordenes:${ip}`, ORDENES_POR_HORA_IP, 3600))) {
    return json({ ok: false, error: 'Demasiadas órdenes desde tu conexión. Espera una hora o escríbenos por WhatsApp 787 914 8153.' }, 429);
  }
  const paquete = PAQUETES[paqueteId];
  const cfg = config(env);
  const id = 'ord_' + aleatorioHex(12);
  const token = aleatorioHex(24);
  const tokenHash = await sha256Hex(token);
  const ahora = new Date().toISOString();
  await db
    .prepare(
      'INSERT INTO ordenes (id, token_hash, email, paquete, ejecuciones, monto_centavos, moneda, estado, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .bind(id, tokenHash, email, paqueteId, paquete.ejecuciones, paquete.montoCentavos, 'USD', 'pendiente', ahora)
    .run();

  const estadoUrl = `${cfg.sitio}/gracias.html?orden=${id}&token=${token}`;
  const pago = new URLSearchParams({
    cmd: '_xclick',
    business: cfg.receptor,
    item_name: paquete.nombre,
    item_number: paqueteId,
    amount: (paquete.montoCentavos / 100).toFixed(2),
    currency_code: 'USD',
    custom: id,
    invoice: id,
    notify_url: `${cfg.api}/paypal/ipn`,
    return: estadoUrl,
    cancel_return: `${cfg.sitio}/precios.html?cancelada=${id}`,
    no_shipping: '1',
    no_note: '1',
    charset: 'utf-8',
  });
  log('orden_creada', { orden: id, paquete: paqueteId, monto_centavos: paquete.montoCentavos });
  return json({
    ok: true,
    orden: id,
    paquete: paqueteId,
    ejecuciones: paquete.ejecuciones,
    monto: paquete.montoCentavos / 100,
    moneda: 'USD',
    estado: 'pendiente',
    pago_url: `${cfg.paypal}?${pago.toString()}`,
    estado_url: estadoUrl,
    aviso:
      'Paga en PayPal y vuelve a estado_url: ahí aparece tu clave brk_live una sola vez cuando PayPal confirme. Guarda esa página hasta copiar tu clave.',
  });
}

async function asegurarClaveOrden(env, orden) {
  // Genera la clave de una orden pagada si aún no existe (recuperación
  // idempotente si el IPN se cortó a mitad). Solo una gana la carrera.
  if (orden.clave_cifrada || orden.clave_entregada) return orden;
  const clave = claveNueva();
  const hash = await sha256Hex(clave);
  const cifrada = await cifrarClave(env, clave);
  if (!cifrada) return orden; // sin secreto admin no se puede custodiar
  const fila = await env.DB
    .prepare(
      'UPDATE ordenes SET clave_hash = ?, clave_cifrada = ? WHERE id = ? AND estado = ? AND clave_cifrada IS NULL AND clave_entregada = 0 RETURNING id',
    )
    .bind(hash, cifrada, orden.id, 'pagada')
    .first();
  if (!fila) {
    return await env.DB.prepare('SELECT * FROM ordenes WHERE id = ?').bind(orden.id).first();
  }
  await env.DB
    .prepare(
      'INSERT INTO claves (hash, restantes, etiqueta, creado) VALUES (?, ?, ?, ?) ON CONFLICT(hash) DO NOTHING',
    )
    .bind(hash, orden.ejecuciones, `orden ${orden.id} ${orden.paquete}`, new Date().toISOString())
    .run();
  log('clave_emitida', { orden: orden.id, ejecuciones: orden.ejecuciones });
  return { ...orden, clave_hash: hash, clave_cifrada: cifrada };
}

async function estadoOrden(request, env, id) {
  const url = new URL(request.url);
  const token = url.searchParams.get('token') || request.headers.get('x-brakvo-token') || '';
  if (!/^ord_[0-9a-f]{24}$/.test(id) || !token) {
    return json({ ok: false, error: 'Orden o token inválido' }, 400);
  }
  const db = env.DB;
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  if (!(await limiteOk(db, `estado:${ip}`, 120, 60))) {
    return json({ ok: false, error: 'Demasiadas consultas: espera un minuto' }, 429);
  }
  let orden = await db.prepare('SELECT * FROM ordenes WHERE id = ?').bind(id).first();
  if (!orden || !igualSeguro(await sha256Hex(token), orden.token_hash)) {
    return json({ ok: false, error: 'Orden no encontrada o token incorrecto' }, 404);
  }
  const base = {
    ok: true,
    orden: orden.id,
    paquete: orden.paquete,
    ejecuciones: orden.ejecuciones,
    monto: orden.monto_centavos / 100,
    moneda: orden.moneda,
    estado: orden.estado,
    creado: orden.creado,
    pagado_en: orden.pagado_en || null,
    // Datos de recibo solo para quien trae el token de la orden: la
    // página genera el PDF en el navegador, sin depender del email.
    email: orden.email || null,
    txn_id: orden.txn_id || null,
    metodo_pago: 'PayPal',
    paquete_nombre: (PAQUETES[orden.paquete] || {}).nombre || orden.paquete,
  };
  if (orden.estado !== 'pagada') {
    return json({
      ...base,
      aviso:
        orden.estado === 'pendiente'
          ? 'Esperando confirmación de PayPal. Si ya pagaste, esto tarda segundos; deja esta página abierta.'
          : 'Esta orden no está pagada. Soporte WhatsApp 787 914 8153.',
    });
  }
  orden = await asegurarClaveOrden(env, orden);
  if (orden.clave_entregada || !orden.clave_cifrada) {
    return json({
      ...base,
      estado: 'pagada',
      clave_ya_entregada: true,
      aviso:
        'Tu clave ya fue entregada en esta página y no se puede recuperar por seguridad. Tu recibo PDF se descarga en esta misma página. Si perdiste la clave, soporte WhatsApp 787 914 8153 con tu orden.',
    });
  }
  // Entrega única atómica: solo esta respuesta lleva la clave; el cifrado
  // se borra en el mismo UPDATE para que no exista segunda copia.
  const reclamo = await db
    .prepare(
      'UPDATE ordenes SET clave_entregada = 1, clave_cifrada = NULL, entregada_en = ? WHERE id = ? AND estado = ? AND clave_entregada = 0 AND clave_cifrada = ? RETURNING id',
    )
    .bind(new Date().toISOString(), id, 'pagada', orden.clave_cifrada)
    .first();
  if (!reclamo) {
    return json({ ...base, estado: 'pagada', clave_ya_entregada: true });
  }
  const clave = await descifrarClave(env, orden.clave_cifrada);
  if (!clave) {
    return json({ ok: false, error: 'No se pudo entregar la clave. Soporte WhatsApp 787 914 8153.' }, 500);
  }
  log('clave_entregada', { orden: id });
  return json({
    ...base,
    estado: 'pagada',
    clave,
    aviso: 'GUARDA TU CLAVE AHORA: se muestra una sola vez y no se puede recuperar.',
    uso: `curl -X POST ${config(env).api}/ejecutar -H 'content-type: application/json' -H 'X-Brakvo-Clave: ${clave}' -d '{"codigo":"imprimir(2 + 3)"}'`,
  });
}

async function paypalIpn(request, env) {
  const cuerpo = await request.text();
  if (cuerpo.length > MAX_CUERPO) return new Response('cuerpo grande', { status: 413 });
  const cfg = config(env);
  // Verificación oficial IPN: postback exacto + cmd=_notify-validate.
  let verificacion = '';
  try {
    const r = await fetch(cfg.ipnVerificacion, {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        'user-agent': 'Brakvo-Cloud-IPN-Verifier',
      },
      body: 'cmd=_notify-validate&' + cuerpo,
    });
    verificacion = (await r.text()).trim();
  } catch {
    log('ipn_error_verificacion', {});
    return new Response('error de verificación', { status: 502 });
  }
  if (verificacion !== 'VERIFIED') {
    log('ipn_rechazado', { motivo: 'no verificado' });
    return new Response('INVALID', { status: 400 });
  }
  const p = new URLSearchParams(cuerpo);
  const ordenId = p.get('custom') || p.get('invoice') || '';
  const txnId = p.get('txn_id') || '';
  const estadoPago = p.get('payment_status') || '';
  const receptor = (p.get('receiver_email') || p.get('business') || '').toLowerCase();
  const moneda = p.get('mc_currency') || '';
  const brutoCentavos = Math.round(parseFloat(p.get('mc_gross') || 'NaN') * 100);
  const db = env.DB;
  const orden = /^ord_[0-9a-f]{24}$/.test(ordenId)
    ? await db.prepare('SELECT * FROM ordenes WHERE id = ?').bind(ordenId).first()
    : null;

  const registrar = async (resultado) => {
    if (!txnId) return;
    await db
      .prepare(
        'INSERT INTO pagos (txn_id, orden_id, estado_pago, monto_centavos, moneda, resultado, recibido) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(txn_id) DO NOTHING',
      )
      .bind(txnId, ordenId || null, estadoPago, Number.isFinite(brutoCentavos) ? brutoCentavos : null, moneda, resultado, new Date().toISOString())
      .run();
  };

  if (!orden) {
    await registrar('orden_no_encontrada');
    log('ipn_rechazado', { motivo: 'orden no encontrada' });
    return new Response('orden no encontrada', { status: 200 });
  }
  const esReembolso = estadoPago === 'Refunded' || estadoPago === 'Reversed';
  const montoOk = esReembolso
    ? Math.abs(brutoCentavos) === orden.monto_centavos
    : brutoCentavos === orden.monto_centavos;
  if (receptor !== cfg.receptor || moneda !== 'USD' || !montoOk) {
    await registrar('datos_no_coinciden');
    log('ipn_rechazado', { motivo: 'receptor/moneda/monto', orden: ordenId });
    return new Response('datos no coinciden', { status: 200 });
  }

  if (esReembolso) {
    const padre = p.get('parent_txn_id') || '';
    if (orden.estado === 'pagada' && orden.txn_id === padre) {
      await db
        .prepare('UPDATE ordenes SET estado = ? WHERE id = ?')
        .bind('reembolsada', ordenId)
        .run();
      if (orden.clave_hash) {
        await db.prepare('UPDATE claves SET restantes = 0 WHERE hash = ?').bind(orden.clave_hash).run();
      }
      log('orden_reembolsada', { orden: ordenId });
    }
    await registrar('reembolso');
    return new Response('OK', { status: 200 });
  }

  if (estadoPago !== 'Completed') {
    await registrar('no_completado:' + estadoPago);
    log('ipn_pendiente', { orden: ordenId, estado_pago: estadoPago });
    return new Response('OK', { status: 200 });
  }
  if (!txnId) {
    await registrar('sin_txn');
    return new Response('sin txn_id', { status: 200 });
  }
  // Un txn solo puede pagar una orden.
  const txnPrevio = await db
    .prepare('SELECT orden_id, resultado FROM pagos WHERE txn_id = ?')
    .bind(txnId)
    .first();
  if (txnPrevio && txnPrevio.orden_id && txnPrevio.orden_id !== ordenId) {
    log('ipn_rechazado', { motivo: 'txn de otra orden', orden: ordenId });
    return new Response('txn de otra orden', { status: 200 });
  }
  if (orden.estado === 'pagada') {
    await registrar(orden.txn_id === txnId ? 'duplicado_ok' : 'segundo_pago_ignorado');
    log('ipn_duplicado', { orden: ordenId });
    // Idempotente: asegura que la clave exista, nunca emite otra.
    await asegurarClaveOrden(env, orden);
    return new Response('OK', { status: 200 });
  }
  if (orden.estado !== 'pendiente') {
    await registrar('orden_no_pendiente:' + orden.estado);
    return new Response('OK', { status: 200 });
  }
  const reclamo = await db
    .prepare(
      'UPDATE ordenes SET estado = ?, txn_id = ?, pagado_en = ?, pagador_email = ? WHERE id = ? AND estado = ? RETURNING *',
    )
    .bind('pagada', txnId, new Date().toISOString(), (p.get('payer_email') || '').slice(0, 160), ordenId, 'pendiente')
    .first();
  await registrar(reclamo ? 'pagada' : 'duplicado_ok');
  if (reclamo) {
    log('orden_pagada', { orden: ordenId, paquete: orden.paquete, monto_centavos: orden.monto_centavos });
    await asegurarClaveOrden(env, reclamo);
  }
  return new Response('OK', { status: 200 });
}

function enmascararEmail(email) {
  const [usuario, dominio] = String(email || '').split('@');
  if (!dominio) return '***';
  return (usuario.slice(0, 2) || '*') + '***@' + dominio;
}

async function admin(request, env, ruta) {
  const secreto = env.BRAKVO_ADMIN_SECRETO;
  if (!secreto) {
    return json({ ok: false, error: 'Admin no configurado en este despliegue' }, 503);
  }
  if (!igualSeguro(request.headers.get('x-brakvo-admin') || '', secreto)) {
    return json({ ok: false, error: 'No autorizado' }, 401);
  }
  const db = env.DB;

  if (ruta === '/admin/stats' && request.method === 'GET') {
    const porEstado = await db
      .prepare('SELECT estado, COUNT(*) AS n, COALESCE(SUM(monto_centavos),0) AS centavos FROM ordenes GROUP BY estado')
      .all();
    const claves = await db
      .prepare(
        'SELECT COUNT(*) AS total, SUM(CASE WHEN restantes > 0 THEN 1 ELSE 0 END) AS activas, COALESCE(SUM(restantes),0) AS ejecuciones_restantes FROM claves',
      )
      .first();
    const dia = new Date().toISOString().slice(0, 10);
    const demo = await db
      .prepare('SELECT usadas FROM demo WHERE llave = ?')
      .bind(`demo:global:${dia}`)
      .first();
    const estados = {};
    let ingresosCentavos = 0;
    for (const fila of porEstado.results || []) {
      estados[fila.estado] = fila.n;
      if (fila.estado === 'pagada') ingresosCentavos = fila.centavos;
    }
    return json({
      ok: true,
      ordenes_por_estado: estados,
      ingresos_registrados_usd: ingresosCentavos / 100,
      claves: {
        total: claves.total,
        activas: claves.activas || 0,
        ejecuciones_restantes: claves.ejecuciones_restantes,
      },
      demo_hoy: demo ? demo.usadas : 0,
      nota: 'Ingresos = órdenes pagadas registradas por IPN verificado; el dinero vive en PayPal, este Worker nunca lo toca.',
    });
  }

  if (ruta === '/admin/ordenes' && request.method === 'GET') {
    const filas = await db
      .prepare(
        'SELECT id, email, paquete, monto_centavos, estado, clave_entregada, creado, pagado_en FROM ordenes ORDER BY creado DESC LIMIT 50',
      )
      .all();
    return json({
      ok: true,
      ordenes: (filas.results || []).map((o) => ({
        ...o,
        email: enmascararEmail(o.email),
        monto_usd: o.monto_centavos / 100,
      })),
    });
  }

  const { datos, error } = await leerJson(request);
  if (error) return json({ ok: false, error }, 400);

  if (ruta === '/admin/claves') {
    const ejecuciones = Number(datos.ejecuciones ?? datos.paquete);
    if (!Number.isInteger(ejecuciones) || ejecuciones <= 0 || ejecuciones > 10000000) {
      return json({ ok: false, error: 'ejecuciones debe ser un entero entre 1 y 10,000,000' }, 400);
    }
    const clave = claveNueva();
    const hash = await sha256Hex(clave);
    await db
      .prepare('INSERT INTO claves (hash, restantes, etiqueta, creado) VALUES (?, ?, ?, ?)')
      .bind(hash, ejecuciones, String(datos.etiqueta || '').slice(0, 120), new Date().toISOString())
      .run();
    return json({
      ok: true,
      clave,
      ejecuciones,
      aviso: 'Guarda esta clave ahora: solo se muestra una vez, en la base queda su hash.',
    });
  }

  if (ruta === '/admin/recargar') {
    const ejecuciones = Number(datos.ejecuciones);
    if (typeof datos.clave !== 'string' || !Number.isInteger(ejecuciones) || ejecuciones <= 0) {
      return json({ ok: false, error: 'Envía { "clave": "...", "ejecuciones": N }' }, 400);
    }
    const hash = await sha256Hex(datos.clave);
    const fila = await db
      .prepare('UPDATE claves SET restantes = restantes + ? WHERE hash = ? RETURNING restantes')
      .bind(ejecuciones, hash)
      .first();
    if (!fila) return json({ ok: false, error: 'Clave no encontrada' }, 404);
    return json({ ok: true, ejecuciones_restantes: fila.restantes });
  }

  return json({ ok: false, error: 'Ruta admin no encontrada' }, 404);
}

async function limpieza(env) {
  // Cron horario: expira órdenes pendientes viejas y poda contadores.
  const db = env.DB;
  const limiteOrden = new Date(Date.now() - ORDEN_VENCE_DIAS * 86400000).toISOString();
  const expiradas = await db
    .prepare('UPDATE ordenes SET estado = ? WHERE estado = ? AND creado < ? RETURNING id')
    .bind('expirada', 'pendiente', limiteOrden)
    .all();
  const dia = new Date().toISOString().slice(0, 10);
  await db.prepare("DELETE FROM demo WHERE llave NOT LIKE ?").bind(`%:${dia}`).run();
  const minutoViejo = Math.floor(Date.now() / 60000) - 180;
  await db
    .prepare(
      "DELETE FROM ritmo WHERE llave LIKE 'ritmo:%:60:%' AND CAST(substr(llave, instr(substr(llave, 7), ':60:') + 10) AS INTEGER) < ?",
    )
    .bind(minutoViejo)
    .run();
  log('limpieza', { ordenes_expiradas: (expiradas.results || []).length });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ruta = url.pathname.replace(/\/+$/, '') || '/';
    try {
      if (request.method === 'OPTIONS') return json({ ok: true });
      if (request.method === 'GET' && (ruta === '/' || ruta === '/salud')) {
        return json({
          ok: true,
          servicio: 'Brakvo Cloud',
          version: VERSION,
          frase: FRASE,
          endpoints: {
            salud: 'GET /salud',
            ejecutar: 'POST /ejecutar con header X-Brakvo-Clave y { "codigo": "..." }',
            comprar: 'POST /ordenes { "paquete": "cloud10"|"cloud100", "email": "opcional" } -> pago PayPal automático; recibo PDF en la página al pagar',
            estado_orden: 'GET /ordenes/:id?token=... (entrega la clave una vez tras pago)',
          },
          demo: `Clave demo pública "${CLAVE_DEMO}": ${DEMO_POR_DIA_IP} ejecuciones/día por IP.`,
          paquetes:
            '10,000 ejecuciones $10 · 100,000 ejecuciones $50 · compra automática en https://shaseypr.github.io/Brakvo/precios.html · soporte WhatsApp 787 914 8153',
          sandbox: 'Sin archivos, sin red, sin shell, sin entorno. Límites de pasos/salida activos.',
        });
      }
      if (request.method === 'POST' && ruta === '/ejecutar') return await ejecutar(request, env);
      if (request.method === 'POST' && ruta === '/ordenes') return await crearOrden(request, env);
      const mOrden = ruta.match(/^\/ordenes\/(ord_[0-9a-f]{24})$/);
      if (request.method === 'GET' && mOrden) return await estadoOrden(request, env, mOrden[1]);
      if (request.method === 'POST' && ruta === '/paypal/ipn') return await paypalIpn(request, env);
      if (ruta.startsWith('/admin/')) return await admin(request, env, ruta);
      return json({ ok: false, error: 'Ruta no encontrada. Usa GET /salud, POST /ejecutar o POST /ordenes' }, 404);
    } catch (e) {
      log('error_interno', { ruta, detalle: String(e && e.message || e).slice(0, 200) });
      return json({ ok: false, error: 'Error interno de Brakvo Cloud' }, 500);
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(limpieza(env));
  },
};
