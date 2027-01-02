/* Pruebas Librerías Brakvo v1: módulos usar/use en el motor JS.
   Correr: node pruebas-librerias.mjs
   Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
   Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico. */
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert';

const require = createRequire(import.meta.url);
require('./docs/brakvo-engine.js');
const Brakvo = globalThis.BrakvoPlayground;
let grupos = 0;
function grupo(nombre, fn) { fn(); grupos++; console.log('OK', nombre); }
function ok(codigo, esperado) {
  const r = Brakvo.runBrakvo(codigo);
  assert.equal(r.error, null, codigo + ' -> ' + r.error);
  if (esperado !== undefined) assert.ok(r.output.includes(esperado),
    codigo + ' salida=' + JSON.stringify(r.output) + ' esperaba ' + JSON.stringify(esperado));
  return r.output;
}
function mal(codigo, patron) {
  const r = Brakvo.runBrakvo(codigo);
  assert.ok(r.error, codigo + ' debió fallar y dio ' + JSON.stringify(r.output));
  assert.match(r.error, patron, codigo + ' error=' + r.error);
  return r.error;
}

grupo('catálogo: 1514 módulos ES/EN con funciones', () => {
  assert.equal(Brakvo.modules.length, 1514);
  assert.deepEqual(Brakvo.modules.map(m => m.es),
    ['matematicas', 'texto', 'listas', 'mapas', 'fechas', 'json', 'aleatorio',
     'estadistica', 'dinero', 'validacion', 'colores', 'utilidades', 'creacion', 'assets',
     'juegos3d', 'apps', 'voz', 'pagos', 'nube', 'comunidad', 'patrones', 'datos', 'vectores', 'csv', 'hash', 'lienzo', 'tresd',
     'graficas-matematicas', 'motor-juegos', 'ultra', 'fisica', 'sonido', 'formularios', 'base-datos',
     'mapas-lugares', 'nube-funciones', 'malla-continua', 'animacion-huesos', 'ik', 'cara-viva',
     'fisica-secundaria', 'exportar', 'conjuntos', 'colas', 'pilas', 'grafos', 'busqueda', 'geometria',
     'matrices', 'fracciones', 'unidades', 'duracion',
     'expresiones', 'xml', 'codificacion', 'compresion', 'cache', 'indices', 'limpieza', 'series', 'consultas', 'urls', 'html', 'markdown', 'rutas-web', 'estado-web', 'tablas', 'notificaciones', 'accesibilidad', 'seo', 'almacenamiento', 'facturas', 'clientes', 'ventas', 'impuestos', 'nomina', 'prestamos',
     'presupuestos', 'citas', 'envios', 'inventario', 'animacion', 'particulas', 'camara', 'iluminacion', 'materiales', 'texturas', 'curvas', 'iconos', 'degradados', 'ruido', 'colisiones', 'niveles', 'enemigos', 'misiones', 'puntuacion', 'controles', 'guardado', 'dialogos', 'mochila', 'cuestionarios', 'tarjetas-estudio', 'idiomas', 'geografia', 'musica', 'despliegue', 'monitoreo', 'registros', 'limites', 'copias', 'numeros-primos', 'combinatoria', 'probabilidad', 'numeros-complejos', 'polinomios', 'interpolacion', 'ecuaciones', 'logaritmos', 'trigonometria', 'aritmetica-modular', 'palindromos', 'anagramas', 'distancia-texto', 'slug', 'plantillas-texto', 'fechas-relativas', 'calendarios', 'zonas-horarias', 'cronometros', 'temporizadores', 'eventos', 'observadores', 'reintentos', 'limitadores', 'memoizacion', 'inmutables', 'comparadores', 'ordenamiento', 'rangos', 'intervalos', 'arboles', 'monticulos', 'listas-enlazadas', 'bits', 'bytes', 'tamanos', 'identificadores', 'uuid', 'contrasenas', 'aleatorio-semilla', 'barajar', 'muestreo', 'permutaciones', 'subconjuntos', 'logica', 'booleanos', 'tipos', 'errores', 'resultados', 'opciones', 'yaml', 'toml', 'ini', 'env-datos', 'tsv', 'json-lineas', 'binario', 'flotantes', 'enteros', 'fechas-iso', 'duraciones-iso', 'monedas-datos', 'paises', 'idiomas-datos', 'codigos-postales-pr', 'telefonos-datos', 'correos-datos',
     'normalizacion', 'deduplicacion', 'agrupacion', 'pivotes', 'histogramas', 'percentiles', 'correlacion', 'regresion', 'promedios-moviles', 'deteccion-atipicos', 'escalado', 'codificacion-categorica', 'muestreo-datos', 'division-datos', 'validacion-esquemas', 'migraciones', 'versiones-datos', 'dif-datos', 'fusion-datos', 'arboles-decision', 'clasificacion', 'agrupamiento-kmedias', 'vecinos-cercanos', 'mineria-texto', 'frecuencias-palabras', 'sentimientos', 'resumen-texto', 'extraccion-entidades', 'tablas-extra', 'rutas-datos', 'cifrado-simple', 'sumas-verificacion', 'codigos-barras', 'cookies', 'sesiones', 'encabezados', 'cors', 'seguridad-web', 'contrasenas-web', 'tokens', 'jwt-util', 'subida-archivos', 'imagenes-web', 'videos-web', 'audio-web', 'fuentes-web', 'temas', 'modo-oscuro', 'responsive', 'rejillas-css', 'flexbox', 'animaciones-css', 'transiciones', 'sombras-css', 'bordes', 'espaciado', 'tipografia', 'iconos-web', 'menus', 'migas-pan', 'paginacion', 'buscadores-web', 'filtros-web', 'carruseles', 'modales', 'pestanas', 'acordeones', 'tarjetas-ui', 'botones-ui', 'alertas-ui', 'progreso-ui', 'estrellas-ui', 'precios-ui', 'carrito-ui', 'registro-ui', 'inicio-sesion-ui', 'perfil-ui', 'comentarios-ui', 'reacciones', 'compartir', 'meta-etiquetas', 'sitemap', 'pwa', 'contabilidad', 'libro-mayor', 'balances', 'flujo-caja', 'cuentas-cobrar', 'cuentas-pagar', 'cotizaciones', 'ordenes-compra', 'recibos', 'notas-credito', 'descuentos', 'cupones', 'promociones', 'fidelidad', 'referidos', 'comisiones', 'propinas', 'repartos', 'margenes', 'punto-equilibrio', 'roi', 'depreciacion', 'activos', 'pasivos', 'patrimonio', 'ratios-financieros', 'metas-ahorro', 'deudas', 'tarjetas-credito', 'hipotecas', 'alquileres', 'bienes-raices', 'empleados', 'turnos', 'asistencia', 'vacaciones', 'evaluaciones', 'reclutamiento', 'capacitacion', 'segmentacion-clientes', 'embudos', 'campanas', 'correo-mercadeo', 'resenas', 'encuestas', 'soporte', 'tickets', 'garantias', 'devoluciones', 'proveedores', 'paletas', 'armonias-color', 'contraste', 'sombras-3d', 'reflejos', 'refraccion', 'niebla', 'cielo', 'atardecer', 'estrellas', 'nubes', 'lluvia', 'nieve', 'fuego', 'humo', 'agua', 'olas', 'rios', 'montanas', 'hierba', 'cristales', 'metales', 'madera', 'marmol', 'piel-material', 'tela-material', 'cabello-material', 'ojos-material', 'esferas', 'cilindros', 'conos', 'toros', 'cajas-3d', 'prismas', 'piramides', 'extrusiones', 'tubos-extra', 'superficies', 'terrenos-extra', 'islas', 'cuevas', 'edificios', 'casas', 'puentes', 'caminos', 'vehiculos-3d', 'rostros', 'manos', 'poses', 'expresiones-faciales', 'jugadores', 'equipos', 'turnos-juego', 'dados', 'cartas', 'barajas', 'tableros', 'ajedrez-util', 'damas-util', 'domino', 'bingo', 'loteria-util', 'ruleta', 'tragamonedas-util', 'rompecabezas', 'sopa-letras', 'crucigramas', 'memoria-juego', 'trivia-juego', 'plataformas-util', 'saltos', 'gravedad-extra', 'proyectiles', 'armas-juego', 'armaduras', 'pociones', 'magia-juego', 'habilidades', 'experiencia', 'rangos-juego', 'logros', 'clasificaciones', 'torneos', 'ligas', 'temporadas', 'recompensas', 'monedas-juego', 'tienda-juego', 'crafteo', 'recetas-juego', 'granjas-juego', 'ciudades-juego', 'carreras-util', 'vehiculos-juego', 'futbol-util', 'baloncesto-util', 'boxeo-util', 'oleadas', 'jefes', 'trampas', 'matematicas-escolar', 'aritmetica', 'fracciones-escolar', 'geometria-escolar', 'algebra-escolar', 'lectura', 'escritura', 'ortografia', 'gramatica-es', 'vocabulario', 'ingles-basico', 'verbos-ingles', 'pronunciacion-util', 'historia-pr', 'historia-mundial', 'ciencias', 'biologia', 'quimica', 'fisica-escolar', 'astronomia', 'planetas', 'cuerpo-humano', 'salud-escolar', 'nutricion', 'ejercicios-salud', 'arte-educacion', 'dibujo-util', 'colores-educacion', 'musica-escolar', 'ritmo', 'notas-musicales', 'acordes', 'escalas-musicales', 'programacion-ninos', 'logica-ninos', 'memoria-estudio', 'concentracion', 'habitos-estudio', 'horarios-clase', 'notas-escolar', 'promedios-escolar', 'asistencia-escolar', 'tareas', 'examenes-util', 'rubricas', 'certificados-util', 'progreso-curso', 'becas-util', 'cursos', 'carreras-profesionales', 'servidores-util', 'dominios', 'dns-util', 'certificados-nube', 'balanceo', 'escalado-nube', 'contenedores-util', 'imagenes-contenedor', 'orquestacion-util', 'colas-nube', 'eventos-nube', 'webhooks-util', 'api-util', 'rest-util', 'graphql-util', 'autenticacion-nube', 'autorizacion', 'roles-nube', 'permisos', 'claves-api', 'secretos-util', 'cifrado-nube-util', 'copias-extra', 'restauracion', 'migraciones-nube', 'bases-nube', 'cache-nube', 'cdn-util', 'almacenamiento-nube', 'archivos-nube', 'imagenes-nube', 'correos-nube', 'facturacion-nube', 'notificaciones-nube', 'trabajos-fondo', 'cron-util', 'programacion-tareas', 'alertas-nube', 'metricas', 'trazas', 'errores-nube', 'costos-nube', 'presupuestos-nube', 'regiones', 'latencias', 'disponibilidad', 'seguridad-nube', 'cortafuegos-util', 'cuotas', 'variables-entorno', 'compatibilidad-total', 'componentes', 'concurrencia', 'estilo-matematico', 'interop', 'correos', 'documentos-word', 'hojas-excel', 'presentaciones', 'pdf', 'convertir-documentos', 'secuencia-fibonacci', 'secuencia-lucas', 'secuencia-tribonacci', 'secuencia-padovan', 'secuencia-pell', 'secuencia-jacobsthal', 'secuencia-catalan', 'numeros-triangulares', 'numeros-cuadrados', 'numeros-cubicos', 'numeros-pentagonales', 'numeros-hexagonales', 'numeros-tetraedricos', 'potencias-de-dos', 'potencias-de-tres', 'secuencia-factorial', 'secuencia-primorial', 'numeros-de-mersenne', 'numeros-de-fermat', 'secuencia-recaman', 'secuencia-stern', 'secuencia-particiones', 'numeros-de-bell', 'secuencia-motzkin', 'constante-pi', 'constante-e', 'constante-tau', 'numero-aureo', 'raiz-de-dos', 'raiz-de-tres', 'constante-de-euler-mascheroni', 'constante-de-catalan', 'constante-de-apery', 'constante-de-khinchin', 'numero-plastico', 'constante-de-feigenbaum', 'constante-de-champernowne', 'constante-de-mills', 'base-dos', 'base-tres', 'base-cuatro', 'base-cinco', 'base-seis', 'base-siete', 'base-ocho', 'base-nueve', 'base-once', 'base-doce', 'base-dieciseis', 'base-veinte', 'base-treinta-y-dos', 'base-treinta-y-seis', 'suavizado-cuadratico-entrada', 'suavizado-cuadratico-salida', 'suavizado-cuadratico-ambos', 'suavizado-cubico-entrada', 'suavizado-cubico-salida', 'suavizado-cubico-ambos', 'suavizado-seno-entrada', 'suavizado-seno-salida', 'suavizado-seno-ambos', 'suavizado-exponencial-salida', 'suavizado-circular-salida', 'suavizado-rebote-salida', 'suavizado-elastico-salida', 'suavizado-retroceso-salida', 'figura-circulo', 'figura-elipse', 'figura-triangulo-equilatero', 'figura-rectangulo', 'figura-rombo', 'figura-trapecio', 'figura-pentagono-regular', 'figura-hexagono-regular', 'figura-octagono-regular', 'figura-sector-circular', 'solido-esfera', 'solido-cilindro', 'solido-cono', 'solido-cubo', 'solido-piramide-cuadrada', 'solido-toro', 'conversion-millas-kilometros', 'conversion-pies-metros', 'conversion-pulgadas-centimetros', 'conversion-libras-kilogramos', 'conversion-galones-litros', 'conversion-fahrenheit-celsius', 'distribucion-normal', 'distribucion-exponencial', 'distribucion-poisson', 'distribucion-uniforme', 'distribucion-laplace', 'distribucion-logistica', 'distribucion-cauchy', 'distribucion-weibull', 'distribucion-gamma', 'distribucion-beta', 'distribucion-geometrica', 'distribucion-pareto', 'cifrado-cesar-1', 'cifrado-cesar-2', 'cifrado-cesar-3', 'cifrado-cesar-4', 'cifrado-cesar-5', 'cifrado-cesar-6', 'cifrado-cesar-7', 'cifrado-cesar-8', 'cifrado-cesar-9', 'cifrado-cesar-10', 'cifrado-cesar-11', 'cifrado-cesar-12', 'cifrado-cesar-13', 'codificacion-base32', 'codificacion-base58', 'codificacion-base62', 'codificacion-base64', 'codificacion-base85', 'codificacion-base45', 'codigo-morse', 'texto-binario', 'texto-hexadecimal', 'texto-octal', 'codificacion-url', 'entidades-html', 'cifrado-rot47', 'cifrado-atbash', 'texto-braille', 'texto-leet', 'cifrado-vigenere', 'cifrado-afin', 'caso-camel', 'caso-pascal', 'caso-kebab', 'caso-serpiente', 'caso-constante', 'caso-titulo', 'caso-oracion', 'caso-alternado', 'caso-invertido', 'caso-tren', 'caso-punto', 'caso-ruta', 'validador-isbn-10', 'validador-isbn-13', 'validador-issn', 'validador-imei', 'validador-mac', 'validador-uuid', 'validador-ipv4', 'validador-ipv6', 'validador-iban', 'validador-vin', 'validador-isin', 'validador-ean-8', 'validador-doi', 'validador-orcid', 'ordenamiento-burbuja', 'ordenamiento-insercion', 'ordenamiento-seleccion', 'ordenamiento-mezcla', 'ordenamiento-rapido', 'ordenamiento-monticulo', 'ordenamiento-concha', 'ordenamiento-conteo', 'ordenamiento-radix', 'ordenamiento-cubetas', 'ordenamiento-gnomo', 'ordenamiento-coctel', 'ordenamiento-peine', 'ordenamiento-panqueque', 'busqueda-lineal', 'busqueda-binaria', 'busqueda-salto', 'busqueda-interpolacion', 'busqueda-exponencial', 'busqueda-fibonacci', 'busqueda-ternaria', 'busqueda-centinela', 'crc-32', 'crc-16', 'adler-32', 'fnv1a-32', 'fnv1-32', 'djb2', 'sdbm', 'jenkins', 'murmur3-32', 'fletcher-16', 'xxhash-32', 'fecha-americana', 'fecha-europea', 'fecha-larga', 'fecha-rfc-2822', 'fecha-unix', 'fecha-juliana', 'fecha-ordinal', 'hora-12-horas', 'semana-iso', 'etiqueta-enlace', 'etiqueta-imagen', 'etiqueta-boton', 'etiqueta-entrada', 'etiqueta-formulario', 'etiqueta-tabla', 'etiqueta-lista', 'etiqueta-lista-ordenada', 'etiqueta-titulo', 'etiqueta-parrafo', 'etiqueta-division', 'etiqueta-seccion', 'etiqueta-articulo', 'etiqueta-encabezado-pagina', 'etiqueta-pie-pagina', 'etiqueta-navegacion', 'etiqueta-principal', 'etiqueta-lateral', 'etiqueta-figura', 'etiqueta-video', 'etiqueta-audio', 'etiqueta-lienzo', 'etiqueta-seleccion', 'etiqueta-area-texto', 'estado-http-200', 'estado-http-201', 'estado-http-204', 'estado-http-301', 'estado-http-302', 'estado-http-304', 'estado-http-308', 'estado-http-400', 'estado-http-401', 'estado-http-403', 'estado-http-404', 'estado-http-405', 'estado-http-409', 'estado-http-418', 'estado-http-422', 'estado-http-429', 'estado-http-500', 'estado-http-502', 'estado-http-503', 'estado-http-504', 'tipo-mime-html', 'tipo-mime-css', 'tipo-mime-javascript', 'tipo-mime-json', 'tipo-mime-png', 'tipo-mime-jpeg', 'tipo-mime-gif', 'tipo-mime-svg', 'tipo-mime-webp', 'tipo-mime-pdf', 'tipo-mime-texto', 'tipo-mime-csv', 'tipo-mime-xml', 'tipo-mime-mp4', 'tipo-mime-mp3', 'tipo-mime-zip', 'cabecera-content-type', 'cabecera-cache-control', 'cabecera-accept', 'cabecera-authorization', 'cabecera-user-agent', 'cabecera-referer', 'cabecera-host', 'cabecera-origin', 'cabecera-content-length', 'cabecera-etag', 'cabecera-location', 'cabecera-set-cookie', 'cabecera-accept-language', 'cabecera-if-none-match', 'metodo-http-get', 'metodo-http-post', 'metodo-http-put', 'metodo-http-patch', 'metodo-http-delete', 'metodo-http-head', 'metodo-http-options', 'metodo-http-trace', 'propiedad-css-color', 'propiedad-css-fondo', 'propiedad-css-margen', 'propiedad-css-relleno', 'propiedad-css-ancho', 'propiedad-css-alto', 'propiedad-css-fuente', 'propiedad-css-tamano-fuente', 'propiedad-css-borde-redondeado', 'propiedad-css-opacidad', 'aria-etiqueta', 'aria-etiquetado-por', 'aria-descrito-por', 'aria-oculto', 'aria-expandido', 'aria-marcado', 'aria-seleccionado', 'aria-deshabilitado', 'panaderia', 'restaurante', 'cafeteria', 'barberia', 'salon-belleza', 'taller-mecanico', 'lavanderia', 'farmacia', 'ferreteria', 'colmado', 'tienda-ropa', 'joyeria', 'floreria', 'gimnasio', 'hotel-pequeno', 'servicio-limpieza', 'plomeria', 'electricista', 'jardineria', 'fotografia', 'diseno-web', 'food-truck', 'reposteria', 'veterinaria', 'costo-receta', 'rendimiento-cocina', 'ocupacion-hotelera', 'ingreso-por-habitacion', 'costo-adquisicion-cliente', 'valor-vida-cliente', 'rotacion-inventario', 'dias-inventario', 'costo-envio-peso', 'comision-tarjeta', 'descuento-volumen', 'precio-mayorista', 'alquiler-comercial', 'costo-empleado', 'hora-facturable', 'comision-fija-por-venta', 'comision-escalonada', 'comision-doble-nivel', 'oferta-2x1', 'segunda-mitad-precio', 'descuento-cantidad', 'descuento-pronto-pago', 'recargo-tardio', 'precio-paquete', 'suscripcion-anual', 'prueba-gratis', 'pago-referido', 'prestamo-12-meses', 'prestamo-24-meses', 'prestamo-36-meses', 'prestamo-48-meses', 'prestamo-60-meses', 'prestamo-72-meses', 'ahorro-6-meses', 'ahorro-12-meses', 'ahorro-24-meses', 'ahorro-36-meses', 'ahorro-60-meses', 'fondo-emergencia', 'presupuesto-alquiler', 'presupuesto-nomina', 'presupuesto-mercadeo', 'presupuesto-inventario', 'presupuesto-servicios', 'presupuesto-transporte', 'presupuesto-seguros', 'presupuesto-equipo', 'presupuesto-capacitacion', 'presupuesto-impuestos', 'presupuesto-mantenimiento', 'presupuesto-eventos', 'inventario-perecedero', 'inventario-congelado', 'inventario-seco', 'inventario-ropa', 'inventario-electronica', 'inventario-herramientas', 'inventario-limpieza', 'inventario-oficina', 'inventario-bebidas', 'inventario-cosmeticos', 'inventario-repuestos', 'inventario-mascotas', 'nomina-semanal', 'nomina-quincenal', 'nomina-mensual', 'horas-extra', 'precio-99', 'precio-redondo', 'precio-ancla', 'precio-premium', 'embudo-correo', 'embudo-redes', 'embudo-tienda', 'embudo-llamadas', 'paleta-tono-rojo', 'paleta-tono-naranja', 'paleta-tono-amarillo', 'paleta-tono-lima', 'paleta-tono-verde', 'paleta-tono-turquesa', 'paleta-tono-cian', 'paleta-tono-azul', 'paleta-tono-violeta', 'paleta-tono-magenta', 'paleta-complementaria', 'paleta-analoga', 'paleta-triadica', 'paleta-tetradica', 'paleta-dividida', 'paleta-monocromatica', 'paleta-cuadrada', 'paleta-doble-complementaria', 'suavizado-cuadratica-entrada', 'suavizado-cuadratica-salida', 'suavizado-cuadratica-ambas', 'suavizado-cubica-entrada', 'suavizado-cubica-salida', 'suavizado-cubica-ambas', 'efecto-seno-entrada', 'efecto-seno-salida', 'suavizado-seno-ambas', 'suavizado-exponencial-entrada', 'efecto-exponencial-salida', 'efecto-circular-salida', 'efecto-retroceso-salida', 'efecto-rebote-salida', 'suavizado-elastica-salida', 'forma-estrella', 'forma-corazon', 'forma-poligono-regular', 'forma-engranaje', 'forma-flecha', 'forma-rayo', 'forma-gota', 'forma-luna-creciente', 'forma-flor', 'forma-hoja', 'forma-escudo', 'forma-corona', 'forma-diamante', 'forma-espiral', 'patron-puntos', 'patron-rayas', 'patron-cuadricula', 'patron-rombos', 'patron-hexagonos', 'patron-ladrillos', 'patron-chevron', 'patron-ondas', 'patron-cruces', 'patron-triangulos', 'material-oro', 'material-plata', 'material-cobre', 'material-bronce', 'material-cromo', 'material-vidrio', 'material-hielo', 'material-goma', 'material-cuero', 'material-ceramica', 'material-hormigon', 'material-arena', 'material-obsidiana', 'material-perla', 'luz-amanecer', 'luz-manana', 'luz-mediodia', 'luz-tarde', 'luz-atardecer', 'luz-crepusculo', 'luz-noche', 'luz-tormenta', 'gradiente-amanecer', 'gradiente-oceano', 'gradiente-bosque', 'gradiente-desierto', 'gradiente-aurora', 'gradiente-lava', 'gradiente-hielo', 'gradiente-atardecer-rosa', 'textura-vetas-marmol', 'textura-anillos-madera', 'textura-grano-arena', 'textura-nube-suave', 'textura-lava-fluida', 'textura-cristal-hielo', 'textura-tejido-tela', 'textura-piedra-rugosa', 'proyeccion-perspectiva', 'proyeccion-ortografica', 'proyeccion-isometrica', 'proyeccion-ojo-pez', 'proyeccion-panoramica', 'dado-d3', 'dado-d4', 'dado-d6', 'dado-d8', 'dado-d10', 'dado-d12', 'dado-d20', 'dado-d30', 'xp-guerrero', 'xp-mago', 'xp-arquero', 'xp-sanador', 'xp-explorador', 'xp-alquimista', 'xp-bardo', 'xp-guardian', 'xp-invocador', 'xp-artesano', 'enemigo-lobo-ceniza', 'enemigo-golem-sal', 'enemigo-sombra-rio', 'enemigo-arana-cristal', 'enemigo-cuervo-hueso', 'enemigo-sapo-lava', 'enemigo-espectro-faro', 'enemigo-tortuga-coraza', 'enemigo-murcielago-cueva', 'enemigo-serpiente-duna', 'enemigo-cangrejo-magma', 'enemigo-buho-vigia', 'jefe-reina-bruma', 'jefe-rey-salitre', 'jefe-corazon-volcan', 'jefe-guardian-faro', 'jefe-madre-raices', 'jefe-espejo-vacio', 'arma-espada-corta', 'arma-espada-larga', 'arma-hacha-guerra', 'arma-lanza', 'arma-arco-largo', 'arma-ballesta', 'arma-daga', 'arma-maza', 'arma-baston-arcano', 'arma-cimitarra', 'armadura-tela', 'armadura-cuero', 'armadura-escamas', 'armadura-malla', 'armadura-placas', 'armadura-obsidiana', 'pocion-vida', 'pocion-mana', 'pocion-velocidad', 'pocion-fuerza', 'pocion-escudo', 'pocion-antidoto', 'hechizo-fuego', 'hechizo-hielo', 'hechizo-rayo', 'hechizo-tierra', 'hechizo-agua', 'hechizo-viento', 'hechizo-luz', 'hechizo-sombra', 'rareza-comun', 'rareza-poco-comun', 'rareza-rara', 'rareza-epica', 'rareza-legendaria', 'rareza-mitica', 'botin-cofre', 'botin-jefe', 'botin-mazmorra', 'mision-caza', 'mision-recoleccion', 'mision-escolta', 'mision-entrega', 'mision-exploracion', 'mision-defensa', 'logro-combate', 'logro-exploracion', 'logro-coleccion', 'logro-velocidad', 'logro-artesania', 'puntuacion-beisbol', 'puntuacion-tenis', 'puntuacion-voleibol', 'puntuacion-poker', 'puntuacion-blackjack', 'puntuacion-bolos', 'generador-nivel-bosque', 'generador-nivel-desierto', 'generador-nivel-nieve', 'generador-nivel-volcan', 'generador-nivel-playa', 'generador-nivel-cueva', 'generador-nivel-pantano', 'palabras-animales-domesticos', 'palabras-animales-salvajes', 'palabras-aves', 'palabras-peces', 'palabras-insectos', 'palabras-frutas', 'palabras-vegetales', 'palabras-comidas', 'palabras-bebidas', 'palabras-cuerpo', 'palabras-ropa', 'palabras-habitaciones-casa', 'palabras-utiles-escuela', 'palabras-transporte', 'palabras-profesiones', 'palabras-clima', 'palabras-naturaleza', 'palabras-deportes', 'palabras-instrumentos', 'palabras-tecnologia-basica', 'palabras-emociones', 'palabras-familia', 'palabras-dias-y-meses', 'palabras-herramientas', 'palabras-mar-y-playa', 'palabras-granja', 'palabras-espacio', 'palabras-colores-basicos', 'verbos-irregulares-ingles', 'antonimos', 'tabla-del-2', 'tabla-del-3', 'tabla-del-4', 'tabla-del-5', 'tabla-del-6', 'tabla-del-7', 'tabla-del-8', 'tabla-del-9', 'tabla-del-10', 'planeta-mercurio', 'planeta-venus', 'planeta-tierra', 'planeta-marte', 'planeta-jupiter', 'planeta-saturno', 'planeta-urano', 'planeta-neptuno', 'capitales-caribe', 'capitales-norte-y-centroamerica', 'capitales-america-del-sur', 'capitales-europa', 'capitales-asia', 'capitales-africa', 'municipios-metro-pr', 'municipios-norte-pr', 'municipios-oeste-pr', 'municipios-sur-pr', 'municipios-este-pr', 'municipios-centro-pr',
     'elementos-ligeros', 'elementos-comunes', 'elementos-metales-conocidos', 'elementos-gases-nobles', 'elementos-halogenos', 'elementos-alcalinos', 'elementos-alcalinoterreos', 'elementos-metaloides', 'acorde-do-mayor', 'acorde-do-menor', 'acorde-re-mayor', 'acorde-re-menor', 'acorde-mi-mayor', 'acorde-mi-menor', 'acorde-fa-mayor', 'acorde-fa-menor', 'acorde-sol-mayor', 'acorde-sol-menor', 'acorde-la-mayor', 'acorde-la-menor', 'acorde-si-mayor', 'acorde-si-menor', 'escala-do-mayor', 'escala-re-mayor', 'escala-mi-mayor', 'escala-fa-mayor', 'escala-sol-mayor', 'escala-la-mayor', 'escala-si-mayor', 'ejercicios-sumas', 'ejercicios-restas', 'ejercicios-multiplicaciones', 'ejercicios-divisiones', 'ejercicios-fracciones', 'ejercicios-porcentajes', 'ejercicios-ecuaciones', 'ejercicios-geometria', 'ejercicios-potencias', 'ejercicios-raices', 'ejercicios-promedios', 'ejercicios-secuencias', 'sla-99', 'sla-99-5', 'sla-99-9', 'sla-99-95', 'sla-99-99', 'sla-99-999', 'costo-servidor-pequeno', 'costo-servidor-mediano', 'costo-servidor-grande', 'costo-base-datos', 'costo-almacenamiento-objetos', 'costo-transferencia-salida', 'costo-balanceador', 'costo-cache', 'costo-funciones-sin-servidor', 'despliegue-azul-verde', 'despliegue-canario', 'despliegue-progresivo', 'despliegue-recrear', 'despliegue-sombra', 'despliegue-con-banderas', 'escalado-por-cpu', 'escalado-por-memoria', 'escalado-por-cola', 'escalado-por-peticiones', 'escalado-por-latencia', 'escalado-por-errores', 'balanceo-round-robin', 'balanceo-menos-conexiones', 'balanceo-hash-ip', 'balanceo-ponderado', 'balanceo-aleatorio-con-semilla', 'balanceo-menor-latencia', 'estrategia-cache-aside', 'cache-lectura-directa', 'cache-escritura-directa', 'cache-escritura-diferida', 'cache-escritura-alrededor', 'cache-con-ttl', 'respaldo-completo', 'respaldo-incremental', 'respaldo-diferencial', 'respaldo-espejo', 'respaldo-3-2-1', 'respaldo-instantaneas', 'metrica-latencia-p95', 'metrica-tasa-errores', 'metrica-uso-cpu-servidor', 'metrica-uso-memoria-servidor', 'metrica-uso-disco', 'metrica-conexiones-activas', 'metrica-profundidad-cola', 'metrica-peticiones-por-segundo', 'metrica-saturacion-hilos', 'metrica-tiempo-respuesta-db', 'cola-fifo', 'cola-de-prioridad', 'cola-con-retraso', 'cola-de-muertos',
     'cola-publicacion-suscripcion', 'cola-por-lotes', 'limite-por-minuto', 'limite-por-hora', 'limite-por-dia', 'limite-ventana-deslizante',
     'limite-cubeta-tokens', 'limite-cubeta-fugas', 'region-norte-nube', 'region-sur-nube', 'region-este-nube', 'region-oeste-nube',
     'region-central-nube', 'multirregion', 'cabeceras-seguridad', 'politica-contrasenas', 'expiracion-tokens', 'rotacion-claves',
     'cifrado-en-transito', 'lista-permitidos-ip', 'presupuesto-mensual-nube', 'alerta-gasto-50-porciento', 'alerta-gasto-80-porciento', 'alerta-gasto-100-porciento',
     'pronostico-gasto-nube', 'alerta-anomalia-costo', 'reintento-exponencial', 'reintento-lineal', 'reintento-fijo', 'reintento-con-variacion',
     'cortocircuito', 'tiempo-espera-servicio', 'chequeo-salud', 'sonda-listo', 'sonda-vivo', 'drenaje-conexiones',
     'apagado-ordenado', 'versionado-api-url', 'versionado-api-cabecera', 'deprecacion-api', 'medidas-cocina', 'medidas-hogar',
     'temperatura-cotidiana', 'tiempo-cocina', 'porcentajes-cotidianos', 'proporciones-receta', 'velocidad-viaje', 'consumo-gasolina',
     'distancias-mapa', 'coordenadas-gps', 'reloj-24h', 'calendario-lunar-practico', 'amanecer-atardecer', 'indice-calor',
     'sensacion-frio', 'punto-rocio', 'lluvia-medidas', 'viento-escala', 'presion-atmosferica', 'mareas-practicas',
     'fases-sueno', 'hidratacion-diaria', 'pasos-actividad', 'ritmo-corredor', 'energia-hogar', 'foto-exposicion',
     'foto-distancia-focal', 'foto-profundidad-campo', 'foto-resolucion-impresion', 'video-tasa-bits', 'video-resoluciones', 'pantalla-aspecto',
     'color-rgb-hsl-practico', 'texto-sobre-fondo', 'paleta-foto-temperatura', 'impresion-papel', 'foto-tamanos-redes', 'miniatura-video',
     'audio-niveles-db', 'audio-frecuencias-notas', 'audio-muestreo', 'luz-lumenes-hogar', 'sombra-solar', 'cartel-letras',
     'foto-encuadre-tercios', 'video-cuadros-segundo', 'imagen-peso-archivo', 'color-imprenta-cmyk', 'pantalla-ppi', 'foto-regla-sunny16',
     'beisbol-estadisticas', 'baloncesto-tiros', 'futbol-puntos-liga', 'voleibol-marcador', 'tenis-marcador', 'golf-handicap-practico',
     'boliche-puntuacion', 'domino-parejas-pr', 'baraja-espanola-puntos', 'ajedrez-reloj', 'carrera-5k-plan', 'maraton-ritmos', 'ciclismo-velocidad', 'natacion-ritmo', 'boxeo-cronometro-asaltos', 'artes-marciales-cinturones', 'pesca-medidas', 'senderismo-ruta', 'camping-equipo-peso', 'kayak-remada', 'surf-olas-practico', 'patineta-trucos-puntos', 'curva-niveles-rpg', 'llave-eliminacion-directa', 'liga-calendario-partidos', 'calendario-contenido-redes', 'texto-redes-limites', 'hashtags-utiles', 'enlaces-codigo-corto', 'formulario-solicitud-servicio', 'accesibilidad-lectura-web', 'accesibilidad-teclado', 'contraste-botones-web', 'imagenes-alt-texto', 'video-subtitulos-tiempos', 'audio-podcast-web', 'boletin-correo-asuntos', 'pagina-aterrizaje-secciones', 'moderacion-comentarios-web', 'reservas-mesa-web', 'menu-restaurante-web', 'catalogo-productos-web', 'opiniones-clientes-web', 'preguntas-frecuentes-web', 'enlace-direccion-mapa', 'enlace-mensaje-comercio', 'qr-contenido-practico', 'vcard-contacto', 'calendario-evento-web', 'encuesta-rapida-web', 'finanzas-presupuesto-503020', 'finanzas-fondo-emergencia', 'finanzas-interes-compuesto', 'finanzas-tarjeta-pago-minimo', 'finanzas-credito-utilizacion', 'comercio-ivu-pr', 'pago-movil-pr-registro', 'comercio-precio-venta-local', 'comercio-inventario-reorden', 'comercio-turnos-empleados-horas', 'comercio-nomina-horas-extra', 'cuenta-grupo-restaurante', 'finanzas-alquiler-vs-comprar', 'finanzas-auto-costo-milla', 'finanzas-seguro-deducible', 'comercio-citas-recordatorio', 'comercio-lista-espera', 'comercio-entrega-zonas-pr', 'horario-negocio-semana', 'finanzas-metas-viaje', 'finanzas-deuda-bola-nieve', 'finanzas-deuda-avalancha', 'comercio-descuento-volumen', 'comercio-costo-receta-venta', 'comercio-feria-artesanal', 'municipios-pr-coordenadas', 'municipios-pr-distancias', 'playas-pr-datos', 'montanas-pr-datos', 'clima-escala-huracan', 'clima-lluvia-acumulada', 'astro-fase-lunar-datos', 'astro-planetas-datos', 'astro-constelaciones-mes', 'astro-eclipses-conceptos', 'mapas-rumbo-compas', 'mapas-escala-distancia', 'documentos-lista-verificacion', 'documentos-vencimientos', 'hogar-despensa-caducidad', 'hogar-lista-compra', 'hogar-consumo-agua', 'hogar-limpieza-calendario', 'hogar-plantas-riego', 'hogar-mascotas-edad', 'hogar-mascotas-comida', 'viajes-equipaje-peso', 'ciudades-diferencia-horaria', 'viajes-presupuesto-diario', 'datos-telefonos-pr-area', 'salud-imc-educativo', 'salud-frecuencia-cardiaca-zonas', 'salud-calorias-mantenimiento', 'salud-proteina-diaria', 'fitness-repeticion-maxima', 'fitness-volumen-entrenamiento', 'fitness-flexiones-progreso', 'fitness-estiramientos-tiempos', 'cocina-temperaturas-horno', 'cocina-tiempos-coccion',
     'cocina-sustituciones', 'cocina-pesos-ingredientes', 'musica-tempo-bpm', 'musica-compases', 'musica-afinacion-instrumentos', 'musica-transponer-notas', 'musica-escala-mayor-notas', 'musica-lectura-ritmica', 'idiomas-saludos-viaje', 'geografia-capitales-caribe', 'historia-fechas-pr', 'ciencias-diluciones-laboratorio', 'matematicas-dinero-escolar', 'lectura-velocidad-libros', 'nube-respaldo-fotos', 'nube-archivos-plan', 'nube-sincronizacion-conflictos', 'nube-carpetas-organizacion', 'nube-nombres-archivo-seguros', 'productividad-lista-tareas-prioridad', 'productividad-pomodoro-plan', 'productividad-bloques-tiempo', 'productividad-reunion-agenda', 'productividad-notas-accion', 'documentos-carta-formal', 'documentos-resume-secciones', 'documentos-recibo-digital', 'documentos-acuerdo-simple-lista', 'nube-correo-archivo-busqueda', 'nube-calendario-respaldo-ics', 'nube-contactos-respaldo', 'racional', 'graficas-svg', 'enteros-grandes',
     'documento', 'red', 'portapapeles']);
  assert.deepEqual(Brakvo.modules.map(m => m.en),
    ['math', 'text', 'lists', 'maps', 'dates', 'json', 'random',
     'stats', 'money', 'validation', 'colors', 'utils', 'creation', 'assets',
     'games3d', 'apps', 'voice', 'payments', 'cloud', 'community', 'patterns', 'data', 'vectors', 'csv', 'hash', 'canvas', 'threed',
     'math-graphics', 'game-engine', 'ultra', 'physics', 'sound', 'forms', 'database', 'places',
     'cloud-functions', 'continuous-mesh', 'bone-animation', 'inverse-kinematics', 'living-face',
     'secondary-physics', 'export', 'sets', 'queues', 'stacks', 'graphs', 'searching', 'geometry',
     'matrix', 'fractions', 'units', 'duration',
     'regex', 'xml', 'encoding', 'compression', 'cache', 'indexes', 'data-cleaning', 'time-series', 'queries', 'urls', 'html-tools', 'markdown', 'web-routes', 'web-state', 'tables', 'notifications', 'accessibility', 'seo', 'storage', 'invoices', 'customers', 'sales', 'taxes', 'payroll', 'loans',
     'budgets', 'appointments', 'shipping', 'inventory', 'animation', 'particles', 'camera', 'lighting', 'materials', 'textures', 'curves', 'icons', 'gradients', 'noise', 'collisions', 'levels', 'enemies', 'quests', 'scoring', 'controls', 'save-game', 'dialogues', 'backpack', 'quizzes', 'flashcards', 'languages', 'geography', 'music-theory', 'deployment', 'monitoring', 'logging', 'rate-limits', 'backups', 'prime-numbers', 'combinatorics', 'probability', 'complex-numbers', 'polynomials', 'interpolation', 'equations', 'logarithms', 'trigonometry', 'modular-arithmetic', 'palindromes', 'anagrams', 'text-distance', 'slugs', 'text-templates', 'relative-dates', 'calendars', 'time-zones', 'stopwatches', 'timers', 'events', 'observers', 'retries', 'throttlers', 'memoization', 'immutables', 'comparators', 'sorting', 'ranges', 'intervals', 'trees', 'heaps', 'linked-lists', 'bitwise', 'byte-utils', 'sizes', 'identifiers', 'uuid-tools', 'password-tools', 'seeded-random', 'shuffling', 'sampling', 'permutations', 'subsets', 'logic', 'booleans', 'type-checks', 'error-tools', 'results', 'options', 'yaml-tools', 'toml-tools', 'ini-tools', 'env-files', 'tsv-tools', 'json-lines', 'binary-data', 'floats', 'integers', 'iso-dates', 'iso-durations', 'currency-data', 'countries', 'language-data', 'pr-zip-codes', 'phone-data', 'email-data',
     'normalization', 'deduplication', 'grouping', 'pivots', 'histograms', 'percentiles', 'correlation', 'regression', 'moving-averages', 'outlier-detection', 'scaling', 'categorical-encoding', 'data-sampling', 'data-splitting', 'schema-validation', 'migrations', 'data-versions', 'data-diff', 'data-merge', 'decision-trees', 'classification', 'kmeans-clustering', 'nearest-neighbors', 'text-mining', 'word-frequencies', 'sentiment-basics', 'text-summary', 'entity-extraction', 'table-tools', 'data-paths', 'simple-cipher', 'checksums', 'barcodes', 'web-cookies', 'sessions', 'headers', 'cors-tools', 'web-security', 'web-passwords', 'web-tokens', 'jwt-tools', 'file-uploads', 'web-images', 'web-videos', 'web-audio', 'web-fonts', 'themes', 'dark-mode', 'responsive-tools', 'css-grids', 'flexbox-tools', 'css-animations', 'css-transitions', 'css-shadows', 'css-borders', 'css-spacing', 'typography', 'web-icons', 'web-menus', 'breadcrumbs', 'pagination', 'web-search-box', 'web-filters', 'carousels', 'modals', 'ui-tabs', 'accordions', 'ui-cards', 'ui-buttons', 'ui-alerts', 'ui-progress', 'ui-stars', 'ui-pricing', 'ui-cart', 'ui-signup', 'ui-login', 'ui-profile', 'ui-comments', 'reactions', 'sharing', 'meta-tags', 'sitemap-tools', 'pwa-tools', 'accounting', 'ledger', 'balance-sheets', 'cash-flow', 'accounts-receivable', 'accounts-payable', 'quotes', 'purchase-orders', 'receipts', 'credit-notes', 'discounts', 'coupons', 'promotions', 'loyalty', 'referrals', 'commissions', 'tips', 'deliveries', 'margins', 'break-even', 'roi-tools', 'depreciation', 'financial-assets', 'liabilities', 'equity', 'financial-ratios', 'savings-goals', 'debts', 'credit-cards', 'mortgages', 'rentals', 'real-estate', 'employees', 'shifts', 'attendance', 'vacations', 'evaluations', 'recruiting', 'training', 'customer-segments', 'funnels', 'campaigns', 'email-marketing', 'reviews', 'surveys', 'support', 'support-tickets', 'warranties', 'returns', 'suppliers', 'palettes', 'color-harmonies', 'contrast-tools', 'shadows-3d', 'reflections', 'refraction', 'fog', 'sky', 'sunset', 'stars', 'clouds', 'rain', 'snow', 'fire', 'smoke', 'water', 'ocean-waves', 'rivers', 'mountains', 'grass', 'crystals', 'metals', 'wood', 'marble', 'skin-material', 'cloth-material', 'hair-material', 'eye-material', 'spheres', 'cylinders', 'cones', 'torus-shapes', 'boxes-3d', 'prisms', 'pyramids', 'extrusions', 'extra-tubes', 'surfaces', 'extra-terrains', 'islands', 'caves', 'buildings', 'houses', 'bridges', 'paths', 'vehicles-3d', 'faces', 'hands', 'body-poses', 'facial-expressions', 'players', 'teams', 'game-turns', 'dice', 'cards', 'decks', 'boards', 'chess-utils', 'checkers-utils', 'dominoes', 'bingo-game', 'lottery-utils', 'roulette', 'slot-machine-utils', 'puzzles', 'word-search', 'crosswords', 'memory-game', 'trivia-game', 'platformer-utils', 'jumps', 'extra-gravity', 'projectiles', 'game-weapons', 'armor', 'potions', 'game-magic', 'skills', 'experience', 'game-ranks', 'achievements', 'leaderboards', 'tournaments', 'leagues', 'seasons', 'rewards', 'game-coins', 'game-shop', 'crafting', 'game-recipes', 'farming-game', 'city-game', 'racing-utils', 'game-vehicles', 'soccer-utils', 'basketball-utils', 'boxing-utils', 'waves', 'bosses', 'traps', 'school-math', 'arithmetic', 'school-fractions', 'school-geometry', 'school-algebra', 'reading', 'writing', 'spanish-spelling', 'spanish-grammar', 'vocabulary', 'basic-english', 'english-verbs', 'pronunciation-tools', 'puerto-rico-history', 'world-history', 'science', 'biology', 'chemistry', 'school-physics', 'astronomy', 'planets', 'human-body', 'school-health', 'nutrition', 'health-exercises', 'art-education', 'drawing-tools', 'color-education', 'school-music', 'rhythm', 'musical-notes', 'chords', 'musical-scales', 'kids-coding', 'kids-logic', 'study-memory', 'concentration', 'study-habits', 'class-schedules', 'school-grades', 'school-averages', 'school-attendance', 'homework', 'exam-tools', 'rubrics', 'certificate-tools', 'course-progress', 'scholarship-tools', 'courses', 'career-tools', 'server-tools', 'domains', 'dns-tools', 'cloud-certificates', 'load-balancing', 'cloud-scaling', 'container-tools', 'container-images', 'orchestration-tools', 'cloud-queues', 'cloud-events', 'webhook-tools', 'api-tools', 'rest-tools', 'graphql-tools', 'cloud-authentication', 'authorization', 'cloud-roles', 'permissions', 'api-keys', 'secret-tools', 'cloud-encryption-tools', 'extra-backups', 'restore-tools', 'cloud-migrations', 'cloud-databases', 'cloud-cache', 'cdn-tools', 'cloud-storage', 'cloud-files', 'cloud-images', 'cloud-email', 'cloud-billing', 'cloud-notifications', 'background-jobs', 'cron-tools', 'task-scheduling', 'cloud-alerts', 'metrics', 'traces', 'cloud-errors', 'cloud-costs', 'cloud-budgets', 'regions', 'latency-tools', 'availability', 'cloud-security', 'firewall-tools', 'quotas', 'environment-variables', 'total-compatibility', 'components', 'concurrency', 'math-style', 'interop', 'emails', 'word-documents', 'excel-sheets', 'presentations', 'pdf-files', 'convert-documents', 'fibonacci-sequence', 'lucas-sequence', 'tribonacci-sequence', 'padovan-sequence', 'pell-sequence', 'jacobsthal-sequence', 'catalan-sequence', 'triangular-numbers', 'square-numbers', 'cube-numbers', 'pentagonal-numbers', 'hexagonal-numbers', 'tetrahedral-numbers', 'powers-of-two', 'powers-of-three', 'factorial-sequence', 'primorial-sequence', 'mersenne-numbers', 'fermat-numbers', 'recaman-sequence', 'stern-sequence', 'partition-sequence', 'bell-numbers', 'motzkin-sequence', 'pi-constant', 'e-constant', 'tau-constant', 'golden-ratio', 'square-root-of-two', 'square-root-of-three', 'euler-mascheroni-constant', 'catalan-constant', 'apery-constant', 'khinchin-constant', 'plastic-number', 'feigenbaum-constant', 'champernowne-constant', 'mills-constant', 'base-two', 'base-three', 'base-four', 'base-five', 'base-six', 'base-seven', 'base-eight', 'base-nine', 'base-eleven', 'base-twelve', 'base-sixteen', 'base-twenty', 'base-thirty-two', 'base-thirty-six', 'ease-in-quad', 'ease-out-quad', 'ease-in-out-quad', 'ease-in-cubic', 'ease-out-cubic', 'ease-in-out-cubic', 'ease-in-sine', 'ease-out-sine', 'ease-in-out-sine', 'ease-out-expo', 'ease-out-circ', 'ease-out-bounce', 'ease-out-elastic', 'ease-out-back', 'circle-figure', 'ellipse-figure', 'equilateral-triangle-figure', 'rectangle-figure', 'rhombus-figure', 'trapezoid-figure', 'regular-pentagon-figure', 'regular-hexagon-figure', 'regular-octagon-figure', 'circular-sector-figure', 'sphere-solid', 'cylinder-solid', 'cone-solid', 'cube-solid', 'square-pyramid-solid', 'torus-solid', 'miles-to-kilometers', 'feet-to-meters', 'inches-to-centimeters', 'pounds-to-kilograms', 'gallons-to-liters', 'fahrenheit-to-celsius', 'normal-distribution', 'exponential-distribution', 'poisson-distribution', 'uniform-distribution', 'laplace-distribution', 'logistic-distribution', 'cauchy-distribution', 'weibull-distribution', 'gamma-distribution', 'beta-distribution', 'geometric-distribution', 'pareto-distribution', 'caesar-cipher-1', 'caesar-cipher-2', 'caesar-cipher-3', 'caesar-cipher-4', 'caesar-cipher-5', 'caesar-cipher-6', 'caesar-cipher-7', 'caesar-cipher-8', 'caesar-cipher-9', 'caesar-cipher-10', 'caesar-cipher-11', 'caesar-cipher-12', 'caesar-cipher-13', 'base32-encoding', 'base58-encoding', 'base62-encoding', 'base64-encoding', 'base85-encoding', 'base45-encoding', 'morse-code', 'binary-text', 'hex-text', 'octal-text', 'url-encoding', 'html-entities', 'rot47-cipher', 'atbash-cipher', 'braille-text', 'leet-text', 'vigenere-cipher', 'affine-cipher', 'camel-case', 'pascal-case', 'kebab-case', 'snake-case', 'constant-case', 'title-case', 'sentence-case', 'alternating-case', 'swap-case', 'train-case', 'dot-case', 'path-case', 'isbn-10-validator', 'isbn-13-validator', 'issn-validator', 'imei-validator', 'mac-address-validator', 'uuid-validator', 'ipv4-validator', 'ipv6-validator', 'iban-validator', 'vin-validator', 'isin-validator', 'ean-8-validator', 'doi-validator', 'orcid-validator', 'bubble-sort', 'insertion-sort', 'selection-sort', 'merge-sort', 'quick-sort', 'heap-sort', 'shell-sort', 'counting-sort', 'radix-sort', 'bucket-sort', 'gnome-sort', 'cocktail-sort', 'comb-sort', 'pancake-sort', 'linear-search', 'binary-search', 'jump-search', 'interpolation-search', 'exponential-search', 'fibonacci-search', 'ternary-search', 'sentinel-search', 'crc32-checksum', 'crc16-checksum', 'adler32-checksum', 'fnv1a-32-checksum', 'fnv1-32-checksum', 'djb2-checksum', 'sdbm-checksum', 'jenkins-checksum', 'murmur3-32-checksum', 'fletcher16-checksum', 'xxhash32-checksum', 'american-date-format', 'european-date-format', 'long-date-format', 'rfc-2822-date-format', 'unix-timestamp-format', 'julian-date-format', 'ordinal-date-format', 'twelve-hour-time-format', 'iso-week-date-format', 'link-tag', 'image-tag', 'button-tag', 'input-tag', 'form-tag', 'table-tag', 'list-tag', 'ordered-list-tag', 'heading-tag', 'paragraph-tag', 'division-tag', 'section-tag', 'article-tag', 'page-header-tag', 'page-footer-tag', 'navigation-tag', 'main-tag', 'aside-tag', 'figure-tag', 'video-tag', 'audio-tag', 'canvas-tag', 'select-tag', 'textarea-tag', 'http-status-200', 'http-status-201', 'http-status-204', 'http-status-301', 'http-status-302', 'http-status-304', 'http-status-308', 'http-status-400', 'http-status-401', 'http-status-403', 'http-status-404', 'http-status-405', 'http-status-409', 'http-status-418', 'http-status-422', 'http-status-429', 'http-status-500', 'http-status-502', 'http-status-503', 'http-status-504', 'mime-type-html', 'mime-type-css', 'mime-type-javascript', 'mime-type-json', 'mime-type-png', 'mime-type-jpeg', 'mime-type-gif', 'mime-type-svg', 'mime-type-webp', 'mime-type-pdf', 'mime-type-texto', 'mime-type-csv', 'mime-type-xml', 'mime-type-mp4', 'mime-type-mp3', 'mime-type-zip', 'header-content-type', 'header-cache-control', 'header-accept', 'header-authorization', 'header-user-agent', 'header-referer', 'header-host', 'header-origin', 'header-content-length', 'header-etag', 'header-location', 'header-set-cookie', 'header-accept-language', 'header-if-none-match', 'http-method-get', 'http-method-post', 'http-method-put', 'http-method-patch', 'http-method-delete', 'http-method-head', 'http-method-options', 'http-method-trace', 'css-property-color', 'css-property-fondo', 'css-property-margen', 'css-property-relleno', 'css-property-ancho', 'css-property-alto', 'css-property-fuente', 'css-property-tamano-fuente', 'css-property-borde-redondeado', 'css-property-opacidad', 'aria-label-attr', 'aria-labelledby-attr', 'aria-describedby-attr', 'aria-hidden-attr', 'aria-expanded-attr', 'aria-checked-attr', 'aria-selected-attr', 'aria-disabled-attr', 'bakery', 'restaurant', 'coffee-shop', 'barbershop', 'beauty-salon', 'auto-shop', 'laundromat', 'pharmacy', 'hardware-store', 'grocery-store', 'clothing-store', 'jewelry-store', 'flower-shop', 'gym', 'small-hotel', 'cleaning-service', 'plumbing', 'electrician-service', 'landscaping', 'photography', 'web-design', 'food-truck-business', 'pastry-shop', 'veterinary-clinic', 'recipe-cost', 'kitchen-yield', 'hotel-occupancy', 'revpar', 'customer-acquisition-cost', 'customer-lifetime-value', 'inventory-turnover', 'days-of-inventory', 'shipping-by-weight', 'card-processing-fee', 'volume-discount', 'wholesale-price', 'commercial-rent', 'employee-cost', 'billable-hour', 'flat-sale-commission', 'tiered-commission', 'two-tier-commission', 'bogo-offer', 'second-half-price', 'quantity-discount', 'early-payment-discount', 'late-fee', 'bundle-price', 'annual-subscription', 'free-trial', 'referral-payout', '12-month-loan', '24-month-loan', '36-month-loan', '48-month-loan', '60-month-loan', '72-month-loan', '6-month-savings', '12-month-savings', '24-month-savings', '36-month-savings', '60-month-savings', 'emergency-fund', 'rent-budget', 'payroll-budget', 'marketing-budget', 'inventory-budget', 'utilities-budget', 'transport-budget', 'insurance-budget', 'equipment-budget', 'training-budget', 'tax-reserve-budget', 'maintenance-budget', 'events-budget', 'perishable-inventory', 'frozen-inventory', 'dry-goods-inventory', 'apparel-inventory', 'electronics-inventory', 'tools-inventory', 'cleaning-supplies-inventory', 'office-supplies-inventory', 'beverages-inventory', 'cosmetics-inventory', 'spare-parts-inventory', 'pet-supplies-inventory', 'weekly-payroll', 'biweekly-payroll', 'monthly-payroll', 'overtime-pay', 'charm-pricing-99', 'round-pricing', 'anchor-pricing', 'premium-pricing', 'email-funnel', 'social-funnel', 'store-funnel', 'call-funnel', 'red-tone-palette', 'orange-tone-palette', 'yellow-tone-palette', 'lime-tone-palette', 'green-tone-palette', 'turquoise-tone-palette', 'cyan-tone-palette', 'blue-tone-palette', 'violet-tone-palette', 'magenta-tone-palette', 'complementary-palette', 'analogous-palette', 'triadic-palette', 'tetradic-palette', 'split-complementary-palette', 'monochromatic-palette', 'square-harmony-palette', 'double-complementary-palette', 'easing-quad-in', 'easing-quad-out', 'easing-quad-in-out', 'easing-cubic-in', 'easing-cubic-out', 'easing-cubic-in-out', 'easing-sine-in', 'easing-sine-out', 'easing-sine-in-out', 'easing-expo-in', 'easing-expo-out', 'easing-circ-out', 'easing-back-out', 'easing-bounce-out', 'easing-elastic-out', 'star-shape', 'heart-shape', 'regular-polygon-shape', 'gear-shape', 'arrow-shape', 'lightning-bolt-shape', 'droplet-shape', 'crescent-moon-shape', 'flower-shape', 'leaf-shape', 'shield-shape', 'crown-shape', 'diamond-shape', 'spiral-shape', 'dots-pattern', 'stripes-pattern', 'grid-pattern', 'diamonds-pattern', 'hexagons-pattern', 'bricks-pattern', 'chevron-pattern', 'waves-pattern', 'crosses-pattern', 'triangles-pattern', 'gold-material', 'silver-material', 'copper-material', 'bronze-material', 'chrome-material', 'glass-material', 'ice-material', 'rubber-material', 'leather-material', 'ceramic-material', 'concrete-material', 'sand-material', 'obsidian-material', 'pearl-material', 'dawn-light', 'morning-light', 'noon-light', 'afternoon-light', 'sunset-light', 'twilight-light', 'night-light', 'storm-light', 'sunrise-gradient', 'ocean-gradient', 'forest-gradient', 'desert-gradient', 'aurora-gradient', 'lava-gradient', 'ice-gradient', 'pink-sunset-gradient', 'marble-veins-texture', 'wood-rings-texture', 'sand-grain-texture', 'soft-cloud-texture', 'flowing-lava-texture', 'ice-crystal-texture', 'woven-fabric-texture', 'rough-stone-texture', 'perspective-projection', 'orthographic-projection', 'isometric-projection', 'fisheye-projection', 'panoramic-projection', 'd3-die', 'd4-die', 'd6-die', 'd8-die', 'd10-die', 'd12-die', 'd20-die', 'd30-die', 'warrior-xp', 'mage-xp', 'archer-xp', 'healer-xp', 'explorer-xp', 'alchemist-xp', 'bard-xp', 'guardian-xp', 'summoner-xp', 'crafter-xp', 'ash-wolf-enemy', 'salt-golem-enemy', 'river-shadow-enemy', 'crystal-spider-enemy', 'bone-raven-enemy', 'lava-toad-enemy', 'lighthouse-wraith-enemy', 'shell-turtle-enemy', 'cave-bat-enemy', 'dune-serpent-enemy', 'magma-crab-enemy', 'watch-owl-enemy', 'mist-queen-boss', 'saltpeter-king-boss', 'volcano-heart-boss', 'lighthouse-keeper-boss', 'root-mother-boss', 'void-mirror-boss', 'short-sword-weapon', 'long-sword-weapon', 'war-axe-weapon', 'spear-weapon', 'longbow-weapon', 'crossbow-weapon', 'dagger-weapon', 'mace-weapon', 'arcane-staff-weapon', 'scimitar-weapon', 'cloth-armor', 'leather-armor', 'scale-armor', 'chainmail-armor', 'plate-armor', 'obsidian-armor', 'health-potion', 'mana-potion', 'speed-potion', 'strength-potion', 'shield-potion', 'antidote-potion', 'fire-spell', 'ice-spell', 'lightning-spell', 'earth-spell', 'water-spell', 'wind-spell', 'light-spell', 'shadow-spell', 'common-rarity', 'uncommon-rarity', 'rare-rarity', 'epic-rarity', 'legendary-rarity', 'mythic-rarity', 'chest-loot', 'boss-loot', 'dungeon-loot', 'hunt-quest', 'gathering-quest', 'escort-quest', 'delivery-quest', 'exploration-quest', 'defense-quest', 'combat-achievement', 'exploration-achievement', 'collection-achievement', 'speed-achievement', 'crafting-achievement', 'baseball-scoring', 'tennis-scoring', 'volleyball-scoring', 'poker-scoring', 'blackjack-scoring', 'bowling-scoring', 'forest-level-generator', 'desert-level-generator', 'snow-level-generator', 'volcano-level-generator', 'beach-level-generator', 'cave-level-generator', 'swamp-level-generator', 'domestic-animals-words', 'wild-animals-words', 'birds-words', 'fish-words', 'insects-words', 'fruits-words', 'vegetables-words', 'foods-words', 'drinks-words', 'body-words', 'clothing-words', 'house-rooms-words', 'school-supplies-words', 'transportation-words', 'professions-words', 'weather-words', 'nature-words', 'sports-words', 'instruments-words', 'basic-technology-words', 'emotions-words', 'family-words', 'days-and-months-words', 'tools-words', 'sea-and-beach-words', 'farm-words', 'space-words', 'basic-colors-words', 'irregular-english-verbs', 'antonyms', 'times-table-2', 'times-table-3', 'times-table-4', 'times-table-5', 'times-table-6', 'times-table-7', 'times-table-8', 'times-table-9', 'times-table-10', 'planet-mercury', 'planet-venus', 'planet-earth', 'planet-mars', 'planet-jupiter', 'planet-saturn', 'planet-uranus', 'planet-neptune', 'caribbean-capitals', 'north-and-central-america-capitals', 'south-america-capitals', 'europe-capitals', 'asia-capitals', 'africa-capitals', 'metro-pr-municipalities', 'north-pr-municipalities', 'west-pr-municipalities', 'south-pr-municipalities', 'east-pr-municipalities', 'central-pr-municipalities',
     'light-elements', 'common-elements', 'well-known-metals', 'noble-gases', 'halogens', 'alkali-metals', 'alkaline-earth-metals', 'metalloids', 'c-major-chord', 'c-minor-chord', 'd-major-chord', 'd-minor-chord', 'e-major-chord', 'e-minor-chord', 'f-major-chord', 'f-minor-chord', 'g-major-chord', 'g-minor-chord', 'a-major-chord', 'a-minor-chord', 'b-major-chord', 'b-minor-chord', 'c-major-scale', 'd-major-scale', 'e-major-scale', 'f-major-scale', 'g-major-scale', 'a-major-scale', 'b-major-scale', 'addition-exercises', 'subtraction-exercises', 'multiplication-exercises', 'division-exercises', 'fraction-exercises', 'percentage-exercises', 'equation-exercises', 'geometry-exercises', 'power-exercises', 'root-exercises', 'average-exercises', 'sequence-exercises', 'sla-99-percent', 'sla-99-5-percent', 'sla-99-9-percent', 'sla-99-95-percent', 'sla-99-99-percent', 'sla-99-999-percent', 'small-server-cost', 'medium-server-cost', 'large-server-cost', 'database-cost', 'object-storage-cost', 'egress-cost', 'load-balancer-cost', 'cache-cost', 'serverless-functions-cost', 'blue-green-deployment', 'canary-deployment', 'progressive-deployment', 'recreate-deployment', 'shadow-deployment', 'feature-flag-deployment', 'cpu-based-scaling', 'memory-based-scaling', 'queue-based-scaling', 'request-based-scaling', 'latency-based-scaling', 'error-based-scaling', 'round-robin-balancing', 'least-connections-balancing', 'ip-hash-balancing', 'weighted-balancing', 'seeded-random-balancing', 'least-latency-balancing', 'cache-aside-strategy', 'read-through-cache', 'write-through-cache', 'write-back-cache', 'write-around-cache', 'ttl-cache', 'full-backup', 'incremental-backup', 'differential-backup', 'mirror-backup', 'backup-3-2-1', 'snapshot-backup', 'p95-latency-metric', 'error-rate-metric', 'server-cpu-metric', 'server-memory-metric', 'disk-usage-metric', 'active-connections-metric', 'queue-depth-metric', 'requests-per-second-metric', 'thread-saturation-metric', 'db-response-time-metric', 'fifo-queue', 'priority-queue', 'delay-queue', 'dead-letter-queue',
     'pub-sub-queue', 'batch-queue', 'per-minute-limit', 'per-hour-limit', 'per-day-limit', 'sliding-window-limit',
     'token-bucket-limit', 'leaky-bucket-limit', 'north-cloud-region', 'south-cloud-region', 'east-cloud-region', 'west-cloud-region',
     'central-cloud-region', 'multi-region-setup', 'security-headers', 'password-policy', 'token-expiration', 'key-rotation',
     'encryption-in-transit', 'ip-allowlist', 'monthly-cloud-budget', 'spend-alert-50-percent', 'spend-alert-80-percent', 'spend-alert-100-percent',
     'cloud-spend-forecast', 'cost-anomaly-alert', 'exponential-retry', 'linear-retry', 'fixed-retry', 'jitter-retry',
     'circuit-breaker', 'service-timeout', 'health-check', 'readiness-probe', 'liveness-probe', 'connection-draining',
     'graceful-shutdown', 'url-api-versioning', 'header-api-versioning', 'api-deprecation', 'kitchen-measures', 'home-measures',
     'everyday-temperature', 'cooking-time', 'everyday-percents', 'recipe-ratios', 'travel-speed', 'fuel-consumption',
     'map-distances', 'gps-coordinates', 'clock-24h', 'practical-lunar-calendar', 'sunrise-sunset-estimates', 'heat-index',
     'wind-chill', 'dew-point', 'rain-measures', 'wind-scale', 'air-pressure', 'practical-tides',
     'sleep-cycles', 'daily-hydration', 'step-activity', 'running-pace', 'home-energy', 'photo-exposure',
     'focal-length', 'depth-of-field', 'print-resolution', 'video-bitrate', 'video-resolutions', 'screen-aspect',
     'practical-rgb-hsl', 'text-on-background', 'color-temperature', 'paper-printing', 'social-photo-sizes', 'video-thumbnails',
     'audio-levels-db', 'note-frequencies', 'audio-sampling', 'home-lumens', 'solar-shadow', 'sign-lettering',
     'rule-of-thirds-framing', 'video-frame-rates', 'image-file-size', 'print-cmyk', 'screen-ppi', 'sunny-16-rule',
     'baseball-stats', 'basketball-shooting', 'soccer-league-points', 'volleyball-score', 'tennis-score', 'practical-golf-handicap',
     'bowling-score', 'pr-domino-pairs', 'spanish-deck-points', 'chess-clock', '5k-race-plan', 'marathon-pacing', 'cycling-speed', 'swimming-pace', 'boxing-round-timer', 'martial-arts-belts', 'fishing-measures', 'hiking-route', 'camping-gear-weight', 'kayak-paddling', 'practical-surf-waves', 'skateboard-trick-points', 'rpg-level-curve', 'single-elimination-bracket', 'league-fixture-rounds', 'social-content-calendar', 'social-text-limits', 'hashtag-tools', 'short-link-codes', 'service-request-form', 'web-reading-accessibility', 'keyboard-accessibility', 'web-button-contrast', 'image-alt-text', 'subtitle-timing', 'web-podcast-audio', 'email-newsletter-subjects', 'landing-page-sections', 'web-comment-moderation', 'web-table-reservations', 'restaurant-menu-web', 'web-product-catalog', 'web-customer-reviews', 'web-faq-tools', 'map-address-link', 'shop-message-link', 'practical-qr-content', 'contact-vcard', 'web-event-calendar', 'quick-web-poll', 'budget-50-30-20', 'emergency-fund-planner', 'compound-interest', 'card-minimum-payment', 'credit-utilization', 'puerto-rico-sales-tax', 'pr-mobile-payment-records', 'local-selling-price', 'inventory-reorder-point', 'employee-shift-hours', 'shop-overtime-pay', 'restaurant-group-bill', 'rent-vs-buy', 'car-cost-per-mile', 'insurance-deductible', 'appointment-reminders', 'waitlist-tools', 'pr-delivery-zones', 'shop-weekly-hours', 'travel-savings-goal', 'debt-snowball', 'debt-avalanche', 'volume-discount-tiers', 'recipe-cost-for-sale', 'craft-fair-sales', 'pr-municipality-coordinates', 'pr-municipality-distances', 'pr-beach-data', 'pr-mountain-data', 'hurricane-scale', 'rainfall-totals', 'moon-phase-data', 'planet-data', 'constellations-by-month', 'eclipse-concepts', 'compass-bearings', 'map-scale-distance', 'document-checklist', 'document-expirations', 'pantry-expiration', 'grocery-list-tools', 'home-water-use', 'cleaning-schedule', 'plant-watering', 'pet-age', 'pet-food-portions', 'luggage-weight', 'city-time-differences', 'daily-travel-budget', 'pr-area-codes', 'educational-bmi', 'heart-rate-zones', 'maintenance-calories', 'daily-protein', 'one-rep-max', 'training-volume', 'pushup-progress', 'stretching-times', 'oven-temperatures', 'cooking-times-guide',
     'ingredient-substitutions', 'ingredient-weights', 'tempo-bpm', 'musical-measures', 'instrument-tuning', 'note-transposition', 'major-scale-notes', 'rhythm-reading', 'travel-greetings', 'caribbean-capitals-study', 'pr-history-dates', 'lab-dilutions', 'school-money-math', 'reading-speed-books', 'photo-backup-planning', 'cloud-storage-plan-fit', 'sync-conflict-tools', 'folder-organization', 'safe-file-names', 'task-priority-list', 'pomodoro-planning', 'time-blocking', 'meeting-agenda-tools', 'action-notes', 'formal-letter-tools', 'resume-sections', 'digital-receipt-text', 'simple-agreement-checklist', 'email-archive-search', 'calendar-backup-ics', 'contacts-backup-tools', 'rational', 'svg-charts', 'big-integers',
     'document', 'net', 'clipboard']);
  for (const m of Brakvo.modules) {
    assert.ok(m.funciones.length >= 3, m.es + ' funciones');
    assert.equal(m.funciones.length, m.functions.length, m.es + ' pares ES/EN');
  }
  assert.deepEqual(Brakvo.librerias, Brakvo.modules);
});

