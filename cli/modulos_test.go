// © 2026 Israel Requena Arzuaga. Todos los derechos reservados.
package main

import (
	"bytes"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
)

func runModErr(t *testing.T, src, patron string) {
	t.Helper()
	var out bytes.Buffer
	_, err := runSource(src, &out, &out, nil)
	if err == nil || !strings.Contains(err.Error(), patron) {
		t.Fatalf("src=%q err=%v out=%q; esperaba error con %q", src, err, out.String(), patron)
	}
}

func runModBase(t *testing.T, src, baseDir, baseFile string) (string, error) {
	t.Helper()
	var out bytes.Buffer
	caps := capabilities{baseDir: baseDir, baseFile: baseFile}
	_, err := runSourceCaps(src, &out, &out, nil, caps)
	return out.String(), err
}

// Catálogo idéntico al del motor JS (docs/brakvo-engine.js): 1509 módulos,
// mismos nombres ES/EN y mismo conjunto de funciones por módulo.
func TestModulosCatalogoParidadJS(t *testing.T) {
	registerLibs()
	if len(libDefs) != 1511 {
		t.Fatalf("módulos=%d, esperaba 1511", len(libDefs))
	}
	esperadoES := []string{"matematicas", "texto", "listas", "mapas", "fechas", "json",
		"aleatorio", "estadistica", "dinero", "validacion", "colores", "utilidades", "creacion", "assets", "juegos3d", "apps", "voz", "pagos", "nube", "comunidad", "patrones", "datos", "vectores", "csv", "hash",
		"graficas-matematicas", "motor-juegos", "ultra", "fisica", "sonido", "formularios", "base-datos", "mapas-lugares", "nube-funciones", "malla-continua", "animacion-huesos", "ik", "cara-viva", "fisica-secundaria", "exportar", "conjuntos", "colas", "pilas", "grafos", "busqueda", "geometria", "matrices", "fracciones", "unidades", "duracion",
		"expresiones", "xml", "codificacion", "compresion", "cache", "indices", "limpieza", "series", "consultas", "urls", "html", "markdown", "rutas-web", "estado-web", "tablas", "notificaciones", "accesibilidad", "seo", "almacenamiento", "facturas", "clientes", "ventas", "impuestos", "nomina", "prestamos",
		"presupuestos", "citas", "envios", "inventario", "animacion", "particulas", "camara", "iluminacion", "materiales", "texturas", "curvas", "iconos", "degradados", "ruido", "colisiones", "niveles", "enemigos", "misiones", "puntuacion", "controles", "guardado", "dialogos", "mochila", "cuestionarios", "tarjetas-estudio", "idiomas", "geografia", "musica", "despliegue", "monitoreo", "registros", "limites", "copias", "numeros-primos", "combinatoria", "probabilidad", "numeros-complejos", "polinomios", "interpolacion", "ecuaciones", "logaritmos", "trigonometria", "aritmetica-modular", "palindromos", "anagramas", "distancia-texto", "slug", "plantillas-texto", "fechas-relativas", "calendarios", "zonas-horarias", "cronometros", "temporizadores", "eventos", "observadores", "reintentos", "limitadores", "memoizacion", "inmutables", "comparadores", "ordenamiento", "rangos", "intervalos", "arboles", "monticulos", "listas-enlazadas", "bits", "bytes", "tamanos", "identificadores", "uuid", "contrasenas", "aleatorio-semilla", "barajar", "muestreo", "permutaciones", "subconjuntos", "logica", "booleanos", "tipos", "errores", "resultados", "opciones", "yaml", "toml", "ini", "env-datos", "tsv", "json-lineas", "binario", "flotantes", "enteros", "fechas-iso", "duraciones-iso", "monedas-datos", "paises", "idiomas-datos", "codigos-postales-pr", "telefonos-datos", "correos-datos", "normalizacion", "deduplicacion", "agrupacion", "pivotes", "histogramas", "percentiles", "correlacion", "regresion", "promedios-moviles", "deteccion-atipicos", "escalado", "codificacion-categorica", "muestreo-datos", "division-datos", "validacion-esquemas", "migraciones", "versiones-datos", "dif-datos", "fusion-datos", "arboles-decision", "clasificacion", "agrupamiento-kmedias", "vecinos-cercanos", "mineria-texto", "frecuencias-palabras", "sentimientos", "resumen-texto", "extraccion-entidades", "tablas-extra", "rutas-datos", "cifrado-simple", "sumas-verificacion", "codigos-barras", "cookies", "sesiones", "encabezados", "cors", "seguridad-web", "contrasenas-web", "tokens", "jwt-util", "subida-archivos", "imagenes-web", "videos-web", "audio-web", "fuentes-web", "temas", "modo-oscuro", "responsive", "rejillas-css", "flexbox", "animaciones-css", "transiciones", "sombras-css", "bordes", "espaciado", "tipografia", "iconos-web", "menus", "migas-pan", "paginacion", "buscadores-web", "filtros-web", "carruseles", "modales", "pestanas", "acordeones", "tarjetas-ui", "botones-ui", "alertas-ui", "progreso-ui", "estrellas-ui", "precios-ui", "carrito-ui", "registro-ui", "inicio-sesion-ui", "perfil-ui", "comentarios-ui", "reacciones", "compartir", "meta-etiquetas", "sitemap", "pwa", "contabilidad", "libro-mayor", "balances", "flujo-caja", "cuentas-cobrar", "cuentas-pagar", "cotizaciones", "ordenes-compra", "recibos", "notas-credito", "descuentos", "cupones", "promociones", "fidelidad", "referidos", "comisiones", "propinas", "repartos", "margenes", "punto-equilibrio", "roi", "depreciacion", "activos", "pasivos", "patrimonio", "ratios-financieros", "metas-ahorro", "deudas", "tarjetas-credito", "hipotecas", "alquileres", "bienes-raices", "empleados", "turnos", "asistencia", "vacaciones", "evaluaciones", "reclutamiento", "capacitacion", "segmentacion-clientes", "embudos", "campanas", "correo-mercadeo", "resenas", "encuestas", "soporte", "tickets", "garantias", "devoluciones", "proveedores", "paletas", "armonias-color", "contraste", "sombras-3d", "reflejos", "refraccion", "niebla", "cielo", "atardecer", "estrellas", "nubes", "lluvia", "nieve", "fuego", "humo", "agua", "olas", "rios", "montanas", "hierba", "cristales", "metales", "madera", "marmol", "piel-material", "tela-material", "cabello-material", "ojos-material", "esferas", "cilindros", "conos", "toros", "cajas-3d", "prismas", "piramides", "extrusiones", "tubos-extra", "superficies", "terrenos-extra", "islas", "cuevas", "edificios", "casas", "puentes", "caminos", "vehiculos-3d", "rostros", "manos", "poses", "expresiones-faciales", "jugadores", "equipos", "turnos-juego", "dados", "cartas", "barajas", "tableros", "ajedrez-util", "damas-util", "domino", "bingo", "loteria-util", "ruleta", "tragamonedas-util", "rompecabezas", "sopa-letras", "crucigramas", "memoria-juego", "trivia-juego", "plataformas-util", "saltos", "gravedad-extra", "proyectiles", "armas-juego", "armaduras", "pociones", "magia-juego", "habilidades", "experiencia", "rangos-juego", "logros", "clasificaciones", "torneos", "ligas", "temporadas", "recompensas", "monedas-juego", "tienda-juego", "crafteo", "recetas-juego", "granjas-juego", "ciudades-juego", "carreras-util", "vehiculos-juego", "futbol-util", "baloncesto-util", "boxeo-util", "oleadas", "jefes", "trampas", "matematicas-escolar", "aritmetica", "fracciones-escolar", "geometria-escolar", "algebra-escolar", "lectura", "escritura", "ortografia", "gramatica-es", "vocabulario", "ingles-basico", "verbos-ingles", "pronunciacion-util", "historia-pr", "historia-mundial", "ciencias", "biologia", "quimica", "fisica-escolar", "astronomia", "planetas", "cuerpo-humano", "salud-escolar", "nutricion", "ejercicios-salud", "arte-educacion", "dibujo-util", "colores-educacion", "musica-escolar", "ritmo", "notas-musicales", "acordes", "escalas-musicales", "programacion-ninos", "logica-ninos", "memoria-estudio", "concentracion", "habitos-estudio", "horarios-clase", "notas-escolar", "promedios-escolar", "asistencia-escolar", "tareas", "examenes-util", "rubricas", "certificados-util", "progreso-curso", "becas-util", "cursos", "carreras-profesionales", "servidores-util", "dominios", "dns-util", "certificados-nube", "balanceo", "escalado-nube", "contenedores-util", "imagenes-contenedor", "orquestacion-util", "colas-nube", "eventos-nube", "webhooks-util", "api-util", "rest-util", "graphql-util", "autenticacion-nube", "autorizacion", "roles-nube", "permisos", "claves-api", "secretos-util", "cifrado-nube-util", "copias-extra", "restauracion", "migraciones-nube", "bases-nube", "cache-nube", "cdn-util", "almacenamiento-nube", "archivos-nube", "imagenes-nube", "correos-nube", "facturacion-nube", "notificaciones-nube", "trabajos-fondo", "cron-util", "programacion-tareas", "alertas-nube", "metricas", "trazas", "errores-nube", "costos-nube", "presupuestos-nube", "regiones", "latencias", "disponibilidad", "seguridad-nube", "cortafuegos-util", "cuotas", "variables-entorno", "compatibilidad-total", "componentes", "concurrencia", "estilo-matematico", "interop", "correos", "documentos-word", "hojas-excel", "presentaciones", "pdf", "convertir-documentos", "secuencia-fibonacci", "secuencia-lucas", "secuencia-tribonacci", "secuencia-padovan", "secuencia-pell", "secuencia-jacobsthal", "secuencia-catalan", "numeros-triangulares", "numeros-cuadrados", "numeros-cubicos", "numeros-pentagonales", "numeros-hexagonales", "numeros-tetraedricos", "potencias-de-dos", "potencias-de-tres", "secuencia-factorial", "secuencia-primorial", "numeros-de-mersenne", "numeros-de-fermat", "secuencia-recaman", "secuencia-stern", "secuencia-particiones", "numeros-de-bell", "secuencia-motzkin", "constante-pi", "constante-e", "constante-tau", "numero-aureo", "raiz-de-dos", "raiz-de-tres", "constante-de-euler-mascheroni", "constante-de-catalan", "constante-de-apery", "constante-de-khinchin", "numero-plastico", "constante-de-feigenbaum", "constante-de-champernowne", "constante-de-mills", "base-dos", "base-tres", "base-cuatro", "base-cinco", "base-seis", "base-siete", "base-ocho", "base-nueve", "base-once", "base-doce", "base-dieciseis", "base-veinte", "base-treinta-y-dos", "base-treinta-y-seis", "suavizado-cuadratico-entrada", "suavizado-cuadratico-salida", "suavizado-cuadratico-ambos", "suavizado-cubico-entrada", "suavizado-cubico-salida", "suavizado-cubico-ambos", "suavizado-seno-entrada", "suavizado-seno-salida", "suavizado-seno-ambos", "suavizado-exponencial-salida", "suavizado-circular-salida", "suavizado-rebote-salida", "suavizado-elastico-salida", "suavizado-retroceso-salida", "figura-circulo", "figura-elipse", "figura-triangulo-equilatero", "figura-rectangulo", "figura-rombo", "figura-trapecio", "figura-pentagono-regular", "figura-hexagono-regular", "figura-octagono-regular", "figura-sector-circular", "solido-esfera", "solido-cilindro", "solido-cono", "solido-cubo", "solido-piramide-cuadrada", "solido-toro", "conversion-millas-kilometros", "conversion-pies-metros", "conversion-pulgadas-centimetros", "conversion-libras-kilogramos", "conversion-galones-litros", "conversion-fahrenheit-celsius", "distribucion-normal", "distribucion-exponencial", "distribucion-poisson", "distribucion-uniforme", "distribucion-laplace", "distribucion-logistica", "distribucion-cauchy", "distribucion-weibull", "distribucion-gamma", "distribucion-beta", "distribucion-geometrica", "distribucion-pareto", "cifrado-cesar-1", "cifrado-cesar-2", "cifrado-cesar-3", "cifrado-cesar-4", "cifrado-cesar-5", "cifrado-cesar-6", "cifrado-cesar-7", "cifrado-cesar-8", "cifrado-cesar-9", "cifrado-cesar-10", "cifrado-cesar-11", "cifrado-cesar-12", "cifrado-cesar-13", "codificacion-base32", "codificacion-base58", "codificacion-base62", "codificacion-base64", "codificacion-base85", "codificacion-base45", "codigo-morse", "texto-binario", "texto-hexadecimal", "texto-octal", "codificacion-url", "entidades-html", "cifrado-rot47", "cifrado-atbash", "texto-braille", "texto-leet", "cifrado-vigenere", "cifrado-afin", "caso-camel", "caso-pascal", "caso-kebab", "caso-serpiente", "caso-constante", "caso-titulo", "caso-oracion", "caso-alternado", "caso-invertido", "caso-tren", "caso-punto", "caso-ruta", "validador-isbn-10", "validador-isbn-13", "validador-issn", "validador-imei", "validador-mac", "validador-uuid", "validador-ipv4", "validador-ipv6", "validador-iban", "validador-vin", "validador-isin", "validador-ean-8", "validador-doi", "validador-orcid", "ordenamiento-burbuja", "ordenamiento-insercion", "ordenamiento-seleccion", "ordenamiento-mezcla", "ordenamiento-rapido", "ordenamiento-monticulo", "ordenamiento-concha", "ordenamiento-conteo", "ordenamiento-radix", "ordenamiento-cubetas", "ordenamiento-gnomo", "ordenamiento-coctel", "ordenamiento-peine", "ordenamiento-panqueque", "busqueda-lineal", "busqueda-binaria", "busqueda-salto", "busqueda-interpolacion", "busqueda-exponencial", "busqueda-fibonacci", "busqueda-ternaria", "busqueda-centinela", "crc-32", "crc-16", "adler-32", "fnv1a-32", "fnv1-32", "djb2", "sdbm", "jenkins", "murmur3-32", "fletcher-16", "xxhash-32", "fecha-americana", "fecha-europea", "fecha-larga", "fecha-rfc-2822", "fecha-unix", "fecha-juliana", "fecha-ordinal", "hora-12-horas", "semana-iso", "etiqueta-enlace", "etiqueta-imagen", "etiqueta-boton", "etiqueta-entrada", "etiqueta-formulario", "etiqueta-tabla", "etiqueta-lista", "etiqueta-lista-ordenada", "etiqueta-titulo", "etiqueta-parrafo", "etiqueta-division", "etiqueta-seccion", "etiqueta-articulo", "etiqueta-encabezado-pagina", "etiqueta-pie-pagina", "etiqueta-navegacion", "etiqueta-principal", "etiqueta-lateral", "etiqueta-figura", "etiqueta-video", "etiqueta-audio", "etiqueta-lienzo", "etiqueta-seleccion", "etiqueta-area-texto", "estado-http-200", "estado-http-201", "estado-http-204", "estado-http-301", "estado-http-302", "estado-http-304", "estado-http-308", "estado-http-400", "estado-http-401", "estado-http-403", "estado-http-404", "estado-http-405", "estado-http-409", "estado-http-418", "estado-http-422", "estado-http-429", "estado-http-500", "estado-http-502", "estado-http-503", "estado-http-504", "tipo-mime-html", "tipo-mime-css", "tipo-mime-javascript", "tipo-mime-json", "tipo-mime-png", "tipo-mime-jpeg", "tipo-mime-gif", "tipo-mime-svg", "tipo-mime-webp", "tipo-mime-pdf", "tipo-mime-texto", "tipo-mime-csv", "tipo-mime-xml", "tipo-mime-mp4", "tipo-mime-mp3", "tipo-mime-zip", "cabecera-content-type", "cabecera-cache-control", "cabecera-accept", "cabecera-authorization", "cabecera-user-agent", "cabecera-referer", "cabecera-host", "cabecera-origin", "cabecera-content-length", "cabecera-etag", "cabecera-location", "cabecera-set-cookie", "cabecera-accept-language", "cabecera-if-none-match", "metodo-http-get", "metodo-http-post", "metodo-http-put", "metodo-http-patch", "metodo-http-delete", "metodo-http-head", "metodo-http-options", "metodo-http-trace", "propiedad-css-color", "propiedad-css-fondo", "propiedad-css-margen", "propiedad-css-relleno", "propiedad-css-ancho", "propiedad-css-alto", "propiedad-css-fuente", "propiedad-css-tamano-fuente", "propiedad-css-borde-redondeado", "propiedad-css-opacidad", "aria-etiqueta", "aria-etiquetado-por", "aria-descrito-por", "aria-oculto", "aria-expandido", "aria-marcado", "aria-seleccionado", "aria-deshabilitado", "panaderia", "restaurante", "cafeteria", "barberia", "salon-belleza", "taller-mecanico", "lavanderia", "farmacia", "ferreteria", "colmado", "tienda-ropa", "joyeria", "floreria", "gimnasio", "hotel-pequeno", "servicio-limpieza", "plomeria", "electricista", "jardineria", "fotografia", "diseno-web", "food-truck", "reposteria", "veterinaria", "costo-receta", "rendimiento-cocina", "ocupacion-hotelera", "ingreso-por-habitacion", "costo-adquisicion-cliente", "valor-vida-cliente", "rotacion-inventario", "dias-inventario", "costo-envio-peso", "comision-tarjeta", "descuento-volumen", "precio-mayorista", "alquiler-comercial", "costo-empleado", "hora-facturable", "comision-fija-por-venta", "comision-escalonada", "comision-doble-nivel", "oferta-2x1", "segunda-mitad-precio", "descuento-cantidad", "descuento-pronto-pago", "recargo-tardio", "precio-paquete", "suscripcion-anual", "prueba-gratis", "pago-referido", "prestamo-12-meses", "prestamo-24-meses", "prestamo-36-meses", "prestamo-48-meses", "prestamo-60-meses", "prestamo-72-meses", "ahorro-6-meses", "ahorro-12-meses", "ahorro-24-meses", "ahorro-36-meses", "ahorro-60-meses", "fondo-emergencia", "presupuesto-alquiler", "presupuesto-nomina", "presupuesto-mercadeo", "presupuesto-inventario", "presupuesto-servicios", "presupuesto-transporte", "presupuesto-seguros", "presupuesto-equipo", "presupuesto-capacitacion", "presupuesto-impuestos", "presupuesto-mantenimiento", "presupuesto-eventos", "inventario-perecedero", "inventario-congelado", "inventario-seco", "inventario-ropa", "inventario-electronica", "inventario-herramientas", "inventario-limpieza", "inventario-oficina", "inventario-bebidas", "inventario-cosmeticos", "inventario-repuestos", "inventario-mascotas", "nomina-semanal", "nomina-quincenal", "nomina-mensual", "horas-extra", "precio-99", "precio-redondo", "precio-ancla", "precio-premium", "embudo-correo", "embudo-redes", "embudo-tienda", "embudo-llamadas", "paleta-tono-rojo", "paleta-tono-naranja", "paleta-tono-amarillo", "paleta-tono-lima", "paleta-tono-verde", "paleta-tono-turquesa", "paleta-tono-cian", "paleta-tono-azul", "paleta-tono-violeta", "paleta-tono-magenta", "paleta-complementaria", "paleta-analoga", "paleta-triadica", "paleta-tetradica", "paleta-dividida", "paleta-monocromatica", "paleta-cuadrada", "paleta-doble-complementaria", "suavizado-cuadratica-entrada", "suavizado-cuadratica-salida", "suavizado-cuadratica-ambas", "suavizado-cubica-entrada", "suavizado-cubica-salida", "suavizado-cubica-ambas", "efecto-seno-entrada", "efecto-seno-salida", "suavizado-seno-ambas", "suavizado-exponencial-entrada", "efecto-exponencial-salida", "efecto-circular-salida", "efecto-retroceso-salida", "efecto-rebote-salida", "suavizado-elastica-salida", "forma-estrella", "forma-corazon", "forma-poligono-regular", "forma-engranaje", "forma-flecha", "forma-rayo", "forma-gota", "forma-luna-creciente", "forma-flor", "forma-hoja", "forma-escudo", "forma-corona", "forma-diamante", "forma-espiral", "patron-puntos", "patron-rayas", "patron-cuadricula", "patron-rombos", "patron-hexagonos", "patron-ladrillos", "patron-chevron", "patron-ondas", "patron-cruces", "patron-triangulos", "material-oro", "material-plata", "material-cobre", "material-bronce", "material-cromo", "material-vidrio", "material-hielo", "material-goma", "material-cuero", "material-ceramica", "material-hormigon", "material-arena", "material-obsidiana", "material-perla", "luz-amanecer", "luz-manana", "luz-mediodia", "luz-tarde", "luz-atardecer", "luz-crepusculo", "luz-noche", "luz-tormenta", "gradiente-amanecer", "gradiente-oceano", "gradiente-bosque", "gradiente-desierto", "gradiente-aurora", "gradiente-lava", "gradiente-hielo", "gradiente-atardecer-rosa", "textura-vetas-marmol", "textura-anillos-madera", "textura-grano-arena", "textura-nube-suave", "textura-lava-fluida", "textura-cristal-hielo", "textura-tejido-tela", "textura-piedra-rugosa", "proyeccion-perspectiva", "proyeccion-ortografica", "proyeccion-isometrica", "proyeccion-ojo-pez", "proyeccion-panoramica", "dado-d3", "dado-d4", "dado-d6", "dado-d8", "dado-d10", "dado-d12", "dado-d20", "dado-d30", "xp-guerrero", "xp-mago", "xp-arquero", "xp-sanador", "xp-explorador", "xp-alquimista", "xp-bardo", "xp-guardian", "xp-invocador", "xp-artesano", "enemigo-lobo-ceniza", "enemigo-golem-sal", "enemigo-sombra-rio", "enemigo-arana-cristal", "enemigo-cuervo-hueso", "enemigo-sapo-lava", "enemigo-espectro-faro", "enemigo-tortuga-coraza", "enemigo-murcielago-cueva", "enemigo-serpiente-duna", "enemigo-cangrejo-magma", "enemigo-buho-vigia", "jefe-reina-bruma", "jefe-rey-salitre", "jefe-corazon-volcan", "jefe-guardian-faro", "jefe-madre-raices", "jefe-espejo-vacio", "arma-espada-corta", "arma-espada-larga", "arma-hacha-guerra", "arma-lanza", "arma-arco-largo", "arma-ballesta", "arma-daga", "arma-maza", "arma-baston-arcano", "arma-cimitarra", "armadura-tela", "armadura-cuero", "armadura-escamas", "armadura-malla", "armadura-placas", "armadura-obsidiana", "pocion-vida", "pocion-mana", "pocion-velocidad", "pocion-fuerza", "pocion-escudo", "pocion-antidoto", "hechizo-fuego", "hechizo-hielo", "hechizo-rayo", "hechizo-tierra", "hechizo-agua", "hechizo-viento", "hechizo-luz", "hechizo-sombra", "rareza-comun", "rareza-poco-comun", "rareza-rara", "rareza-epica", "rareza-legendaria", "rareza-mitica", "botin-cofre", "botin-jefe", "botin-mazmorra", "mision-caza", "mision-recoleccion", "mision-escolta", "mision-entrega", "mision-exploracion", "mision-defensa", "logro-combate", "logro-exploracion", "logro-coleccion", "logro-velocidad", "logro-artesania", "puntuacion-beisbol", "puntuacion-tenis", "puntuacion-voleibol", "puntuacion-poker", "puntuacion-blackjack", "puntuacion-bolos", "generador-nivel-bosque", "generador-nivel-desierto", "generador-nivel-nieve", "generador-nivel-volcan", "generador-nivel-playa", "generador-nivel-cueva", "generador-nivel-pantano", "palabras-animales-domesticos", "palabras-animales-salvajes", "palabras-aves", "palabras-peces", "palabras-insectos", "palabras-frutas", "palabras-vegetales", "palabras-comidas", "palabras-bebidas", "palabras-cuerpo", "palabras-ropa", "palabras-habitaciones-casa", "palabras-utiles-escuela", "palabras-transporte", "palabras-profesiones", "palabras-clima", "palabras-naturaleza", "palabras-deportes", "palabras-instrumentos", "palabras-tecnologia-basica", "palabras-emociones", "palabras-familia", "palabras-dias-y-meses", "palabras-herramientas", "palabras-mar-y-playa", "palabras-granja", "palabras-espacio", "palabras-colores-basicos", "verbos-irregulares-ingles", "antonimos", "tabla-del-2", "tabla-del-3", "tabla-del-4", "tabla-del-5", "tabla-del-6", "tabla-del-7", "tabla-del-8", "tabla-del-9", "tabla-del-10", "planeta-mercurio", "planeta-venus", "planeta-tierra", "planeta-marte", "planeta-jupiter", "planeta-saturno", "planeta-urano", "planeta-neptuno", "capitales-caribe", "capitales-norte-y-centroamerica", "capitales-america-del-sur", "capitales-europa", "capitales-asia", "capitales-africa", "municipios-metro-pr", "municipios-norte-pr", "municipios-oeste-pr", "municipios-sur-pr", "municipios-este-pr", "municipios-centro-pr", "elementos-ligeros", "elementos-comunes", "elementos-metales-conocidos", "elementos-gases-nobles", "elementos-halogenos", "elementos-alcalinos", "elementos-alcalinoterreos", "elementos-metaloides", "acorde-do-mayor", "acorde-do-menor", "acorde-re-mayor", "acorde-re-menor", "acorde-mi-mayor", "acorde-mi-menor", "acorde-fa-mayor", "acorde-fa-menor", "acorde-sol-mayor", "acorde-sol-menor", "acorde-la-mayor", "acorde-la-menor", "acorde-si-mayor", "acorde-si-menor", "escala-do-mayor", "escala-re-mayor", "escala-mi-mayor", "escala-fa-mayor", "escala-sol-mayor", "escala-la-mayor", "escala-si-mayor", "ejercicios-sumas", "ejercicios-restas", "ejercicios-multiplicaciones", "ejercicios-divisiones", "ejercicios-fracciones", "ejercicios-porcentajes", "ejercicios-ecuaciones", "ejercicios-geometria", "ejercicios-potencias", "ejercicios-raices", "ejercicios-promedios", "ejercicios-secuencias", "sla-99", "sla-99-5", "sla-99-9", "sla-99-95", "sla-99-99", "sla-99-999", "costo-servidor-pequeno", "costo-servidor-mediano", "costo-servidor-grande", "costo-base-datos", "costo-almacenamiento-objetos", "costo-transferencia-salida", "costo-balanceador", "costo-cache", "costo-funciones-sin-servidor", "despliegue-azul-verde", "despliegue-canario", "despliegue-progresivo", "despliegue-recrear", "despliegue-sombra", "despliegue-con-banderas", "escalado-por-cpu", "escalado-por-memoria", "escalado-por-cola", "escalado-por-peticiones", "escalado-por-latencia", "escalado-por-errores", "balanceo-round-robin", "balanceo-menos-conexiones", "balanceo-hash-ip", "balanceo-ponderado", "balanceo-aleatorio-con-semilla", "balanceo-menor-latencia", "estrategia-cache-aside", "cache-lectura-directa", "cache-escritura-directa", "cache-escritura-diferida", "cache-escritura-alrededor", "cache-con-ttl", "respaldo-completo", "respaldo-incremental", "respaldo-diferencial", "respaldo-espejo", "respaldo-3-2-1", "respaldo-instantaneas", "metrica-latencia-p95", "metrica-tasa-errores", "metrica-uso-cpu-servidor", "metrica-uso-memoria-servidor", "metrica-uso-disco", "metrica-conexiones-activas", "metrica-profundidad-cola", "metrica-peticiones-por-segundo", "metrica-saturacion-hilos", "metrica-tiempo-respuesta-db", "cola-fifo", "cola-de-prioridad", "cola-con-retraso", "cola-de-muertos",
		"cola-publicacion-suscripcion", "cola-por-lotes", "limite-por-minuto", "limite-por-hora", "limite-por-dia", "limite-ventana-deslizante",
		"limite-cubeta-tokens", "limite-cubeta-fugas", "region-norte-nube", "region-sur-nube", "region-este-nube", "region-oeste-nube",
		"region-central-nube", "multirregion", "cabeceras-seguridad", "politica-contrasenas", "expiracion-tokens", "rotacion-claves",
		"cifrado-en-transito", "lista-permitidos-ip", "presupuesto-mensual-nube", "alerta-gasto-50-porciento", "alerta-gasto-80-porciento", "alerta-gasto-100-porciento",
		"pronostico-gasto-nube", "alerta-anomalia-costo", "reintento-exponencial", "reintento-lineal", "reintento-fijo", "reintento-con-variacion",
		"cortocircuito", "tiempo-espera-servicio", "chequeo-salud", "sonda-listo", "sonda-vivo", "drenaje-conexiones",
		"apagado-ordenado", "versionado-api-url", "versionado-api-cabecera", "deprecacion-api", "medidas-cocina", "medidas-hogar",
		"temperatura-cotidiana", "tiempo-cocina", "porcentajes-cotidianos", "proporciones-receta", "velocidad-viaje", "consumo-gasolina",
		"distancias-mapa", "coordenadas-gps", "reloj-24h", "calendario-lunar-practico", "amanecer-atardecer", "indice-calor",
		"sensacion-frio", "punto-rocio", "lluvia-medidas", "viento-escala", "presion-atmosferica", "mareas-practicas",
		"fases-sueno", "hidratacion-diaria", "pasos-actividad", "ritmo-corredor", "energia-hogar", "foto-exposicion",
		"foto-distancia-focal", "foto-profundidad-campo", "foto-resolucion-impresion", "video-tasa-bits", "video-resoluciones", "pantalla-aspecto",
		"color-rgb-hsl-practico", "texto-sobre-fondo", "paleta-foto-temperatura", "impresion-papel", "foto-tamanos-redes", "miniatura-video",
		"audio-niveles-db", "audio-frecuencias-notas", "audio-muestreo", "luz-lumenes-hogar", "sombra-solar", "cartel-letras",
		"foto-encuadre-tercios", "video-cuadros-segundo", "imagen-peso-archivo", "color-imprenta-cmyk", "pantalla-ppi", "foto-regla-sunny16",
		"beisbol-estadisticas", "baloncesto-tiros", "futbol-puntos-liga", "voleibol-marcador", "tenis-marcador", "golf-handicap-practico",
		"boliche-puntuacion", "domino-parejas-pr", "baraja-espanola-puntos", "ajedrez-reloj", "carrera-5k-plan", "maraton-ritmos", "ciclismo-velocidad", "natacion-ritmo", "boxeo-cronometro-asaltos", "artes-marciales-cinturones", "pesca-medidas", "senderismo-ruta", "camping-equipo-peso", "kayak-remada", "surf-olas-practico", "patineta-trucos-puntos", "curva-niveles-rpg", "llave-eliminacion-directa", "liga-calendario-partidos", "calendario-contenido-redes", "texto-redes-limites", "hashtags-utiles", "enlaces-codigo-corto", "formulario-solicitud-servicio", "accesibilidad-lectura-web", "accesibilidad-teclado", "contraste-botones-web", "imagenes-alt-texto", "video-subtitulos-tiempos", "audio-podcast-web", "boletin-correo-asuntos", "pagina-aterrizaje-secciones", "moderacion-comentarios-web", "reservas-mesa-web", "menu-restaurante-web", "catalogo-productos-web", "opiniones-clientes-web", "preguntas-frecuentes-web", "enlace-direccion-mapa", "enlace-mensaje-comercio", "qr-contenido-practico", "vcard-contacto", "calendario-evento-web", "encuesta-rapida-web", "finanzas-presupuesto-503020", "finanzas-fondo-emergencia", "finanzas-interes-compuesto", "finanzas-tarjeta-pago-minimo", "finanzas-credito-utilizacion", "comercio-ivu-pr", "pago-movil-pr-registro", "comercio-precio-venta-local", "comercio-inventario-reorden", "comercio-turnos-empleados-horas", "comercio-nomina-horas-extra", "cuenta-grupo-restaurante", "finanzas-alquiler-vs-comprar", "finanzas-auto-costo-milla", "finanzas-seguro-deducible", "comercio-citas-recordatorio", "comercio-lista-espera", "comercio-entrega-zonas-pr", "horario-negocio-semana", "finanzas-metas-viaje", "finanzas-deuda-bola-nieve", "finanzas-deuda-avalancha", "comercio-descuento-volumen", "comercio-costo-receta-venta", "comercio-feria-artesanal", "municipios-pr-coordenadas", "municipios-pr-distancias", "playas-pr-datos", "montanas-pr-datos", "clima-escala-huracan", "clima-lluvia-acumulada", "astro-fase-lunar-datos", "astro-planetas-datos", "astro-constelaciones-mes", "astro-eclipses-conceptos", "mapas-rumbo-compas", "mapas-escala-distancia", "documentos-lista-verificacion", "documentos-vencimientos", "hogar-despensa-caducidad", "hogar-lista-compra", "hogar-consumo-agua", "hogar-limpieza-calendario", "hogar-plantas-riego", "hogar-mascotas-edad", "hogar-mascotas-comida", "viajes-equipaje-peso", "ciudades-diferencia-horaria", "viajes-presupuesto-diario", "datos-telefonos-pr-area", "salud-imc-educativo", "salud-frecuencia-cardiaca-zonas", "salud-calorias-mantenimiento", "salud-proteina-diaria", "fitness-repeticion-maxima", "fitness-volumen-entrenamiento", "fitness-flexiones-progreso", "fitness-estiramientos-tiempos", "cocina-temperaturas-horno", "cocina-tiempos-coccion", "cocina-sustituciones", "cocina-pesos-ingredientes", "musica-tempo-bpm", "musica-compases", "musica-afinacion-instrumentos", "musica-transponer-notas", "musica-escala-mayor-notas", "musica-lectura-ritmica", "idiomas-saludos-viaje", "geografia-capitales-caribe", "historia-fechas-pr", "ciencias-diluciones-laboratorio", "matematicas-dinero-escolar", "lectura-velocidad-libros", "nube-respaldo-fotos", "nube-archivos-plan", "nube-sincronizacion-conflictos", "nube-carpetas-organizacion", "nube-nombres-archivo-seguros", "productividad-lista-tareas-prioridad", "productividad-pomodoro-plan", "productividad-bloques-tiempo", "productividad-reunion-agenda", "productividad-notas-accion", "documentos-carta-formal", "documentos-resume-secciones", "documentos-recibo-digital", "documentos-acuerdo-simple-lista", "nube-correo-archivo-busqueda", "nube-calendario-respaldo-ics", "nube-contactos-respaldo", "racional", "graficas-svg", "enteros-grandes", "lienzo", "tresd"}
	esperadoEN := []string{"math", "text", "lists", "maps", "dates", "json",
		"random", "stats", "money", "validation", "colors", "utils", "creation", "assets", "games3d", "apps", "voice", "payments", "cloud", "community", "patterns", "data", "vectors", "csv", "hash",
		"math-graphics", "game-engine", "ultra", "physics", "sound", "forms", "database", "places", "cloud-functions", "continuous-mesh", "bone-animation", "inverse-kinematics", "living-face", "secondary-physics", "export", "sets", "queues", "stacks", "graphs", "searching", "geometry", "matrix", "fractions", "units", "duration",
		"regex", "xml", "encoding", "compression", "cache", "indexes", "data-cleaning", "time-series", "queries", "urls", "html-tools", "markdown", "web-routes", "web-state", "tables", "notifications", "accessibility", "seo", "storage", "invoices", "customers", "sales", "taxes", "payroll", "loans",
		"budgets", "appointments", "shipping", "inventory", "animation", "particles", "camera", "lighting", "materials", "textures", "curves", "icons", "gradients", "noise", "collisions", "levels", "enemies", "quests", "scoring", "controls", "save-game", "dialogues", "backpack", "quizzes", "flashcards", "languages", "geography", "music-theory", "deployment", "monitoring", "logging", "rate-limits", "backups", "prime-numbers", "combinatorics", "probability", "complex-numbers", "polynomials", "interpolation", "equations", "logarithms", "trigonometry", "modular-arithmetic", "palindromes", "anagrams", "text-distance", "slugs", "text-templates", "relative-dates", "calendars", "time-zones", "stopwatches", "timers", "events", "observers", "retries", "throttlers", "memoization", "immutables", "comparators", "sorting", "ranges", "intervals", "trees", "heaps", "linked-lists", "bitwise", "byte-utils", "sizes", "identifiers", "uuid-tools", "password-tools", "seeded-random", "shuffling", "sampling", "permutations", "subsets", "logic", "booleans", "type-checks", "error-tools", "results", "options", "yaml-tools", "toml-tools", "ini-tools", "env-files", "tsv-tools", "json-lines", "binary-data", "floats", "integers", "iso-dates", "iso-durations", "currency-data", "countries", "language-data", "pr-zip-codes", "phone-data", "email-data", "normalization", "deduplication", "grouping", "pivots", "histograms", "percentiles", "correlation", "regression", "moving-averages", "outlier-detection", "scaling", "categorical-encoding", "data-sampling", "data-splitting", "schema-validation", "migrations", "data-versions", "data-diff", "data-merge", "decision-trees", "classification", "kmeans-clustering", "nearest-neighbors", "text-mining", "word-frequencies", "sentiment-basics", "text-summary", "entity-extraction", "table-tools", "data-paths", "simple-cipher", "checksums", "barcodes", "web-cookies", "sessions", "headers", "cors-tools", "web-security", "web-passwords", "web-tokens", "jwt-tools", "file-uploads", "web-images", "web-videos", "web-audio", "web-fonts", "themes", "dark-mode", "responsive-tools", "css-grids", "flexbox-tools", "css-animations", "css-transitions", "css-shadows", "css-borders", "css-spacing", "typography", "web-icons", "web-menus", "breadcrumbs", "pagination", "web-search-box", "web-filters", "carousels", "modals", "ui-tabs", "accordions", "ui-cards", "ui-buttons", "ui-alerts", "ui-progress", "ui-stars", "ui-pricing", "ui-cart", "ui-signup", "ui-login", "ui-profile", "ui-comments", "reactions", "sharing", "meta-tags", "sitemap-tools", "pwa-tools", "accounting", "ledger", "balance-sheets", "cash-flow", "accounts-receivable", "accounts-payable", "quotes", "purchase-orders", "receipts", "credit-notes", "discounts", "coupons", "promotions", "loyalty", "referrals", "commissions", "tips", "deliveries", "margins", "break-even", "roi-tools", "depreciation", "financial-assets", "liabilities", "equity", "financial-ratios", "savings-goals", "debts", "credit-cards", "mortgages", "rentals", "real-estate", "employees", "shifts", "attendance", "vacations", "evaluations", "recruiting", "training", "customer-segments", "funnels", "campaigns", "email-marketing", "reviews", "surveys", "support", "support-tickets", "warranties", "returns", "suppliers", "palettes", "color-harmonies", "contrast-tools", "shadows-3d", "reflections", "refraction", "fog", "sky", "sunset", "stars", "clouds", "rain", "snow", "fire", "smoke", "water", "ocean-waves", "rivers", "mountains", "grass", "crystals", "metals", "wood", "marble", "skin-material", "cloth-material", "hair-material", "eye-material", "spheres", "cylinders", "cones", "torus-shapes", "boxes-3d", "prisms", "pyramids", "extrusions", "extra-tubes", "surfaces", "extra-terrains", "islands", "caves", "buildings", "houses", "bridges", "paths", "vehicles-3d", "faces", "hands", "body-poses", "facial-expressions", "players", "teams", "game-turns", "dice", "cards", "decks", "boards", "chess-utils", "checkers-utils", "dominoes", "bingo-game", "lottery-utils", "roulette", "slot-machine-utils", "puzzles", "word-search", "crosswords", "memory-game", "trivia-game", "platformer-utils", "jumps", "extra-gravity", "projectiles", "game-weapons", "armor", "potions", "game-magic", "skills", "experience", "game-ranks", "achievements", "leaderboards", "tournaments", "leagues", "seasons", "rewards", "game-coins", "game-shop", "crafting", "game-recipes", "farming-game", "city-game", "racing-utils", "game-vehicles", "soccer-utils", "basketball-utils", "boxing-utils", "waves", "bosses", "traps", "school-math", "arithmetic", "school-fractions", "school-geometry", "school-algebra", "reading", "writing", "spanish-spelling", "spanish-grammar", "vocabulary", "basic-english", "english-verbs", "pronunciation-tools", "puerto-rico-history", "world-history", "science", "biology", "chemistry", "school-physics", "astronomy", "planets", "human-body", "school-health", "nutrition", "health-exercises", "art-education", "drawing-tools", "color-education", "school-music", "rhythm", "musical-notes", "chords", "musical-scales", "kids-coding", "kids-logic", "study-memory", "concentration", "study-habits", "class-schedules", "school-grades", "school-averages", "school-attendance", "homework", "exam-tools", "rubrics", "certificate-tools", "course-progress", "scholarship-tools", "courses", "career-tools", "server-tools", "domains", "dns-tools", "cloud-certificates", "load-balancing", "cloud-scaling", "container-tools", "container-images", "orchestration-tools", "cloud-queues", "cloud-events", "webhook-tools", "api-tools", "rest-tools", "graphql-tools", "cloud-authentication", "authorization", "cloud-roles", "permissions", "api-keys", "secret-tools", "cloud-encryption-tools", "extra-backups", "restore-tools", "cloud-migrations", "cloud-databases", "cloud-cache", "cdn-tools", "cloud-storage", "cloud-files", "cloud-images", "cloud-email", "cloud-billing", "cloud-notifications", "background-jobs", "cron-tools", "task-scheduling", "cloud-alerts", "metrics", "traces", "cloud-errors", "cloud-costs", "cloud-budgets", "regions", "latency-tools", "availability", "cloud-security", "firewall-tools", "quotas", "environment-variables", "total-compatibility", "components", "concurrency", "math-style", "interop", "emails", "word-documents", "excel-sheets", "presentations", "pdf-files", "convert-documents", "fibonacci-sequence", "lucas-sequence", "tribonacci-sequence", "padovan-sequence", "pell-sequence", "jacobsthal-sequence", "catalan-sequence", "triangular-numbers", "square-numbers", "cube-numbers", "pentagonal-numbers", "hexagonal-numbers", "tetrahedral-numbers", "powers-of-two", "powers-of-three", "factorial-sequence", "primorial-sequence", "mersenne-numbers", "fermat-numbers", "recaman-sequence", "stern-sequence", "partition-sequence", "bell-numbers", "motzkin-sequence", "pi-constant", "e-constant", "tau-constant", "golden-ratio", "square-root-of-two", "square-root-of-three", "euler-mascheroni-constant", "catalan-constant", "apery-constant", "khinchin-constant", "plastic-number", "feigenbaum-constant", "champernowne-constant", "mills-constant", "base-two", "base-three", "base-four", "base-five", "base-six", "base-seven", "base-eight", "base-nine", "base-eleven", "base-twelve", "base-sixteen", "base-twenty", "base-thirty-two", "base-thirty-six", "ease-in-quad", "ease-out-quad", "ease-in-out-quad", "ease-in-cubic", "ease-out-cubic", "ease-in-out-cubic", "ease-in-sine", "ease-out-sine", "ease-in-out-sine", "ease-out-expo", "ease-out-circ", "ease-out-bounce", "ease-out-elastic", "ease-out-back", "circle-figure", "ellipse-figure", "equilateral-triangle-figure", "rectangle-figure", "rhombus-figure", "trapezoid-figure", "regular-pentagon-figure", "regular-hexagon-figure", "regular-octagon-figure", "circular-sector-figure", "sphere-solid", "cylinder-solid", "cone-solid", "cube-solid", "square-pyramid-solid", "torus-solid", "miles-to-kilometers", "feet-to-meters", "inches-to-centimeters", "pounds-to-kilograms", "gallons-to-liters", "fahrenheit-to-celsius", "normal-distribution", "exponential-distribution", "poisson-distribution", "uniform-distribution", "laplace-distribution", "logistic-distribution", "cauchy-distribution", "weibull-distribution", "gamma-distribution", "beta-distribution", "geometric-distribution", "pareto-distribution", "caesar-cipher-1", "caesar-cipher-2", "caesar-cipher-3", "caesar-cipher-4", "caesar-cipher-5", "caesar-cipher-6", "caesar-cipher-7", "caesar-cipher-8", "caesar-cipher-9", "caesar-cipher-10", "caesar-cipher-11", "caesar-cipher-12", "caesar-cipher-13", "base32-encoding", "base58-encoding", "base62-encoding", "base64-encoding", "base85-encoding", "base45-encoding", "morse-code", "binary-text", "hex-text", "octal-text", "url-encoding", "html-entities", "rot47-cipher", "atbash-cipher", "braille-text", "leet-text", "vigenere-cipher", "affine-cipher", "camel-case", "pascal-case", "kebab-case", "snake-case", "constant-case", "title-case", "sentence-case", "alternating-case", "swap-case", "train-case", "dot-case", "path-case", "isbn-10-validator", "isbn-13-validator", "issn-validator", "imei-validator", "mac-address-validator", "uuid-validator", "ipv4-validator", "ipv6-validator", "iban-validator", "vin-validator", "isin-validator", "ean-8-validator", "doi-validator", "orcid-validator", "bubble-sort", "insertion-sort", "selection-sort", "merge-sort", "quick-sort", "heap-sort", "shell-sort", "counting-sort", "radix-sort", "bucket-sort", "gnome-sort", "cocktail-sort", "comb-sort", "pancake-sort", "linear-search", "binary-search", "jump-search", "interpolation-search", "exponential-search", "fibonacci-search", "ternary-search", "sentinel-search", "crc32-checksum", "crc16-checksum", "adler32-checksum", "fnv1a-32-checksum", "fnv1-32-checksum", "djb2-checksum", "sdbm-checksum", "jenkins-checksum", "murmur3-32-checksum", "fletcher16-checksum", "xxhash32-checksum", "american-date-format", "european-date-format", "long-date-format", "rfc-2822-date-format", "unix-timestamp-format", "julian-date-format", "ordinal-date-format", "twelve-hour-time-format", "iso-week-date-format", "link-tag", "image-tag", "button-tag", "input-tag", "form-tag", "table-tag", "list-tag", "ordered-list-tag", "heading-tag", "paragraph-tag", "division-tag", "section-tag", "article-tag", "page-header-tag", "page-footer-tag", "navigation-tag", "main-tag", "aside-tag", "figure-tag", "video-tag", "audio-tag", "canvas-tag", "select-tag", "textarea-tag", "http-status-200", "http-status-201", "http-status-204", "http-status-301", "http-status-302", "http-status-304", "http-status-308", "http-status-400", "http-status-401", "http-status-403", "http-status-404", "http-status-405", "http-status-409", "http-status-418", "http-status-422", "http-status-429", "http-status-500", "http-status-502", "http-status-503", "http-status-504", "mime-type-html", "mime-type-css", "mime-type-javascript", "mime-type-json", "mime-type-png", "mime-type-jpeg", "mime-type-gif", "mime-type-svg", "mime-type-webp", "mime-type-pdf", "mime-type-texto", "mime-type-csv", "mime-type-xml", "mime-type-mp4", "mime-type-mp3", "mime-type-zip", "header-content-type", "header-cache-control", "header-accept", "header-authorization", "header-user-agent", "header-referer", "header-host", "header-origin", "header-content-length", "header-etag", "header-location", "header-set-cookie", "header-accept-language", "header-if-none-match", "http-method-get", "http-method-post", "http-method-put", "http-method-patch", "http-method-delete", "http-method-head", "http-method-options", "http-method-trace", "css-property-color", "css-property-fondo", "css-property-margen", "css-property-relleno", "css-property-ancho", "css-property-alto", "css-property-fuente", "css-property-tamano-fuente", "css-property-borde-redondeado", "css-property-opacidad", "aria-label-attr", "aria-labelledby-attr", "aria-describedby-attr", "aria-hidden-attr", "aria-expanded-attr", "aria-checked-attr", "aria-selected-attr", "aria-disabled-attr", "bakery", "restaurant", "coffee-shop", "barbershop", "beauty-salon", "auto-shop", "laundromat", "pharmacy", "hardware-store", "grocery-store", "clothing-store", "jewelry-store", "flower-shop", "gym", "small-hotel", "cleaning-service", "plumbing", "electrician-service", "landscaping", "photography", "web-design", "food-truck-business", "pastry-shop", "veterinary-clinic", "recipe-cost", "kitchen-yield", "hotel-occupancy", "revpar", "customer-acquisition-cost", "customer-lifetime-value", "inventory-turnover", "days-of-inventory", "shipping-by-weight", "card-processing-fee", "volume-discount", "wholesale-price", "commercial-rent", "employee-cost", "billable-hour", "flat-sale-commission", "tiered-commission", "two-tier-commission", "bogo-offer", "second-half-price", "quantity-discount", "early-payment-discount", "late-fee", "bundle-price", "annual-subscription", "free-trial", "referral-payout", "12-month-loan", "24-month-loan", "36-month-loan", "48-month-loan", "60-month-loan", "72-month-loan", "6-month-savings", "12-month-savings", "24-month-savings", "36-month-savings", "60-month-savings", "emergency-fund", "rent-budget", "payroll-budget", "marketing-budget", "inventory-budget", "utilities-budget", "transport-budget", "insurance-budget", "equipment-budget", "training-budget", "tax-reserve-budget", "maintenance-budget", "events-budget", "perishable-inventory", "frozen-inventory", "dry-goods-inventory", "apparel-inventory", "electronics-inventory", "tools-inventory", "cleaning-supplies-inventory", "office-supplies-inventory", "beverages-inventory", "cosmetics-inventory", "spare-parts-inventory", "pet-supplies-inventory", "weekly-payroll", "biweekly-payroll", "monthly-payroll", "overtime-pay", "charm-pricing-99", "round-pricing", "anchor-pricing", "premium-pricing", "email-funnel", "social-funnel", "store-funnel", "call-funnel", "red-tone-palette", "orange-tone-palette", "yellow-tone-palette", "lime-tone-palette", "green-tone-palette", "turquoise-tone-palette", "cyan-tone-palette", "blue-tone-palette", "violet-tone-palette", "magenta-tone-palette", "complementary-palette", "analogous-palette", "triadic-palette", "tetradic-palette", "split-complementary-palette", "monochromatic-palette", "square-harmony-palette", "double-complementary-palette", "easing-quad-in", "easing-quad-out", "easing-quad-in-out", "easing-cubic-in", "easing-cubic-out", "easing-cubic-in-out", "easing-sine-in", "easing-sine-out", "easing-sine-in-out", "easing-expo-in", "easing-expo-out", "easing-circ-out", "easing-back-out", "easing-bounce-out", "easing-elastic-out", "star-shape", "heart-shape", "regular-polygon-shape", "gear-shape", "arrow-shape", "lightning-bolt-shape", "droplet-shape", "crescent-moon-shape", "flower-shape", "leaf-shape", "shield-shape", "crown-shape", "diamond-shape", "spiral-shape", "dots-pattern", "stripes-pattern", "grid-pattern", "diamonds-pattern", "hexagons-pattern", "bricks-pattern", "chevron-pattern", "waves-pattern", "crosses-pattern", "triangles-pattern", "gold-material", "silver-material", "copper-material", "bronze-material", "chrome-material", "glass-material", "ice-material", "rubber-material", "leather-material", "ceramic-material", "concrete-material", "sand-material", "obsidian-material", "pearl-material", "dawn-light", "morning-light", "noon-light", "afternoon-light", "sunset-light", "twilight-light", "night-light", "storm-light", "sunrise-gradient", "ocean-gradient", "forest-gradient", "desert-gradient", "aurora-gradient", "lava-gradient", "ice-gradient", "pink-sunset-gradient", "marble-veins-texture", "wood-rings-texture", "sand-grain-texture", "soft-cloud-texture", "flowing-lava-texture", "ice-crystal-texture", "woven-fabric-texture", "rough-stone-texture", "perspective-projection", "orthographic-projection", "isometric-projection", "fisheye-projection", "panoramic-projection", "d3-die", "d4-die", "d6-die", "d8-die", "d10-die", "d12-die", "d20-die", "d30-die", "warrior-xp", "mage-xp", "archer-xp", "healer-xp", "explorer-xp", "alchemist-xp", "bard-xp", "guardian-xp", "summoner-xp", "crafter-xp", "ash-wolf-enemy", "salt-golem-enemy", "river-shadow-enemy", "crystal-spider-enemy", "bone-raven-enemy", "lava-toad-enemy", "lighthouse-wraith-enemy", "shell-turtle-enemy", "cave-bat-enemy", "dune-serpent-enemy", "magma-crab-enemy", "watch-owl-enemy", "mist-queen-boss", "saltpeter-king-boss", "volcano-heart-boss", "lighthouse-keeper-boss", "root-mother-boss", "void-mirror-boss", "short-sword-weapon", "long-sword-weapon", "war-axe-weapon", "spear-weapon", "longbow-weapon", "crossbow-weapon", "dagger-weapon", "mace-weapon", "arcane-staff-weapon", "scimitar-weapon", "cloth-armor", "leather-armor", "scale-armor", "chainmail-armor", "plate-armor", "obsidian-armor", "health-potion", "mana-potion", "speed-potion", "strength-potion", "shield-potion", "antidote-potion", "fire-spell", "ice-spell", "lightning-spell", "earth-spell", "water-spell", "wind-spell", "light-spell", "shadow-spell", "common-rarity", "uncommon-rarity", "rare-rarity", "epic-rarity", "legendary-rarity", "mythic-rarity", "chest-loot", "boss-loot", "dungeon-loot", "hunt-quest", "gathering-quest", "escort-quest", "delivery-quest", "exploration-quest", "defense-quest", "combat-achievement", "exploration-achievement", "collection-achievement", "speed-achievement", "crafting-achievement", "baseball-scoring", "tennis-scoring", "volleyball-scoring", "poker-scoring", "blackjack-scoring", "bowling-scoring", "forest-level-generator", "desert-level-generator", "snow-level-generator", "volcano-level-generator", "beach-level-generator", "cave-level-generator", "swamp-level-generator", "domestic-animals-words", "wild-animals-words", "birds-words", "fish-words", "insects-words", "fruits-words", "vegetables-words", "foods-words", "drinks-words", "body-words", "clothing-words", "house-rooms-words", "school-supplies-words", "transportation-words", "professions-words", "weather-words", "nature-words", "sports-words", "instruments-words", "basic-technology-words", "emotions-words", "family-words", "days-and-months-words", "tools-words", "sea-and-beach-words", "farm-words", "space-words", "basic-colors-words", "irregular-english-verbs", "antonyms", "times-table-2", "times-table-3", "times-table-4", "times-table-5", "times-table-6", "times-table-7", "times-table-8", "times-table-9", "times-table-10", "planet-mercury", "planet-venus", "planet-earth", "planet-mars", "planet-jupiter", "planet-saturn", "planet-uranus", "planet-neptune", "caribbean-capitals", "north-and-central-america-capitals", "south-america-capitals", "europe-capitals", "asia-capitals", "africa-capitals", "metro-pr-municipalities", "north-pr-municipalities", "west-pr-municipalities", "south-pr-municipalities", "east-pr-municipalities", "central-pr-municipalities", "light-elements", "common-elements", "well-known-metals", "noble-gases", "halogens", "alkali-metals", "alkaline-earth-metals", "metalloids", "c-major-chord", "c-minor-chord", "d-major-chord", "d-minor-chord", "e-major-chord", "e-minor-chord", "f-major-chord", "f-minor-chord", "g-major-chord", "g-minor-chord", "a-major-chord", "a-minor-chord", "b-major-chord", "b-minor-chord", "c-major-scale", "d-major-scale", "e-major-scale", "f-major-scale", "g-major-scale", "a-major-scale", "b-major-scale", "addition-exercises", "subtraction-exercises", "multiplication-exercises", "division-exercises", "fraction-exercises", "percentage-exercises", "equation-exercises", "geometry-exercises", "power-exercises", "root-exercises", "average-exercises", "sequence-exercises", "sla-99-percent", "sla-99-5-percent", "sla-99-9-percent", "sla-99-95-percent", "sla-99-99-percent", "sla-99-999-percent", "small-server-cost", "medium-server-cost", "large-server-cost", "database-cost", "object-storage-cost", "egress-cost", "load-balancer-cost", "cache-cost", "serverless-functions-cost", "blue-green-deployment", "canary-deployment", "progressive-deployment", "recreate-deployment", "shadow-deployment", "feature-flag-deployment", "cpu-based-scaling", "memory-based-scaling", "queue-based-scaling", "request-based-scaling", "latency-based-scaling", "error-based-scaling", "round-robin-balancing", "least-connections-balancing", "ip-hash-balancing", "weighted-balancing", "seeded-random-balancing", "least-latency-balancing", "cache-aside-strategy", "read-through-cache", "write-through-cache", "write-back-cache", "write-around-cache", "ttl-cache", "full-backup", "incremental-backup", "differential-backup", "mirror-backup", "backup-3-2-1", "snapshot-backup", "p95-latency-metric", "error-rate-metric", "server-cpu-metric", "server-memory-metric", "disk-usage-metric", "active-connections-metric", "queue-depth-metric", "requests-per-second-metric", "thread-saturation-metric", "db-response-time-metric", "fifo-queue", "priority-queue", "delay-queue", "dead-letter-queue",
		"pub-sub-queue", "batch-queue", "per-minute-limit", "per-hour-limit", "per-day-limit", "sliding-window-limit",
		"token-bucket-limit", "leaky-bucket-limit", "north-cloud-region", "south-cloud-region", "east-cloud-region", "west-cloud-region",
		"central-cloud-region", "multi-region-setup", "security-headers", "password-policy", "token-expiration", "key-rotation",
		"encryption-in-transit", "ip-allowlist", "monthly-cloud-budget", "spend-alert-50-percent", "spend-alert-80-percent", "spend-alert-100-percent",
		"cloud-spend-forecast", "cost-anomaly-alert", "exponential-retry", "linear-retry", "fixed-retry", "jitter-retry",
		"circuit-breaker", "service-timeout", "health-check", "readiness-probe", "liveness-probe", "connection-draining",
		"graceful-shutdown", "url-api-versioning", "header-api-versioning", "api-deprecation", "kitchen-measures", "home-measures",
		"everyday-temperature", "cooking-time", "everyday-percents", "recipe-ratios", "travel-speed", "fuel-consumption",
		"map-distances", "gps-coordinates", "clock-24h", "practical-lunar-calendar", "sunrise-sunset-estimates", "heat-index",
		"wind-chill", "dew-point", "rain-measures", "wind-scale", "air-pressure", "practical-tides",
		"sleep-cycles", "daily-hydration", "step-activity", "running-pace", "home-energy", "photo-exposure",
		"focal-length", "depth-of-field", "print-resolution", "video-bitrate", "video-resolutions", "screen-aspect",
		"practical-rgb-hsl", "text-on-background", "color-temperature", "paper-printing", "social-photo-sizes", "video-thumbnails",
		"audio-levels-db", "note-frequencies", "audio-sampling", "home-lumens", "solar-shadow", "sign-lettering",
		"rule-of-thirds-framing", "video-frame-rates", "image-file-size", "print-cmyk", "screen-ppi", "sunny-16-rule",
		"baseball-stats", "basketball-shooting", "soccer-league-points", "volleyball-score", "tennis-score", "practical-golf-handicap",
		"bowling-score", "pr-domino-pairs", "spanish-deck-points", "chess-clock", "5k-race-plan", "marathon-pacing", "cycling-speed", "swimming-pace", "boxing-round-timer", "martial-arts-belts", "fishing-measures", "hiking-route", "camping-gear-weight", "kayak-paddling", "practical-surf-waves", "skateboard-trick-points", "rpg-level-curve", "single-elimination-bracket", "league-fixture-rounds", "social-content-calendar", "social-text-limits", "hashtag-tools", "short-link-codes", "service-request-form", "web-reading-accessibility", "keyboard-accessibility", "web-button-contrast", "image-alt-text", "subtitle-timing", "web-podcast-audio", "email-newsletter-subjects", "landing-page-sections", "web-comment-moderation", "web-table-reservations", "restaurant-menu-web", "web-product-catalog", "web-customer-reviews", "web-faq-tools", "map-address-link", "shop-message-link", "practical-qr-content", "contact-vcard", "web-event-calendar", "quick-web-poll", "budget-50-30-20", "emergency-fund-planner", "compound-interest", "card-minimum-payment", "credit-utilization", "puerto-rico-sales-tax", "pr-mobile-payment-records", "local-selling-price", "inventory-reorder-point", "employee-shift-hours", "shop-overtime-pay", "restaurant-group-bill", "rent-vs-buy", "car-cost-per-mile", "insurance-deductible", "appointment-reminders", "waitlist-tools", "pr-delivery-zones", "shop-weekly-hours", "travel-savings-goal", "debt-snowball", "debt-avalanche", "volume-discount-tiers", "recipe-cost-for-sale", "craft-fair-sales", "pr-municipality-coordinates", "pr-municipality-distances", "pr-beach-data", "pr-mountain-data", "hurricane-scale", "rainfall-totals", "moon-phase-data", "planet-data", "constellations-by-month", "eclipse-concepts", "compass-bearings", "map-scale-distance", "document-checklist", "document-expirations", "pantry-expiration", "grocery-list-tools", "home-water-use", "cleaning-schedule", "plant-watering", "pet-age", "pet-food-portions", "luggage-weight", "city-time-differences", "daily-travel-budget", "pr-area-codes", "educational-bmi", "heart-rate-zones", "maintenance-calories", "daily-protein", "one-rep-max", "training-volume", "pushup-progress", "stretching-times", "oven-temperatures", "cooking-times-guide", "ingredient-substitutions", "ingredient-weights", "tempo-bpm", "musical-measures", "instrument-tuning", "note-transposition", "major-scale-notes", "rhythm-reading", "travel-greetings", "caribbean-capitals-study", "pr-history-dates", "lab-dilutions", "school-money-math", "reading-speed-books", "photo-backup-planning", "cloud-storage-plan-fit", "sync-conflict-tools", "folder-organization", "safe-file-names", "task-priority-list", "pomodoro-planning", "time-blocking", "meeting-agenda-tools", "action-notes", "formal-letter-tools", "resume-sections", "digital-receipt-text", "simple-agreement-checklist", "email-archive-search", "calendar-backup-ics", "contacts-backup-tools", "rational", "svg-charts", "big-integers", "canvas", "threed"}
	funcionesES := map[string][]string{
		"lienzo": {"limpiar", "fondo", "pixel", "linea", "rect", "rect_lleno", "marco", "circulo", "circulo_lleno", "texto", "poligono", "elipse", "elipse_llena", "rect_redondo_lleno", "sprite", "dibujar_sprite", "cuadro", "ancho", "alto", "cuantos", "color"},
		"matematicas":                     {"absoluto", "raiz", "raiz_cuadrada", "potencia", "redondear", "piso", "techo", "truncar", "minimo", "maximo", "limitar", "signo", "es_par", "es_impar", "factorial", "mcd", "mcm", "porcentaje", "hipotenusa", "seno", "coseno", "tangente", "logaritmo", "exponencial", "grados_a_radianes", "radianes_a_grados"},
		"texto":                           {"mayusculas", "minusculas", "capitalizar", "titulo", "recortar", "contiene", "empieza_con", "termina_con", "reemplazar", "dividir", "unir", "repetir", "invertir", "largo", "rellenar_izquierda", "rellenar_derecha", "subtexto", "indice_de", "contar", "quitar_acentos", "es_vacio", "a_lista"},
		"listas":                          {"largo", "agregar", "primero", "ultimo", "sacar", "invertir", "ordenar", "contiene", "indice_de", "unir", "sumar", "filtrar", "mapear", "reducir", "para_cada", "unicos", "aplanar", "trozos", "rango", "copiar", "es_vacia", "mezclar", "tomar", "saltar", "rebanar"},
		"mapas":                           {"claves", "valores", "tiene", "obtener", "poner", "quitar", "fusionar", "copiar", "largo", "es_vacio", "entradas", "de_pares", "invertir", "mapear_valores"},
		"fechas":                          {"hoy", "ahora", "en_zona", "ahora_en", "fecha", "anio", "mes", "dia", "dia_semana", "nombre_dia", "nombre_mes", "sumar_dias", "sumar_meses", "diferencia_dias", "es_bisiesto", "dias_en_mes", "es_valida", "formatear", "comparar", "antes", "despues", "edad"},
		"json":                            {"a_json", "desde_json", "es_valido", "codificar", "decodificar"},
		"aleatorio":                       {"sembrar", "numero", "entre", "decimal_entre", "elegir", "mezclar", "moneda", "dado", "muestra"},
		"estadistica":                     {"suma", "promedio", "mediana", "moda", "minimo", "maximo", "rango", "varianza", "desviacion_estandar", "percentil", "conteo", "frecuencias", "resumen", "desviacion", "promedio"},
		"dinero":                          {"formatear", "redondear", "impuesto", "con_impuesto", "monto_descuento", "precio_con_descuento", "propina", "total_con_propina", "dividir_entre", "a_centavos", "desde_centavos", "porcentaje_de", "cambio"},
		"validacion":                      {"es_correo", "es_telefono", "es_numero", "es_entero", "es_texto", "es_lista", "es_mapa", "es_booleano", "no_vacio", "largo_entre", "entre", "es_url", "es_fecha", "es_codigo_postal", "solo_letras", "solo_digitos", "contrasena_fuerte"},
		"colores":                         {"rgb", "rgba", "desde_hex", "mezclar", "aclarar", "oscurecer", "invertir", "es_claro", "contraste", "aleatorio", "hsl_a_hex"},
		"utilidades":                      {"es_nulo", "por_defecto", "tipo", "copiar", "igual", "es_vacio", "a_lista", "a_texto", "a_numero", "rango", "repetir_veces", "intentar", "listar_modulos", "version_librerias"},
		"creacion":                        {"nombre", "paleta", "personaje", "enemigo", "mundo", "historia", "melodia", "nivel", "plataforma", "pagina_viva", "app_viva", "juego_vivo", "arte", "persona_humana"},
		"assets":                          {"sprite", "sprite_desde_numeros", "malla_desde_numeros", "malla", "codigo_sprite"},
		"juegos3d":                        {"camara", "distancia3d", "colision", "salto", "nivel", "luz"},
		"apps":                            {"tema", "pantalla", "formulario", "navegacion", "boton", "lista"},
		"voz":                             {"melodia", "ritmo", "duracion_texto", "tono", "nota"},
		"pagos":                           {"reparto", "puede_reclamar", "con_ivu", "cuotas", "descuento"},
		"nube":                            {"plan", "huella", "ruta", "respaldo", "restantes"},
		"comunidad":                       {"nivel", "insignia", "reto", "perfil", "siguiente_nivel"},
		"patrones":                        {"coincide", "buscar", "buscar_todos", "grupos", "reemplazar", "dividir"},
		"datos":                           {"donde", "seleccionar", "ordenar_por", "agrupar", "contar_por", "suma_por", "promedio_por", "primero"},
		"vectores":                        {"sumar", "restar", "multiplicar", "escalar", "punto", "magnitud", "normalizar", "distancia"},
		"csv":                             {"analizar", "a_mapas", "columnas", "generar", "de_mapas"},
		"hash":                            {"sha256", "sha512", "hmac_sha256", "base64", "de_base64", "igual_seguro"},
		"graficas-matematicas":            {"altura_terreno", "punto_arbol", "radio_roca", "punto_tubo", "cuerpo_revolucion"},
		"motor-juegos":                    {"crear_entidad", "mover_entidad", "paso_escena", "colisionan", "plantilla_nivel"},
		"ultra":                           {"niebla", "luz_puntual", "particula", "clima", "sombra_suave"},
		"fisica":                          {"gravedad_paso", "cuerpo_paso", "rebote", "friccion", "impulso"},
		"sonido":                          {"frecuencia_nota", "envolvente", "melodia_semilla", "ritmo", "efecto", "nota", "tono", "efecto_sonido", "secuencia", "silencio", "volumen", "parar", "cuantos_sonidos", "duracion_sonido", "frecuencia", "midi", "musica", "musica_parar", "efectos", "comandos_sonido"},
		"formularios":                     {"campo", "validar_formulario", "es_correo_simple", "resumen_errores"},
		"base-datos":                      {"tabla_nueva", "insertar", "buscar", "contar", "borrar"},
		"mapas-lugares":                   {"distancia_km", "rumbo_grados", "cerca", "punto_medio"},
		"nube-funciones":                  {"ruta", "despachar", "reintento_espera", "limite_ok"},
		"malla-continua":                  {"huesos", "posicion_hueso", "peso_piel", "pose"},
		"animacion-huesos":                {"pose_caminar", "pose_apuntar", "respiracion", "mezclar_poses"},
		"ik":                              {"angulo_codo", "angulo_hombro", "resolver_dos_huesos", "alcance", "limitar_objetivo"},
		"cara-viva":                       {"parpadeo", "mirada", "sonrisa", "cejas"},
		"fisica-secundaria":               {"resorte_paso", "pelo_paso", "rebote_ropa", "cadena_paso"},
		"exportar":                        {"manifiesto", "pagina_autonoma", "plan_apk", "nombre_archivo"},
		"conjuntos":                       {"union", "interseccion", "diferencia", "es_subconjunto", "contiene_todos"},
		"colas":                           {"cola_nueva", "encolar", "desencolar", "frente", "tamano"},
		"pilas":                           {"pila_nueva", "apilar", "desapilar", "cima", "vacia"},
		"grafos":                          {"grafo_nuevo", "agregar_arista", "vecinos", "ruta_corta", "grado"},
		"busqueda":                        {"binaria", "lineal", "contiene_texto", "posicion_texto"},
		"geometria":                       {"area_circulo", "perimetro_rectangulo", "area_triangulo", "distancia", "hipotenusa"},
		"matrices":                        {"transponer", "sumar", "multiplicar", "identidad", "escalar"},
		"fracciones":                      {"simplificar", "sumar_fracciones", "a_decimal", "mcd_propio"},
		"unidades":                        {"km_a_millas", "millas_a_km", "kg_a_lb", "celsius_a_fahrenheit", "fahrenheit_a_celsius", "metros_a_pies"},
		"duracion":                        {"a_texto", "a_minutos", "formato_reloj", "sumar_duraciones"},
		"presupuestos":                    {"restante", "porcentaje", "alerta", "excedido", "cuidado"},
		"citas":                           {"choca", "hay_choque", "ordenar", "huecos"},
		"envios":                          {"costo", "dias", "gratis", "estimado"},
		"inventario":                      {"bajo_stock", "valor", "reordenar", "total_unidades"},
		"animacion":                       {"interpolar", "suave", "fotograma", "rebote"},
		"particulas":                      {"crear", "paso", "vivas", "paso_todas"},
		"camara":                          {"orbital", "zoom", "fov", "mirar_a"},
		"iluminacion":                     {"intensidad", "mezclar", "sombra", "luz_total"},
		"materiales":                      {"crear", "fresnel", "brillo", "es_metal"},
		"texturas":                        {"damero", "rayas", "ruido", "ladrillo"},
		"curvas":                          {"bezier", "puntos", "catmull", "longitud"},
		"iconos":                          {"circulo", "estrella", "corazon"},
		"degradados":                      {"css", "mezclar", "lineal", "radial"},
		"ruido":                           {"valor", "suave", "fbm", "valor2d"},
		"colisiones":                      {"cajas", "circulos", "punto", "circulo_caja"},
		"niveles":                         {"xp_necesaria", "nivel", "progreso"},
		"enemigos":                        {"crear", "dano", "escala", "vivo", "recibir"},
		"misiones":                        {"crear", "avanzar", "completa", "porcentaje", "reclamar"},
		"puntuacion":                      {"crear", "sumar", "romper_combo", "es_record"},
		"controles":                       {"direccion", "joystick", "zona_muerta", "boton"},
		"guardado":                        {"guardar", "cargar", "version_de", "valido"},
		"dialogos":                        {"crear", "actual", "siguiente", "terminado", "reiniciar"},
		"mochila":                         {"crear", "agregar_item", "usar_item", "cantidad", "peso"},
		"cuestionarios":                   {"corregir", "nota", "porcentaje", "aprobo"},
		"tarjetas-estudio":                {"crear", "acertar", "fallar", "dias", "vencida"},
		"idiomas":                         {"saludo", "despedida", "traducir", "tiene_traduccion"},
		"geografia":                       {"municipios", "es_municipio", "distancia", "rumbo"},
		"musica":                          {"escala_mayor", "acorde", "bpm_a_ms", "ms_a_bpm"},
		"despliegue":                      {"siguiente_version", "canal", "checklist", "es_produccion"},
		"monitoreo":                       {"promedio", "tasa_error", "salud", "esta_bien"},
		"registros":                       {"linea", "errores", "contar", "es_error"},
		"limites":                         {"crear", "permitir", "restante", "reiniciar"},
		"copias":                          {"nombre", "rotar", "es_reciente", "antiguedad_dias"},
		"numeros-primos":                  {"es_primo", "hasta", "siguiente", "factores", "contar_hasta"},
		"combinatoria":                    {"factorial", "combinaciones", "permutaciones", "catalan"},
		"probabilidad":                    {"binomial", "esperanza", "varianza", "complemento", "ambos"},
		"numeros-complejos":               {"suma", "multiplicar", "magnitud", "conjugado", "polar"},
		"polinomios":                      {"evaluar", "derivada", "suma", "grado", "multiplicar"},
		"interpolacion":                   {"lineal", "bilineal", "suave", "escalon", "inversa"},
		"ecuaciones":                      {"cuadratica", "lineal", "biseccion", "newton"},
		"logaritmos":                      {"base", "log2", "log10", "es_potencia_de", "digitos"},
		"trigonometria":                   {"grados_radianes", "radianes_grados", "seno_grados", "coseno_grados", "tangente_grados"},
		"aritmetica-modular":              {"mod", "suma_mod", "multiplicar_mod", "potencia_mod", "mcd", "inverso"},
		"palindromos":                     {"limpiar", "es_palindromo", "casi_palindromo", "mas_largo"},
		"anagramas":                       {"firma", "es_anagrama", "agrupar", "buscar"},
		"distancia-texto":                 {"levenshtein", "hamming", "similitud", "prefijo_comun"},
		"slug":                            {"crear", "es_valido", "con_sufijo", "limitar"},
		"plantillas-texto":                {"rellenar", "rellenar_seguro", "claves_de", "contar_variables"},
		"fechas-relativas":                {"diferencia_dias", "sumar_dias", "es_hoy", "hace"},
		"calendarios":                     {"es_bisiesto", "dias_en_mes", "primer_dia", "semanas_en_ano", "dias_en_ano"},
		"zonas-horarias":                  {"convertir_hora", "formato_offset", "es_valido_offset", "desplazar"},
		"cronometros":                     {"crear", "transcurrido", "pausar", "reanudar", "formato"},
		"temporizadores":                  {"crear", "restante", "terminado", "progreso", "extender"},
		"eventos":                         {"crear", "escuchar", "emitir", "apagar", "una_vez"},
		"observadores":                    {"crear", "suscribir", "poner", "obtener"},
		"reintentos":                      {"intentar", "espera_ms", "plan", "es_reintentable"},
		"limitadores":                     {"crear", "disponibles", "tomar", "reiniciar"},
		"memoizacion":                     {"memoizar", "aplicar_memo", "limpiar", "tamano", "aciertos"},
		"inmutables":                      {"copiar_profundo", "congelar_profundo", "poner", "actualizar"},
		"comparadores":                    {"numero", "texto", "por_campo", "invertido", "cadena"},
		"ordenamiento":                    {"burbuja", "insercion", "mezcla", "rapido", "esta_ordenado"},
		"rangos":                          {"crear", "suma", "mapear", "limitar"},
		"intervalos":                      {"solapan", "interseccion", "union", "contiene", "longitud"},
		"arboles":                         {"nodo", "altura", "contar", "recorrer", "buscar"},
		"monticulos":                      {"crear", "insertar", "extraer", "cima", "tamano"},
		"listas-enlazadas":                {"desde_lista", "a_lista", "insertar_frente", "invertir", "longitud"},
		"bits":                            {"contar_unos", "poner_bit", "quitar_bit", "alternar_bit", "es_potencia_dos"},
		"bytes":                           {"desde_texto", "a_texto", "a_hex", "desde_hex", "invertir"},
		"tamanos":                         {"formatear", "a_bytes", "parsear", "es_mayor"},
		"identificadores":                 {"es_valido", "a_camel", "a_serpiente", "a_kebab"},
		"uuid":                            {"generar", "es_valido", "version", "nulo_uuid"},
		"contrasenas":                     {"generar", "fuerza", "entropia", "es_fuerte"},
		"aleatorio-semilla":               {"crear", "entero", "flotante", "elegir", "booleano"},
		"barajar":                         {"barajar", "entrelazar", "rotar", "invertir_parcial"},
		"muestreo":                        {"sin_reemplazo", "con_reemplazo", "ponderado", "cada_n"},
		"permutaciones":                   {"todas", "contar", "es_permutacion", "siguiente"},
		"subconjuntos":                    {"todos", "de_tamano", "contar", "desde_mascara"},
		"logica":                          {"conjuncion", "disyuncion", "negacion", "xor", "implica"},
		"booleanos":                       {"a_numero", "desde_texto", "mayoria", "todos", "alguno"},
		"tipos":                           {"tipo", "es_numero", "es_texto", "es_lista", "es_objeto"},
		"errores":                         {"crear", "es_error", "envolver", "mensaje"},
		"resultados":                      {"ok", "error", "mapear", "encadenar", "valor_o"},
		"opciones":                        {"alguna", "ninguna", "mapear", "valor_o", "es_alguna"},
		"yaml":                            {"leer", "escribir", "es_valido"},
		"toml":                            {"leer", "escribir", "secciones"},
		"ini":                             {"leer", "escribir", "obtener"},
		"env-datos":                       {"leer", "escribir", "faltantes"},
		"tsv":                             {"leer", "mapas", "escribir", "a_csv"},
		"json-lineas":                     {"leer", "escribir", "contar", "validas"},
		"binario":                         {"a_binario", "desde_binario", "rellenar", "a_hex", "desde_hex"},
		"flotantes":                       {"redondear", "casi_igual", "parte_entera", "parte_decimal", "es_entero"},
		"enteros":                         {"es_par", "es_impar", "digitos", "suma_digitos", "invertir"},
		"fechas-iso":                      {"es_valida", "partes", "a_iso", "dia_semana", "comparar"},
		"duraciones-iso":                  {"leer", "escribir", "es_valida"},
		"monedas-datos":                   {"simbolo", "formatear", "decimales", "es_conocida"},
		"paises":                          {"nombre", "codigo", "es_valido", "lista"},
		"idiomas-datos":                   {"nombre", "es_valido", "direccion", "lista"},
		"codigos-postales-pr":             {"es_valido", "normalizar", "region", "con_mas4"},
		"telefonos-datos":                 {"digitos", "formatear", "es_valido", "es_pr"},
		"correos-datos":                   {"es_valido", "usuario", "dominio", "normalizar"},
		"normalizacion":                   {"texto", "numeros", "zscore", "nombre"},
		"deduplicacion":                   {"unicos", "por_clave", "duplicados", "contar_duplicados"},
		"agrupacion":                      {"por", "conteo", "suma_por"},
		"pivotes":                         {"crear", "columnas", "total_fila"},
		"histogramas":                     {"crear", "bordes", "texto"},
		"percentiles":                     {"percentil", "mediana", "cuartiles", "rango_intercuartil"},
		"correlacion":                     {"pearson", "covarianza", "fuerza"},
		"regresion":                       {"lineal", "predecir", "error_cuadratico"},
		"promedios-moviles":               {"simple", "exponencial", "ponderado"},
		"deteccion-atipicos":              {"por_iqr", "por_zscore", "sin_atipicos"},
		"escalado":                        {"a_rango", "logaritmico", "raiz", "recortar"},
		"codificacion-categorica":         {"etiquetas", "uno_caliente", "categorias"},
		"muestreo-datos":                  {"aleatorio", "sistematico", "porcentaje"},
		"division-datos":                  {"entrenar_probar", "en_partes", "pliegues"},
		"validacion-esquemas":             {"validar", "requeridos", "tipos"},
		"migraciones":                     {"renombrar", "agregar_campo", "quitar_campo", "convertir"},
		"versiones-datos":                 {"comparar", "siguiente_mayor", "siguiente_menor", "es_valida"},
		"dif-datos":                       {"objetos", "listas", "iguales"},
		"fusion-datos":                    {"profunda", "por_clave", "unir_listas"},
		"arboles-decision":                {"nodo", "hoja", "predecir", "profundidad"},
		"clasificacion":                   {"exactitud", "matriz_confusion", "precision", "recuerdo"},
		"agrupamiento-kmedias":            {"distancia", "asignar", "centroide", "agrupar"},
		"vecinos-cercanos":                {"distancia", "mas_cercanos", "clasificar"},
		"mineria-texto":                   {"palabras", "sin_vacias", "ngramas", "contar_palabras"},
		"frecuencias-palabras":            {"contar", "mas_comunes", "unicas"},
		"sentimientos":                    {"puntaje", "etiqueta", "es_positivo"},
		"resumen-texto":                   {"primeras_oraciones", "recortar", "oraciones", "lectura_minutos"},
		"extraccion-entidades":            {"correos", "telefonos", "enlaces", "numeros", "menciones"},
		"tablas-extra":                    {"columna", "suma_columna", "promedio_columna", "ordenar_por", "filtrar"},
		"rutas-datos":                     {"obtener", "poner", "existe", "aplanar"},
		"cifrado-simple":                  {"cesar", "des_cesar", "xor", "nota"},
		"sumas-verificacion":              {"suma_bytes", "luhn", "luhn_valido", "mod11"},
		"codigos-barras":                  {"ean13_digito", "ean13_completo", "ean13_valido", "upc_valido"},
		"cookies":                         {"crear", "leer", "obtener", "borrar", "es_valida"},
		"sesiones":                        {"crear", "vigente", "restante_ms", "renovar", "vencidas"},
		"encabezados":                     {"crear", "obtener", "tipo_contenido", "cache_control", "acepta"},
		"cors":                            {"origen_permitido", "encabezados", "metodo_permitido", "es_prevuelo"},
		"seguridad-web":                   {"escapar_html", "escapar_atributo", "csp", "encabezados_seguros", "es_url_segura"},
		"contrasenas-web":                 {"fortaleza", "nivel", "cumple", "sugerencias", "entropia_bits"},
		"tokens":                          {"generar", "es_valido", "enmascarar", "comparar_seguro"},
		"jwt-util":                        {"decodificar", "encabezado", "expirado", "restante_seg", "emisor"},
		"subida-archivos":                 {"extension", "tipo_permitido", "tamano_valido", "nombre_seguro", "es_imagen"},
		"imagenes-web":                    {"relacion_aspecto", "srcset", "tamano_ajustado", "texto_alternativo", "carga_diferida"},
		"videos-web":                      {"duracion_texto", "porcentaje_visto", "miniatura", "velocidad_valida", "restante_texto"},
		"audio-web":                       {"db_a_lineal", "lineal_a_db", "ganancia", "frecuencia_nota", "tiempo_texto"},
		"fuentes-web":                     {"pila", "css_carga", "escala_tipografica", "es_segura"},
		"temas":                           {"crear", "variables_css", "mezclar", "contraste_texto"},
		"modo-oscuro":                     {"preferido", "siguiente", "es_oscuro", "clase", "valor_guardado"},
		"responsive":                      {"punto_quiebre", "es_movil", "columnas", "media_query", "ancho_contenedor"},
		"rejillas-css":                    {"columnas_css", "areas_css", "celdas_totales", "posicion"},
		"flexbox":                         {"contenedor", "centrar", "crecer", "orden"},
		"animaciones-css":                 {"fotogramas", "duracion_css", "retraso_escalonado", "valor_en"},
		"transiciones":                    {"css", "todas", "es_suave", "retraso_css"},
		"sombras-css":                     {"sombra_css", "elevacion", "texto_css", "interna_css"},
		"bordes":                          {"radio_css", "borde_css", "es_estilo_valido", "circulo_css"},
		"espaciado":                       {"escala", "css", "px_a_rem", "es_multiplo"},
		"tipografia":                      {"altura_linea", "tamano_clamp", "palabras_por_linea", "truncar", "es_legible"},
		"iconos-web":                      {"svg", "tamano_px", "etiqueta_aria", "sprite"},
		"menus":                           {"activo", "html", "aplanar", "es_padre"},
		"migas-pan":                       {"construir", "html", "actual", "niveles"},
		"paginacion":                      {"total_paginas", "rango", "recorte", "info", "limitar"},
		"buscadores-web":                  {"normalizar", "coincide", "puntuar", "resaltar", "sugerencias"},
		"filtros-web":                     {"aplicar", "ordenar_por", "rango", "unicos", "contar_por"},
		"carruseles":                      {"siguiente", "anterior", "ir_a", "progreso", "es_visible"},
		"modales":                         {"crear", "abrir", "cerrar", "alternar", "html"},
		"pestanas":                        {"crear", "activar", "siguiente", "html", "es_activa"},
		"acordeones":                      {"crear", "alternar", "abrir", "cerrar_todo", "cantidad_abiertos"},
		"tarjetas-ui":                     {"html", "resumen", "iniciales", "color_fondo"},
		"botones-ui":                      {"html", "clase", "es_variante", "enlace_html"},
		"alertas-ui":                      {"html", "icono", "es_tipo", "clase"},
		"progreso-ui":                     {"porcentaje", "html", "restante", "nivel"},
		"estrellas-ui":                    {"html", "texto", "porcentaje", "redondear_media"},
		"precios-ui":                      {"formato", "insignia_descuento", "por_mes", "es_oferta"},
		"carrito-ui":                      {"total", "cantidad_items", "agregar", "quitar", "resumen"},
		"registro-ui":                     {"es_email", "validar", "clave_ok", "progreso"},
		"inicio-sesion-ui":                {"es_email", "validar", "intentos_restantes", "bloqueado"},
		"perfil-ui":                       {"iniciales", "nombre_visible", "url_perfil", "completitud"},
		"comentarios-ui":                  {"html", "contar_palabras", "es_valido", "tiempo_relativo"},
		"reacciones":                      {"contar", "total", "dominante", "alternar"},
		"compartir":                       {"url_whatsapp", "url_x", "url_facebook", "url_correo", "texto"},
		"meta-etiquetas":                  {"descripcion", "og", "twitter", "canonica"},
		"sitemap":                         {"xml", "es_valida", "prioridad", "frecuencia"},
		"pwa":                             {"manifiesto", "es_instalable", "meta_tema", "nombre_corto"},
		"contabilidad":                    {"debe_haber", "saldo", "cuadra", "por_cuenta"},
		"libro-mayor":                     {"registrar", "cuentas", "saldo_cuenta", "saldo_acumulado"},
		"balances":                        {"activo_total", "pasivo_total", "patrimonio", "cuadra", "razon_corriente"},
		"flujo-caja":                      {"neto", "acumulado", "promedio_mensual", "meses_reserva", "es_positivo"},
		"cuentas-cobrar":                  {"total_pendiente", "vencidas", "dias_vencida", "antiguedad"},
		"cuentas-pagar":                   {"total_pendiente", "por_vencer", "vencidas", "prioridad"},
		"cotizaciones":                    {"total", "valida_hasta", "es_vigente", "numero", "descuento_total"},
		"ordenes-compra":                  {"total", "numero", "es_aprobada", "items_pendientes"},
		"recibos":                         {"numero", "texto", "es_valido", "cambio"},
		"notas-credito":                   {"total", "aplicar", "numero", "es_valida"},
		"descuentos":                      {"aplicar", "monto", "porcentaje", "escalonado", "precio_final"},
		"cupones":                         {"es_vigente", "aplicar", "codigo_valido", "generar_codigo"},
		"promociones":                     {"precio_promo", "es_vigente", "ahorro", "dos_por_uno"},
		"fidelidad":                       {"puntos", "nivel", "valor_puntos", "faltan_para"},
		"referidos":                       {"codigo", "es_valido", "comision", "total_ganado", "conversion"},
		"comisiones":                      {"monto", "escalonada", "neta", "meta_alcanzada"},
		"propinas":                        {"monto", "total_con_propina", "por_persona", "sugeridas"},
		"memoria-juego":                   {"parejas", "es_pareja", "intentos_esperados", "puntuacion"},
		"trivia-juego":                    {"puntos", "bono_racha", "dificultad_por_aciertos", "tiempo_sugerido"},
		"plataformas-util":                {"altura_salto", "tiempo_aire", "distancia_salto", "coyote"},
		"saltos":                          {"velocidad_para_altura", "doble_salto", "gravedad_al_caer", "impacto"},
		"gravedad-extra":                  {"aceleracion", "peso", "velocidad_terminal", "velocidad_orbita"},
		"proyectiles":                     {"alcance", "altura_maxima", "tiempo_vuelo", "posicion"},
		"armas-juego":                     {"dano_por_segundo", "dano_con_distancia", "retroceso", "precision"},
		"armaduras":                       {"reduccion", "dano_recibido", "peso_total", "resistencia"},
		"pociones":                        {"curacion", "duracion", "mezcla", "costo"},
		"magia-juego":                     {"costo_mana", "dano", "enfriamiento", "alcance"},
		"habilidades":                     {"enfriamiento_restante", "escalar", "desbloqueada", "puntos_necesarios"},
		"experiencia":                     {"xp_para_nivel", "nivel_desde_xp", "xp_con_bonus", "barra"},
		"rangos-juego":                    {"rango_por_puntos", "puntos_siguiente", "division", "degradacion"},
		"logros":                          {"progreso", "desbloqueado", "puntos_totales", "rareza"},
		"clasificaciones":                 {"posicion", "percentil", "top", "diferencia_top"},
		"torneos":                         {"rondas", "partidos", "byes", "probabilidad_victoria"},
		"ligas":                           {"puntos_tabla", "diferencia_goles", "posiciones", "zona_ascenso"},
		"temporadas":                      {"dia_actual", "progreso", "recompensa_nivel", "dias_para_reinicio"},
		"recompensas":                     {"botin", "probabilidad_raro", "valor_cofre", "bono_racha_diaria"},
		"monedas-juego":                   {"formato", "convertir", "impuesto_mercado", "inflacion"},
		"tienda-juego":                    {"precio_con_descuento", "descuento_paquete", "puede_comprar", "rotacion_diaria"},
		"crafteo":                         {"puede_craftear", "faltantes", "maximo_crafteable", "tiempo_crafteo"},
		"recetas-juego":                   {"escalar", "costo_total", "tiempo_total", "nutricion"},
		"granjas-juego":                   {"crecimiento", "cosecha", "precio_venta", "agua_necesaria"},
		"ciudades-juego":                  {"poblacion", "impuestos", "felicidad", "energia_neta"},
		"carreras-util":                   {"tiempo_vuelta", "velocidad_media", "ventaja", "puntos_derrape"},
		"vehiculos-juego":                 {"aceleracion", "velocidad_maxima", "distancia_frenada", "consumo"},
		"futbol-util":                     {"puntos", "probabilidad_gol", "fuera_de_juego", "formacion"},
		"baloncesto-util":                 {"porcentaje_tiro", "puntos_por_tiro", "tiro_verdadero", "ritmo"},
		"boxeo-util":                      {"puntos_round", "dano_golpe", "desgaste", "probabilidad_nocaut"},
		"oleadas":                         {"enemigos", "escala_vida", "descanso", "es_jefe"},
		"jefes":                           {"vida", "fase", "dano_area", "botin_garantizado"},
		"trampas":                         {"dano", "radio_activacion", "enfriamiento", "probabilidad_detectar"},
		"matematicas-escolar":             {"tabla", "es_primo", "factores", "redondear", "porcentaje"},
		"aritmetica":                      {"suma_lista", "promedio", "mayor", "menor", "ordenar"},
		"fracciones-escolar":              {"simplificar", "suma", "a_decimal", "a_mixto", "comparar"},
		"geometria-escolar":               {"area_triangulo", "area_cuadrado", "perimetro_rectangulo", "area_circulo", "angulo_triangulo"},
		"algebra-escolar":                 {"despejar_x", "evaluar", "pendiente", "cuadratica"},
		"lectura":                         {"palabras", "minutos_lectura", "oraciones", "palabra_mas_larga"},
		"escritura":                       {"capitalizar", "titulo", "contar_caracteres", "sin_espacios_extra"},
		"ortografia":                      {"tiene_tilde", "silabas", "termina_en", "es_mayuscula_inicial"},
		"gramatica-es":                    {"es_vocal", "es_consonante", "plural", "articulo"},
		"vocabulario":                     {"definicion", "sinonimo", "antonimo", "lista"},
		"ingles-basico":                   {"traducir", "numero", "color", "dia"},
		"verbos-ingles":                   {"pasado", "gerundio", "tercera_persona"},
		"pronunciacion-util":              {"silabas_ingles", "deletrear", "vocales", "terminacion"},
		"historia-pr":                     {"eventos", "anio_de", "siglo", "hace_anos"},
		"historia-mundial":                {"eventos", "era", "siglo", "entre"},
		"ciencias":                        {"metodo_cientifico", "convertir_temperatura", "densidad", "velocidad"},
		"biologia":                        {"reinos", "clasificar", "es_vivo", "fotosintesis"},
		"quimica":                         {"simbolo", "masa_molar", "ph_tipo", "estados"},
		"fisica-escolar":                  {"fuerza", "energia_cinetica", "trabajo", "potencia", "caida_libre"},
		"astronomia":                      {"distancia_luz_km", "anios_luz_a_km", "fase_luna", "es_bisiesto"},
		"planetas":                        {"lista", "datos", "orden", "mas_grande"},
		"cuerpo-humano":                   {"huesos", "sistema", "pulso_normal", "sentidos"},
		"salud-escolar":                   {"imc", "categoria_imc", "agua_diaria_litros", "sueno_recomendado_horas"},
		"nutricion":                       {"calorias", "grupo", "macros", "es_saludable"},
		"ejercicios-salud":                {"calorias_quemadas", "zona_cardiaca", "pasos_a_km", "meta_semanal"},
		"arte-educacion":                  {"colores_primarios", "mezcla", "es_calido", "complementario"},
		"dibujo-util":                     {"proporcion", "cuadricula", "punto_medio", "escala"},
		"colores-educacion":               {"hex_a_rgb", "rgb_a_hex", "aclarar", "nombre"},
		"musica-escolar":                  {"pulsos_compas", "duracion_nota_ms", "tempo_nombre"},
		"ritmo":                           {"ms_por_pulso", "pulsos_en", "patron", "es_sincopa"},
		"notas-musicales":                 {"indice", "siguiente", "frecuencia", "es_nota"},
		"acordes":                         {"mayor", "menor", "septima", "inversion"},
		"escalas-musicales":               {"mayor", "menor_natural", "pentatonica", "grados"},
		"programacion-ninos":              {"repetir", "secuencia", "si_entonces", "contar_hasta"},
		"logica-ninos":                    {"siguiente_numero", "es_par", "es_impar", "patron_colores"},
		"memoria-estudio":                 {"intervalos_dias", "retencion", "proxima_revision", "repeticiones"},
		"concentracion":                   {"pomodoro", "enfoque", "bloques"},
		"habitos-estudio":                 {"racha", "cumplimiento", "meta_alcanzada"},
		"horarios-clase":                  {"duracion_min", "choca", "ordenar", "huecos"},
		"notas-escolar":                   {"letra", "puntos", "aprobado", "necesita"},
		"promedios-escolar":               {"promedio", "ponderado", "mediana", "moda"},
		"asistencia-escolar":              {"porcentaje", "ausencias", "en_riesgo", "dias_para_meta"},
		"tareas":                          {"ordenar_por_entrega", "vencidas", "pendientes", "prioridad"},
		"examenes-util":                   {"tiempo_por_pregunta", "preguntas_para_meta", "distribucion", "confianza"},
		"rubricas":                        {"crear", "total", "nivel", "promedio_criterios"},
		"certificados-util":               {"codigo", "texto", "valido"},
		"progreso-curso":                  {"porcentaje", "restantes", "ritmo", "dias_estimados"},
		"becas-util":                      {"elegible", "monto_estimado", "faltan_documentos"},
		"cursos":                          {"crear", "duracion_total_min", "nivel_recomendado", "precio_por_hora"},
		"carreras-profesionales":          {"lista", "compatibilidad", "anios_estudio", "salario_rango"},
		"servidores-util":                 {"capacidad", "uso_percent", "sobra", "necesita_escalar"},
		"dominios":                        {"valido", "tld", "subdominio", "raiz"},
		"dns-util":                        {"registro", "ttl_texto", "es_ip", "reverso"},
		"certificados-nube":               {"dias_restantes", "por_vencer", "estado"},
		"balanceo":                        {"siguiente", "menos_cargado", "reparto", "con_peso"},
		"escalado-nube":                   {"instancias", "decision", "nuevo_total"},
		"contenedores-util":               {"nombre_valido", "memoria_mb", "cpu_limite"},
		"imagenes-contenedor":             {"parsear", "etiqueta", "es_latest", "tamano_total_mb"},
		"orquestacion-util":               {"replicas", "listas_percent", "paso_actualizacion"},
		"colas-nube":                      {"crear", "enviar", "recibir", "profundidad", "espera_estimada_seg"},
		"eventos-nube":                    {"crear", "filtrar", "contar", "ultimo"},
		"webhooks-util":                   {"firma", "verificar", "reintento_seg", "cabeceras"},
		"api-util":                        {"ruta", "consulta", "respuesta", "es_error"},
		"rest-util":                       {"metodo_para", "estado_para", "coleccion_url", "recurso_url"},
		"graphql-util":                    {"consulta", "mutacion", "variables_json"},
		"autenticacion-nube":              {"fuerza_clave", "token_expirado", "sesion_valida"},
		"autorizacion":                    {"puede", "puede_todo", "faltantes"},
		"validador-orcid":                 {"es_valido", "limpiar", "formatear"},
		"ordenamiento-burbuja":            {"ordenar", "descendente", "esta_ordenado"},
		"ordenamiento-insercion":          {"ordenar", "descendente", "esta_ordenado"},
		"ordenamiento-seleccion":          {"ordenar", "descendente", "esta_ordenado"},
		"ordenamiento-mezcla":             {"ordenar", "descendente", "esta_ordenado"},
		"ordenamiento-rapido":             {"ordenar", "descendente", "esta_ordenado"},
		"ordenamiento-monticulo":          {"ordenar", "descendente", "esta_ordenado"},
		"ordenamiento-concha":             {"ordenar", "descendente", "esta_ordenado"},
		"ordenamiento-conteo":             {"ordenar", "descendente", "esta_ordenado"},
		"ordenamiento-radix":              {"ordenar", "descendente", "esta_ordenado"},
		"ordenamiento-cubetas":            {"ordenar", "descendente", "esta_ordenado"},
		"ordenamiento-gnomo":              {"ordenar", "descendente", "esta_ordenado"},
		"ordenamiento-coctel":             {"ordenar", "descendente", "esta_ordenado"},
		"ordenamiento-peine":              {"ordenar", "descendente", "esta_ordenado"},
		"ordenamiento-panqueque":          {"ordenar", "descendente", "esta_ordenado"},
		"busqueda-lineal":                 {"indice", "buscar", "contiene", "contar"},
		"busqueda-binaria":                {"indice", "buscar", "contiene", "contar"},
		"busqueda-salto":                  {"indice", "buscar", "contiene", "contar"},
		"busqueda-interpolacion":          {"indice", "buscar", "contiene", "contar"},
		"busqueda-exponencial":            {"indice", "buscar", "contiene", "contar"},
		"busqueda-fibonacci":              {"indice", "buscar", "contiene", "contar"},
		"busqueda-ternaria":               {"indice", "buscar", "contiene", "contar"},
		"busqueda-centinela":              {"indice", "buscar", "contiene", "contar"},
		"crc-32":                          {"calcular", "hexadecimal", "verificar"},
		"crc-16":                          {"calcular", "hexadecimal", "verificar"},
		"adler-32":                        {"calcular", "hexadecimal", "verificar"},
		"fnv1a-32":                        {"calcular", "hexadecimal", "verificar"},
		"fnv1-32":                         {"calcular", "hexadecimal", "verificar"},
		"djb2":                            {"calcular", "hexadecimal", "verificar"},
		"sdbm":                            {"calcular", "hexadecimal", "verificar"},
		"jenkins":                         {"calcular", "hexadecimal", "verificar"},
		"murmur3-32":                      {"calcular", "hexadecimal", "verificar"},
		"fletcher-16":                     {"calcular", "hexadecimal", "verificar"},
		"xxhash-32":                       {"calcular", "hexadecimal", "verificar"},
		"fecha-americana":                 {"formatear", "analizar", "es_valida"},
		"fecha-europea":                   {"formatear", "analizar", "es_valida"},
		"fecha-larga":                     {"formatear", "analizar", "es_valida"},
		"fecha-rfc-2822":                  {"formatear", "analizar", "es_valida"},
		"fecha-unix":                      {"formatear", "analizar", "es_valida"},
		"fecha-juliana":                   {"formatear", "analizar", "es_valida"},
		"fecha-ordinal":                   {"formatear", "analizar", "es_valida"},
		"hora-12-horas":                   {"formatear", "analizar", "es_valida"},
		"semana-iso":                      {"formatear", "analizar", "es_valida"},
		"etiqueta-enlace":                 {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo", "externo"},
		"etiqueta-imagen":                 {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo", "con_dimensiones"},
		"etiqueta-boton":                  {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo", "enviar"},
		"etiqueta-entrada":                {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo", "con_tipo"},
		"etiqueta-formulario":             {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo", "con_campos"},
		"etiqueta-tabla":                  {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo", "con_encabezado"},
		"etiqueta-lista":                  {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo", "ordenada"},
		"etiqueta-lista-ordenada":         {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo", "con_inicio"},
		"etiqueta-titulo":                 {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo"},
		"etiqueta-parrafo":                {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo"},
		"etiqueta-division":               {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo"},
		"etiqueta-seccion":                {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo"},
		"etiqueta-articulo":               {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo"},
		"etiqueta-encabezado-pagina":      {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo"},
		"etiqueta-pie-pagina":             {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo"},
		"etiqueta-navegacion":             {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo"},
		"etiqueta-principal":              {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo"},
		"etiqueta-lateral":                {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo"},
		"etiqueta-figura":                 {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo", "con_pie"},
		"etiqueta-video":                  {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo", "con_controles", "con_fuente"},
		"etiqueta-audio":                  {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo", "con_controles", "con_fuente"},
		"etiqueta-lienzo":                 {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo", "con_tamano"},
		"etiqueta-seleccion":              {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo", "con_opciones"},
		"etiqueta-area-texto":             {"crear", "con_clase", "con_id", "atributos_default", "escapar", "atributo", "con_filas"},
		"estado-http-200":                 {"codigo", "mensaje", "mensaje_en", "clase", "es_exito", "reintentar", "es_redireccion"},
		"estado-http-201":                 {"codigo", "mensaje", "mensaje_en", "clase", "es_exito", "reintentar", "es_redireccion"},
		"estado-http-204":                 {"codigo", "mensaje", "mensaje_en", "clase", "es_exito", "reintentar", "es_redireccion"},
		"estado-http-301":                 {"codigo", "mensaje", "mensaje_en", "clase", "es_exito", "reintentar", "es_redireccion"},
		"estado-http-302":                 {"codigo", "mensaje", "mensaje_en", "clase", "es_exito", "reintentar", "es_redireccion"},
		"estado-http-304":                 {"codigo", "mensaje", "mensaje_en", "clase", "es_exito", "reintentar", "es_redireccion"},
		"estado-http-308":                 {"codigo", "mensaje", "mensaje_en", "clase", "es_exito", "reintentar", "es_redireccion"},
		"estado-http-400":                 {"codigo", "mensaje", "mensaje_en", "clase", "es_exito", "reintentar", "es_redireccion"},
		"estado-http-401":                 {"codigo", "mensaje", "clase", "es_exito", "reintentar", "es_error_cliente", "es_error_servidor", "es_error", "es_redireccion", "clase_codigo", "mensaje_en", "descripcion"},
		"estado-http-403":                 {"codigo", "mensaje", "clase", "es_exito", "reintentar", "es_error_cliente", "es_error_servidor", "es_error", "es_redireccion", "clase_codigo", "mensaje_en", "descripcion"},
		"estado-http-404":                 {"codigo", "mensaje", "clase", "es_exito", "reintentar", "es_error_cliente", "es_error_servidor", "es_error", "es_redireccion", "clase_codigo", "mensaje_en", "descripcion"},
		"estado-http-405":                 {"codigo", "mensaje", "clase", "es_exito", "reintentar", "es_error_cliente", "es_error_servidor", "es_error", "es_redireccion", "clase_codigo", "mensaje_en", "descripcion"},
		"estado-http-409":                 {"codigo", "mensaje", "clase", "es_exito", "reintentar", "es_error_cliente", "es_error_servidor", "es_error", "es_redireccion", "clase_codigo", "mensaje_en", "descripcion"},
		"estado-http-418":                 {"codigo", "mensaje", "clase", "es_exito", "reintentar", "es_error_cliente", "es_error_servidor", "es_error", "es_redireccion", "clase_codigo", "mensaje_en", "descripcion"},
		"estado-http-422":                 {"codigo", "mensaje", "clase", "es_exito", "reintentar", "es_error_cliente", "es_error_servidor", "es_error", "es_redireccion", "clase_codigo", "mensaje_en", "descripcion"},
		"estado-http-429":                 {"codigo", "mensaje", "clase", "es_exito", "reintentar", "es_error_cliente", "es_error_servidor", "es_error", "es_redireccion", "clase_codigo", "mensaje_en", "descripcion"},
		"estado-http-500":                 {"codigo", "mensaje", "clase", "es_exito", "reintentar", "es_error_cliente", "es_error_servidor", "es_error", "es_redireccion", "clase_codigo", "mensaje_en", "descripcion"},
		"estado-http-502":                 {"codigo", "mensaje", "clase", "es_exito", "reintentar", "es_error_cliente", "es_error_servidor", "es_error", "es_redireccion", "clase_codigo", "mensaje_en", "descripcion"},
		"estado-http-503":                 {"codigo", "mensaje", "clase", "es_exito", "reintentar", "es_error_cliente", "es_error_servidor", "es_error", "es_redireccion", "clase_codigo", "mensaje_en", "descripcion"},
		"estado-http-504":                 {"codigo", "mensaje", "clase", "es_exito", "reintentar", "es_error_cliente", "es_error_servidor", "es_error", "es_redireccion", "clase_codigo", "mensaje_en", "descripcion"},
		"tipo-mime-html":                  {"tipo", "extension", "extensiones", "categoria", "es_binario", "es_texto", "coincide_extension", "tipo_principal", "subtipo"},
		"tipo-mime-css":                   {"tipo", "extension", "extensiones", "categoria", "es_binario", "es_texto", "coincide_extension", "tipo_principal", "subtipo"},
		"tipo-mime-javascript":            {"tipo", "extension", "extensiones", "categoria", "es_binario", "es_texto", "coincide_extension", "tipo_principal", "subtipo"},
		"tipo-mime-json":                  {"tipo", "extension", "extensiones", "categoria", "es_binario", "es_texto", "coincide_extension", "tipo_principal", "subtipo"},
		"tipo-mime-png":                   {"tipo", "extension", "extensiones", "categoria", "es_binario", "es_texto", "coincide_extension", "tipo_principal", "subtipo"},
		"tipo-mime-jpeg":                  {"tipo", "extension", "extensiones", "categoria", "es_binario", "es_texto", "coincide_extension", "tipo_principal", "subtipo"},
		"tipo-mime-gif":                   {"tipo", "extension", "extensiones", "categoria", "es_binario", "es_texto", "coincide_extension", "tipo_principal", "subtipo"},
		"tipo-mime-svg":                   {"tipo", "extension", "extensiones", "categoria", "es_binario", "es_texto", "coincide_extension", "tipo_principal", "subtipo"},
		"tipo-mime-webp":                  {"tipo", "extension", "extensiones", "categoria", "es_binario", "es_texto", "coincide_extension", "tipo_principal", "subtipo"},
		"tipo-mime-pdf":                   {"tipo", "extension", "extensiones", "categoria", "es_binario", "es_texto", "coincide_extension", "tipo_principal", "subtipo"},
		"tipo-mime-texto":                 {"tipo", "extension", "extensiones", "categoria", "es_binario", "es_texto", "coincide_extension", "tipo_principal", "subtipo"},
		"tipo-mime-csv":                   {"tipo", "extension", "extensiones", "categoria", "es_binario", "es_texto", "coincide_extension", "tipo_principal", "subtipo"},
		"tipo-mime-xml":                   {"tipo", "extension", "extensiones", "categoria", "es_binario", "es_texto", "coincide_extension", "tipo_principal", "subtipo"},
		"elementos-ligeros":               {"simbolo_de", "numero_de", "elemento_por_simbolo", "lista", "quiz"},
		"elementos-comunes":               {"simbolo_de", "numero_de", "elemento_por_simbolo", "lista", "quiz"},
		"elementos-metales-conocidos":     {"simbolo_de", "numero_de", "elemento_por_simbolo", "lista", "quiz"},
		"elementos-gases-nobles":          {"simbolo_de", "numero_de", "elemento_por_simbolo", "lista", "quiz"},
		"elementos-halogenos":             {"simbolo_de", "numero_de", "elemento_por_simbolo", "lista", "quiz"},
		"elementos-alcalinos":             {"simbolo_de", "numero_de", "elemento_por_simbolo", "lista", "quiz"},
		"elementos-alcalinoterreos":       {"simbolo_de", "numero_de", "elemento_por_simbolo", "lista", "quiz"},
		"elementos-metaloides":            {"simbolo_de", "numero_de", "elemento_por_simbolo", "lista", "quiz"},
		"acorde-do-mayor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"acorde-do-menor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"acorde-re-mayor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"acorde-re-menor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"acorde-mi-mayor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"acorde-mi-menor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"acorde-fa-mayor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"acorde-fa-menor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"acorde-sol-mayor":                {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"acorde-sol-menor":                {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"acorde-la-mayor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"acorde-la-menor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"acorde-si-mayor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"acorde-si-menor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"escala-do-mayor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"escala-re-mayor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"escala-mi-mayor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"escala-fa-mayor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"escala-sol-mayor":                {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"escala-la-mayor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"escala-si-mayor":                 {"notas", "notas_ingles", "frecuencias", "intervalos", "transportar"},
		"ejercicios-sumas":                {"generar", "verificar", "tipo", "ejemplo"},
		"ejercicios-restas":               {"generar", "verificar", "tipo", "ejemplo"},
		"ejercicios-multiplicaciones":     {"generar", "verificar", "tipo", "ejemplo"},
		"ejercicios-divisiones":           {"generar", "verificar", "tipo", "ejemplo"},
		"ejercicios-fracciones":           {"generar", "verificar", "tipo", "ejemplo"},
		"ejercicios-porcentajes":          {"generar", "verificar", "tipo", "ejemplo"},
		"ejercicios-ecuaciones":           {"generar", "verificar", "tipo", "ejemplo"},
		"ejercicios-geometria":            {"generar", "verificar", "tipo", "ejemplo"},
		"ejercicios-potencias":            {"generar", "verificar", "tipo", "ejemplo"},
		"ejercicios-raices":               {"generar", "verificar", "tipo", "ejemplo"},
		"ejercicios-promedios":            {"generar", "verificar", "tipo", "ejemplo"},
		"ejercicios-secuencias":           {"generar", "verificar", "tipo", "ejemplo"},
		"sla-99":                          {"disponibilidad", "inactividad_mes", "inactividad_anio", "cumple", "presupuesto_error"},
		"sla-99-5":                        {"disponibilidad", "inactividad_mes", "inactividad_anio", "cumple", "presupuesto_error"},
		"sla-99-9":                        {"disponibilidad", "inactividad_mes", "inactividad_anio", "cumple", "presupuesto_error"},
		"sla-99-95":                       {"disponibilidad", "inactividad_mes", "inactividad_anio", "cumple", "presupuesto_error"},
		"sla-99-99":                       {"disponibilidad", "inactividad_mes", "inactividad_anio", "cumple", "presupuesto_error"},
		"sla-99-999":                      {"disponibilidad", "inactividad_mes", "inactividad_anio", "cumple", "presupuesto_error"},
		"costo-servidor-pequeno":          {"precio_base", "unidad", "costo_mensual", "costo_anual", "estimar"},
		"costo-servidor-mediano":          {"precio_base", "unidad", "costo_mensual", "costo_anual", "estimar"},
		"costo-servidor-grande":           {"precio_base", "unidad", "costo_mensual", "costo_anual", "estimar"},
		"costo-base-datos":                {"precio_base", "unidad", "costo_mensual", "costo_anual", "estimar"},
		"costo-almacenamiento-objetos":    {"precio_base", "unidad", "costo_mensual", "costo_anual", "estimar"},
		"costo-transferencia-salida":      {"precio_base", "unidad", "costo_mensual", "costo_anual", "estimar"},
		"costo-balanceador":               {"precio_base", "unidad", "costo_mensual", "costo_anual", "estimar"},
		"costo-cache":                     {"precio_base", "unidad", "costo_mensual", "costo_anual", "estimar"},
		"costo-funciones-sin-servidor":    {"precio_base", "unidad", "costo_mensual", "costo_anual", "estimar"},
		"despliegue-azul-verde":           {"pasos", "trafico_en_paso", "pasos_total", "riesgo", "duracion_estimada"},
		"despliegue-canario":              {"pasos", "trafico_en_paso", "pasos_total", "riesgo", "duracion_estimada"},
		"despliegue-progresivo":           {"pasos", "trafico_en_paso", "pasos_total", "riesgo", "duracion_estimada"},
		"despliegue-recrear":              {"pasos", "trafico_en_paso", "pasos_total", "riesgo", "duracion_estimada"},
		"despliegue-sombra":               {"pasos", "trafico_en_paso", "pasos_total", "riesgo", "duracion_estimada"},
		"despliegue-con-banderas":         {"pasos", "trafico_en_paso", "pasos_total", "riesgo", "duracion_estimada"},
		"escalado-por-cpu":                {"replicas_necesarias", "debe_escalar", "enfriamiento", "limites", "objetivo"},
		"escalado-por-memoria":            {"replicas_necesarias", "debe_escalar", "enfriamiento", "limites", "objetivo"},
		"escalado-por-cola":               {"replicas_necesarias", "debe_escalar", "enfriamiento", "limites", "objetivo"},
		"escalado-por-peticiones":         {"replicas_necesarias", "debe_escalar", "enfriamiento", "limites", "objetivo"},
		"escalado-por-latencia":           {"replicas_necesarias", "debe_escalar", "enfriamiento", "limites", "objetivo"},
		"escalado-por-errores":            {"replicas_necesarias", "debe_escalar", "enfriamiento", "limites", "objetivo"},
		"balanceo-round-robin":            {"elegir", "distribuir", "algoritmo", "descripcion"},
		"balanceo-menos-conexiones":       {"elegir", "distribuir", "algoritmo", "descripcion"},
		"balanceo-hash-ip":                {"elegir", "distribuir", "algoritmo", "descripcion"},
		"balanceo-ponderado":              {"elegir", "distribuir", "algoritmo", "descripcion"},
		"balanceo-aleatorio-con-semilla":  {"elegir", "distribuir", "algoritmo", "descripcion"},
		"balanceo-menor-latencia":         {"elegir", "distribuir", "algoritmo", "descripcion"},
		"estrategia-cache-aside":          {"operaciones", "lecturas_bd", "latencia_media", "consistencia"},
		"cache-lectura-directa":           {"operaciones", "lecturas_bd", "latencia_media", "consistencia"},
		"cache-escritura-directa":         {"operaciones", "lecturas_bd", "latencia_media", "consistencia"},
		"cache-escritura-diferida":        {"operaciones", "lecturas_bd", "latencia_media", "consistencia"},
		"cache-escritura-alrededor":       {"operaciones", "lecturas_bd", "latencia_media", "consistencia"},
		"cache-con-ttl":                   {"operaciones", "lecturas_bd", "latencia_media", "consistencia"},
		"respaldo-completo":               {"espacio_total", "tiempo_restauracion", "copias_recomendadas", "retencion_dias"},
		"respaldo-incremental":            {"espacio_total", "tiempo_restauracion", "copias_recomendadas", "retencion_dias"},
		"respaldo-diferencial":            {"espacio_total", "tiempo_restauracion", "copias_recomendadas", "retencion_dias"},
		"respaldo-espejo":                 {"espacio_total", "tiempo_restauracion", "copias_recomendadas", "retencion_dias"},
		"respaldo-3-2-1":                  {"espacio_total", "tiempo_restauracion", "copias_recomendadas", "retencion_dias"},
		"respaldo-instantaneas":           {"espacio_total", "tiempo_restauracion", "copias_recomendadas", "retencion_dias"},
		"metrica-latencia-p95":            {"umbrales", "nivel", "es_critico", "margen_al_critico"},
		"metrica-tasa-errores":            {"umbrales", "nivel", "es_critico", "margen_al_critico"},
		"metrica-uso-cpu-servidor":        {"umbrales", "nivel", "es_critico", "margen_al_critico"},
		"metrica-uso-memoria-servidor":    {"umbrales", "nivel", "es_critico", "margen_al_critico"},
		"metrica-uso-disco":               {"umbrales", "nivel", "es_critico", "margen_al_critico"},
		"metrica-conexiones-activas":      {"umbrales", "nivel", "es_critico", "margen_al_critico"},
		"metrica-profundidad-cola":        {"umbrales", "nivel", "es_critico", "margen_al_critico"},
		"metrica-peticiones-por-segundo":  {"umbrales", "nivel", "es_critico", "margen_al_critico"},
		"metrica-saturacion-hilos":        {"umbrales", "nivel", "es_critico", "margen_al_critico"},
		"metrica-tiempo-respuesta-db":     {"umbrales", "nivel", "es_critico", "margen_al_critico"},
		"cola-fifo":                       {"encolar", "desencolar", "ordenar", "capacidad_recomendada"},
		"cola-de-prioridad":               {"encolar", "desencolar", "ordenar", "capacidad_recomendada"},
		"cola-con-retraso":                {"encolar", "desencolar", "ordenar", "capacidad_recomendada"},
		"cola-de-muertos":                 {"encolar", "desencolar", "ordenar", "capacidad_recomendada"},
		"cola-publicacion-suscripcion":    {"encolar", "desencolar", "ordenar", "capacidad_recomendada"},
		"cola-por-lotes":                  {"encolar", "desencolar", "ordenar", "capacidad_recomendada"},
		"limite-por-minuto":               {"permitido", "restantes", "limite", "reinicio_en", "porcentaje_usado"},
		"limite-por-hora":                 {"permitido", "restantes", "limite", "reinicio_en", "porcentaje_usado"},
		"limite-por-dia":                  {"permitido", "restantes", "limite", "reinicio_en", "porcentaje_usado"},
		"limite-ventana-deslizante":       {"permitido", "restantes", "limite", "reinicio_en", "porcentaje_usado"},
		"limite-cubeta-tokens":            {"permitido", "restantes", "limite", "reinicio_en", "porcentaje_usado"},
		"limite-cubeta-fugas":             {"permitido", "restantes", "limite", "reinicio_en", "porcentaje_usado"},
		"region-norte-nube":               {"zonas", "latencia_estimada", "es_multizona", "redundancia"},
		"region-sur-nube":                 {"zonas", "latencia_estimada", "es_multizona", "redundancia"},
		"region-este-nube":                {"zonas", "latencia_estimada", "es_multizona", "redundancia"},
		"region-oeste-nube":               {"zonas", "latencia_estimada", "es_multizona", "redundancia"},
		"region-central-nube":             {"zonas", "latencia_estimada", "es_multizona", "redundancia"},
		"multirregion":                    {"zonas", "latencia_estimada", "es_multizona", "redundancia"},
		"cabeceras-seguridad":             {"cabeceras", "recomendadas", "tiene_cabecera", "puntaje"},
		"politica-contrasenas":            {"evaluar", "es_fuerte", "largo_minimo", "requisitos"},
		"expiracion-tokens":               {"vigente", "restante", "debe_renovar", "ttl_recomendado"},
		"rotacion-claves":                 {"debe_rotar", "dias_restantes", "proxima_rotacion", "intervalo_recomendado"},
		"cifrado-en-transito":             {"es_seguro", "version_tls_minima", "puerto_seguro", "protocolos"},
		"lista-permitidos-ip":             {"permitida", "agregar", "quitar", "contar"},
		"presupuesto-mensual-nube":        {"porcentaje_usado", "nivel_alerta", "proyeccion_fin_mes", "gasto_diario_permitido"},
		"alerta-gasto-50-porciento":       {"porcentaje_usado", "nivel_alerta", "proyeccion_fin_mes", "gasto_diario_permitido"},
		"alerta-gasto-80-porciento":       {"porcentaje_usado", "nivel_alerta", "proyeccion_fin_mes", "gasto_diario_permitido"},
		"alerta-gasto-100-porciento":      {"porcentaje_usado", "nivel_alerta", "proyeccion_fin_mes", "gasto_diario_permitido"},
		"pronostico-gasto-nube":           {"porcentaje_usado", "nivel_alerta", "proyeccion_fin_mes", "gasto_diario_permitido"},
		"alerta-anomalia-costo":           {"porcentaje_usado", "nivel_alerta", "proyeccion_fin_mes", "gasto_diario_permitido"},
		"reintento-exponencial":           {"espera_en_intento", "espera_total", "max_intentos"},
		"reintento-lineal":                {"espera_en_intento", "espera_total", "max_intentos"},
		"reintento-fijo":                  {"espera_en_intento", "espera_total", "max_intentos"},
		"reintento-con-variacion":         {"espera_en_intento", "espera_total", "max_intentos"},
		"cortocircuito":                   {"debe_abrir", "estado", "tiempo_enfriamiento"},
		"tiempo-espera-servicio":          {"recomendado_ms", "excede", "presupuesto_total"},
		"chequeo-salud":                   {"evaluar", "fallando", "puntaje"},
		"sonda-listo":                     {"listo", "intervalo_segundos", "fallos_para_no_listo"},
		"sonda-vivo":                      {"vivo", "intervalo_segundos", "fallos_para_reiniciar"},
		"drenaje-conexiones":              {"tiempo_espera", "completo", "intervalo_revision"},
		"apagado-ordenado":                {"pasos", "tiempo_maximo", "orden_valido"},
		"versionado-api-url":              {"extraer_version", "ruta_con_version", "es_version_valida"},
		"versionado-api-cabecera":         {"cabecera", "valor", "extraer_version"},
		"deprecacion-api":                 {"dias_restantes", "esta_deprecada", "aviso"},
		"medidas-cocina":                  {"tazas_a_ml", "ml_a_tazas", "cucharadas_a_ml", "cucharaditas_a_ml", "onzas_a_ml"},
		"medidas-hogar":                   {"pies_a_metros", "metros_a_pies", "pulgadas_a_cm", "yardas_a_metros", "area_pies2_a_m2"},
		"temperatura-cotidiana":           {"c_a_f", "f_a_c", "horno_moderado", "diferencia"},
		"tiempo-cocina":                   {"minutos_a_horas", "por_libra", "descanso_recomendado", "formato"},
		"porcentajes-cotidianos":          {"parte_de", "que_porcentaje", "cambio", "con_aumento", "con_rebaja"},
		"proporciones-receta":             {"factor", "escalar", "por_persona", "faltante"},
		"velocidad-viaje":                 {"kmh_a_mph", "mph_a_kmh", "tiempo_horas", "distancia"},
		"consumo-gasolina":                {"mpg", "galones_para", "costo_viaje", "litros_a_galones"},
		"distancias-mapa":                 {"km_entre", "millas_entre", "rumbo_grados", "punto_medio", "dentro_radio"},
		"coordenadas-gps":                 {"a_dms", "desde_dms", "latitud_valida", "longitud_valida"},
		"reloj-24h":                       {"a_24h", "a_12h", "minutos_entre", "sumar_minutos"},
		"calendario-lunar-practico":       {"edad_dias", "iluminacion", "fase", "dias_para_llena"},
		"amanecer-atardecer":              {"declinacion", "duracion_dia", "amanecer_aprox", "atardecer_aprox"},
		"indice-calor":                    {"fahrenheit", "celsius", "nivel", "humedad_valida"},
		"sensacion-frio":                  {"fahrenheit", "celsius", "aplica", "diferencia"},
		"punto-rocio":                     {"rocio_c", "humedad_desde_rocio", "riesgo_condensacion", "margen"},
		"lluvia-medidas":                  {"pulgadas_a_mm", "mm_a_pulgadas", "litros_en_techo", "galones_en_techo"},
		"viento-escala":                   {"nudos_a_mph", "mph_a_nudos", "beaufort", "descripcion"},
		"presion-atmosferica":             {"hpa_a_inhg", "inhg_a_hpa", "altitud_aprox_m", "normal"},
		"mareas-practicas":                {"subida_hora", "fraccion", "altura", "mitad_marea"},
		"fases-sueno":                     {"ciclos", "horas_para_ciclos", "despertar_desde", "dormir_para"},
		"hidratacion-diaria":              {"ml_por_kg", "vasos", "litros", "con_ejercicio"},
		"pasos-actividad":                 {"km", "pasos_para_km", "calorias_aprox", "meta_pct"},
		"ritmo-corredor":                  {"paso_min_km", "tiempo_meta", "velocidad_kmh", "paso_a_milla"},
		"energia-hogar":                   {"kwh", "costo", "costo_mensual", "amperios"},
		"foto-exposicion":                 {"ev", "pasos_entre", "iso_para", "velocidad_equivalente"},
		"foto-distancia-focal":            {"angulo_grados", "equivalente_35mm", "tipo", "factor_desde_sensor"},
		"foto-profundidad-campo":          {"hiperfocal_m", "cerca_m", "lejos_m", "total_m"},
		"foto-resolucion-impresion":       {"pixeles_para", "dpi_real", "tamano_max_pulg", "calidad"},
		"video-tasa-bits":                 {"mb_por_minuto", "tamano_mb", "mbps_para", "minutos_en"},
		"video-resoluciones":              {"pixeles", "megapixeles", "nombre", "aspecto"},
		"pantalla-aspecto":                {"alto_desde_ancho", "ancho_desde_alto", "relacion", "es_vertical"},
		"color-rgb-hsl-practico":          {"rgb_a_hex", "hex_a_rgb", "rgb_a_hsl", "gris"},
		"texto-sobre-fondo":               {"luminancia", "contraste", "cumple_aa", "mejor_texto"},
		"paleta-foto-temperatura":         {"descripcion", "mired", "desde_mired", "uso_hogar"},
		"impresion-papel":                 {"tamano", "area", "area_util", "cabe"},
		"foto-tamanos-redes":              {"cuadrada", "vertical", "historia", "horizontal", "perfil"},
		"miniatura-video":                 {"tamano", "escalar", "zona_segura", "aspecto"},
		"audio-niveles-db":                {"db_a_amplitud", "amplitud_a_db", "ganancia_total", "margen"},
		"audio-frecuencias-notas":         {"midi_a_hz", "hz_a_midi", "semitonos_entre", "octava_arriba"},
		"audio-muestreo":                  {"kbps", "mb_por_minuto", "tamano_mb", "calidad_cd"},
		"luz-lumenes-hogar":               {"lumenes_cuarto", "vatios_led", "equivalente_incandescente", "bombillas"},
		"sombra-solar":                    {"largo", "angulo_desde", "altura_desde", "es_mediodia_aprox"},
		"cartel-letras":                   {"altura_cm", "distancia_max_m", "altura_pulg", "lineas_caben"},
		"foto-encuadre-tercios":           {"puntos", "lineas_x", "lineas_y", "cerca_de_punto"},
		"video-cuadros-segundo":           {"cuadros", "segundos", "camara_lenta_factor", "duracion_lenta"},
		"imagen-peso-archivo":             {"megapixeles", "jpg_mb_aprox", "png_mb_aprox", "crudo_mb"},
		"color-imprenta-cmyk":             {"rgb_a_cmyk", "cmyk_a_rgb", "tinta_total", "excede_limite"},
		"pantalla-ppi":                    {"ppi", "diagonal_pixeles", "tamano_punto_mm", "es_retina"},
		"foto-regla-sunny16":              {"velocidad", "apertura_para", "ev_sol", "descripcion"},
		"beisbol-estadisticas":            {"promedio", "embasado", "slugging", "ops", "era"},
		"baloncesto-tiros":                {"porcentaje", "efectivo", "puntos_por_tiro", "tiro_libre"},
		"futbol-puntos-liga":              {"puntos", "diferencia_goles", "puntos_por_partido", "forma"},
		"voleibol-marcador":               {"gana_set", "faltan", "gana_partido", "siguiente_rotacion"},
		"tenis-marcador":                  {"nombre_punto", "gana_juego", "gana_set", "es_tiebreak", "gana_tiebreak"},
		"golf-handicap-practico":          {"neto", "diferencial", "bajo_par", "promedio_hoyos"},
		"boliche-puntuacion":              {"total", "es_chuza", "es_spare", "maximo"},
		"domino-parejas-pr":               {"puntos_mano", "gana_mano", "faltan", "es_capicua", "es_doble"},
		"baraja-espanola-puntos":          {"puntos_carta", "puntos_mano", "total_baraja", "gana"},
		"ajedrez-reloj":                   {"segundos_por_jugada", "tiempo_total_min", "formato", "ritmo"},
		"carrera-5k-plan":                 {"ritmo_meta", "tiempo_parcial", "km_semana", "velocidad_kmh"},
		"maraton-ritmos":                  {"ritmo_por_km", "parcial_km", "geles_necesarios", "ritmo_milla"},
		"ciclismo-velocidad":              {"velocidad_kmh", "tiempo_min", "metros_por_pedalada", "velocidad_cadencia"},
		"natacion-ritmo":                  {"ritmo_100m", "tiempo_total", "brazadas_por_minuto", "distancia_por_brazada"},
		"boxeo-cronometro-asaltos":        {"duracion_total_min", "asalto_actual", "fase", "segundos_restantes"},
		"artes-marciales-cinturones":      {"orden_cinturon", "siguiente_cinturon", "meses_minimos", "es_avanzado"},
		"pesca-medidas":                   {"pulgadas_a_cm", "cm_a_pulgadas", "libras_a_kg", "peso_estimado_kg", "es_legal"},
		"senderismo-ruta":                 {"tiempo_horas", "ritmo_min_km", "agua_litros", "dificultad"},
		"camping-equipo-peso":             {"peso_total_kg", "porcentaje_peso_corporal", "categoria_peso", "comida_por_dia"},
		"kayak-remada":                    {"velocidad_kmh", "tiempo_min", "paladas_totales", "distancia_por_palada_m"},
		"surf-olas-practico":              {"altura_pies", "calidad_periodo", "energia_relativa", "tabla_recomendada"},
		"patineta-trucos-puntos":          {"puntos_truco", "total_ronda", "promedio_truco", "nivel_puntos"},
		"curva-niveles-rpg":               {"xp_para_nivel", "xp_siguiente", "nivel_desde_xp", "progreso_porcentaje"},
		"llave-eliminacion-directa":       {"rondas", "partidos_totales", "partidos_ronda", "exenciones"},
		"liga-calendario-partidos":        {"jornadas", "partidos_por_jornada", "partidos_totales", "puntos"},
		"calendario-contenido-redes":      {"publicaciones_mes", "horas_mes", "dias_entre", "porcentaje_video"},
		"texto-redes-limites":             {"limite_plataforma", "cabe", "restantes", "porcentaje_usado"},
		"hashtags-utiles":                 {"es_valido", "cantidad_recomendada", "caracteres_totales", "promedio_largo"},
		"enlaces-codigo-corto":            {"codigo_de_numero", "numero_de_codigo", "combinaciones", "largo_para_enlaces"},
		"formulario-solicitud-servicio":   {"es_valido", "prioridad", "tiempo_respuesta_horas", "campos_completos"},
		"accesibilidad-lectura-web":       {"escala_texto", "cumple_minimo", "interlineado", "ancho_linea_caracteres", "es_ancho_comodo"},
		"accesibilidad-teclado":           {"tiempo_teclado_seg", "es_alcanzable", "saltos_necesarios", "porcentaje_alcanzable"},
		"contraste-botones-web":           {"luminancia", "relacion_contraste", "cumple_aa", "nivel"},
		"imagenes-alt-texto":              {"es_valido", "puntaje", "necesita_alt", "porcentaje_con_alt"},
		"video-subtitulos-tiempos":        {"caracteres_por_segundo", "es_legible", "duracion_minima", "lineas_necesarias", "formato_tiempo"},
		"audio-podcast-web":               {"reproductor_html", "tiempo_formato", "enlace_minuto", "minutos_a_velocidad"},
		"boletin-correo-asuntos":          {"largo_ideal", "tiene_gancho", "puntaje", "variantes"},
		"pagina-aterrizaje-secciones":     {"secciones_recomendadas", "puntaje_pagina", "faltan", "orden_valido"},
		"moderacion-comentarios-web":      {"enlaces_en", "mayusculas_pct", "riesgo", "decision"},
		"reservas-mesa-web":               {"mesas_necesarias", "quedan_libres", "deposito", "horario_valido", "confirmacion"},
		"menu-restaurante-web":            {"precio_formato", "con_ivu", "plato_html", "total_con_ivu"},
		"catalogo-productos-web":          {"precio_final", "etiqueta_descuento", "estado_stock", "tarjeta_html"},
		"opiniones-clientes-web":          {"promedio", "distribucion", "porcentaje_positivas", "estrellas_texto"},
		"preguntas-frecuentes-web":        {"ancla", "faq_html", "buscar"},
		"enlace-direccion-mapa":           {"codificar", "enlace_mapa", "enlace_ruta", "enlace_coordenadas"},
		"enlace-mensaje-comercio":         {"solo_digitos", "enlace_whatsapp", "enlace_sms", "enlace_correo"},
		"qr-contenido-practico":           {"qr_wifi", "qr_enlace", "qr_correo", "qr_telefono", "cabe_en_qr"},
		"vcard-contacto":                  {"vcard", "nombre_archivo", "telefono_formato", "correo_valido"},
		"calendario-evento-web":           {"fecha_ics", "ics_evento", "enlace_google", "duracion_minutos"},
		"encuesta-rapida-web":             {"total_votos", "porcentaje", "ganador", "barra_html"},
		"finanzas-presupuesto-503020":     {"necesidades", "gustos", "ahorro", "evaluar"},
		"finanzas-fondo-emergencia":       {"meta", "meses_para_meta", "aporte_necesario", "meses_cubiertos", "nivel"},
		"finanzas-interes-compuesto":      {"monto_final", "interes_ganado", "con_aportes", "regla_72"},
		"finanzas-tarjeta-pago-minimo":    {"pago_minimo", "interes_mensual", "meses_para_saldar", "total_intereses"},
		"finanzas-credito-utilizacion":    {"utilizacion", "utilizacion_total", "nivel", "pago_para_bajar"},
		"comercio-ivu-pr":                 {"tasa", "ivu", "total_con_ivu", "precio_sin_ivu", "desglose"},
		"pago-movil-pr-registro":          {"registro", "total_registros", "total_por_persona", "conteo", "promedio_pago"},
		"comercio-precio-venta-local":     {"precio_con_margen", "margen", "ganancia", "precio_sugerido"},
		"comercio-inventario-reorden":     {"punto_reorden", "stock_seguridad", "debe_reordenar", "cantidad_pedido", "dias_de_stock"},
		"comercio-turnos-empleados-horas": {"horas_turno", "horas_con_descanso", "pago_turno", "horas_extra", "pago_semanal", "formato_horas"},
		"comercio-nomina-horas-extra":     {"horas_extra", "tarifa_extra", "pago_semana", "costo_extra_equipo"},
		"cuenta-grupo-restaurante":        {"monto_propina", "total_con_cargos", "por_persona", "reparto_igual"},
		"finanzas-alquiler-vs-comprar":    {"pago_mensual_hipoteca", "inicial_necesario", "total_intereses", "costo_alquiler_anos"},
		"finanzas-auto-costo-milla":       {"costo_por_milla", "costo_gasolina_milla", "costo_viaje", "costo_anual"},
		"finanzas-seguro-deducible":       {"paga_asegurado", "paga_aseguradora", "conviene_reclamar", "ahorro_prima"},
		"comercio-citas-recordatorio":     {"falta_minutos", "cuando_recordar", "texto_recordatorio", "pendientes_en_ventana"},
		"comercio-lista-espera":           {"posicion", "siguiente", "espera_estimada_min", "agregar_si_no_esta", "quitar"},
		"comercio-entrega-zonas-pr":       {"cargo_entrega", "tiempo_estimado_min", "entrega_gratis_desde", "total_con_entrega"},
		"horario-negocio-semana":          {"horas_dia", "horas_semana", "abierto_en", "dias_abiertos"},
		"finanzas-metas-viaje":            {"falta", "ahorro_mensual_necesario", "meses_para_meta", "progreso_pct"},
		"finanzas-deuda-bola-nieve":       {"orden_bola_nieve", "total_deuda", "meses_para_saldar", "pago_liberado"},
		"finanzas-deuda-avalancha":        {"indices_por_tasa", "interes_mensual", "ahorro_interes", "tasa_promedio_ponderada"},
		"comercio-descuento-volumen":      {"pct_descuento", "precio_unitario", "total", "ahorro"},
		"comercio-costo-receta-venta":     {"costo_ingredientes", "costo_porcion", "precio_venta", "margen_real"},
		"comercio-feria-artesanal":        {"ganancia_neta", "ventas_para_equilibrio", "ticket_promedio", "margen_sobre_ventas"},
		"municipios-pr-coordenadas":       {"coordenadas", "latitud", "longitud", "municipios"},
		"municipios-pr-distancias":        {"km_entre_municipios", "millas_entre_municipios", "minutos_manejo_aprox", "mas_cercano"},
		"playas-pr-datos":                 {"coordenadas_playa", "municipio_playa", "playas", "conocida_para_surf"},
		"montanas-pr-datos":               {"altura_m", "altura_pies", "montanas", "mas_alta", "diferencia_altura"},
		"clima-escala-huracan":            {"categoria_numero", "nombre_categoria", "mph_a_kmh", "kmh_a_mph", "es_mayor"},
		"clima-lluvia-acumulada":          {"total_pulgadas", "promedio_diario", "dia_mas_lluvioso", "dias_con_lluvia", "pulgadas_a_mm"},
		"astro-fase-lunar-datos":          {"edad_desde_nueva", "nombre_fase", "iluminacion_pct", "es_creciente", "dias_para_llena"},
		"astro-planetas-datos":            {"distancia_ua", "periodo_anos", "diametro_km", "lunas", "planetas"},
		"astro-constelaciones-mes":        {"signo_del_mes", "visibles_en_mes", "mes_de_signo", "es_mes_valido"},
		"astro-eclipses-conceptos":        {"tipo_eclipse", "cobertura_pct", "es_anular", "es_total", "siguiente_saros"},
		"mapas-rumbo-compas":              {"normalizar_grados", "punto_cardinal", "opuesto", "diferencia_grados"},
		"mapas-escala-distancia":          {"distancia_real_km", "distancia_mapa_cm", "escala_para", "texto_escala"},
		"documentos-lista-verificacion":   {"porcentaje_listo", "faltantes", "completo", "resumen"},
		"documentos-vencimientos":         {"dias_restantes", "estado", "renovar_antes_de", "urge"},
		"hogar-despensa-caducidad":        {"vencidos", "por_vencer", "mas_urgente", "estado_producto"},
		"hogar-lista-compra":              {"total_articulos", "costo_total", "faltan_por_comprar", "presupuesto_alcanza"},
		"hogar-consumo-agua":              {"litros_por_dia", "costo_mensual", "ahorro_ducha", "litros_a_galones"},
		"hogar-limpieza-calendario":       {"toca_hoy", "proxima_limpieza", "dias_atraso", "tarea_del_dia"},
		"hogar-plantas-riego":             {"toca_regar", "litros_por_semana", "proximo_riego", "intervalo_ajustado"},
		"hogar-mascotas-edad":             {"edad_humana_perro", "edad_humana_gato", "etapa_perro", "etapa_gato"},
		"hogar-mascotas-comida":           {"gramos_diarios", "gramos_por_comida", "dias_por_bolsa", "costo_diario"},
		"viajes-equipaje-peso":            {"kg_a_libras", "libras_a_kg", "exceso_kg", "cabe_en_limite", "cargo_exceso"},
		"ciudades-diferencia-horaria":     {"diferencia_horas", "hora_en_destino", "mismo_dia", "dia_relativo"},
		"viajes-presupuesto-diario":       {"presupuesto_por_dia", "gasto_promedio_diario", "restante_por_dia", "estado_presupuesto"},
		"datos-telefonos-pr-area":         {"es_codigo_pr", "descripcion_codigo", "codigos_pr", "formatear_numero"},
		"salud-imc-educativo":             {"imc", "rango_educativo", "peso_para_imc", "libras_a_kg", "pulgadas_a_metros"},
		"salud-frecuencia-cardiaca-zonas": {"frecuencia_maxima_estimada", "rango_zona", "porcentaje_maximo", "zona_para_pulso"},
		"salud-calorias-mantenimiento":    {"metabolismo_basal_hombre", "metabolismo_basal_mujer", "mantenimiento", "factor_actividad"},
		"salud-proteina-diaria":           {"proteina_gramos", "proteina_por_comida", "gramos_por_kg_objetivo", "calorias_proteina"},
		"fitness-repeticion-maxima":       {"una_repeticion_maxima", "peso_para_reps", "porcentaje_maximo", "reps_estimadas"},
		"fitness-volumen-entrenamiento":   {"volumen_serie", "volumen_ejercicio", "repeticiones_totales", "toneladas_semanales"},
		"fitness-flexiones-progreso":      {"total_semanal", "meta_siguiente", "porcentaje_meta", "semanas_para_meta"},
		"fitness-estiramientos-tiempos":   {"tiempo_total_seg", "minutos_totales", "tiempo_semanal_min", "respiraciones"},
		"cocina-temperaturas-horno":       {"fahrenheit_a_celsius", "celsius_a_fahrenheit", "gas_mark_a_celsius", "descripcion_horno"},
		"cocina-tiempos-coccion":          {"minutos_guia_por_kg", "tiempo_total_min", "minutos_a_texto", "kg_necesarios"},
		"cocina-sustituciones": {"sustituto", "existe", "contar", "lista"},
		"cocina-pesos-ingredientes": {"gramos_taza", "gramos", "tazas", "contar"},
		"musica-tempo-bpm": {"ms_por_pulso", "segundos_compas", "nombre", "pulsos_en"},
		"musica-compases": {"pulsos", "valor_nota", "compases_en", "segundos_totales"},
		"musica-afinacion-instrumentos": {"cuerdas", "cantidad_cuerdas", "referencia_hz", "existe"},
		"musica-transponer-notas": {"escala", "transponer", "distancia", "es_sostenido"},
		"musica-escala-mayor-notas": {"notas", "grado", "patron", "contiene"},
		"musica-lectura-ritmica": {"pulsos", "total_compas", "cabe_en_44", "faltan"},
		"idiomas-saludos-viaje": {"saludo", "gracias", "contar", "idiomas"},
		"geografia-capitales-caribe": {"capital", "existe", "contar", "paises"},
		"historia-fechas-pr": {"evento", "anos_desde", "siglo", "contar"},
		"ciencias-diluciones-laboratorio": {"volumen_final", "concentracion_final", "factor_dilucion", "agua_a_anadir"},
		"matematicas-dinero-escolar": {"cambio", "total_monedas", "billetes_para", "resto"},
		"lectura-velocidad-libros": {"horas_libro", "dias_libro", "paginas_en", "ppm"},
		"nube-respaldo-fotos": {"gb_fotos", "meses_para_llenar", "fotos_caben", "uso_pct"},
		"nube-archivos-plan": {"cabe", "queda_gb", "uso_pct", "plan_sugerido"},
		"nube-sincronizacion-conflictos": {"mas_reciente", "nombre_copia", "es_copia", "diferencia_min"},
		"nube-carpetas-organizacion": {"ruta_fecha", "ruta_tema", "nombre_archivo", "niveles"},
		"nube-nombres-archivo-seguros": {"limpiar", "con_fecha", "con_version", "es_seguro"},
		"productividad-lista-tareas-prioridad": {"puntaje", "ordenar", "cuadrante", "urgentes"},
		"productividad-pomodoro-plan": {"total_minutos", "enfoque_minutos", "sesiones_en", "descanso_largo"},
		"productividad-bloques-tiempo": {"minutos_bloque", "ocupado_min", "libre_min", "solapan"},
		"productividad-reunion-agenda": {"total_minutos", "cabe", "por_tema", "ordenar_por_tiempo"},
		"productividad-notas-accion": {"pendientes", "hechas", "progreso_pct", "marcar"},
		"documentos-carta-formal": {"saludo", "cierre", "secciones", "palabras"},
		"documentos-resume-secciones": {"secciones", "faltantes", "anos_experiencia", "completo"},
		"documentos-recibo-digital": {"crear", "total_con_ivu", "numero", "es_recibo"},
		"documentos-acuerdo-simple-lista": {"partes", "faltantes", "completo", "nota"},
		"nube-correo-archivo-busqueda": {"por_remitente", "por_ano", "por_palabra", "contar"},
		"nube-calendario-respaldo-ics": {"crear", "contar_eventos", "titulos", "es_ics"},
		"nube-contactos-respaldo": {"duplicados", "unicos", "sin_telefono", "contar"},
		"racional": {"crear", "sumar", "multiplicar", "comparar"},
		"graficas-svg": {"linea", "barras", "dispersion", "histograma", "series", "etiquetas_puntos", "pastel", "mapa_calor"},
		"enteros-grandes": {"crear", "sumar", "multiplicar", "factorial", "es_primo"},
	}
	for i, def := range libDefs {
		if def.es != esperadoES[i] || def.en != esperadoEN[i] {
			t.Fatalf("módulo %d = %s/%s, esperaba %s/%s", i, def.es, def.en, esperadoES[i], esperadoEN[i])
		}
		var ns *moduleNS
		if def.fuente != "" {
			prog, _ := parseProgram("// brakvo:es\n")
			in := newInterp(prog, &bytes.Buffer{}, &bytes.Buffer{})
			var err error
			ns, err = in.buildFuente(def, pos{1, 1})
			if err != nil {
				t.Fatalf("%s: %v", def.es, err)
			}
		} else {
			ns = def.build()
		}
		for _, nombre := range funcionesES[def.es] {
			if _, ok := ns.lookupRaw(nombre); !ok {
				t.Errorf("%s no tiene %s", def.es, nombre)
			}
		}
		// Cada función ES tiene su par EN en el namespace.
		for _, f := range def.funcs {
			if _, ok := ns.lookupRaw(f.en); !ok {
				t.Errorf("%s no tiene el par inglés %s", def.es, f.en)
			}
		}
	}
}

func TestModulosCadaUnoEnEspanol(t *testing.T) {
	casos := []struct{ src, want string }{
		{`usar "matematicas"` + "\n" + `imprimir(matematicas.raiz(81), matematicas.factorial(5), matematicas.es_par(4))`, "9 120 verdadero\n"},
		{`usar "texto"` + "\n" + `imprimir(texto.mayusculas("juncos"), texto.quitar_acentos("áéí"), texto.unir(["a","b"], "-"))`, "JUNCOS aei a-b\n"},
		{`usar "listas"` + "\n" + `imprimir(listas.ordenar([3,1,2]), listas.sumar([1,2,3]), listas.unicos([1,1,2]))`, "[1, 2, 3] 6 [1, 2]\n"},
		{`usar "mapas"` + "\n" + `sea m = {"a": 1}` + "\n" + `imprimir(mapas.claves(m), mapas.obtener(m, "b", 9), mapas.tiene(m, "a"))`, "[a] 9 verdadero\n"},
		{`usar "fechas"` + "\n" + `imprimir(fechas.sumar_dias("2026-12-25", 7), fechas.diferencia_dias("2026-12-25", "2027-01-01"))`, "2027-01-01 7\n"},
		{`usar "json"` + "\n" + `sea d = json.desde_json("{\"a\": [1, 2]}")` + "\n" + `imprimir(d.a[1], json.a_json(d))`, "2 {\"a\":[1,2]}\n"},
		{"usar \"aleatorio\" como azar\nazar.sembrar(42)\nimprimir(azar.dado())", "4\n"},
		{`usar "estadistica"` + "\n" + `imprimir(estadistica.promedio([10,20,30]), estadistica.mediana([1,3,2]), estadistica.moda([2,2,3]))`, "20 2 2\n"},
		{`usar "dinero"` + "\n" + `imprimir(dinero.formatear(1234.5), dinero.con_impuesto(100, 11.5), dinero.dividir_entre(10, 3))`, "$1,234.50 111.5 [3.34, 3.33, 3.33]\n"},
		{`usar "validacion"` + "\n" + `imprimir(validacion.es_correo("ana@ejemplo.com"), validacion.es_correo("no"), validacion.es_codigo_postal("00777"))`, "verdadero falso verdadero\n"},
		{`usar "colores"` + "\n" + `imprimir(colores.rgb(245, 185, 33), colores.dorado, colores.contraste("#f5b921"), colores.desde_hex("#35d3ff"))`, "#f5b921 #f5b921 #000000 [53, 211, 255]\n"},
		{`usar "utilidades"` + "\n" + `imprimir(utilidades.por_defecto(nulo, "x"), utilidades.igual([1,2],[1,2]), utilidades.a_lista(1..=3))`, "x verdadero [1, 2, 3]\n"},
		// Namespace cruzado: importar en un idioma deja el otro vivo.
		{`usar "matematicas"` + "\n" + `imprimir(math.sqrt(16), matematicas.raíz(25), matematicas["raiz"](36))`, "4 5 6\n"},
	}
	for _, c := range casos {
		if got := runOK(t, "// brakvo:es\n"+c.src); got != c.want {
			t.Errorf("src=%q got=%q want=%q", c.src, got, c.want)
		}
	}
}

func TestModulosEachInEnglish(t *testing.T) {
	english = true
	defer func() { english = false }()
	casos := []struct{ src, want string }{
		{"use \"math\"\nprint(math.sqrt(81), math.factorial(5), math.is_even(4))", "9 120 true\n"},
		{"use \"text\"\nprint(text.upper(\"juncos\"), text.remove_accents(\"áéí\"), text.join([\"a\",\"b\"], \"-\"))", "JUNCOS aei a-b\n"},
		{"use \"lists\"\nprint(lists.sort([3,1,2]), lists.sum([1,2,3]), lists.unique([1,1,2]))", "[1, 2, 3] 6 [1, 2]\n"},
		{"use \"maps\"\nlet m = {\"a\": 1}\nprint(maps.keys(m), maps.get(m, \"b\", 9), maps.has(m, \"a\"))", "[a] 9 true\n"},
		{"use \"dates\"\nprint(dates.add_days(\"2026-12-25\", 7), dates.diff_days(\"2026-12-25\", \"2027-01-01\"))", "2027-01-01 7\n"},
		{"use \"random\" as rand\nrand.seed(42)\nprint(rand.dice())", "4\n"},
		{"use \"stats\"\nprint(stats.mean([10,20,30]), stats.median([1,3,2]), stats.mode([2,2,3]))", "20 2 2\n"},
		{"use \"money\"\nprint(money.format(1234.5), money.with_tax(100, 11.5), money.split(10, 3))", "$1,234.50 111.5 [3.34, 3.33, 3.33]\n"},
		{"use \"validation\"\nprint(validation.is_email(\"ana@example.com\"), validation.is_email(\"no\"), validation.is_zip(\"00777\"))", "true false true\n"},
		{"use \"colors\"\nprint(colors.rgb(245, 185, 33), colors.gold, colors.contrast(\"#f5b921\"), colors.from_hex(\"#35d3ff\"))", "#f5b921 #f5b921 #000000 [53, 211, 255]\n"},
		{"use \"utils\"\nprint(utils.default_to(null, \"x\"), utils.equals([1,2],[1,2]), utils.to_list(1..=3))", "x true [1, 2, 3]\n"},
		{"use \"math\"\nprint(matematicas.raiz(16), tipo(math), math)", "4 library <library math>\n"},
		{"import \"math\"\nprint(math.sqrt(9))", "3\n"},
		{"let use = 7\nprint(use)", "7\n"},
	}
	for _, c := range casos {
		if got := runOK(t, c.src); got != c.want {
			t.Errorf("src=%q got=%q want=%q", c.src, got, c.want)
		}
	}
	runModErr(t, "use \"nope\"", "Unknown module: \"nope\". Available modules: math")
	runModErr(t, "print(math.sqrt(9))", "Import that library first: use \"math\"")
	runModErr(t, "use \"math\"\nprint(math.invented(1))", "Library 'math' has no 'invented'")
}

func TestModulosSintaxisAliasAmbito(t *testing.T) {
	ok := []struct{ src, want string }{
		{"usar matematicas\nimprimir(matematicas.raiz(9))", "3\n"},
		{"importar \"texto\"\nimprimir(texto.mayusculas(\"a\"))", "A\n"},
		{"usar \"dinero\", \"texto\"\nimprimir(dinero.formatear(5), texto.mayusculas(\"ok\"))", "$5.00 OK\n"},
		{"usar \"matemáticas\"\nimprimir(matematicas.raiz(25))", "5\n"},
		{"usar \"estadística\"\nimprimir(estadistica.promedio([2, 4]))", "3\n"},
		{"usar \"brakvo/matematicas\"\nimprimir(matematicas.raiz(49))", "7\n"},
		{"funcion area(r) {\n  usar \"matematicas\"\n  retorna matematicas.redondear(matematicas.pi * r * r, 2)\n}\nimprimir(area(1))", "3.14\n"},
		{"si verdadero {\n  usar \"texto\"\n  imprimir(texto.mayusculas(\"dentro\"))\n}", "DENTRO\n"},
		{"usar \"utilidades\"\nimprimir(tipo(utilidades), utilidades, utilidades.version_librerias())", "librería <librería utilidades> 1.0\n"},
		{"usar \"utilidades\"\nimprimir(largo(utilidades.listar_modulos()))", "1511\n"},
		// texto/aleatorio llamables como en el JS; builtins intactos.
		{"usar \"texto\"\nimprimir(texto(42), texto.mayusculas(\"juncos\"))", "42 JUNCOS\n"},
		{"usar \"aleatorio\"\naleatorio.sembrar(42)\nimprimir(aleatorio(1, 6))", "4\n"},
		{"imprimir(texto(42), largo([1,2]))", "42 2\n"},
		// usar/use/importar/import siguen siendo nombres libres.
		{"sea usar = 5\nimprimir(usar, usar + 1)", "5 6\n"},
		{"funcion usar(x) { retorna x + 1 }\nimprimir(usar(1))", "2\n"},
		{"sea usar = [10, 20]\nimprimir(usar[1])", "20\n"},
		{"sea usar = 1\nusar = 2\nusar += 3\nimprimir(usar)", "5\n"},
		{"sea importar = 3\nimprimir(importar - 1)", "2\n"},
		// Choque resuelto con alias.
		{"sea dinero = 5\nusar \"dinero\" como plata\nimprimir(dinero, plata.formatear(2))", "5 $2.00\n"},
		// Sombra en ámbito interior: el nombre exterior no se toca.
		{"sea dinero = 5\nsi verdadero {\n  usar \"dinero\"\n  imprimir(dinero.formatear(2))\n}\nimprimir(dinero)", "$2.00\n5\n"},
	}
	for _, c := range ok {
		if got := runOK(t, "// brakvo:es\n"+c.src); got != c.want {
			t.Errorf("src=%q got=%q want=%q", c.src, got, c.want)
		}
	}
	// Reimportar no reinicia la semilla: misma secuencia que sin reimportar.
	conReimport := runOK(t, "// brakvo:es\nusar \"aleatorio\" como azar\nazar.sembrar(42)\nsea a = azar.dado()\nusar \"aleatorio\" como azar\nimprimir(a, azar.dado())")
	sinReimport := runOK(t, "// brakvo:es\nusar \"aleatorio\" como azar\nazar.sembrar(42)\nsea a = azar.dado()\nimprimir(a, azar.dado())")
	if conReimport != sinReimport || !strings.HasPrefix(conReimport, "4 ") {
		t.Errorf("reimportar cambió la secuencia: %q vs %q", conReimport, sinReimport)
	}
	// Importar dentro de función/bloque no filtra el nombre fuera.
	runModErr(t, "// brakvo:es\nfuncion area(r) { usar \"matematicas\" retorna r }\nimprimir(matematicas.pi)", "se importa primero")
	runModErr(t, "// brakvo:es\nsi verdadero { usar \"texto\" }\nimprimir(texto.mayusculas(\"x\"))", "no tiene el campo")
}

func TestModulosErroresClaros(t *testing.T) {
	runModErr(t, "// brakvo:es\nusar \"noexiste\"", "Módulo desconocido: \"noexiste\". Módulos disponibles: matematicas")
	runModErr(t, "// brakvo:es\nusar \"matematicas\"\nimprimir(matematicas.inventada(1))", "La librería 'matematicas' no tiene 'inventada'")
	runModErr(t, "// brakvo:es\nsea dinero = 5\nusar \"dinero\"", "Ya existe el nombre \"dinero\"")
	runModErr(t, "// brakvo:es\nsea dinero = 5\nusar \"dinero\"", "como dinero2")
	runModErr(t, "// brakvo:es\nusar \"matematicas\" como m\nimprimir(matematicas.pi)", "se importa primero")
	runModErr(t, "// brakvo:es\nusar \"matematicas\"\nmatematicas.pi = 3", "Las librerías no se pueden modificar")
	runModErr(t, "// brakvo:es\nusar \"matematicas\"\nmatematicas[\"pi\"] = 3", "Las librerías no se pueden modificar")
	runModErr(t, "// brakvo:es\nusar \"matematicas\"\nmatematicas = 3", "constante")
	runModErr(t, "// brakvo:es\nusar 123", "Se esperaba el nombre del módulo")
	runModErr(t, "// brakvo:es\nimprimir(matematicas.raiz(9))", "Esa librería se importa primero: usar \"matematicas\"")
	runModErr(t, "// brakvo:es\nimprimir(dinero.formatear(5))", "usar \"dinero\"")
	runModErr(t, "// brakvo:es\nimprimir(promedio([1, 2]))", "nombre no declarado")
	runModErr(t, "// brakvo:es\nusar \"matematicas\"\nimprimir(matematicas())", "no se puede llamar como función")
	runModErr(t, "// brakvo:es\nusar \"matematicas\"\nimprimir(matematicas.raiz(\"x\"))", "espera un número")
	runModErr(t, "// brakvo:es\nusar \"matematicas\"\nimprimir(matematicas.raiz())", "espera 1..2 argumentos")
	// Mensajes claros resto de módulos: error interno envuelto con modulo.funcion + tipos.
	runModErr(t, "// brakvo:es\nusar \"conjuntos\"\nimprimir(conjuntos.union(5, 6))", "conjuntos.union: entrada no válida (a: entero, b: entero)")
	// Tanda cliente: validación explícita _exigir_* en la fuente Brakvo.
	runModErr(t, "// brakvo:es\nusar \"facturas\"\nimprimir(facturas.subtotal(\"hola\"))", "facturas.subtotal: lineas debe ser una lista (recibí texto)")
	runModErr(t, "// brakvo:es\nusar \"prestamos\"\nimprimir(prestamos.cuota_mensual(10000, 12, \"60\"))", "prestamos.cuota_mensual: meses debe ser un número (recibí texto)")
	runModErr(t, "// brakvo:es\nusar \"json-lineas\"\nimprimir(json_lineas.leer(2))", "json-lineas.leer: texto_jsonl debe ser un texto (recibí entero)")
	runModErr(t, "// brakvo:es\nusar \"comercio-ivu-pr\"\nimprimir(comercio_ivu_pr.ivu(\"cien\"))", "comercio-ivu-pr.ivu: monto debe ser un número (recibí texto)")
}

func TestModulosCallbacksYValores(t *testing.T) {
	ok := []struct{ src, want string }{
		{"usar \"listas\"\nsea n = [3, 1, 2]\nsea o = listas.ordenar(n)\nimprimir(n, o)", "[3, 1, 2] [1, 2, 3]\n"},
		{"usar \"listas\"\nimprimir(listas.mapear([1,2,3], funcion(x, i) { retorna x + i }))", "[1, 3, 5]\n"},
		{"usar \"listas\"\nimprimir(listas.filtrar([1,2,3,4], funcion(n) { retorna n % 2 == 0 }))", "[2, 4]\n"},
		{"usar \"listas\"\nimprimir(listas.reducir([1,2,3], funcion(a, b) { retorna a + b }, 100))", "106\n"},
		{"usar \"listas\"\nsea total = 0\nlistas.para_cada([1,2,3], funcion(n) { total = total + n })\nimprimir(total)", "6\n"},
		{"usar \"listas\"\nimprimir(listas.ordenar([\"pera\", \"ana\", \"luis\"]), listas.rango(1, 10, 3), listas.trozos([1,2,3,4,5], 2))", "[ana, luis, pera] [1, 4, 7] [[1, 2], [3, 4], [5]]\n"},
		{"usar \"mapas\"\nsea m = {\"a\": 1, \"b\": 2}\nimprimir(mapas.mapear_valores(m, funcion(v) { retorna v * 10 }), m)", "{a: 10, b: 20} {a: 1, b: 2}\n"},
		{"usar \"utilidades\"\nimprimir(utilidades.repetir_veces(3, funcion(i) { retorna i * i }))", "[0, 1, 4]\n"},
		{"usar \"utilidades\"\nimprimir(utilidades.intentar(funcion() { falla(\"ups\") }, \"respaldo\"))", "respaldo\n"},
		{"usar \"utilidades\"\nsea a = [[1]]\nsea b = utilidades.copiar(a)\nb[0][0] = 9\nimprimir(a, b)", "[[1]] [[9]]\n"},
		{"usar \"fechas\"\nimprimir(fechas.dia_semana(\"2000-01-01\"), fechas.nombre_dia(\"2000-01-01\"), fechas.nombre_mes(\"2026-12-25\"))", "6 sábado diciembre\n"},
		{"usar \"fechas\"\nimprimir(fechas.sumar_meses(\"2026-01-31\", 1), fechas.es_bisiesto(2024), fechas.es_bisiesto(2026), fechas.dias_en_mes(2024, 2))", "2026-02-28 verdadero falso 29\n"},
		{"usar \"fechas\"\nimprimir(fechas.edad(\"2000-06-15\", \"2026-06-14\"), fechas.edad(\"2000-06-15\", \"2026-06-15\"), fechas.es_valida(\"2026-02-30\"))", "25 26 falso\n"},
		{"usar \"estadistica\"\nsea n = [2,4,4,4,5,5,7,9]\nimprimir(estadistica.varianza(n), estadistica.desviacion_estandar(n), estadistica.percentil(n, 50))", "4 2 4.5\n"},
		{"usar \"dinero\"\nimprimir(dinero.formatear(-1234.5), dinero.precio_con_descuento(80, 25), dinero.cambio(20, 18.56), dinero.a_centavos(1.23))", "-$1,234.50 60 1.44 123\n"},
		{"usar \"validacion\"\nimprimir(validacion.contrasena_fuerte(\"Clave123\"), validacion.contrasena_fuerte(\"clave\"), validacion.es_telefono(\"787-555-1234\"), validacion.solo_letras(\"Ana María\"))", "verdadero falso verdadero verdadero\n"},
		{"usar \"colores\"\nimprimir(colores.mezclar(\"#000000\", \"#ffffff\"), colores.aclarar(\"#000000\", 1), colores.oscurecer(\"#ffffff\", 1), colores.invertir(\"#35d3ff\"), colores.hsl_a_hex(0, 100, 50))", "#808080 #ffffff #000000 #ca2c00 #ff0000\n"},
		{"usar \"matematicas\"\nimprimir(matematicas.mcd(12, 18), matematicas.mcm(4, 6), matematicas.porcentaje(25, 200), matematicas.hipotenusa(3, 4))", "6 12 12.5 5\n"},
		{"usar \"json\"\nestructura Persona { nombre: texto, edad: entero }\nsea p = Persona{ nombre: \"Ana\", edad: 30 }\nimprimir(json.a_json(p))", "{\"nombre\":\"Ana\",\"edad\":30}\n"},
		{"usar \"json\"\nimprimir(json.es_valido(\"{\\\"a\\\":1}\"), json.es_valido(\"{mal\"))", "verdadero falso\n"},
	}
	for _, c := range ok {
		if got := runOK(t, "// brakvo:es\n"+c.src); got != c.want {
			t.Errorf("src=%q got=%q want=%q", c.src, got, c.want)
		}
	}
	// JSON bonito con indentación de 2, como JSON.stringify(..., 2).
	if got := runOK(t, "// brakvo:es\nusar \"json\"\nimprimir(json.a_json([1], verdadero))"); got != "[\n  1\n]\n" {
		t.Errorf("json bonito=%q", got)
	}
	runModErr(t, "// brakvo:es\nusar \"fechas\"\nimprimir(fechas.sumar_dias(\"2026-02-30\", 1))", "Fecha inválida")
	runModErr(t, "// brakvo:es\nusar \"fechas\"\nimprimir(fechas.sumar_dias(\"25/12/2026\", 1))", "AAAA-MM-DD")
	runModErr(t, "// brakvo:es\nusar \"json\"\nimprimir(json.desde_json(\"{mal\"))", "JSON inválido")
	runModErr(t, "// brakvo:es\nusar \"json\"\nimprimir(json.a_json(funcion() { retorna 1 }))", "JSON no acepta valores de tipo funcion")
	runModErr(t, "// brakvo:es\nusar \"json\"\nsea m = {}\nm[\"yo\"] = m\nimprimir(json.a_json(m))", "ciclos")
	runModErr(t, "// brakvo:es\nusar \"json\"\nsea l = [1]\nl[0] = l\nimprimir(json.a_json(l))", "ciclos")
	runModErr(t, "// brakvo:es\nusar \"json\", \"matematicas\"\nimprimir(json.a_json(matematicas))", "Una librería no se puede convertir a JSON")
	// Aleatorio determinista: misma semilla, misma secuencia exacta.
	corrida := "// brakvo:es\nusar \"aleatorio\" como azar\nazar.sembrar(7)\nimprimir(azar.entre(1, 100), azar.dado(), azar.elegir([\"a\",\"b\",\"c\"]), azar.mezclar([1,2,3,4]))"
	if a, b := runOK(t, corrida), runOK(t, corrida); a != b {
		t.Errorf("aleatorio no determinista: %q vs %q", a, b)
	}
	mezcla := "// brakvo:es\nusar \"listas\"\nimprimir(listas.mezclar([1,2,3,4], 7))"
	if a, b := runOK(t, mezcla), runOK(t, mezcla); a != b {
		t.Errorf("listas.mezclar no determinista: %q vs %q", a, b)
	}
}

func writeModFile(t *testing.T, dir, name, content string) string {
	t.Helper()
	full := filepath.Join(dir, name)
	if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(full, []byte(content), 0o644); err != nil {
		t.Fatal(err)
	}
	return full
}

func TestModuloLocalConfinado(t *testing.T) {
	dir := t.TempDir()
	writeModFile(t, dir, "saludos.brakvo", "// brakvo:es\nsea contador = 0\nsea _secreto = 99\nfuncion hola(nombre) { contador = contador + 1\n  retorna \"Hola \" + nombre }\nfuncion veces() { retorna contador }\n")
	writeModFile(t, dir, "sub/extra.brakvo", "// brakvo:es\nusar \"../saludos.brakvo\" como saludos\nfuncion saluda() { retorna saludos.hola(\"desde sub\") }\n")
	writeModFile(t, dir, "mi-modulo.brakvo", "// brakvo:es\nsea valor = 7\n")
	main := writeModFile(t, dir, "main.brakvo", "// brakvo:es\nusar \"./saludos.brakvo\", \"./sub/extra.brakvo\", \"./mi-modulo.brakvo\"\nimprimir(saludos.hola(\"Juncos\"), extra.saluda(), saludos.veces(), saludos.contador, mi_modulo.valor)\n")
	raw, err := os.ReadFile(main)
	if err != nil {
		t.Fatal(err)
	}
	out, err := runModBase(t, string(raw), dir, main)
	if err != nil || out != "Hola Juncos Hola desde sub 2 2 7\n" {
		t.Fatalf("local: out=%q err=%v", out, err)
	}
	// Alias y reimportar: misma instancia, el contador no se reinicia.
	out, err = runModBase(t, "// brakvo:es\nusar \"./saludos.brakvo\" como s\ns.hola(\"a\")\nusar \"./saludos.brakvo\"\nimprimir(saludos.veces())", dir, main)
	if err != nil || out != "1\n" {
		t.Fatalf("local alias/reimport: out=%q err=%v", out, err)
	}
	// Lo privado (_secreto) no se exporta; el namespace no se muta.
	if _, err := runModBase(t, "// brakvo:es\nusar \"./saludos.brakvo\"\nimprimir(saludos._secreto)", dir, main); err == nil || !strings.Contains(err.Error(), "no tiene '_secreto'") {
		t.Fatalf("privado exportado o error raro: %v", err)
	}
	if _, err := runModBase(t, "// brakvo:es\nusar \"./saludos.brakvo\"\nsaludos.contador = 5", dir, main); err == nil || !strings.Contains(err.Error(), "no se pueden modificar") {
		t.Fatalf("namespace local mutable o error raro: %v", err)
	}
	// Estructura del módulo vía su constructor.
	writeModFile(t, dir, "figuras.brakvo", "// brakvo:es\nestructura Punto { x: entero, y: entero }\nfuncion origen() { retorna Punto{ x: 0, y: 0 } }\n")
	out, err = runModBase(t, "// brakvo:es\nusar \"./figuras.brakvo\", \"json\"\nsea p = figuras.Punto(3, 4)\nimprimir(p.x, p.y, json.a_json(figuras.origen()))", dir, main)
	if err != nil || out != "3 4 {\"x\":0,\"y\":0}\n" {
		t.Fatalf("local struct: out=%q err=%v", out, err)
	}
}

func TestModuloLocalEscapeCicloYLímites(t *testing.T) {
	dir := t.TempDir()
	outside := t.TempDir()
	writeModFile(t, outside, "fuera.brakvo", "// brakvo:es\nsea x = 1\n")
	writeModFile(t, dir, "a.brakvo", "// brakvo:es\nusar \"./b.brakvo\"\nsea x = 1\n")
	writeModFile(t, dir, "b.brakvo", "// brakvo:es\nusar \"./a.brakvo\"\nsea y = 2\n")
	main := writeModFile(t, dir, "main.brakvo", "// brakvo:es\nusar \"./main.brakvo\"\n")
	casos := []struct{ src, patron string }{
		{"usar \"../fuera.brakvo\"", "sale de la carpeta del programa"},
		{"usar \"sub/../../fuera.brakvo\"", "sale de la carpeta del programa"},
		{"usar \"" + filepath.Join(outside, "fuera.brakvo") + "\"", "no absoluta"},
		{"usar \"https://ejemplo.com/x.brakvo\"", "no se importan módulos por red"},
		{"usar \"./noexiste.brakvo\"", "no encontré el módulo local"},
		{"usar \"./a.txt\"", ".brakvo"},
		{"usar \"./a.brakvo\"\nimprimir(a.x)", "ciclo de importación"},
		{"usar \"./main.brakvo\"", "ciclo de importación"},
	}
	for _, c := range casos {
		if _, err := runModBase(t, "// brakvo:es\n"+c.src, dir, main); err == nil || !strings.Contains(err.Error(), c.patron) {
			t.Errorf("src=%q err=%v; esperaba %q", c.src, err, c.patron)
		}
	}
	// Symlink que escapa: rechazado aunque el nombre viva dentro.
	if err := os.Symlink(filepath.Join(outside, "fuera.brakvo"), filepath.Join(dir, "enlace.brakvo")); err == nil {
		if _, err := runModBase(t, "// brakvo:es\nusar \"./enlace.brakvo\"\nimprimir(enlace.x)", dir, main); err == nil || !strings.Contains(err.Error(), "enlace que sale") {
			t.Errorf("symlink escape: err=%v", err)
		}
	}
	// Symlink interno: permitido.
	writeModFile(t, dir, "real.brakvo", "// brakvo:es\nsea x = 3\n")
	if err := os.Symlink(filepath.Join(dir, "real.brakvo"), filepath.Join(dir, "alias.brakvo")); err == nil {
		out, err := runModBase(t, "// brakvo:es\nusar \"./alias.brakvo\"\nimprimir(alias.x)", dir, main)
		if err != nil || out != "3\n" {
			t.Errorf("symlink interno: out=%q err=%v", out, err)
		}
	}
	// Tamaño límite 1 MiB.
	writeModFile(t, dir, "grande.brakvo", "// brakvo:es\n// "+strings.Repeat("x", (1<<20)+10)+"\nsea x = 1\n")
	if _, err := runModBase(t, "// brakvo:es\nusar \"./grande.brakvo\"", dir, main); err == nil || !strings.Contains(err.Error(), "1 MiB") {
		t.Errorf("módulo grande: err=%v", err)
	}
	// Error dentro del módulo: contexto con su nombre de archivo.
	writeModFile(t, dir, "roto.brakvo", "// brakvo:es\nsea x = noexiste + 1\n")
	if _, err := runModBase(t, "// brakvo:es\nusar \"./roto.brakvo\"", dir, main); err == nil || !strings.Contains(err.Error(), "roto.brakvo:") {
		t.Errorf("error de módulo sin contexto: %v", err)
	}
}

func TestEjemplos09a11EnCLI(t *testing.T) {
	ejemplos, err := filepath.Abs(filepath.Join("..", "ejemplos"))
	if err != nil {
		t.Fatal(err)
	}
	casos := map[string]string{
		"09-tienda-dinero.brakvo":      "Total con impuesto 11.5%: $18.56",
		"10-estadistica.brakvo":        "Promedio: 81.875",
		"11-colores-mini-juego.brakvo": "¡Ganaste con 190 puntos!",
	}
	for archivo, esperado := range casos {
		full := filepath.Join(ejemplos, archivo)
		raw, err := os.ReadFile(full)
		if err != nil {
			t.Skipf("ejemplo no disponible: %v", err)
		}
		out, err := runModBase(t, string(raw), ejemplos, full)
		if err != nil || !strings.Contains(out, esperado) {
			t.Errorf("%s: out=%q err=%v; esperaba %q", archivo, out, err, esperado)
		}
	}
}

func TestCompilarConModulos(t *testing.T) {
	if findGo() == "" {
		t.Skip("Go toolchain not available for compile test")
	}
	// El transpilador detecta usar/use y cae al fallback embebido.
	src := "// brakvo:es\nusar \"matematicas\", \"dinero\"\nimprimir(matematicas.raiz(81), dinero.formatear(1234.5))\n"
	if _, reason := transpileProgram(src); !strings.Contains(reason, "módulos") {
		t.Fatalf("transpileProgram debio caer a fallback por módulos, reason=%q", reason)
	}
	method, out := compileAndRun(t, src, compileOptions{})
	if !strings.Contains(method, "embebido") || out != "9 $1,234.50\n" {
		t.Fatalf("compilar con módulo puro: method=%q out=%q", method, out)
	}
	// Módulo local empaquetado: el binario corre lejos de la carpeta
	// del programa y sin el .brakvo al lado.
	dir := t.TempDir()
	writeModFile(t, dir, "saludos.brakvo", "// brakvo:es\nfuncion hola(n) { retorna \"Hola \" + n }\n")
	mainSrc := "// brakvo:es\nusar \"./saludos.brakvo\", \"matematicas\"\nimprimir(saludos.hola(\"Juncos\"), matematicas.raiz(81))\n"
	main := writeModFile(t, dir, "main.brakvo", mainSrc)
	bin := filepath.Join(t.TempDir(), "programa")
	if runtime.GOOS == "windows" {
		bin += ".exe"
	}
	method, err := compileProgramBase([]byte(mainSrc), bin, compileOptions{}, dir, filepath.Base(main))
	if err != nil {
		t.Fatalf("compilar con módulo local: %v", err)
	}
	if !strings.Contains(method, "embebido") {
		t.Fatalf("método=%q, esperaba ruta embebida", method)
	}
	if err := os.Remove(filepath.Join(dir, "saludos.brakvo")); err != nil {
		t.Fatal(err)
	}
	cmd := exec.Command(bin)
	cmd.Dir = t.TempDir()
	raw, err := cmd.CombinedOutput()
	if err != nil || string(raw) != "Hola Juncos 9\n" {
		t.Fatalf("binario con bundle: out=%q err=%v", raw, err)
	}
}

func TestVerificarYFormatearConModulos(t *testing.T) {
	src := "// brakvo:es\nusar \"matematicas\", \"dinero\" como plata\nsea r = matematicas.raiz(81)\nimprimir(r, plata.formatear(r))\n"
	if err := checkSource(src); err != nil {
		t.Fatalf("verificar con módulos: %v", err)
	}
	una := formatSource(src)
	if dos := formatSource(una); una != dos {
		t.Fatalf("formatear no idempotente con usar:\n%s\n---\n%s", una, dos)
	}
	if got := runOK(t, una); got != "9 $9.00\n" {
		t.Fatalf("formateado no corre igual: %q", got)
	}
	// probar: los bloques prueba también importan.
	var out bytes.Buffer
	failures, err := runTests("// brakvo:es\nusar \"matematicas\"\nprueba \"raiz\" { afirma matematicas.raiz(81) == 9 }", &out, &out)
	if err != nil || failures != 0 {
		t.Fatalf("probar con módulos: failures=%d err=%v out=%q", failures, err, out.String())
	}
}