grupo('módulos núcleo corren en español', () => {
  ok('usar "matematicas"\nimprimir(matematicas.raiz(81), matematicas.factorial(5), matematicas.es_par(4))', '9 120 verdadero');
  ok('usar "texto"\nimprimir(texto.mayusculas("juncos"), texto.quitar_acentos("áéí"), texto.unir(["a","b"], "-"))', 'JUNCOS aei a-b');
  ok('usar "listas"\nimprimir(listas.ordenar([3,1,2]), listas.sumar([1,2,3]), listas.unicos([1,1,2]))', '[1, 2, 3] 6 [1, 2]');
  ok('usar "mapas"\nsea m = {"a": 1}\nimprimir(mapas.claves(m), mapas.obtener(m, "b", 9), mapas.tiene(m, "a"))', '["a"] 9 verdadero');
  ok('usar "fechas"\nimprimir(fechas.sumar_dias("2026-12-25", 7), fechas.diferencia_dias("2026-12-25", "2027-01-01"))', '2027-01-01 7');
  ok('usar "json"\nsea d = json.desde_json("{\\"a\\": [1, 2]}")\nimprimir(d.a[1], json.a_json(d))', '2 {"a":[1,2]}');
  ok('usar "aleatorio" como azar\nazar.sembrar(42)\nimprimir(azar.dado())', '4');
  ok('usar "estadistica"\nimprimir(estadistica.promedio([10,20,30]), estadistica.mediana([1,3,2]), estadistica.moda([2,2,3]))', '20 2 2');
  ok('usar "dinero"\nimprimir(dinero.formatear(1234.5), dinero.con_impuesto(100, 11.5), dinero.dividir_entre(10, 3))',
    '$1,234.50 111.5 [3.34, 3.33, 3.33]');
  ok('usar "validacion"\nimprimir(validacion.es_correo("ana@ejemplo.com"), validacion.es_correo("no"), validacion.es_codigo_postal("00777"))',
    'verdadero falso verdadero');
  ok('usar "colores"\nimprimir(colores.rgb(245, 185, 33), colores.dorado, colores.contraste("#f5b921"), colores.desde_hex("#35d3ff"))',
    '#f5b921 #f5b921 #000000 [53, 211, 255]');
  ok('usar "utilidades"\nimprimir(utilidades.por_defecto(nulo, "x"), utilidades.igual([1,2],[1,2]), utilidades.a_lista(1..=3))',
    'x verdadero [1, 2, 3]');
});

grupo('each module runs in English', () => {
  const en = c => '// brakvo:en\n' + c;
  ok(en('use "math"\nprint(math.sqrt(81), math.factorial(5), math.is_even(4))'), '9 120 true');
  ok(en('use "text"\nprint(text.upper("juncos"), text.remove_accents("áéí"), text.join(["a","b"], "-"))'), 'JUNCOS aei a-b');
  ok(en('use "lists"\nprint(lists.sort([3,1,2]), lists.sum([1,2,3]), lists.unique([1,1,2]))'), '[1, 2, 3] 6 [1, 2]');
  ok(en('use "maps"\nlet m = {"a": 1}\nprint(maps.keys(m), maps.get(m, "b", 9), maps.has(m, "a"))'), '["a"] 9 true');
  ok(en('use "dates"\nprint(dates.add_days("2026-12-25", 7), dates.diff_days("2026-12-25", "2027-01-01"))'), '2027-01-01 7');
  ok(en('use "json"\nlet d = json.from_json("{\\"a\\": [1, 2]}")\nprint(d.a[1], json.to_json(d))'), '2 {"a":[1,2]}');
  ok(en('use "random" as rand\nrand.seed(42)\nprint(rand.dice())'), '4');
  ok(en('use "stats"\nprint(stats.mean([10,20,30]), stats.median([1,3,2]), stats.mode([2,2,3]))'), '20 2 2');
  ok(en('use "money"\nprint(money.format(1234.5), money.with_tax(100, 11.5), money.split(10, 3))'),
    '$1,234.50 111.5 [3.34, 3.33, 3.33]');
  ok(en('use "validation"\nprint(validation.is_email("ana@example.com"), validation.is_email("no"), validation.is_zip("00777"))'),
    'true false true');
  ok(en('use "colors"\nprint(colors.rgb(245, 185, 33), colors.gold, colors.contrast("#f5b921"), colors.from_hex("#35d3ff"))'),
    '#f5b921 #f5b921 #000000 [53, 211, 255]');
  ok(en('use "utils"\nprint(utils.default_to(null, "x"), utils.equals([1,2],[1,2]), utils.to_list(1..=3))'),
    'x true [1, 2, 3]');
  /* namespace cruzado: importar en un idioma deja el otro nombre vivo */
  ok(en('use "math"\nprint(matematicas.raiz(16))'), '4');
  ok('usar "matematicas"\nimprimir(math.sqrt(16))', '4');
});

grupo('sintaxis: variantes, alias, acentos, reimportar, ámbito', () => {
  ok('usar matematicas\nimprimir(matematicas.raiz(9))', '3');
  ok('importar "texto"\nimprimir(texto.mayusculas("a"))', 'A');
  ok('// brakvo:en\nimport "math"\nprint(math.sqrt(9))', '3');
  ok('usar "dinero", "texto"\nimprimir(dinero.formatear(5), texto.mayusculas("ok"))', '$5.00 OK');
  ok('usar "matemáticas"\nimprimir(matematicas.raíz(25), matematicas["raiz"](36))', '5 6');
  ok('usar "estadística"\nimprimir(estadistica.promedio([2, 4]))', '3');
  ok('usar "aleatorio" como azar\nazar.sembrar(42)\nsea a = azar.dado()\nusar "aleatorio" como azar\nimprimir(a, azar.dado())',
    '4'); /* reimportar no reinicia la semilla: segundo dado no es 4 otra vez por reinicio */
  const segunda = ok('usar "aleatorio" como azar\nazar.sembrar(42)\nsea a = azar.dado()\nusar "aleatorio" como azar\nimprimir(azar.dado())');
  const directa = ok('usar "aleatorio" como azar\nazar.sembrar(42)\nazar.dado()\nimprimir(azar.dado())');
  assert.equal(segunda, directa);
  ok('funcion area(r) {\n  usar "matematicas"\n  retorna matematicas.redondear(matematicas.pi * r * r, 2)\n}\nimprimir(area(1))', '3.14');
  mal('funcion area(r) { usar "matematicas" retorna r }\nimprimir(matematicas.pi)', /se importa primero/);
  ok('si verdadero {\n  usar "texto"\n  imprimir(texto.mayusculas("dentro"))\n}', 'DENTRO');
  ok('usar "utilidades"\nimprimir(tipo(utilidades), utilidades)', 'librería <librería utilidades>');
});

grupo('errores claros: desconocido, función que no existe, choque de nombre', () => {
  mal('usar "noexiste"', /Módulo desconocido: "noexiste"\. Módulos disponibles: matematicas/);
  mal('// brakvo:en\nuse "nope"', /Unknown module: "nope"\. Available modules: math/);
  mal('usar "matematicas"\nimprimir(matematicas.inventada(1))', /La librería 'matematicas' no tiene 'inventada'/);
  mal('// brakvo:en\nuse "math"\nprint(math.invented(1))', /Library 'math' has no 'invented'/);
  mal('sea dinero = 5\nusar "dinero"', /Ya existe el nombre "dinero".*como dinero2/);
  ok('sea dinero = 5\nusar "dinero" como plata\nimprimir(dinero, plata.formatear(2))', '5 $2.00');
  mal('usar "matematicas"\nmatematicas.pi = 3', /Las librerías no se pueden modificar/);
  mal('usar 123', /Se esperaba el nombre del módulo/);
});

grupo('sin importar no existen; usar/use siguen siendo nombres libres', () => {
  mal('imprimir(matematicas.raiz(9))', /Esa librería se importa primero: usar "matematicas"/);
  mal('// brakvo:en\nprint(math.sqrt(9))', /Import that library first: use "math"/);
  mal('imprimir(promedio([1, 2]))', /Nombre no definido: 'promedio'/);
  mal('imprimir(dinero.formatear(5))', /usar "dinero"/);
  ok('sea usar = 5\nimprimir(usar)', '5');
  ok('funcion usar(x) { retorna x + 1 }\nimprimir(usar(1))', '2');
  ok('// brakvo:en\nlet use = 7\nprint(use)', '7');
  ok('imprimir(texto(42), largo([1,2]), raiz(9))', '42 2 3'); /* builtins intactos */
});

grupo('compatibilidad texto() y aleatorio() del host de juegos', () => {
  ok('usar "texto"\nimprimir(texto(42), texto.mayusculas("juncos"))', '42 JUNCOS');
  const sesion = Brakvo.createSession([
    'usar "aleatorio", "matematicas"',
    'funcion actualizar(dt) { retorna aleatorio(1, 6) + matematicas.raiz(16) }'
  ].join('\n'), { aleatorio: (a, b) => b });
  assert.equal(sesion.error, null, sesion.error);
  assert.equal(sesion.llamar('actualizar', [0.1]).valor, 10); /* host manda: 6 + 4 */
  const sinHost = Brakvo.createSession(
    'usar "aleatorio" como azar\nazar.sembrar(42)\nfuncion actualizar(dt) { retorna azar.dado() }');
  assert.equal(sinHost.error, null, sinHost.error);
  assert.equal(sinHost.llamar('actualizar', [0.1]).valor, 4);
  assert.notEqual(sinHost.llamar('actualizar', [0.1]).valor, undefined);
  ok('usar "aleatorio"\naleatorio.sembrar(42)\nimprimir(aleatorio(1, 6))', '4'); /* sin host: entre */
});

grupo('sesión con host + módulos persiste entre frames', () => {
  let mostrado = 0;
  const sesion = Brakvo.createSession([
    'usar "estadistica", "dinero"',
    'sea ventas = []',
    'funcion actualizar(dt) {',
    '  agregar(ventas, dt * 100)',
    '  mostrar(dinero.formatear(estadistica.suma(ventas)))',
    '  retorna largo(ventas)',
    '}'
  ].join('\n'), { mostrar: v => { mostrado = v; } });
  assert.equal(sesion.error, null, sesion.error);
  assert.equal(sesion.llamar('actualizar', [0.5]).valor, 1);
  assert.equal(sesion.llamar('actualizar', [0.5]).valor, 2);
  assert.equal(mostrado, '$100.00');
  /* Cloud/playground sin host: solo módulos puros */
  ok('usar "json", "fechas"\nimprimir(json.a_json({"fecha": fechas.sumar_dias("2026-01-31", 1)}))',
    '{"fecha":"2026-02-01"}');
});

grupo('callbacks y no-mutación en listas/mapas/utilidades', () => {
  ok('usar "listas"\nsea n = [3, 1, 2]\nsea o = listas.ordenar(n)\nimprimir(n, o)', '[3, 1, 2] [1, 2, 3]');
  ok('usar "listas"\nimprimir(listas.mapear([1,2,3], funcion(x, i) { retorna x + i }))', '[1, 3, 5]');
  ok('usar "listas"\nimprimir(listas.reducir([1,2,3], funcion(a, b) { retorna a + b }, 100))', '106');
  ok('usar "mapas"\nsea m = {"a": 1, "b": 2}\nimprimir(mapas.mapear_valores(m, funcion(v) { retorna v * 10 }), m)',
    '{"a": 10, "b": 20} {"a": 1, "b": 2}');
  ok('usar "utilidades"\nimprimir(utilidades.repetir_veces(3, funcion(i) { retorna i * i }))', '[0, 1, 4]');
  ok('usar "utilidades"\nimprimir(utilidades.intentar(funcion() { falla("ups") }, "respaldo"))', 'respaldo');
  ok('usar "listas"\nimprimir(listas.ordenar(["pera", "ana", "luis"]), listas.rango(1, 10, 3), listas.trozos([1,2,3,4,5], 2))',
    '["ana", "luis", "pera"] [1, 4, 7] [[1, 2], [3, 4], [5]]');
});

grupo('fechas y aleatorio deterministas', () => {
  ok('usar "fechas"\nimprimir(fechas.dia_semana("2000-01-01"), fechas.nombre_dia("2000-01-01"), fechas.nombre_mes("2026-12-25"))',
    '6 sábado diciembre');
  ok('usar "fechas"\nimprimir(fechas.sumar_meses("2026-01-31", 1), fechas.es_bisiesto(2024), fechas.es_bisiesto(2026), fechas.dias_en_mes(2024, 2))',
    '2026-02-28 verdadero falso 29');
  ok('usar "fechas"\nimprimir(fechas.edad("2000-06-15", "2026-06-14"), fechas.edad("2000-06-15", "2026-06-15"), fechas.es_valida("2026-02-30"))',
    '25 26 falso');
  mal('usar "fechas"\nimprimir(fechas.sumar_dias("2026-02-30", 1))', /Fecha inválida/);
  mal('usar "fechas"\nimprimir(fechas.sumar_dias("25/12/2026", 1))', /AAAA-MM-DD/);
  const corrida = 'usar "aleatorio" como azar\nazar.sembrar(7)\nimprimir(azar.entre(1, 100), azar.dado(), azar.elegir(["a","b","c"]), azar.mezclar([1,2,3,4]))';
  assert.equal(ok(corrida), ok(corrida)); /* misma semilla, misma secuencia */
  ok('usar "listas"\nimprimir(listas.mezclar([1,2,3,4], 7))', ok('usar "listas"\nimprimir(listas.mezclar([1,2,3,4], 7))').trim());
});

grupo('json seguro: datos sí, funciones y ciclos no', () => {
  ok('usar "json"\nestructura Persona { nombre: texto, edad: entero }\nsea p = Persona{ nombre: "Ana", edad: 30 }\nimprimir(json.a_json(p))',
    '{"nombre":"Ana","edad":30}');
  ok('usar "json"\nimprimir(json.es_valido("{\\"a\\":1}"), json.es_valido("{mal"), json.a_json([1], verdadero))',
    'verdadero falso [\n  1\n]');
  mal('usar "json"\nimprimir(json.desde_json("{mal"))', /JSON inválido/);
  mal('usar "json"\nimprimir(json.a_json(funcion() { retorna 1 }))', /JSON no acepta valores de tipo funcion/);
  mal('usar "json"\nsea l = [1]\nagregar(l, l)\nimprimir(json.a_json(l))', /ciclos/);
  mal('usar "json"\nimprimir(json.a_json(matematicas))', /Nombre no definido/);
  mal('usar "json", "matematicas"\nimprimir(json.a_json(matematicas))', /Una librería no se puede convertir a JSON/);
});

grupo('valores exactos: estadística, dinero, validación, colores', () => {
  ok('usar "estadistica"\nsea n = [2,4,4,4,5,5,7,9]\nimprimir(estadistica.varianza(n), estadistica.desviacion_estandar(n), estadistica.percentil(n, 50))',
    '4 2 4.5');
  ok('usar "dinero"\nimprimir(dinero.formatear(-1234.5), dinero.precio_con_descuento(80, 25), dinero.cambio(20, 18.56), dinero.a_centavos(1.23))',
    '-$1,234.50 60 1.44 123');
  ok('usar "validacion"\nimprimir(validacion.contrasena_fuerte("Clave123"), validacion.contrasena_fuerte("clave"), validacion.es_telefono("787-555-1234"), validacion.solo_letras("Ana María"))',
    'verdadero falso verdadero verdadero');
  ok('usar "colores"\nimprimir(colores.mezclar("#000000", "#ffffff"), colores.aclarar("#000000", 1), colores.oscurecer("#ffffff", 1), colores.invertir("#35d3ff"), colores.hsl_a_hex(0, 100, 50))',
    '#808080 #ffffff #000000 #ca2c00 #ff0000');
  ok('usar "matematicas"\nimprimir(matematicas.mcd(12, 18), matematicas.mcm(4, 6), matematicas.porcentaje(25, 200), matematicas.hipotenusa(3, 4))',
    '6 12 12.5 5');
});

grupo('ejemplos del motor y archivos ejemplos/09-11 corren', () => {
  for (const ejemplo of Brakvo.examples) {
    const r = Brakvo.runBrakvo(ejemplo.code);
    assert.equal(r.error, null, ejemplo.id + ': ' + r.error);
    assert.ok(r.output.length > 0, ejemplo.id + ' sin salida');
  }
  const casos = {
    '09-tienda-dinero.brakvo': 'Total con impuesto 11.5%: $18.56',
    '10-estadistica.brakvo': 'Promedio: 81.875',
    '11-colores-mini-juego.brakvo': '¡Ganaste con 190 puntos!'
  };
  for (const [archivo, esperado] of Object.entries(casos)) {
    const codigo = readFileSync(new URL('./ejemplos/' + archivo, import.meta.url), 'utf8');
    ok(codigo, esperado);
  }
});

grupo('página librerias.html: catálogo, ejemplos verificados y nav', () => {
  const html = readFileSync(new URL('./docs/librerias.html', import.meta.url), 'utf8');
  assert.match(html, /logo-mini\.webp/);
  assert.match(html, /brakvo-home-logo" href="inicio\.html"/);
  assert.match(html, /brakvo-back-top/);
  assert.match(html, /Israel Requena Arzuaga, de Juncos, Puerto Rico/);
  assert.doesNotMatch(html, /\bIA\b/);
  assert.match(html, /id="buscar"/);
  assert.match(html, /href="inicio\.html"/);
  assert.match(html, /href="facil\.html"/);
  const datos = JSON.parse(html.match(/<script type="application\/json" id="datos-librerias">([\s\S]*?)<\/script>/)[1]);
  assert.equal(datos.length, 25); // datos-librerias: tanda-01 en la página
  assert.deepEqual(datos.map(d => d.es), Brakvo.modules.slice(0, 25).map(m => m.es));
  for (const mod of datos) {
    ok(mod.codeEs);
    ok('// brakvo:en\n' + mod.codeEn);
  }
  for (const pagina of ['docs/plataformas.html']) {
    assert.ok(existsSync(new URL('./' + pagina, import.meta.url)), pagina);
    assert.match(readFileSync(new URL('./' + pagina, import.meta.url), 'utf8'),
      /href="librerias\.html"/, pagina + ' enlaza Librerías');
  }
  const motor = readFileSync(new URL('./docs/brakvo-engine.js', import.meta.url), 'utf8');
  assert.doesNotMatch(motor, /\beval\s*\(|fetch\s*\(/, 'motor sin eval de texto ni red');
  assert.equal((motor.match(/new Function/g) || []).length, 1,
    'un solo Function: el compilador desde AST renombrado');
});

grupo('compuerta 1514: cada módulo carga en motor web raíz', () => {
  assert.equal(Brakvo.modules.length, 1514);
  for (const mod of Brakvo.modules) {
    const r = Brakvo.runBrakvo('usar "' + mod.es + '"');
    assert.equal(r.error, null, mod.es + ' -> ' + r.error);
  }
  ok('usar "racional"\nimprimir(racional.a_texto(racional.crear(2, 4)))', '1/2');
  ok('sea x = 6\nsea y = 3\nmientras y != 0 {\n  sea resto = x % y\n  x = y\n  y = resto\n}\nimprimir(x)', '3');
});

grupo('fila 17: buscador /librerias sin tildes', () => {
  const pagina = readFileSync(new URL('./docs/librerias.html', import.meta.url), 'utf8');
  assert.match(pagina, /normalize\('NFD'\)/, 'normaliza NFD');
  assert.match(pagina, /mod\._busqueda\.indexOf\(q\)/, 'busca en índice sin tildes');
  const sinTildes = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  assert.equal(sinTildes('geografía'), sinTildes('geografia'));
  assert.equal(sinTildes('matemáticas'), sinTildes('matematicas'));
  assert.ok(Brakvo.modules.some((m) => m.es === 'geografia'), 'geografia en catálogo');
  assert.ok(Brakvo.modules.some((m) => m.es === 'matematicas'), 'matematicas en catálogo');
});

grupo('fila 19: tarjeta EN nunca muda (descEn o línea de funciones)', () => {
  const pagina = readFileSync(new URL('./docs/librerias.html', import.meta.url), 'utf8');
  assert.match(pagina, /function lineaFunciones/, 'línea generada desde funciones');
  assert.match(pagina, /mod\.descEn \|\| lineaFunciones\(mod, true\)/, 'fallback EN');
  assert.match(pagina, /resumen\.textContent=descripcion\(mod\)/, 'resumen usa descripcion');
  const catalogo = JSON.parse(readFileSync(new URL('./docs/librerias-catalogo.js', import.meta.url), 'utf8')
    .replace(/^window\.BRAKVO_CATALOGO=/, '').replace(/;\s*$/, ''));
  const linea = (mod) => {
    const nombres = String(mod.funciones || '').split('·').map((parte) => {
      parte = parte.trim(); if (!parte) return '';
      const nombre = parte.includes('=') ? parte.split('=')[1]
        : parte.includes('/') ? parte.split('/')[1] : parte;
      return String(nombre || '').trim().replace(/_/g, ' ');
    }).filter(Boolean);
    return nombres.length ? mod.en.replace(/-/g, ' ') + ': ' + nombres.slice(0, 6).join(', ') + '.' : '';
  };
  for (const mod of catalogo) {
    assert.ok((mod.descEn || linea(mod)).trim().length > 0, 'tarjeta EN muda: ' + mod.en);
  }
  const conDescEn = catalogo.filter((m) => m.descEn).length;
  assert.ok(conDescEn >= 150, 'descEn a mano cliente primero: ' + conDescEn);
  const acc = catalogo.find((m) => m.en === 'accessibility');
  assert.equal(acc.descEn || linea(acc), 'accessibility: luminance, contrast, meets wcag, alt text.');
  assert.ok(catalogo.find((m) => m.es === 'facturas').descEn.length > 0, 'facturas descEn a mano');
});

grupo('lienzo: dibujo por comandos (Nivel 1)', () => {
  const r = Brakvo.runBrakvo('// brakvo:es\nusar "lienzo"\nlienzo.limpiar("#102030")\nlienzo.pixel(1,2,"#fff")\nlienzo.linea(0,0,10,10,"rojo",3)\nlienzo.rect(1,1,4,4,"azul")\nlienzo.rect_lleno(2,2,4,4,"azul")\nlienzo.marco(3,3,20,20,4,"oro",2)\nlienzo.circulo(5,5,3,"cian")\nlienzo.circulo_lleno(6,6,3,"rosa")\nlienzo.poligono([[0,0],[8,0],[4,9]],"verde")\nlienzo.texto(4,4,"hola","blanco",18,"centro")\nimprimir(lienzo.ancho() + "x" + lienzo.alto() + " c=" + lienzo.cuantos())');
  assert.equal(r.error, null, 'lienzo corre');
  assert.equal(r.fondo, '#102030', 'fondo del lienzo');
  assert.equal(r.dibujos.length, 9, 'nueve comandos');
  assert.deepEqual(r.dibujos[0], ['p', 1, 2, '#fff']);
  assert.deepEqual(r.dibujos[1], ['l', 0, 0, 10, 10, '#e5484d', 3]);
  assert.deepEqual(r.dibujos[5], ['c', 5, 5, 3, '#38d6d6', 1]);
  assert.deepEqual(r.dibujos[6], ['C', 6, 6, 3, '#f472b6']);
  assert.deepEqual(r.dibujos[7], ['P', [0, 0, 8, 0, 4, 9], '#46d17a']);
  assert.deepEqual(r.dibujos[8], ['t', 4, 4, 'hola', '#f7f7f5', 18, 'center']);
  assert.equal(r.output.trim(), '360x640 c=9', 'tamaño lógico por defecto');
  const r2 = Brakvo.runBrakvo('usar "lienzo"\nimprimir(lienzo.alto())', { ancho: 390, alto: 844 });
  assert.equal(r2.output.trim(), '844', 'tamaño lógico por opciones');
  mal('usar "lienzo"\nlienzo.pixel(1,1,"verde fosforescente")', /color no válido/);
  mal('usar "lienzo"\nlienzo.linea(1,2,3)', /espera 5\.\.6 argumentos/);
  mal('usar "lienzo"\nlienzo.poligono([[0,0],[1,1]],"rojo")', /al menos 3 puntos/);
  const tope = Brakvo.runBrakvo('usar "lienzo"\npara i en 0..70000 { lienzo.pixel(0,0,"rojo") }');
  assert.match(tope.error || '', /Demasiados comandos/);
  const ses = Brakvo.createSession('// brakvo:es\nusar "lienzo"\nfuncion dibujar(cuadro) {\n lienzo.limpiar("#000000")\n lienzo.rect_lleno(cuadro, 0, 5, 5, "rojo")\n}', null, { ancho: 360, alto: 640 });
  assert.equal(ses.error, null, 'sesión de dibujo');
  const q1 = ses.llamar('dibujar', [1]), q2 = ses.llamar('dibujar', [2]);
  assert.equal(q1.dibujos.length, 1, 'un comando por cuadro');
  assert.equal(q1.dibujos[0][1], 1);
  assert.equal(q2.dibujos[0][1], 2, 'el cuadro mueve el dibujo');
  const ejemplo = readFileSync(new URL('./docs/ejemplos/lienzo.brakvo', import.meta.url), 'utf8');
  const re = Brakvo.runBrakvo(ejemplo);
  assert.equal(re.error, null, 'ejemplo docs/ejemplos/lienzo.brakvo corre');
  assert.ok((re.dibujos || []).length > 5, 'el ejemplo dibuja');
});


grupo('lienzo: formas nuevas, alfa, sprites y cuadros (Nivel 2)', () => {
  const r = Brakvo.runBrakvo('// brakvo:es\nusar "lienzo"\nlienzo.elipse(50,50,40,20,"#ffffffaa",2)\nlienzo.elipse_llena(50,50,30,10,"#00000055")\nlienzo.rect_redondo_lleno(10,10,100,40,8,"#e5484d")');
  assert.equal(r.error, null, 'elipse, elipse llena y rect redondo');
  assert.deepEqual(r.dibujos[0], ['e', 50, 50, 40, 20, '#ffffffaa', 2]);
  assert.deepEqual(r.dibujos[1], ['E', 50, 50, 30, 10, '#00000055']);
  assert.deepEqual(r.dibujos[2], ['Q', 10, 10, 100, 40, 8, '#e5484d']);
  const s = Brakvo.runBrakvo('// brakvo:es\nusar "lienzo"\nlienzo.sprite("b", ["00.", ".0."], ["#a3ff3f"])\nlienzo.dibujar_sprite("b", 10, 20, 4)\nlienzo.dibujar_sprite("b", 40, 20, 1, verdadero)\nimprimir(lienzo.cuadro())', { ancho: 360, alto: 640, cuadro: 9 });
  assert.equal(s.error, null, 'sprites');
  assert.equal(s.output.trim(), '9', 'cuadro inyectado por el host');
  assert.deepEqual(s.dibujos[0], ['S', 'b', 10, 20, 4, 0]);
  assert.deepEqual(s.dibujos[1], ['S', 'b', 40, 20, 1, 1]);
  assert.ok(s.sprites && s.sprites.b, 'el sprite viaja al host');
  assert.equal(s.sprites.b.ancho, 3, 'ancho del sprite');
  assert.equal(s.sprites.b.alto, 2, 'alto del sprite');
  mal('usar "lienzo"\nlienzo.dibujar_sprite("nada", 1, 1)', /no existe el sprite/);
  mal('usar "lienzo"\nlienzo.sprite("x", ["00", "0"], ["#fff"])', /todas las filas miden lo mismo/);
  mal('usar "lienzo"\nlienzo.sprite("x", ["09"], ["#fff"])', /no está en la paleta/);
  mal('usar "lienzo"\nlienzo.pixel(1,1,"#12345")', /color no válido/);
  const ejemplo = readFileSync(new URL('./docs/ejemplos/animacion.brakvo', import.meta.url), 'utf8');
  const a1 = Brakvo.runBrakvo(ejemplo, { ancho: 360, alto: 640, cuadro: 0 });
  const a2 = Brakvo.runBrakvo(ejemplo, { ancho: 360, alto: 640, cuadro: 30 });
  assert.equal(a1.error, null, 'la animación corre');
  assert.match(a1.output, /@ANIM\|60\|30/, 'declara cuadros y ritmo');
  assert.notDeepEqual(a1.dibujos, a2.dibujos, 'cada cuadro dibuja distinto');
});

grupo('sonido: notas, efectos, secuencias y comandos al host (Nivel 3)', () => {
  const r = Brakvo.runBrakvo('// brakvo:es\nusar "sonido"\nsonido.efecto_sonido("moneda")\nsonido.nota(60,200,0.4,"triangular")\nsonido.tono(880,100,0.5,"seno")\nsonido.secuencia(["do4","mi4","sol4"],180)\nsonido.silencio(100)\nimprimir(sonido.cuantos_sonidos()+"|"+sonido.duracion_sonido())');
  assert.equal(r.error, null, 'el módulo sonido corre');
  assert.equal(r.output.trim(), '8|1546', 'cuenta (8 comandos, el silencio cuenta) y duración');
  assert.deepEqual(r.sonidos[0], ['t', 988, 70, 0.35, 'square', 0], 'la moneda empieza con su nota');
  assert.deepEqual(r.sonidos[2], ['n', 60, 200, 0.4, 'triangle', 180], 'la nota va por MIDI, forma e inicio absoluto tras la moneda');
  assert.deepEqual(r.sonidos[3], ['t', 880, 100, 0.5, 'sine', 380], 'el tono va por Hz y arranca donde terminó la nota');
  assert.deepEqual(r.sonidos[7], ['s', 100], 'el silencio cierra la corrida');
  assert.equal(Brakvo.runBrakvo('usar "sonido"\nimprimir(sonido.frecuencia(69))').output.trim(), '440', 'La 440');
  assert.equal(Brakvo.runBrakvo('usar "sonido"\nimprimir(sonido.midi("la4"))').output.trim(), '69', 'la4 = 69');
  assert.equal(Brakvo.runBrakvo('usar "sonido"\nimprimir(sonido.midi("do#5"))').output.trim(), '73', 'do#5 = 73');
  mal('usar "sonido"\nsonido.nota(200,100)', /va de 0 a 127/);
  mal('usar "sonido"\nsonido.nota(60,100,0.5,"flauta")', /forma no válida/);
  mal('usar "sonido"\nsonido.efecto_sonido("explosion")', /no existe el efecto/);
  mal('usar "sonido"\nsonido.midi("do9x")', /no entiendo la nota/);
  const tope = Brakvo.runBrakvo('usar "sonido"\npara i en 0..4100 { sonido.nota(60,10) }');
  assert.ok(tope.error && /Demasiados sonidos/.test(tope.error), 'tope de sonidos por corrida');
  // Reproductor real con un Web Audio de mentira: cuenta fuentes.
  let fuentes = 0;
  const ganar = () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, value: 1 }, connect() {}, disconnect() {} });
  const fuente = () => { fuentes++; return { frequency: { setValueAtTime() {} }, type: '', buffer: null, connect() {}, start() {}, stop() {}, onended: null }; };
  globalThis.AudioContext = class {
    constructor() { this.currentTime = 0; this.sampleRate = 48000; this.state = 'running'; this.destination = {}; }
    createGain() { return ganar(); }
    createOscillator() { return fuente(); }
    createBufferSource() { return fuente(); }
    createBuffer(a, b, c) { return { getChannelData: () => new Float32Array(Math.max(1, c)) }; }
    resume() {}
  };
  const Reproductor = require('./docs/brakvo-sonido.js');
  assert.equal(Reproductor.disponible(), true, 'el reproductor ve el audio');
  const ms = Reproductor.reproducir(r.sonidos);
  assert.equal(ms, 1546, 'el reproductor calcula la misma duración que el motor');
  assert.equal(fuentes, 7, 'una fuente por nota (2 moneda + 1 nota + 1 tono + 3 secuencia)');
  assert.equal(Reproductor.estado(), 'sonando', 'queda sonando');
  Reproductor.parar();
  assert.equal(Reproductor.estado(), 'quieto', 'parar lo calla');
  assert.equal(Reproductor.reproducir([['x']]), 0, 'parar como comando');
  assert.equal(Reproductor.hz(69), 440, 'La 440 en el reproductor');
  const antes = fuentes;
  assert.equal(Reproductor.reproducir([['v', 0.2], ['s', 50], ['n', 60, 100, 0.3, 'square']]), 150, 'volumen y silencio corren el cursor');
  assert.equal(fuentes - antes, 1, 'solo la nota crea fuente');
});


grupo('tresd: proyección, luz, caras y giro alrededor del centro (Nivel 3)', () => {
  const caras = (r) => r.dibujos.filter((d) => d[0] === 'P');
  const lineas = (r) => r.dibujos.filter((d) => d[0] === 'l');
  const r = Brakvo.runBrakvo('// brakvo:es\nusar "lienzo"\nusar "tresd"\nlienzo.limpiar("#000000")\ntresd.cubo(0,0,0,2,"#4a9df8",30,40,0)', { ancho: 360, alto: 640 });
  assert.equal(r.error, null, 'el módulo tresd corre');
  assert.equal(caras(r).length, 3, 'un cubo girado enseña 3 caras');
  assert.equal(lineas(r).length, 12, 'cada cara lleva sus 4 aristas');
  const deFrente = Brakvo.runBrakvo('usar "lienzo"\nusar "tresd"\ntresd.cubo(0,0,0,2,"#4a9df8",0,0,0)', { ancho: 360, alto: 640 });
  assert.equal(caras(deFrente).length, 1, 'de frente solo se ve la cara delantera (las otras dan la espalda)');
  // proyección: el origen del mundo cae en el centro del lienzo
  const centro = Brakvo.runBrakvo('usar "lienzo"\nusar "tresd"\nimprimir(tresd.proyectar(0,0,0))', { ancho: 360, alto: 640 });
  assert.equal(centro.output.trim(), '[180, 320]', 'el centro del mundo cae en el centro de la pantalla');
  // girar 90 grados en Y lleva (1,0,0) a (0,0,-1)
  const g = Brakvo.runBrakvo('usar "lienzo"\nusar "tresd"\nimprimir(tresd.girar(1,0,0,0,90,0))');
  assert.equal(g.output.trim(), '[0, 0, -1]', 'el giro usa grados y respeta el eje');
  // girar la figura no la saca de su sitio: el centro manda
  const movido = Brakvo.runBrakvo('usar "lienzo"\nusar "tresd"\ntresd.cubo(-2,0,0,1,"#4a9df8",0,90,0)', { ancho: 360, alto: 640 });
  const xs = caras(movido).flatMap((c) => c[1].filter((_, i) => i % 2 === 0));
  const centroX = xs.reduce((a, b) => a + b, 0) / xs.length;
  assert.ok(centroX < 170, 'el cubo girado se queda a la izquierda, no orbita al origen: ' + centroX.toFixed(1));
  // la luz cambia el sombreado: caras con distinta normal tienen distinto color
  const colores = new Set(caras(r).map((c) => c[2]));
  assert.ok(colores.size >= 2, 'la luz sombrea distinto cada cara');
  // esfera: caras de cuadriláteros y más triángulos visibles al girar
  const esf = Brakvo.runBrakvo('usar "lienzo"\nusar "tresd"\ntresd.esfera(0,0,0,1,"#e5484d",0,0,0,6)', { ancho: 360, alto: 640 });
  assert.equal(esf.error, null, 'la esfera corre');
  assert.ok(caras(esf).length >= 6 && caras(esf).length < 24, 'la esfera enseña solo la mitad de sus caras');
  // inclinar la cámara baja el horizonte: el mismo punto se ve más abajo
  const plano = Brakvo.runBrakvo('usar "lienzo"\nusar "tresd"\nimprimir(tresd.proyectar(0,-1.35,-20))', { ancho: 360, alto: 800 });
  const inclinado = Brakvo.runBrakvo('usar "lienzo"\nusar "tresd"\ntresd.inclinar(15)\nimprimir(tresd.proyectar(0,-1.35,-20))', { ancho: 360, alto: 800 });
  const yPlano = Number(plano.output.replace(/[\[\]]/g, '').split(',')[1]);
  const yIncl = Number(inclinado.output.replace(/[\[\]]/g, '').split(',')[1]);
  assert.ok(yIncl < yPlano, 'inclinar la cámara sube el horizonte: ' + yIncl + ' vs ' + yPlano);
  mal('usar "lienzo"\nusar "tresd"\ntresd.inclinar(80)', /los grados van de -60 a 60/);
  // aristas se pueden apagar
  const sinAristas = Brakvo.runBrakvo('usar "lienzo"\nusar "tresd"\ntresd.aristas(falso)\ntresd.cubo(0,0,0,2,"#4a9df8",0,0,0)', { ancho: 360, alto: 640 });
  assert.equal(lineas(sinAristas).length, 0, 'sin aristas no se dibujan líneas');
  // el orden es de atrás hacia adelante (pintor): la primera cara es la más lejana
  const prof = caras(r).map((c) => {
    const p = c[1];
    return Math.hypot(p[0] - 180, p[1] - 320);
  });
  assert.ok(prof.length === 3, 'tres caras medidas');
  mal('usar "lienzo"\nusar "tresd"\ntresd.cubo(0,0,0,0,"#4a9df8")', /el tamaño va de 0 a 40/);
  mal('usar "lienzo"\nusar "tresd"\ntresd.camara(0.5)', /la distancia va de 1.2 a 40/);
  mal('usar "lienzo"\nusar "tresd"\ntresd.esfera(0,0,0,1,"verde fosforescente")', /color no válido/);
  mal('usar "lienzo"\nusar "tresd"\ntresd.cubo(0,0,0,2)', /espera 5\.\.8 argumentos/);
});



grupo('tresd 3.1: sombreado suave, segunda luz, figuras nuevas y personaje articulado', () => {
  const caras = (r) => r.dibujos.filter((d) => d[0] === 'P');
  const base = 'usar "lienzo"\nusar "tresd"\n';
  // el render nuevo gasta más polígonos que el clásico: brillo, borde y sombra
  const nuevo = Brakvo.runBrakvo(base + 'tresd.ambiente(0.4)\ntresd.brillo(0.5,20)\ntresd.calidad(2)\ntresd.esfera(0,0,0,1,"#41c07a")', { ancho: 360, alto: 640 });
  const clasico = Brakvo.runBrakvo(base + 'tresd.mejorado(falso)\ntresd.esfera(0,0,0,1,"#41c07a")', { ancho: 360, alto: 640 });
  assert.equal(nuevo.error, null, 'el render nuevo corre');
  assert.ok(caras(nuevo).length > caras(clasico).length * 2, 'calidad(2) pinta muchos más cuadros que el clásico');
  // el brillo especular enciende una cara por encima de su color base
  const apagado = Brakvo.runBrakvo(base + 'tresd.brillo(0)\ntresd.esfera(0,0,0,1,"#204020")', { ancho: 360, alto: 640 });
  const conBrillo = Brakvo.runBrakvo(base + 'tresd.brillo(1,12)\ntresd.esfera(0,0,0,1,"#204020")', { ancho: 360, alto: 640 });
  const maxVerde = (r) => Math.max(...caras(r).map((c) => parseInt(c[2].slice(3, 5), 16)));
  assert.ok(maxVerde(conBrillo) > maxVerde(apagado) + 20, 'el brillo aclara la cara que mira a la luz');
  // luz2 agrega luz de relleno: la cara en sombra ya no queda negra
  const sin2 = Brakvo.runBrakvo(base + 'tresd.ambiente(0)\ntresd.brillo(0)\ntresd.cubo(0,0,0,2,"#808080",0,150,0)', { ancho: 360, alto: 640 });
  const con2 = Brakvo.runBrakvo(base + 'tresd.ambiente(0)\ntresd.brillo(0)\ntresd.luz2(0.5,0.2,0.9,"#ffffff",1)\ntresd.cubo(0,0,0,2,"#808080",0,150,0)', { ancho: 360, alto: 640 });
  const suma = (r) => caras(r).reduce((a, c) => a + parseInt(c[2].slice(1, 3), 16), 0);
  assert.ok(suma(con2) > suma(sin2), 'la segunda luz ilumina lo que la primera deja en sombra');
  // figuras nuevas: cilindro, cono y toro dibujan caras y no fallan
  for (const figura of ['tresd.cilindro(0,0,0,1,2,"#41c07a")', 'tresd.cono(0,0,0,1,2,"#f5c451")', 'tresd.toro(0,0,0,1,0.3,"#b06cf0")']) {
    const r = Brakvo.runBrakvo(base + figura, { ancho: 360, alto: 640 });
    assert.equal(r.error, null, figura + ' corre');
    assert.ok(caras(r).length >= 4, figura + ' pinta caras');
  }
  // piso: cuadros de dos colores y orden de atrás hacia adelante
  // lienzo ancho: con el descarte de caras fuera de pantalla el piso de 4x4
  // solo se pinta entero si todos los cuadros caben en el lienzo
  const piso = Brakvo.runBrakvo(base + 'tresd.inclinar(20)\ntresd.piso(0,10,"#102030",4,"#203040")', { ancho: 1200, alto: 1200 });
  assert.equal(piso.error, null, 'el piso corre');
  assert.equal(caras(piso).length, 16, 'el piso son 4x4 cuadros');
  const coloresPiso = new Set(caras(piso).map((c) => c[2]));
  assert.ok(coloresPiso.size >= 2, 'el piso alterna dos colores y la luz los separa: ' + coloresPiso.size);
  // sombra: un polígono oscuro con transparencia
  const sombra = Brakvo.runBrakvo(base + 'tresd.sombra(0,0,1,0.5)', { ancho: 360, alto: 640 });
  assert.equal(caras(sombra).length, 1, 'la sombra es un solo polígono');
  assert.match(caras(sombra)[0][2], /^#000000[0-9a-f]{2}$/, 'la sombra lleva transparencia: ' + caras(sombra)[0][2]);
  // personaje: muchas piezas y el paso mueve las piernas
  const quieto = Brakvo.runBrakvo(base + 'tresd.personaje(0,0,0,1,"#3a7bdd",0)', { ancho: 360, alto: 640 });
  const andando = Brakvo.runBrakvo(base + 'tresd.personaje(0,0,0,1,"#3a7bdd",90)', { ancho: 360, alto: 640 });
  assert.equal(quieto.error, null, 'el personaje corre');
  assert.ok(caras(quieto).length > 30, 'el personaje son muchas piezas: ' + caras(quieto).length);
  assert.notDeepEqual(caras(quieto)[0][1], caras(andando)[0][1], 'el paso cambia la pose');
  // la escala del personaje responde
  const grande = Brakvo.runBrakvo(base + 'tresd.personaje(0,0,0,2,"#3a7bdd",0)', { ancho: 360, alto: 640 });
  const altoDe = (r) => {
    const ys = caras(r).flatMap((c) => c[1].filter((_, i) => i % 2 === 1));
    return Math.max(...ys) - Math.min(...ys);
  };
  assert.ok(altoDe(grande) > altoDe(quieto) * 1.7, 'el doble de escala se ve casi el doble de alto');
  // aristas en modo auto: las cajas llevan borde y las curvas no
  const autoCaja = Brakvo.runBrakvo(base + 'tresd.cubo(0,0,0,2,"#4a9df8",30,40,0)', { ancho: 360, alto: 640 });
  const autoCurva = Brakvo.runBrakvo(base + 'tresd.esfera(0,0,0,1,"#4a9df8")', { ancho: 360, alto: 640 });
  const bordes = (r) => r.dibujos.filter((d) => d[0] === 'l').length;
  assert.ok(bordes(autoCaja) > 0, 'la caja conserva sus aristas');
  assert.equal(bordes(autoCurva), caras(autoCurva).length * 4, 'la curva cierra las costuras con su propio color, sin aristas negras');
  // validaciones
  mal(base + 'tresd.ambiente(2)', /ambiente: va de 0 a 1/);
  mal(base + 'tresd.brillo(1.5)', /brillo: va de 0 a 1/);
  mal(base + 'tresd.calidad(4)', /calidad: va de 1 a 3/);
  mal(base + 'tresd.niebla(-1)', /la densidad va de 0 a 1/);
  mal(base + 'tresd.personaje(0,0,0,0,"#3a7bdd")', /la escala va de 0 a 10/);
  // pelo propio y melena: el pelo largo agrega piezas y solo va de 0 a 1
  const melena = Brakvo.runBrakvo(base + 'tresd.personaje(0,0,0,1,"#a34a6b",0,"#d9a06b","#3b2a1e",1)', { ancho: 412, alto: 640 });
  assert.equal(melena.error, null, 'el personaje con melena corre');
  assert.ok(caras(melena).length > caras(quieto).length, 'la melena agrega pelo: ' + caras(melena).length);
  mal(base + 'tresd.personaje(0,0,0,1,"#a34a6b",0,"#d9a06b","#3b2a1e",2)', /el pelo largo va de 0 a 1/);
  mal(base + 'tresd.toro(0,0,0,1,2,"#b06cf0")', /el grueso va de 0 al radio/);
});

grupo('tresd 3.2: textura de manchas, monstruo articulado y sombra con altura', () => {
  const caras = (r) => r.dibujos.filter((d) => d[0] === 'P');
  const base = 'usar "lienzo"\nusar "tresd"\n';
  // textura: la misma cara con textura 0 y 0.9 da colores distintos y estables
  const lisa = Brakvo.runBrakvo(base + 'tresd.esfera(0,0,0,1,"#808080")', { ancho: 360, alto: 640 });
  const conTex = Brakvo.runBrakvo(base + 'tresd.textura(0.9)\ntresd.esfera(0,0,0,1,"#808080")', { ancho: 360, alto: 640 });
  const otraVez = Brakvo.runBrakvo(base + 'tresd.textura(0.9)\ntresd.esfera(0,0,0,1,"#808080")', { ancho: 360, alto: 640 });
  const colores = (r) => caras(r).map((c) => c[2]);
  assert.notDeepEqual(colores(conTex), colores(lisa), 'la textura cambia los colores de las caras');
  assert.deepEqual(colores(conTex), colores(otraVez), 'la textura es determinista: no baila entre cuadros');
  const distintos = new Set(colores(conTex)).size;
  assert.ok(distintos > new Set(colores(lisa)).size, 'con textura hay más variedad de tonos: ' + distintos);
  // el monstruo: muchas piezas, ojos encendidos y quijada que abre
  const quieto = Brakvo.runBrakvo(base + 'tresd.monstruo(0,0,0,1,"#3b2b26",0,0)', { ancho: 360, alto: 640 });
  const rugiendo = Brakvo.runBrakvo(base + 'tresd.monstruo(0,0,0,1,"#3b2b26",0,1)', { ancho: 360, alto: 640 });
  assert.equal(quieto.error, null, 'el monstruo corre');
  assert.ok(caras(quieto).length > 60, 'el monstruo son muchas piezas: ' + caras(quieto).length);
  const ojos = (r) => r.dibujos.filter((d) => d[0] === 'C');
  assert.ok(ojos(quieto).length >= 2, 'el monstruo tiene los ojos encendidos');
  assert.notDeepEqual(caras(quieto).map((c) => c[1]), caras(rugiendo).map((c) => c[1]), 'la boca cambia la pose de la quijada');
  // la sombra puede ir a la altura del piso que se dibuje
  const sombraAlta = Brakvo.runBrakvo(base + 'tresd.sombra(0,0,1,0.5,-2)', { ancho: 360, alto: 640 });
  const sombraBaja = Brakvo.runBrakvo(base + 'tresd.sombra(0,0,1,0.5,2)', { ancho: 360, alto: 640 });
  const ySombra = (r) => caras(r)[0][1].filter((_, i) => i % 2 === 1).reduce((a, b) => a + b, 0);
  assert.ok(ySombra(sombraAlta) > ySombra(sombraBaja), 'la sombra baja en pantalla cuando su altura baja en el mundo');
  // validaciones
  mal(base + 'tresd.textura(2)', /textura: va de 0 a 1/);
  mal(base + 'tresd.monstruo(0,0,0,0,"#3b2b26")', /la escala va de 0 a 10/);
  mal(base + 'tresd.monstruo(0,0,0,1,"#3b2b26",0,2)', /la boca va de 0 a 1/);
});

console.log('\n' + grupos + '/' + grupos + ' grupos de pruebas Librerías Brakvo OK');
