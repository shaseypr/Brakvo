# Lista priorizada de librerías Brakvo (claim 1,506)

> **Estado real: 1506 implementadas** (25 del editor tanda-01 + 25 tanda-02 + 25 tanda-03  + 100 tanda-04 + 100 tanda-05 + 100 tanda-06 + 100 tanda-07  + 100 tanda-08 + 100 tanda-09 + 100 tanda-10 + 100 tanda-11 + 100 tanda-12 + 100 tanda-13 + 100 tanda-14 + 100 tanda-15 + 100 tanda-16  + 100 tanda-17 + 31 tanda-18 en Brakvo puro).
> Los 8 extras están **pendientes** (prioridad 1507–1514), fuera del claim.
> Reconciliación: catálogo 1,514 = 1,506 implementadas + 8 pendientes.
> `estado: "listo"` solo vale con su `.brakvo` y prueba corriendo.

- Catálogo (`registro/catalogo.json`): **1514** entradas.
- Implementadas: **1506** (tanda-01 editor 25 + tanda-02 Brakvo 25 + tanda-03 Brakvo 25 + tanda-04 Brakvo 100 + tanda-05 Brakvo 100 + tanda-06 Brakvo 100 + tanda-07 Brakvo 100 + tanda-08 Brakvo 100 + tanda-09 Brakvo 100 + tanda-10 Brakvo 100 + tanda-11 Brakvo 100 + tanda-12 Brakvo 100 + tanda-13 Brakvo 100 + tanda-14 Brakvo 100 + tanda-15 Brakvo 100 + tanda-16 Brakvo 100 + tanda-17 Brakvo 100 + tanda-18 Brakvo 31), todas en el catálogo.
- Pendientes del catálogo: **8**.
- Filas únicas en esta lista: **1514**
  (1506 + 8); claim exacto 1,506 alcanzado, 8 extras fuera del claim.
- Prioridad: primero la tanda-01 en orden del editor; después el resto
  del catálogo en su orden original, agrupado en tandas (25, 25, 25 y luego 100).
- Regenerar: `node librerias/generar-lista.mjs` · Datos: `LISTA-1506.json`
  · Auditoría de claims: `AUDITORIA-CLAIMS-1506.md`

| # | Nombre ES | Name EN | Categoría | Para qué | Estado real | Tanda | Pos. catálogo |
|---:|---|---|---|---|---|---|---:|
| 1 | `matematicas` | `math` | Núcleo | Raíz, potencias, redondeo, límites, factorial, trigonometría y constantes pi/e/tau. | implementada-editor | tanda-01 | 1 |
| 2 | `texto` | `text` | Núcleo | Mayúsculas, recortar, dividir, unir, reemplazar, buscar y quitar acentos. | implementada-editor | tanda-01 | 2 |
| 3 | `listas` | `lists` | Núcleo | Ordenar, filtrar, mapear, reducir, únicos, trozos y rangos. Acepta funciones tuyas. | implementada-editor | tanda-01 | 3 |
| 4 | `mapas` | `maps` | Núcleo | Claves, valores, obtener con defecto, fusionar, entradas y pares. | implementada-editor | tanda-01 | 4 |
| 5 | `fechas` | `dates` | Núcleo | Fechas como texto AAAA-MM-DD: sumar días y meses, diferencia, edad y formato. | implementada-editor | tanda-01 | 5 |
| 6 | `json` | `json` | Datos | Convierte mapas y listas a JSON y de vuelta. Solo datos, seguro, sin sorpresas. | implementada-editor | tanda-01 | 6 |
| 7 | `aleatorio` | `random` | Núcleo | Dados, elegir, mezclar y muestras con semilla reproducible: sembrar(n) y repite igual. | implementada-editor | tanda-01 | 7 |
| 8 | `estadistica` | `stats` | Datos | Promedio, mediana, moda, percentil, frecuencias y resumen completo de una lista. | implementada-editor | tanda-01 | 8 |
| 9 | `dinero` | `money` | Negocios | Formato $1,234.50, impuesto, descuento, propina, dividir la cuenta y cambio. | implementada-editor | tanda-01 | 9 |
| 10 | `validacion` | `validation` | Web y apps | Revisa correos, teléfonos, números, fechas, URL y contraseñas fuertes. Devuelve verdadero/falso. | implementada-editor | tanda-01 | 10 |
| 11 | `colores` | `colors` | Gráficas matemáticas | Colores para juegos y páginas: rgb, mezclar, aclarar, oscurecer, contraste y nombres listos. | implementada-editor | tanda-01 | 11 |
| 12 | `utilidades` | `utils` | Núcleo | Ayudas generales: valor por defecto, copiar, comparar, convertir a lista y repetir con función. | implementada-editor | tanda-01 | 12 |
| 13 | `creacion` | `creation` | Gráficas matemáticas | Recetas vivas: una semilla crea nombre, paleta, personaje, enemigo, mundo, historia, melodía y nivel. Misma semilla, mismo resultado. | implementada-editor | tanda-01 | 1507 |
| 14 | `assets` | `assets` | Gráficas matemáticas | Sprites y assets como números: sube el tuyo en el Studio, se convierte en código, viaja liviano y se reconstruye idéntico. Y de una semilla nace un asset nuevo. | implementada-editor | tanda-01 | 1508 |
| 15 | `juegos3d` | `games3d` | Juegos | Juegos 3D con números: cámara, niveles, colisiones, saltos y luz de una semilla. | implementada-editor | tanda-01 | 1509 |
| 16 | `apps` | `apps` | Web y apps | Apps listas: tema de colores, pantalla, formulario y navegación de un toque. | implementada-editor | tanda-01 | 1510 |
| 17 | `voz` | `voice` | Educación | Voz y sonido con números: melodías, ritmo, tono y duración de un texto. | implementada-editor | tanda-01 | 22 |
| 18 | `pagos` | `payments` | Negocios | Pagos claros: reparto 85/15 tras el fee, reclamo mínimo $10, IVU y cuotas. | implementada-editor | tanda-01 | 19 |
| 19 | `nube` | `cloud` | Nube | Nube Brakvo: plan según ejecuciones, huella, rutas y respaldos. | implementada-editor | tanda-01 | 1511 |
| 20 | `comunidad` | `community` | Web y apps | Comunidad viva: perfiles, niveles, insignias y retos de una semilla. | implementada-editor | tanda-01 | 1512 |
| 21 | `patrones` | `patterns` | Núcleo | Expresiones regulares hechas en Brakvo: coincidir, buscar, reemplazar y dividir texto. | implementada-editor | tanda-01 | 1513 |
| 22 | `datos` | `data` | Datos | Consultas sobre listas de mapas, estilo SQL en Brakvo: filtrar, ordenar, agrupar y sumar por campo. | implementada-editor | tanda-01 | 1514 |
| 23 | `vectores` | `vectors` | Núcleo | Matemáticas sobre listas: sumar, escalar, producto punto, magnitud y distancia. | implementada-editor | tanda-01 | 36 |
| 24 | `csv` | `csv` | Datos | CSV propio: analizar texto a filas o mapas y generar CSV desde listas o mapas. | implementada-editor | tanda-01 | 42 |
| 25 | `hash` | `hash` | Datos | Hash y codificación propios: SHA-256, SHA-512, HMAC, base64 y comparación segura. | implementada-editor | tanda-01 | 45 |
| 26 | `graficas-matematicas` | `math-graphics` | Gráficas matemáticas | Núcleo nuevo: fórmulas que crean terreno, árboles, rocas, tubos y cuerpos de revolución al momento. Sin assets. | implementada-tanda-02 | tanda-02 | 13 |
| 27 | `motor-juegos` | `game-engine` | Juegos | Motor WebGL de juegos: escenas, personajes, estadios y plantillas en español o inglés. | implementada-tanda-02 | tanda-02 | 14 |
| 28 | `ultra` | `ultra` | Gráficas matemáticas | Motor gráfico Ultra: PBR, sombras PCF, niebla, partículas, clima y editor visual. | implementada-tanda-02 | tanda-02 | 15 |
| 29 | `fisica` | `physics` | Juegos | Gravedad, colisiones y cuerpos rígidos con fórmulas, sin motor pesado. | implementada-tanda-02 | tanda-02 | 16 |
| 30 | `sonido` | `sound` | Juegos | Música y efectos creados con fórmulas, sin archivos de audio. | implementada-tanda-02 | tanda-02 | 17 |
| 31 | `formularios` | `forms` | Web y apps | Formularios completos con validación en pocas líneas. | implementada-tanda-02 | tanda-02 | 18 |
| 32 | `base-datos` | `database` | Datos | Guardar y buscar datos con permisos claros y sandbox. | implementada-tanda-02 | tanda-02 | 20 |
| 33 | `mapas-lugares` | `places` | Web y apps | Mapas y lugares sin cargar paquetes pesados. | implementada-tanda-02 | tanda-02 | 21 |
| 34 | `nube-funciones` | `cloud-functions` | Nube | Funciones en la nube con el mismo código del celular. | implementada-tanda-02 | tanda-02 | 23 |
| 35 | `malla-continua` | `continuous-mesh` | Gráficas matemáticas | Personaje de una sola malla continua con 17 huesos, skinning suave, IK en pies/manos, cara viva y pelo/ropa con física. Con fórmulas, sin assets. | implementada-tanda-02 | tanda-02 | 24 |
| 36 | `animacion-huesos` | `bone-animation` | Juegos | Poses de animación por huesos con fórmulas: caminar, apuntar y respirar tranquila con micro-movimiento involuntario. | implementada-tanda-02 | tanda-02 | 25 |
| 37 | `ik` | `inverse-kinematics` | Gráficas matemáticas | Cinemática inversa analítica de dos huesos: pies plantados y manos a objetivo con ley de cosenos. | implementada-tanda-02 | tanda-02 | 26 |
| 38 | `cara-viva` | `living-face` | Gráficas matemáticas | Parpadeo irregular, vistazos, cejas y sonrisa por fórmulas deterministas. | implementada-tanda-02 | tanda-02 | 27 |
| 39 | `fisica-secundaria` | `secondary-physics` | Juegos | Pelo y ropa con resortes e inercia: se atrasan y rebotan al moverse. | implementada-tanda-02 | tanda-02 | 28 |
| 40 | `exportar` | `export` | Web y apps | Exporta tu creación Brakvo a web autónoma de un archivo y a APK Android firmado. | implementada-tanda-02 | tanda-02 | 29 |
| 41 | `conjuntos` | `sets` | Núcleo | Unión, intersección, diferencia y subconjunto. | implementada-tanda-02 | tanda-02 | 30 |
| 42 | `colas` | `queues` | Núcleo | Cola FIFO: encolar, desencolar, frente y tamaño. | implementada-tanda-02 | tanda-02 | 31 |
| 43 | `pilas` | `stacks` | Núcleo | Pila LIFO: apilar, desapilar, cima y vacía. | implementada-tanda-02 | tanda-02 | 32 |
| 44 | `grafos` | `graphs` | Núcleo | Grafo con aristas, vecinos y ruta más corta BFS. | implementada-tanda-02 | tanda-02 | 33 |
| 45 | `busqueda` | `searching` | Núcleo | Búsqueda binaria, lineal y por texto sin acentos. | implementada-tanda-02 | tanda-02 | 34 |
| 46 | `geometria` | `geometry` | Núcleo | Áreas, perímetros, distancia e hipotenusa. | implementada-tanda-02 | tanda-02 | 35 |
| 47 | `matrices` | `matrix` | Núcleo | Matrices: transponer, sumar, multiplicar e identidad. | implementada-tanda-02 | tanda-02 | 37 |
| 48 | `fracciones` | `fractions` | Núcleo | Fracciones simplificadas, suma y a decimal. | implementada-tanda-02 | tanda-02 | 38 |
| 49 | `unidades` | `units` | Núcleo | Conversiones: km/millas, kg/lb, °C/°F y metros/pies. | implementada-tanda-02 | tanda-02 | 39 |
| 50 | `duracion` | `duration` | Núcleo | Duraciones: segundos a texto, minutos y formato reloj. | implementada-tanda-02 | tanda-02 | 40 |
| 51 | `expresiones` | `regex` | Núcleo | Expresiones regulares seguras: probar, extraer y reemplazar. | implementada-tanda-03 | tanda-03 | 41 |
| 52 | `xml` | `xml` | Datos | XML simple: escapar, etiqueta y extraer texto. | implementada-tanda-03 | tanda-03 | 43 |
| 53 | `codificacion` | `encoding` | Datos | Base64, hexadecimal y URL codificar/decodificar. | implementada-tanda-03 | tanda-03 | 44 |
| 54 | `compresion` | `compression` | Datos | Compresión RLE de texto repetido y descompresión. | implementada-tanda-03 | tanda-03 | 46 |
| 55 | `cache` | `cache` | Datos | Caché LRU pequeña con límite y expiración por uso. | implementada-tanda-03 | tanda-03 | 47 |
| 56 | `indices` | `indexes` | Datos | Índice invertido de texto para buscar rápido. | implementada-tanda-03 | tanda-03 | 48 |
| 57 | `limpieza` | `data-cleaning` | Datos | Limpiar datos: nulos, espacios, números y duplicados. | implementada-tanda-03 | tanda-03 | 49 |
| 58 | `series` | `time-series` | Datos | Series de tiempo: promedio móvil, tendencia y picos. | implementada-tanda-03 | tanda-03 | 50 |
| 59 | `consultas` | `queries` | Datos | Consultas sobre listas de mapas: donde, ordena, limita, agrupa. | implementada-tanda-03 | tanda-03 | 51 |
| 60 | `urls` | `urls` | Web y apps | URLs: parámetros, construir y dominio. | implementada-tanda-03 | tanda-03 | 52 |
| 61 | `html` | `html-tools` | Web y apps | HTML seguro: escapar, etiqueta, lista y enlace. | implementada-tanda-03 | tanda-03 | 53 |
| 62 | `markdown` | `markdown` | Web y apps | Markdown mínimo a HTML seguro: títulos, negrita, listas. | implementada-tanda-03 | tanda-03 | 54 |
| 63 | `rutas-web` | `web-routes` | Web y apps | Rutas web con parámetros tipo /usuario/:id. | implementada-tanda-03 | tanda-03 | 55 |
| 64 | `estado-web` | `web-state` | Web y apps | Estado reactivo simple con suscriptores. | implementada-tanda-03 | tanda-03 | 56 |
| 65 | `tablas` | `tables` | Web y apps | Tablas HTML desde mapas, con escape seguro. | implementada-tanda-03 | tanda-03 | 57 |
| 66 | `notificaciones` | `notifications` | Web y apps | Notificaciones en cola con tipos y lectura. | implementada-tanda-03 | tanda-03 | 58 |
| 67 | `accesibilidad` | `accessibility` | Web y apps | Accesibilidad: contraste WCAG y texto alternativo. | implementada-tanda-03 | tanda-03 | 59 |
| 68 | `seo` | `seo` | Web y apps | SEO: meta tags, slug y descripción recortada. | implementada-tanda-03 | tanda-03 | 60 |
| 69 | `almacenamiento` | `storage` | Web y apps | Almacenamiento local seguro con JSON y respaldo en memoria. | implementada-tanda-03 | tanda-03 | 61 |
| 70 | `facturas` | `invoices` | Negocios | Facturas: subtotal, impuesto, total y número. | implementada-tanda-03 | tanda-03 | 62 |
| 71 | `clientes` | `customers` | Negocios | Clientes: buscar, ordenar por compras y nivel. | implementada-tanda-03 | tanda-03 | 63 |
| 72 | `ventas` | `sales` | Negocios | Ventas: total del día, promedio y mejor producto. | implementada-tanda-03 | tanda-03 | 64 |
| 73 | `impuestos` | `taxes` | Negocios | Impuestos: IVU PR, precio con/sin impuesto. | implementada-tanda-03 | tanda-03 | 65 |
| 74 | `nomina` | `payroll` | Negocios | Nómina: pago por horas, overtime y neto simple. | implementada-tanda-03 | tanda-03 | 66 |
| 75 | `prestamos` | `loans` | Negocios | Préstamos: cuota mensual, interés total y tabla corta. | implementada-tanda-03 | tanda-03 | 67 |
| 76 | `presupuestos` | `budgets` | Negocios | Presupuesto: restante, porcentaje usado y alerta. | implementada-tanda-04 | tanda-04 | 68 |
| 77 | `citas` | `appointments` | Negocios | Citas: choque de horarios y huecos libres. | implementada-tanda-04 | tanda-04 | 69 |
| 78 | `envios` | `shipping` | Negocios | Envíos: costo por peso/zona y días estimados. | implementada-tanda-04 | tanda-04 | 70 |
| 79 | `inventario` | `inventory` | Negocios | Inventario: stock bajo, valor total y reorden. | implementada-tanda-04 | tanda-04 | 71 |
| 80 | `animacion` | `animation` | Gráficas matemáticas | Animación: interpolación, easing y fotogramas. | implementada-tanda-04 | tanda-04 | 72 |
| 81 | `particulas` | `particles` | Gráficas matemáticas | Partículas por fórmulas: crear, paso y vida. | implementada-tanda-04 | tanda-04 | 73 |
| 82 | `camara` | `camera` | Gráficas matemáticas | Cámara orbital: posición, mirar a y zoom. | implementada-tanda-04 | tanda-04 | 74 |
| 83 | `iluminacion` | `lighting` | Gráficas matemáticas | Luz: intensidad por distancia, mezcla y sombra suave. | implementada-tanda-04 | tanda-04 | 75 |
| 84 | `materiales` | `materials` | Gráficas matemáticas | Materiales PBR simples: rugosidad, metal y fresnel. | implementada-tanda-04 | tanda-04 | 76 |
| 85 | `texturas` | `textures` | Gráficas matemáticas | Texturas procedurales: damero, rayas y ruido por píxel. | implementada-tanda-04 | tanda-04 | 77 |
| 86 | `curvas` | `curves` | Gráficas matemáticas | Curvas Bézier y Catmull-Rom por fórmulas. | implementada-tanda-04 | tanda-04 | 78 |
| 87 | `iconos` | `icons` | Gráficas matemáticas | Iconos SVG por código: círculo, estrella y corazón. | implementada-tanda-04 | tanda-04 | 79 |
| 88 | `degradados` | `gradients` | Gráficas matemáticas | Degradados CSS y mezcla de colores hex. | implementada-tanda-04 | tanda-04 | 80 |
| 89 | `ruido` | `noise` | Gráficas matemáticas | Ruido con semilla 1D/2D y fbm para mundos. | implementada-tanda-04 | tanda-04 | 81 |
| 90 | `colisiones` | `collisions` | Juegos | Colisiones AABB, círculo y punto en caja. | implementada-tanda-04 | tanda-04 | 82 |
| 91 | `niveles` | `levels` | Juegos | Niveles: experiencia necesaria, nivel por XP y progreso. | implementada-tanda-04 | tanda-04 | 83 |
| 92 | `enemigos` | `enemies` | Juegos | Enemigos: vida/escala por nivel y daño con defensa. | implementada-tanda-04 | tanda-04 | 84 |
| 93 | `misiones` | `quests` | Juegos | Misiones: progreso, completar y recompensa. | implementada-tanda-04 | tanda-04 | 85 |
| 94 | `puntuacion` | `scoring` | Juegos | Puntuación: combos, multiplicador y récord. | implementada-tanda-04 | tanda-04 | 86 |
| 95 | `controles` | `controls` | Juegos | Controles: teclas a dirección y joystick normalizado. | implementada-tanda-04 | tanda-04 | 87 |
| 96 | `guardado` | `save-game` | Juegos | Guardado de partida con versión y suma de control. | implementada-tanda-04 | tanda-04 | 88 |
| 97 | `dialogos` | `dialogues` | Juegos | Diálogos: líneas, opciones y siguiente. | implementada-tanda-04 | tanda-04 | 89 |
| 98 | `mochila` | `backpack` | Juegos | Mochila de juego: agregar, usar, peso y capacidad. | implementada-tanda-04 | tanda-04 | 90 |
| 99 | `cuestionarios` | `quizzes` | Educación | Cuestionarios: corregir, nota y porcentaje. | implementada-tanda-04 | tanda-04 | 91 |
| 100 | `tarjetas-estudio` | `flashcards` | Educación | Tarjetas de estudio con repetición espaciada simple. | implementada-tanda-04 | tanda-04 | 92 |
| 101 | `idiomas` | `languages` | Educación | Idiomas: saludos ES/EN y traducir palabras básicas. | implementada-tanda-04 | tanda-04 | 93 |
| 102 | `geografia` | `geography` | Educación | Geografía PR: municipios, distancia y rumbo. | implementada-tanda-04 | tanda-04 | 94 |
| 103 | `musica` | `music-theory` | Educación | Música: escala mayor, acordes y tempo. | implementada-tanda-04 | tanda-04 | 95 |
| 104 | `despliegue` | `deployment` | Nube | Despliegue: versión, canal y checklist de salida. | implementada-tanda-04 | tanda-04 | 96 |
| 105 | `monitoreo` | `monitoring` | Nube | Monitoreo: promedio de latencia, errores y salud. | implementada-tanda-04 | tanda-04 | 97 |
| 106 | `registros` | `logging` | Nube | Registros: línea con nivel/fecha y filtrar errores. | implementada-tanda-04 | tanda-04 | 98 |
| 107 | `limites` | `rate-limits` | Nube | Límites de uso: ventana, restante y permitir. | implementada-tanda-04 | tanda-04 | 99 |
| 108 | `copias` | `backups` | Nube | Copias de respaldo: nombre con fecha y rotación. | implementada-tanda-04 | tanda-04 | 100 |
| 109 | `numeros-primos` | `prime-numbers` | Núcleo | Números primos: prueba, criba, siguiente y factores. | implementada-tanda-04 | tanda-04 | 101 |
| 110 | `combinatoria` | `combinatorics` | Núcleo | Factorial, combinaciones, permutaciones y Catalan. | implementada-tanda-04 | tanda-04 | 102 |
| 111 | `probabilidad` | `probability` | Núcleo | Probabilidad binomial, esperanza y varianza. | implementada-tanda-04 | tanda-04 | 103 |
| 112 | `numeros-complejos` | `complex-numbers` | Núcleo | Aritmética de números complejos en pares [real, imaginario]. | implementada-tanda-04 | tanda-04 | 104 |
| 113 | `polinomios` | `polynomials` | Núcleo | Evaluar, derivar y sumar polinomios por coeficientes. | implementada-tanda-04 | tanda-04 | 105 |
| 114 | `interpolacion` | `interpolation` | Núcleo | Interpolación lineal, bilineal y suave. | implementada-tanda-04 | tanda-04 | 106 |
| 115 | `ecuaciones` | `equations` | Núcleo | Ecuaciones cuadráticas, lineales, bisección y Newton. | implementada-tanda-04 | tanda-04 | 107 |
| 116 | `logaritmos` | `logarithms` | Núcleo | Logaritmos en cualquier base y conteo de dígitos. | implementada-tanda-04 | tanda-04 | 108 |
| 117 | `trigonometria` | `trigonometry` | Núcleo | Trigonometría en grados y conversión de ángulos. | implementada-tanda-04 | tanda-04 | 109 |
| 118 | `aritmetica-modular` | `modular-arithmetic` | Núcleo | Módulo, potencia modular, MCD e inverso modular. | implementada-tanda-04 | tanda-04 | 110 |
| 119 | `palindromos` | `palindromes` | Núcleo | Detectar palíndromos y el palíndromo más largo. | implementada-tanda-04 | tanda-04 | 111 |
| 120 | `anagramas` | `anagrams` | Núcleo | Anagramas: firma, comparación y agrupación. | implementada-tanda-04 | tanda-04 | 112 |
| 121 | `distancia-texto` | `text-distance` | Núcleo | Distancias Levenshtein y Hamming, similitud de texto. | implementada-tanda-04 | tanda-04 | 113 |
| 122 | `slug` | `slugs` | Núcleo | Crear y validar slugs para URLs. | implementada-tanda-04 | tanda-04 | 114 |
| 123 | `plantillas-texto` | `text-templates` | Núcleo | Plantillas de texto con {{variables}}. | implementada-tanda-04 | tanda-04 | 115 |
| 124 | `fechas-relativas` | `relative-dates` | Núcleo | Fechas relativas: hace cuánto, sumar días, es hoy. | implementada-tanda-04 | tanda-04 | 116 |
| 125 | `calendarios` | `calendars` | Núcleo | Calendario: bisiestos, días del mes y semanas del año. | implementada-tanda-04 | tanda-04 | 117 |
| 126 | `zonas-horarias` | `time-zones` | Núcleo | Conversión de horas entre desplazamientos UTC. | implementada-tanda-04 | tanda-04 | 118 |
| 127 | `cronometros` | `stopwatches` | Núcleo | Cronómetro con pausa, reanudar y formato. | implementada-tanda-04 | tanda-04 | 119 |
| 128 | `temporizadores` | `timers` | Núcleo | Temporizador: restante, progreso y extender. | implementada-tanda-04 | tanda-04 | 120 |
| 129 | `eventos` | `events` | Núcleo | Eventos: escuchar, emitir, apagar y una vez. | implementada-tanda-04 | tanda-04 | 121 |
| 130 | `observadores` | `observers` | Núcleo | Valor observable con suscriptores. | implementada-tanda-04 | tanda-04 | 122 |
| 131 | `reintentos` | `retries` | Núcleo | Reintentos con espera exponencial. | implementada-tanda-04 | tanda-04 | 123 |
| 132 | `limitadores` | `throttlers` | Núcleo | Limitador de cubeta de fichas (token bucket). | implementada-tanda-04 | tanda-04 | 124 |
| 133 | `memoizacion` | `memoization` | Núcleo | Memoización de funciones con caché y aciertos. | implementada-tanda-04 | tanda-04 | 125 |
| 134 | `inmutables` | `immutables` | Núcleo | Copias profundas, congelar y poner sin mutar. | implementada-tanda-04 | tanda-04 | 126 |
| 135 | `comparadores` | `comparators` | Núcleo | Comparadores para ordenar por campo o en cadena. | implementada-tanda-04 | tanda-04 | 127 |
| 136 | `ordenamiento` | `sorting` | Núcleo | Ordenamientos burbuja, inserción, mezcla y rápido. | implementada-tanda-04 | tanda-04 | 128 |
| 137 | `rangos` | `ranges` | Núcleo | Rangos numéricos, suma, mapeo y límites. | implementada-tanda-04 | tanda-04 | 129 |
| 138 | `intervalos` | `intervals` | Núcleo | Intervalos: solape, intersección y unión. | implementada-tanda-04 | tanda-04 | 130 |
| 139 | `arboles` | `trees` | Núcleo | Árboles: altura, conteo, recorrido y búsqueda. | implementada-tanda-04 | tanda-04 | 131 |
| 140 | `monticulos` | `heaps` | Núcleo | Montículo mínimo (min-heap). | implementada-tanda-04 | tanda-04 | 132 |
| 141 | `listas-enlazadas` | `linked-lists` | Núcleo | Listas enlazadas simples. | implementada-tanda-04 | tanda-04 | 133 |
| 142 | `bits` | `bitwise` | Núcleo | Operaciones de bits. | implementada-tanda-04 | tanda-04 | 134 |
| 143 | `bytes` | `byte-utils` | Núcleo | Bytes: texto, hex e inversión. | implementada-tanda-04 | tanda-04 | 135 |
| 144 | `tamanos` | `sizes` | Núcleo | Tamaños en bytes: formatear, parsear y comparar. | implementada-tanda-04 | tanda-04 | 136 |
| 145 | `identificadores` | `identifiers` | Núcleo | Identificadores: camel, snake y kebab. | implementada-tanda-04 | tanda-04 | 137 |
| 146 | `uuid` | `uuid-tools` | Núcleo | Generar y validar UUID v4. | implementada-tanda-04 | tanda-04 | 138 |
| 147 | `contrasenas` | `password-tools` | Núcleo | Generar contraseñas y medir su fuerza. | implementada-tanda-04 | tanda-04 | 139 |
| 148 | `aleatorio-semilla` | `seeded-random` | Núcleo | Aleatorio reproducible con semilla. | implementada-tanda-04 | tanda-04 | 140 |
| 149 | `barajar` | `shuffling` | Núcleo | Barajar, entrelazar y rotar listas. | implementada-tanda-04 | tanda-04 | 141 |
| 150 | `muestreo` | `sampling` | Núcleo | Muestreo con y sin reemplazo, ponderado. | implementada-tanda-04 | tanda-04 | 142 |
| 151 | `permutaciones` | `permutations` | Núcleo | Permutaciones: todas, conteo y siguiente. | implementada-tanda-04 | tanda-04 | 143 |
| 152 | `subconjuntos` | `subsets` | Núcleo | Subconjuntos y conjunto potencia. | implementada-tanda-04 | tanda-04 | 144 |
| 153 | `logica` | `logic` | Núcleo | Lógica booleana: y, o, no, xor, implica. | implementada-tanda-04 | tanda-04 | 145 |
| 154 | `booleanos` | `booleans` | Núcleo | Booleanos: desde texto, mayoría, todos, alguno. | implementada-tanda-04 | tanda-04 | 146 |
| 155 | `tipos` | `type-checks` | Núcleo | Comprobación de tipos. | implementada-tanda-04 | tanda-04 | 147 |
| 156 | `errores` | `error-tools` | Núcleo | Crear, detectar y envolver errores. | implementada-tanda-04 | tanda-04 | 148 |
| 157 | `resultados` | `results` | Núcleo | Tipo Resultado: ok/error con mapeo y cadena. | implementada-tanda-04 | tanda-04 | 149 |
| 158 | `opciones` | `options` | Núcleo | Tipo Opción: alguna/ninguna con mapeo. | implementada-tanda-04 | tanda-04 | 150 |
| 159 | `yaml` | `yaml-tools` | Datos | Leer y escribir YAML plano clave: valor. | implementada-tanda-04 | tanda-04 | 151 |
| 160 | `toml` | `toml-tools` | Datos | Leer y escribir TOML básico con secciones. | implementada-tanda-04 | tanda-04 | 152 |
| 161 | `ini` | `ini-tools` | Datos | Leer y escribir archivos INI con secciones. | implementada-tanda-04 | tanda-04 | 153 |
| 162 | `env-datos` | `env-files` | Datos | Leer archivos .env y detectar faltantes. | implementada-tanda-04 | tanda-04 | 154 |
| 163 | `tsv` | `tsv-tools` | Datos | TSV: leer, mapas, escribir y pasar a CSV. | implementada-tanda-04 | tanda-04 | 155 |
| 164 | `json-lineas` | `json-lines` | Datos | JSON por líneas (JSONL). | implementada-tanda-04 | tanda-04 | 156 |
| 165 | `binario` | `binary-data` | Datos | Conversiones binario, decimal y hex. | implementada-tanda-04 | tanda-04 | 157 |
| 166 | `flotantes` | `floats` | Datos | Flotantes: redondeo y comparación segura. | implementada-tanda-04 | tanda-04 | 158 |
| 167 | `enteros` | `integers` | Datos | Enteros: paridad, dígitos e inversión. | implementada-tanda-04 | tanda-04 | 159 |
| 168 | `fechas-iso` | `iso-dates` | Datos | Fechas ISO: validar, partes y día de semana. | implementada-tanda-04 | tanda-04 | 160 |
| 169 | `duraciones-iso` | `iso-durations` | Datos | Duraciones ISO 8601 (P1DT2H). | implementada-tanda-04 | tanda-04 | 161 |
| 170 | `monedas-datos` | `currency-data` | Datos | Monedas: símbolo, formato y decimales. | implementada-tanda-04 | tanda-04 | 162 |
| 171 | `paises` | `countries` | Datos | Países por código ISO de 2 letras. | implementada-tanda-04 | tanda-04 | 163 |
| 172 | `idiomas-datos` | `language-data` | Datos | Idiomas por código y dirección de escritura. | implementada-tanda-04 | tanda-04 | 164 |
| 173 | `codigos-postales-pr` | `pr-zip-codes` | Datos | Códigos postales de Puerto Rico y su región. | implementada-tanda-04 | tanda-04 | 165 |
| 174 | `telefonos-datos` | `phone-data` | Datos | Teléfonos: formato, validez y área PR 787/939. | implementada-tanda-04 | tanda-04 | 166 |
| 175 | `correos-datos` | `email-data` | Datos | Correos: validar, usuario, dominio y normalizar. | implementada-tanda-04 | tanda-04 | 167 |
| 176 | `normalizacion` | `normalization` | Datos | Normalizar texto y números (min-max, zscore). | implementada-tanda-05 | tanda-05 | 168 |
| 177 | `deduplicacion` | `deduplication` | Datos | Quitar duplicados por valor o clave. | implementada-tanda-05 | tanda-05 | 169 |
| 178 | `agrupacion` | `grouping` | Datos | Agrupar filas y contar/sumar por grupo. | implementada-tanda-05 | tanda-05 | 170 |
| 179 | `pivotes` | `pivots` | Datos | Tablas pivote fila × columna. | implementada-tanda-05 | tanda-05 | 171 |
| 180 | `histogramas` | `histograms` | Datos | Histogramas con cubetas y bordes. | implementada-tanda-05 | tanda-05 | 172 |
| 181 | `percentiles` | `percentiles` | Datos | Percentiles, mediana, cuartiles e IQR. | implementada-tanda-05 | tanda-05 | 173 |
| 182 | `correlacion` | `correlation` | Datos | Correlación de Pearson y covarianza. | implementada-tanda-05 | tanda-05 | 174 |
| 183 | `regresion` | `regression` | Datos | Regresión lineal, predicción y error. | implementada-tanda-05 | tanda-05 | 175 |
| 184 | `promedios-moviles` | `moving-averages` | Datos | Promedios móviles simple, exponencial y ponderado. | implementada-tanda-05 | tanda-05 | 176 |
| 185 | `deteccion-atipicos` | `outlier-detection` | Datos | Detectar valores atípicos por IQR o zscore. | implementada-tanda-05 | tanda-05 | 177 |
| 186 | `escalado` | `scaling` | Datos | Escalar datos a rangos, log, raíz y recorte. | implementada-tanda-05 | tanda-05 | 178 |
| 187 | `codificacion-categorica` | `categorical-encoding` | Datos | Codificación de etiquetas y uno-caliente. | implementada-tanda-05 | tanda-05 | 179 |
| 188 | `muestreo-datos` | `data-sampling` | Datos | Muestrear filas al azar, sistemático o por %. | implementada-tanda-05 | tanda-05 | 180 |
| 189 | `division-datos` | `data-splitting` | Datos | Dividir datos: entrenar/probar, partes y pliegues. | implementada-tanda-05 | tanda-05 | 181 |
| 190 | `validacion-esquemas` | `schema-validation` | Datos | Validar objetos contra un esquema de tipos. | implementada-tanda-05 | tanda-05 | 182 |
| 191 | `migraciones` | `migrations` | Datos | Migrar filas: renombrar, agregar, quitar, convertir campos. | implementada-tanda-05 | tanda-05 | 183 |
| 192 | `versiones-datos` | `data-versions` | Datos | Versiones semánticas: comparar y siguiente. | implementada-tanda-05 | tanda-05 | 184 |
| 193 | `dif-datos` | `data-diff` | Datos | Diferencias entre objetos y listas. | implementada-tanda-05 | tanda-05 | 185 |
| 194 | `fusion-datos` | `data-merge` | Datos | Fusionar objetos en profundidad y por clave. | implementada-tanda-05 | tanda-05 | 186 |
| 195 | `arboles-decision` | `decision-trees` | Datos | Árboles de decisión simples y predicción. | implementada-tanda-05 | tanda-05 | 187 |
| 196 | `clasificacion` | `classification` | Datos | Métricas de clasificación: exactitud, precisión, recuerdo. | implementada-tanda-05 | tanda-05 | 188 |
| 197 | `agrupamiento-kmedias` | `kmeans-clustering` | Datos | Agrupamiento k-medias (k-means). | implementada-tanda-05 | tanda-05 | 189 |
| 198 | `vecinos-cercanos` | `nearest-neighbors` | Datos | Vecinos más cercanos (k-NN) y clasificación. | implementada-tanda-05 | tanda-05 | 190 |
| 199 | `mineria-texto` | `text-mining` | Datos | Minería de texto: palabras, vacías y n-gramas. | implementada-tanda-05 | tanda-05 | 191 |
| 200 | `frecuencias-palabras` | `word-frequencies` | Datos | Frecuencias de palabras y más comunes. | implementada-tanda-05 | tanda-05 | 192 |
| 201 | `sentimientos` | `sentiment-basics` | Datos | Sentimiento básico por léxico ES/EN. | implementada-tanda-05 | tanda-05 | 193 |
| 202 | `resumen-texto` | `text-summary` | Datos | Resumen: primeras oraciones, recorte y lectura. | implementada-tanda-05 | tanda-05 | 194 |
| 203 | `extraccion-entidades` | `entity-extraction` | Datos | Extraer correos, teléfonos, enlaces, números y menciones. | implementada-tanda-05 | tanda-05 | 195 |
| 204 | `tablas-extra` | `table-tools` | Datos | Tablas de filas: columna, suma, promedio, orden y filtro. | implementada-tanda-05 | tanda-05 | 196 |
| 205 | `rutas-datos` | `data-paths` | Datos | Rutas en objetos anidados: obtener, poner, aplanar. | implementada-tanda-05 | tanda-05 | 197 |
| 206 | `cifrado-simple` | `simple-cipher` | Datos | Cifrado educativo César/XOR. No seguro para secretos. | implementada-tanda-05 | tanda-05 | 198 |
| 207 | `sumas-verificacion` | `checksums` | Datos | Sumas de verificación: bytes, Luhn y módulo 11. | implementada-tanda-05 | tanda-05 | 199 |
| 208 | `codigos-barras` | `barcodes` | Datos | Códigos de barras EAN-13 y UPC: dígito y validez. | implementada-tanda-05 | tanda-05 | 200 |
| 209 | `cookies` | `web-cookies` | Web y apps | Crear, leer y borrar cookies con opciones seguras. | implementada-tanda-05 | tanda-05 | 201 |
| 210 | `sesiones` | `sessions` | Web y apps | Sesiones con expiración: crear, renovar y detectar vencidas. | implementada-tanda-05 | tanda-05 | 202 |
| 211 | `encabezados` | `headers` | Web y apps | Encabezados HTTP: lectura sin importar mayúsculas, tipos y caché. | implementada-tanda-05 | tanda-05 | 203 |
| 212 | `cors` | `cors-tools` | Web y apps | CORS: orígenes permitidos, encabezados y peticiones previas. | implementada-tanda-05 | tanda-05 | 204 |
| 213 | `seguridad-web` | `web-security` | Web y apps | Escape HTML/atributos, política CSP y URLs seguras. | implementada-tanda-05 | tanda-05 | 205 |
| 214 | `contrasenas-web` | `web-passwords` | Web y apps | Fortaleza, entropía y política de contraseñas. | implementada-tanda-05 | tanda-05 | 206 |
| 215 | `tokens` | `web-tokens` | Web y apps | Tokens aleatorios, máscara y comparación segura. | implementada-tanda-05 | tanda-05 | 207 |
| 216 | `jwt-util` | `jwt-tools` | Web y apps | Leer JWT: carga útil, encabezado y expiración (sin verificar firma). | implementada-tanda-05 | tanda-05 | 208 |
| 217 | `subida-archivos` | `file-uploads` | Web y apps | Validar subidas: extensión, tipo, tamaño y nombre seguro. | implementada-tanda-05 | tanda-05 | 209 |
| 218 | `imagenes-web` | `web-images` | Web y apps | Imágenes web: proporción, srcset, ajuste y texto alternativo. | implementada-tanda-05 | tanda-05 | 210 |
| 219 | `videos-web` | `web-videos` | Web y apps | Video web: duración, progreso, miniatura y velocidades. | implementada-tanda-05 | tanda-05 | 211 |
| 220 | `audio-web` | `web-audio` | Web y apps | Audio web: decibeles, ganancia y frecuencia de notas. | implementada-tanda-05 | tanda-05 | 212 |
| 221 | `fuentes-web` | `web-fonts` | Web y apps | Fuentes web: pilas, @font-face y escala tipográfica. | implementada-tanda-05 | tanda-05 | 213 |
| 222 | `temas` | `themes` | Web y apps | Temas visuales: variables CSS, mezcla y contraste de texto. | implementada-tanda-05 | tanda-05 | 214 |
| 223 | `modo-oscuro` | `dark-mode` | Web y apps | Modo oscuro: preferencia por hora, alternar y clase CSS. | implementada-tanda-05 | tanda-05 | 215 |
| 224 | `responsive` | `responsive-tools` | Web y apps | Diseño adaptable: puntos de quiebre, columnas y contenedor. | implementada-tanda-05 | tanda-05 | 216 |
| 225 | `rejillas-css` | `css-grids` | Web y apps | Rejillas CSS: columnas, áreas y posición de celdas. | implementada-tanda-05 | tanda-05 | 217 |
| 226 | `flexbox` | `flexbox-tools` | Web y apps | Flexbox: contenedor, centrado, crecimiento y orden. | implementada-tanda-05 | tanda-05 | 218 |
| 227 | `animaciones-css` | `css-animations` | Web y apps | Animaciones CSS: fotogramas, duración y escalonado. | implementada-tanda-05 | tanda-05 | 219 |
| 228 | `transiciones` | `css-transitions` | Web y apps | Transiciones CSS: propiedad, suavidad y retraso. | implementada-tanda-05 | tanda-05 | 220 |
| 229 | `sombras-css` | `css-shadows` | Web y apps | Sombras CSS: elevación, texto y sombra interna. | implementada-tanda-05 | tanda-05 | 221 |
| 230 | `bordes` | `css-borders` | Web y apps | Bordes CSS: radio, estilo válido y círculo. | implementada-tanda-05 | tanda-05 | 222 |
| 231 | `espaciado` | `css-spacing` | Web y apps | Espaciado: escala, shorthand, px a rem y múltiplos. | implementada-tanda-05 | tanda-05 | 223 |
| 232 | `tipografia` | `typography` | Web y apps | Tipografía: altura de línea, clamp, truncado y legibilidad. | implementada-tanda-05 | tanda-05 | 224 |
| 233 | `iconos-web` | `web-icons` | Web y apps | Iconos web: SVG, tamaños, etiqueta aria y sprite. | implementada-tanda-05 | tanda-05 | 225 |
| 234 | `menus` | `web-menus` | Web y apps | Menús: elemento activo, HTML accesible y aplanado. | implementada-tanda-05 | tanda-05 | 226 |
| 235 | `migas-pan` | `breadcrumbs` | Web y apps | Migas de pan desde una ruta, con HTML accesible. | implementada-tanda-05 | tanda-05 | 227 |
| 236 | `paginacion` | `pagination` | Web y apps | Paginación: total, ventana de páginas, recorte e info. | implementada-tanda-05 | tanda-05 | 228 |
| 237 | `buscadores-web` | `web-search-box` | Web y apps | Buscador web: normalizar, puntuar, resaltar y sugerir. | implementada-tanda-05 | tanda-05 | 229 |
| 238 | `filtros-web` | `web-filters` | Web y apps | Filtros web: aplicar, ordenar, rangos y conteos. | implementada-tanda-05 | tanda-05 | 230 |
| 239 | `carruseles` | `carousels` | Web y apps | Carruseles: siguiente, anterior, salto circular y progreso. | implementada-tanda-05 | tanda-05 | 231 |
| 240 | `modales` | `modals` | Web y apps | Modales: estado abrir/cerrar y HTML con rol de diálogo. | implementada-tanda-05 | tanda-05 | 232 |
| 241 | `pestanas` | `ui-tabs` | Web y apps | Pestañas: activar, avanzar y HTML con roles tab. | implementada-tanda-05 | tanda-05 | 233 |
| 242 | `acordeones` | `accordions` | Web y apps | Acordeones: abrir/cerrar secciones, modo exclusivo. | implementada-tanda-05 | tanda-05 | 234 |
| 243 | `tarjetas-ui` | `ui-cards` | Web y apps | Tarjetas UI: HTML, resumen, iniciales y color por texto. | implementada-tanda-05 | tanda-05 | 235 |
| 244 | `botones-ui` | `ui-buttons` | Web y apps | Botones UI: HTML, clases por variante/tamaño y enlaces. | implementada-tanda-05 | tanda-05 | 236 |
| 245 | `alertas-ui` | `ui-alerts` | Web y apps | Alertas UI: HTML con rol alert, icono y clase por tipo. | implementada-tanda-05 | tanda-05 | 237 |
| 246 | `progreso-ui` | `ui-progress` | Web y apps | Progreso UI: porcentaje, barra accesible y nivel. | implementada-tanda-05 | tanda-05 | 238 |
| 247 | `estrellas-ui` | `ui-stars` | Web y apps | Estrellas UI: HTML, texto, porcentaje y media estrella. | implementada-tanda-05 | tanda-05 | 239 |
| 248 | `precios-ui` | `ui-pricing` | Web y apps | Precios UI: formato, insignia de descuento y por mes. | implementada-tanda-05 | tanda-05 | 240 |
| 249 | `carrito-ui` | `ui-cart` | Web y apps | Carrito UI: total, agregar/quitar y resumen (solo cálculo). | implementada-tanda-05 | tanda-05 | 241 |
| 250 | `registro-ui` | `ui-signup` | Web y apps | Registro UI: validación de nombre, correo y clave. | implementada-tanda-05 | tanda-05 | 242 |
| 251 | `inicio-sesion-ui` | `ui-login` | Web y apps | Inicio de sesión UI: validación, intentos y bloqueo temporal. | implementada-tanda-05 | tanda-05 | 243 |
| 252 | `perfil-ui` | `ui-profile` | Web y apps | Perfil UI: iniciales, nombre visible, URL y completitud. | implementada-tanda-05 | tanda-05 | 244 |
| 253 | `comentarios-ui` | `ui-comments` | Web y apps | Comentarios UI: HTML seguro, validez y tiempo relativo. | implementada-tanda-05 | tanda-05 | 245 |
| 254 | `reacciones` | `reactions` | Web y apps | Reacciones: conteo, dominante y alternar por usuario. | implementada-tanda-05 | tanda-05 | 246 |
| 255 | `compartir` | `sharing` | Web y apps | Compartir: enlaces de WhatsApp, X, Facebook y correo. | implementada-tanda-05 | tanda-05 | 247 |
| 256 | `meta-etiquetas` | `meta-tags` | Web y apps | Meta etiquetas: descripción, Open Graph, Twitter y canónica. | implementada-tanda-05 | tanda-05 | 248 |
| 257 | `sitemap` | `sitemap-tools` | Web y apps | Sitemap XML: generar, prioridad y frecuencia de cambio. | implementada-tanda-05 | tanda-05 | 249 |
| 258 | `pwa` | `pwa-tools` | Web y apps | PWA: manifiesto, instalabilidad, meta de tema y nombre corto. | implementada-tanda-05 | tanda-05 | 250 |
| 259 | `contabilidad` | `accounting` | Negocios | Contabilidad: debe/haber, saldo por cuenta y cuadre. | implementada-tanda-05 | tanda-05 | 251 |
| 260 | `libro-mayor` | `ledger` | Negocios | Libro mayor: registrar, cuentas y saldo acumulado. | implementada-tanda-05 | tanda-05 | 252 |
| 261 | `balances` | `balance-sheets` | Negocios | Balance general: activos, pasivos, patrimonio y cuadre. | implementada-tanda-05 | tanda-05 | 253 |
| 262 | `flujo-caja` | `cash-flow` | Negocios | Flujo de caja: neto, acumulado, promedio y meses de reserva. | implementada-tanda-05 | tanda-05 | 254 |
| 263 | `cuentas-cobrar` | `accounts-receivable` | Negocios | Cuentas por cobrar: pendientes, vencidas y antigüedad. | implementada-tanda-05 | tanda-05 | 255 |
| 264 | `cuentas-pagar` | `accounts-payable` | Negocios | Cuentas por pagar: pendientes, por vencer y prioridad. | implementada-tanda-05 | tanda-05 | 256 |
| 265 | `cotizaciones` | `quotes` | Negocios | Cotizaciones: total con impuesto, vigencia y número. | implementada-tanda-05 | tanda-05 | 257 |
| 266 | `ordenes-compra` | `purchase-orders` | Negocios | Órdenes de compra: total, aprobación y pendientes. | implementada-tanda-05 | tanda-05 | 258 |
| 267 | `recibos` | `receipts` | Negocios | Recibos: número, texto, validez y cambio. | implementada-tanda-05 | tanda-05 | 259 |
| 268 | `notas-credito` | `credit-notes` | Negocios | Notas de crédito: total, aplicación a saldo y número. | implementada-tanda-05 | tanda-05 | 260 |
| 269 | `descuentos` | `discounts` | Negocios | Descuentos: aplicar, porcentaje, escalonado y tope. | implementada-tanda-05 | tanda-05 | 261 |
| 270 | `cupones` | `coupons` | Negocios | Cupones: vigencia, aplicación, código válido y generación. | implementada-tanda-05 | tanda-05 | 262 |
| 271 | `promociones` | `promotions` | Negocios | Promociones: precio promo, vigencia, ahorro y 2x1. | implementada-tanda-05 | tanda-05 | 263 |
| 272 | `fidelidad` | `loyalty` | Negocios | Fidelidad: puntos, nivel, valor y puntos al próximo nivel. | implementada-tanda-05 | tanda-05 | 264 |
| 273 | `referidos` | `referrals` | Negocios | Referidos: código, validez, comisión y conversión. | implementada-tanda-05 | tanda-05 | 265 |
| 274 | `comisiones` | `commissions` | Negocios | Comisiones: monto, escalonada marginal, neta y meta. | implementada-tanda-05 | tanda-05 | 266 |
| 275 | `propinas` | `tips` | Negocios | Propinas: monto, total, por persona y sugeridas. | implementada-tanda-05 | tanda-05 | 267 |
| 276 | `repartos` | `deliveries` | Negocios | Repartos: costo por distancia, tiempo estimado y zona. | implementada-tanda-06 | tanda-06 | 268 |
| 277 | `margenes` | `margins` | Negocios | Márgenes: bruto, neto, markup y precio desde margen. | implementada-tanda-06 | tanda-06 | 269 |
| 278 | `punto-equilibrio` | `break-even` | Negocios | Punto de equilibrio: unidades, ingresos y rentabilidad. | implementada-tanda-06 | tanda-06 | 270 |
| 279 | `roi` | `roi-tools` | Negocios | ROI: porcentaje, recuperación y anualizado. | implementada-tanda-06 | tanda-06 | 271 |
| 280 | `depreciacion` | `depreciation` | Negocios | Depreciación lineal y saldo decreciente, valor en libros. | implementada-tanda-06 | tanda-06 | 272 |
| 281 | `activos` | `financial-assets` | Negocios | Activos: total, por tipo, liquidez y mayor activo. | implementada-tanda-06 | tanda-06 | 273 |
| 282 | `pasivos` | `liabilities` | Negocios | Pasivos: total, por tipo, corto plazo y razón de deuda. | implementada-tanda-06 | tanda-06 | 274 |
| 283 | `patrimonio` | `equity` | Negocios | Patrimonio neto, cambio y participación. | implementada-tanda-06 | tanda-06 | 275 |
| 284 | `ratios-financieros` | `financial-ratios` | Negocios | Ratios: corriente, prueba ácida, endeudamiento y rotación. | implementada-tanda-06 | tanda-06 | 276 |
| 285 | `metas-ahorro` | `savings-goals` | Negocios | Metas de ahorro: progreso, aporte mensual y meses. | implementada-tanda-06 | tanda-06 | 277 |
| 286 | `deudas` | `debts` | Negocios | Deudas: total, mínimos, interés y estrategias de pago. | implementada-tanda-06 | tanda-06 | 278 |
| 287 | `tarjetas-credito` | `credit-cards` | Negocios | Tarjetas de crédito (cálculo): uso, mínimo y meses a saldar. | implementada-tanda-06 | tanda-06 | 279 |
| 288 | `hipotecas` | `mortgages` | Negocios | Hipotecas (cálculo): cuota, interés total, enganche y LTV. | implementada-tanda-06 | tanda-06 | 280 |
| 289 | `alquileres` | `rentals` | Negocios | Alquileres: renta anual, rendimiento, depósito y prorrateo. | implementada-tanda-06 | tanda-06 | 281 |
| 290 | `bienes-raices` | `real-estate` | Negocios | Bienes raíces: precio por pie², apreciación y cierre. | implementada-tanda-06 | tanda-06 | 282 |
| 291 | `empleados` | `employees` | Negocios | Empleados: antigüedad, tiempo completo, costo y rotación. | implementada-tanda-06 | tanda-06 | 283 |
| 292 | `turnos` | `shifts` | Negocios | Turnos: horas (incluye nocturno), solape y horas semanales. | implementada-tanda-06 | tanda-06 | 284 |
| 293 | `asistencia` | `attendance` | Negocios | Asistencia: porcentaje, tardanzas, ausencias y puntualidad. | implementada-tanda-06 | tanda-06 | 285 |
| 294 | `vacaciones` | `vacations` | Negocios | Vacaciones: acumulación, disponibles, elegibilidad y pago. | implementada-tanda-06 | tanda-06 | 286 |
| 295 | `evaluaciones` | `evaluations` | Negocios | Evaluaciones: promedio, nivel, destacado y mejora. | implementada-tanda-06 | tanda-06 | 287 |
| 296 | `reclutamiento` | `recruiting` | Negocios | Reclutamiento: puntaje, aptitud, conversión y días a contratar. | implementada-tanda-06 | tanda-06 | 288 |
| 297 | `capacitacion` | `training` | Negocios | Capacitación: progreso, certificación, horas y próximo curso. | implementada-tanda-06 | tanda-06 | 289 |
| 298 | `segmentacion-clientes` | `customer-segments` | Negocios | Segmentación de clientes: segmento, conteos, valor de vida y VIP. | implementada-tanda-06 | tanda-06 | 290 |
| 299 | `embudos` | `funnels` | Negocios | Embudos: conversión, caída por paso y paso débil. | implementada-tanda-06 | tanda-06 | 291 |
| 300 | `campanas` | `campaigns` | Negocios | Campañas: CTR, CPC, CPM, conversión y ROAS. | implementada-tanda-06 | tanda-06 | 292 |
| 301 | `correo-mercadeo` | `email-marketing` | Negocios | Correo de mercadeo: asunto, personalizar, aperturas y spam. | implementada-tanda-06 | tanda-06 | 293 |
| 302 | `resenas` | `reviews` | Negocios | Reseñas: promedio, distribución, positivas y resumen. | implementada-tanda-06 | tanda-06 | 294 |
| 303 | `encuestas` | `surveys` | Negocios | Encuestas: porcentaje por opción, ganadora y margen de error. | implementada-tanda-06 | tanda-06 | 295 |
| 304 | `soporte` | `support` | Negocios | Soporte: urgencia, SLA y satisfacción. | implementada-tanda-06 | tanda-06 | 296 |
| 305 | `tickets` | `support-tickets` | Negocios | Tickets: vencidos, puntaje de prioridad y abiertos. | implementada-tanda-06 | tanda-06 | 297 |
| 306 | `garantias` | `warranties` | Negocios | Garantías: vigencia, vencimiento y días restantes. | implementada-tanda-06 | tanda-06 | 298 |
| 307 | `devoluciones` | `returns` | Negocios | Devoluciones: elegibilidad, reembolso, motivos y autorización. | implementada-tanda-06 | tanda-06 | 299 |
| 308 | `proveedores` | `suppliers` | Negocios | Proveedores: puntaje, confiabilidad, mejor precio y entrega. | implementada-tanda-06 | tanda-06 | 300 |
| 309 | `paletas` | `palettes` | Gráficas matemáticas | Paletas de color generadas por fórmula desde un tono base. | implementada-tanda-06 | tanda-06 | 301 |
| 310 | `armonias-color` | `color-harmonies` | Gráficas matemáticas | Armonías de color en el círculo cromático. | implementada-tanda-06 | tanda-06 | 302 |
| 311 | `contraste` | `contrast-tools` | Gráficas matemáticas | Contraste y legibilidad de colores según luminancia relativa. | implementada-tanda-06 | tanda-06 | 303 |
| 312 | `sombras-3d` | `shadows-3d` | Gráficas matemáticas | Longitud, dirección y opacidad de sombras proyectadas. | implementada-tanda-06 | tanda-06 | 304 |
| 313 | `reflejos` | `reflections` | Gráficas matemáticas | Vectores reflejados y brillo especular. | implementada-tanda-06 | tanda-06 | 305 |
| 314 | `refraccion` | `refraction` | Gráficas matemáticas | Ley de Snell, ángulo crítico e índices de materiales. | implementada-tanda-06 | tanda-06 | 306 |
| 315 | `niebla` | `fog` | Gráficas matemáticas | Niebla exponencial y lineal por distancia. | implementada-tanda-06 | tanda-06 | 307 |
| 316 | `cielo` | `sky` | Gráficas matemáticas | Color del cielo, sol y luz según la hora. | implementada-tanda-06 | tanda-06 | 308 |
| 317 | `atardecer` | `sunset` | Gráficas matemáticas | Atardecer: colores, hora de puesta y hora dorada. | implementada-tanda-06 | tanda-06 | 309 |
| 318 | `estrellas` | `stars` | Gráficas matemáticas | Estrellas procedurales: posición, magnitud y parpadeo. | implementada-tanda-06 | tanda-06 | 310 |
| 319 | `nubes` | `clouds` | Gráficas matemáticas | Cobertura y densidad de nubes con ruido suave. | implementada-tanda-06 | tanda-06 | 311 |
| 320 | `lluvia` | `rain` | Gráficas matemáticas | Lluvia: gotas, velocidad de caída y salpicadura. | implementada-tanda-06 | tanda-06 | 312 |
| 321 | `nieve` | `snow` | Gráficas matemáticas | Nieve: copos, deriva, acumulación y derretimiento. | implementada-tanda-06 | tanda-06 | 313 |
| 322 | `fuego` | `fire` | Gráficas matemáticas | Fuego: color por temperatura, llama y parpadeo. | implementada-tanda-06 | tanda-06 | 314 |
| 323 | `humo` | `smoke` | Gráficas matemáticas | Humo: expansión, opacidad, subida y dispersión. | implementada-tanda-06 | tanda-06 | 315 |
| 324 | `agua` | `water` | Gráficas matemáticas | Agua: olas, normal aproximada, color por profundidad y espuma. | implementada-tanda-06 | tanda-06 | 316 |
| 325 | `olas` | `ocean-waves` | Gráficas matemáticas | Olas: altura, velocidad de fase, pendiente y energía. | implementada-tanda-06 | tanda-06 | 317 |
| 326 | `rios` | `rivers` | Gráficas matemáticas | Ríos: caudal, velocidad de Manning y erosión. | implementada-tanda-06 | tanda-06 | 318 |
| 327 | `montanas` | `mountains` | Gráficas matemáticas | Montañas con ruido crestado, nieve y color por altura. | implementada-tanda-06 | tanda-06 | 319 |
| 328 | `hierba` | `grass` | Gráficas matemáticas | Hierba: briznas, viento y variación de color. | implementada-tanda-06 | tanda-06 | 320 |
| 329 | `cristales` | `crystals` | Gráficas matemáticas | Cristales: facetas, destello e índice de refracción. | implementada-tanda-06 | tanda-06 | 321 |
| 330 | `metales` | `metals` | Gráficas matemáticas | Metales: color base, reflectancia, oxidación y conductividad. | implementada-tanda-06 | tanda-06 | 322 |
| 331 | `madera` | `wood` | Gráficas matemáticas | Madera: anillos, veta, tono y dureza. | implementada-tanda-06 | tanda-06 | 323 |
| 332 | `marmol` | `marble` | Gráficas matemáticas | Mármol: vetas procedurales y pulido. | implementada-tanda-06 | tanda-06 | 324 |
| 333 | `piel-material` | `skin-material` | Gráficas matemáticas | Material de piel: tono, subdispersión y rubor. | implementada-tanda-06 | tanda-06 | 325 |
| 334 | `tela-material` | `cloth-material` | Gráficas matemáticas | Material de tela: tejido, caída y arrugas. | implementada-tanda-06 | tanda-06 | 326 |
| 335 | `cabello-material` | `hair-material` | Gráficas matemáticas | Material de cabello: brillo anisotrópico y ondulación. | implementada-tanda-06 | tanda-06 | 327 |
| 336 | `ojos-material` | `eye-material` | Gráficas matemáticas | Material de ojos: iris, pupila y córnea. | implementada-tanda-06 | tanda-06 | 328 |
| 337 | `esferas` | `spheres` | Gráficas matemáticas | Esferas: volumen, superficie y puntos de la malla. | implementada-tanda-06 | tanda-06 | 329 |
| 338 | `cilindros` | `cylinders` | Gráficas matemáticas | Cilindros: volumen, áreas y punto lateral. | implementada-tanda-06 | tanda-06 | 330 |
| 339 | `conos` | `cones` | Gráficas matemáticas | Conos: volumen, generatriz y radio por altura. | implementada-tanda-06 | tanda-06 | 331 |
| 340 | `toros` | `torus-shapes` | Gráficas matemáticas | Toros: volumen, superficie, punto y curvatura. | implementada-tanda-06 | tanda-06 | 332 |
| 341 | `cajas-3d` | `boxes-3d` | Gráficas matemáticas | Cajas 3D: volumen, superficie, diagonal y esquinas. | implementada-tanda-06 | tanda-06 | 333 |
| 342 | `prismas` | `prisms` | Gráficas matemáticas | Prismas regulares: volumen, apotema y área lateral. | implementada-tanda-06 | tanda-06 | 334 |
| 343 | `piramides` | `pyramids` | Gráficas matemáticas | Pirámides: volumen, apotema de cara y área lateral. | implementada-tanda-06 | tanda-06 | 335 |
| 344 | `extrusiones` | `extrusions` | Gráficas matemáticas | Extrusiones de perfiles 2D a sólidos 3D. | implementada-tanda-06 | tanda-06 | 336 |
| 345 | `tubos-extra` | `extra-tubes` | Gráficas matemáticas | Tubos sobre curvas: longitud, radio y marco. | implementada-tanda-06 | tanda-06 | 337 |
| 346 | `superficies` | `surfaces` | Gráficas matemáticas | Superficies matemáticas y normal numérica. | implementada-tanda-06 | tanda-06 | 338 |
| 347 | `terrenos-extra` | `extra-terrains` | Gráficas matemáticas | Terrenos: altura, bioma, pendiente y erosión térmica. | implementada-tanda-06 | tanda-06 | 339 |
| 348 | `islas` | `islands` | Gráficas matemáticas | Islas: máscara radial, altura, playa y marea. | implementada-tanda-06 | tanda-06 | 340 |
| 349 | `cuevas` | `caves` | Gráficas matemáticas | Cuevas: túnel, estalactitas, oscuridad y eco. | implementada-tanda-06 | tanda-06 | 341 |
| 350 | `edificios` | `buildings` | Gráficas matemáticas | Edificios: pisos, ventanas, huella y sombra. | implementada-tanda-06 | tanda-06 | 342 |
| 351 | `casas` | `houses` | Gráficas matemáticas | Casas: techo, volumen, paredes y ventanas sugeridas. | implementada-tanda-06 | tanda-06 | 343 |
| 352 | `puentes` | `bridges` | Gráficas matemáticas | Puentes: arco parabólico, cables, pilares y carga. | implementada-tanda-06 | tanda-06 | 344 |
| 353 | `caminos` | `paths` | Gráficas matemáticas | Caminos por puntos: posición, longitud y curvatura. | implementada-tanda-06 | tanda-06 | 345 |
| 354 | `vehiculos-3d` | `vehicles-3d` | Gráficas matemáticas | Vehículos 3D: ruedas, inclinación, suspensión y faros. | implementada-tanda-06 | tanda-06 | 346 |
| 355 | `rostros` | `faces` | Gráficas matemáticas | Rostros: proporciones, simetría y distancias. | implementada-tanda-06 | tanda-06 | 347 |
| 356 | `manos` | `hands` | Gráficas matemáticas | Manos: dedos, agarre y articulaciones. | implementada-tanda-06 | tanda-06 | 348 |
| 357 | `poses` | `body-poses` | Gráficas matemáticas | Poses: interpolación, equilibrio, alcance y energía. | implementada-tanda-06 | tanda-06 | 349 |
| 358 | `expresiones-faciales` | `facial-expressions` | Gráficas matemáticas | Expresiones faciales: mezcla, valencia y cejas. | implementada-tanda-06 | tanda-06 | 350 |
| 359 | `jugadores` | `players` | Juegos | Jugadores: creación, vida y velocidad por nivel. | implementada-tanda-06 | tanda-06 | 351 |
| 360 | `equipos` | `teams` | Juegos | Equipos: balanceo por serpiente, poder y ventaja. | implementada-tanda-06 | tanda-06 | 352 |
| 361 | `turnos-juego` | `game-turns` | Juegos | Turnos: siguiente jugador, ronda e iniciativa. | implementada-tanda-06 | tanda-06 | 353 |
| 362 | `dados` | `dice` | Juegos | Dados: tirada con semilla, probabilidades y promedio. | implementada-tanda-06 | tanda-06 | 354 |
| 363 | `cartas` | `cards` | Juegos | Cartas: valor, color, comparación y blackjack. | implementada-tanda-06 | tanda-06 | 355 |
| 364 | `barajas` | `decks` | Juegos | Barajas: crear, barajar con semilla y repartir. | implementada-tanda-06 | tanda-06 | 356 |
| 365 | `tableros` | `boards` | Juegos | Tableros: índice, coordenadas, vecinos y borde. | implementada-tanda-06 | tanda-06 | 357 |
| 366 | `ajedrez-util` | `chess-utils` | Juegos | Ajedrez: valores, movimientos de torre y distancia del rey. | implementada-tanda-06 | tanda-06 | 358 |
| 367 | `damas-util` | `checkers-utils` | Juegos | Damas: saltos, coronación y casillas válidas. | implementada-tanda-06 | tanda-06 | 359 |
| 368 | `domino` | `dominoes` | Juegos | Dominó: fichas, puntos totales y encaje. | implementada-tanda-06 | tanda-06 | 360 |
| 369 | `bingo` | `bingo-game` | Juegos | Bingo: cartón con semilla, marcas y línea. | implementada-tanda-06 | tanda-06 | 361 |
| 370 | `loteria-util` | `lottery-utils` | Juegos | Lotería: combinaciones, probabilidad y boleto. | implementada-tanda-06 | tanda-06 | 362 |
| 371 | `ruleta` | `roulette` | Juegos | Ruleta: color, pagos, probabilidad y sector. | implementada-tanda-06 | tanda-06 | 363 |
| 372 | `tragamonedas-util` | `slot-machine-utils` | Juegos | Tragamonedas: premios, jackpot, retorno y giro. | implementada-tanda-06 | tanda-06 | 364 |
| 373 | `rompecabezas` | `puzzles` | Juegos | Rompecabezas: piezas, dificultad y tiempo estimado. | implementada-tanda-06 | tanda-06 | 365 |
| 374 | `sopa-letras` | `word-search` | Juegos | Sopa de letras: colocar, buscar y generar. | implementada-tanda-06 | tanda-06 | 366 |
| 375 | `crucigramas` | `crosswords` | Juegos | Crucigramas: encaje, cruces, puntos y huecos. | implementada-tanda-06 | tanda-06 | 367 |
| 376 | `memoria-juego` | `memory-game` | Juegos | Juego de memoria: parejas, aciertos y puntuación. | implementada-tanda-07 | tanda-07 | 368 |
| 377 | `trivia-juego` | `trivia-game` | Juegos | Trivia: puntos por tiempo, racha y dificultad. | implementada-tanda-07 | tanda-07 | 369 |
| 378 | `plataformas-util` | `platformer-utils` | Juegos | Plataformas: salto, tiempo en aire y coyote time. | implementada-tanda-07 | tanda-07 | 370 |
| 379 | `saltos` | `jumps` | Juegos | Saltos: velocidad para altura, doble salto e impacto. | implementada-tanda-07 | tanda-07 | 371 |
| 380 | `gravedad-extra` | `extra-gravity` | Juegos | Gravedad: planetas, peso, velocidad terminal y órbita. | implementada-tanda-07 | tanda-07 | 372 |
| 381 | `proyectiles` | `projectiles` | Juegos | Proyectiles: alcance, altura, vuelo y posición. | implementada-tanda-07 | tanda-07 | 373 |
| 382 | `armas-juego` | `game-weapons` | Juegos | Armas: DPS, caída de daño, retroceso y precisión. | implementada-tanda-07 | tanda-07 | 374 |
| 383 | `armaduras` | `armor` | Juegos | Armaduras: reducción, daño recibido, peso y resistencia. | implementada-tanda-07 | tanda-07 | 375 |
| 384 | `pociones` | `potions` | Juegos | Pociones: curación, duración, mezcla y costo. | implementada-tanda-07 | tanda-07 | 376 |
| 385 | `magia-juego` | `game-magic` | Juegos | Magia: maná, daño, enfriamiento y alcance. | implementada-tanda-07 | tanda-07 | 377 |
| 386 | `habilidades` | `skills` | Juegos | Habilidades: enfriamiento, escala y desbloqueo. | implementada-tanda-07 | tanda-07 | 378 |
| 387 | `experiencia` | `experience` | Juegos | Experiencia: curva XP, nivel, bonus y barra. | implementada-tanda-07 | tanda-07 | 379 |
| 388 | `rangos-juego` | `game-ranks` | Juegos | Rangos competitivos: puntos, división y degradación. | implementada-tanda-07 | tanda-07 | 380 |
| 389 | `logros` | `achievements` | Juegos | Logros: progreso, puntos y rareza. | implementada-tanda-07 | tanda-07 | 381 |
| 390 | `clasificaciones` | `leaderboards` | Juegos | Clasificaciones: posición, percentil y top. | implementada-tanda-07 | tanda-07 | 382 |
| 391 | `torneos` | `tournaments` | Juegos | Torneos: rondas, partidos, byes y probabilidad Elo. | implementada-tanda-07 | tanda-07 | 383 |
| 392 | `ligas` | `leagues` | Juegos | Ligas: puntos de tabla, diferencia y posiciones. | implementada-tanda-07 | tanda-07 | 384 |
| 393 | `temporadas` | `seasons` | Juegos | Temporadas: día actual, progreso y recompensas. | implementada-tanda-07 | tanda-07 | 385 |
| 394 | `recompensas` | `rewards` | Juegos | Recompensas: botín ponderado, suerte y racha diaria. | implementada-tanda-07 | tanda-07 | 386 |
| 395 | `monedas-juego` | `game-coins` | Juegos | Monedas del juego: formato, conversión, impuesto e inflación. | implementada-tanda-07 | tanda-07 | 387 |
| 396 | `tienda-juego` | `game-shop` | Juegos | Tienda del juego: descuentos, paquetes y rotación. | implementada-tanda-07 | tanda-07 | 388 |
| 397 | `crafteo` | `crafting` | Juegos | Crafteo: puede crear, faltantes, máximo y tiempo. | implementada-tanda-07 | tanda-07 | 389 |
| 398 | `recetas-juego` | `game-recipes` | Juegos | Recetas del juego: escalar, costo, tiempo y nutrición. | implementada-tanda-07 | tanda-07 | 390 |
| 399 | `granjas-juego` | `farming-game` | Juegos | Granja: crecimiento, cosecha, precio y riego. | implementada-tanda-07 | tanda-07 | 391 |
| 400 | `ciudades-juego` | `city-game` | Juegos | Ciudad: población, impuestos, felicidad y energía. | implementada-tanda-07 | tanda-07 | 392 |
| 401 | `carreras-util` | `racing-utils` | Juegos | Carreras: vuelta, velocidad media, ventaja y derrape. | implementada-tanda-07 | tanda-07 | 393 |
| 402 | `vehiculos-juego` | `game-vehicles` | Juegos | Vehículos de juego: aceleración, frenada y consumo. | implementada-tanda-07 | tanda-07 | 394 |
| 403 | `futbol-util` | `soccer-utils` | Juegos | Fútbol: puntos, probabilidad de gol, fuera de juego y formación. | implementada-tanda-07 | tanda-07 | 395 |
| 404 | `baloncesto-util` | `basketball-utils` | Juegos | Baloncesto: tiro, eficiencia verdadera y ritmo. | implementada-tanda-07 | tanda-07 | 396 |
| 405 | `boxeo-util` | `boxing-utils` | Juegos | Boxeo: puntos del round, daño, resistencia y nocaut. | implementada-tanda-07 | tanda-07 | 397 |
| 406 | `oleadas` | `waves` | Juegos | Oleadas: enemigos, escala de vida, descanso y jefe. | implementada-tanda-07 | tanda-07 | 398 |
| 407 | `jefes` | `bosses` | Juegos | Jefes: vida, fases, daño de área y botín. | implementada-tanda-07 | tanda-07 | 399 |
| 408 | `trampas` | `traps` | Juegos | Trampas: daño, activación, enfriamiento y detección. | implementada-tanda-07 | tanda-07 | 400 |
| 409 | `matematicas-escolar` | `school-math` | Educación | Tablas de multiplicar, primos, factores, redondeo y porcentajes | implementada-tanda-07 | tanda-07 | 401 |
| 410 | `aritmetica` | `arithmetic` | Educación | Suma de listas, promedio, mayor, menor y orden de números | implementada-tanda-07 | tanda-07 | 402 |
| 411 | `fracciones-escolar` | `school-fractions` | Educación | Simplificar, sumar, convertir y comparar fracciones | implementada-tanda-07 | tanda-07 | 403 |
| 412 | `geometria-escolar` | `school-geometry` | Educación | Áreas, perímetros y ángulos básicos | implementada-tanda-07 | tanda-07 | 404 |
| 413 | `algebra-escolar` | `school-algebra` | Educación | Despejar x, evaluar polinomios, pendiente y cuadráticas | implementada-tanda-07 | tanda-07 | 405 |
| 414 | `lectura` | `reading` | Educación | Contar palabras y oraciones, tiempo de lectura y palabra más larga | implementada-tanda-07 | tanda-07 | 406 |
| 415 | `escritura` | `writing` | Educación | Capitalizar, títulos, conteo de caracteres y limpieza de espacios | implementada-tanda-07 | tanda-07 | 407 |
| 416 | `ortografia` | `spanish-spelling` | Educación | Tildes, sílabas, terminaciones y mayúscula inicial en español | implementada-tanda-07 | tanda-07 | 408 |
| 417 | `gramatica-es` | `spanish-grammar` | Educación | Vocales, consonantes, plurales y artículos en español | implementada-tanda-07 | tanda-07 | 409 |
| 418 | `vocabulario` | `vocabulary` | Educación | Definiciones, sinónimos y antónimos de palabras comunes | implementada-tanda-07 | tanda-07 | 410 |
| 419 | `ingles-basico` | `basic-english` | Educación | Traducción básica, números, colores y días en inglés | implementada-tanda-07 | tanda-07 | 411 |
| 420 | `verbos-ingles` | `english-verbs` | Educación | Pasado, gerundio y tercera persona de verbos en inglés | implementada-tanda-07 | tanda-07 | 412 |
| 421 | `pronunciacion-util` | `pronunciation-tools` | Educación | Sílabas en inglés, deletreo, vocales y terminaciones | implementada-tanda-07 | tanda-07 | 413 |
| 422 | `historia-pr` | `puerto-rico-history` | Educación | Eventos clave de Puerto Rico, siglos y años transcurridos | implementada-tanda-07 | tanda-07 | 414 |
| 423 | `historia-mundial` | `world-history` | Educación | Eventos mundiales, eras, siglos y rangos de años | implementada-tanda-07 | tanda-07 | 415 |
| 424 | `ciencias` | `science` | Educación | Método científico, temperatura, densidad y velocidad | implementada-tanda-07 | tanda-07 | 416 |
| 425 | `biologia` | `biology` | Educación | Reinos, clasificación de seres vivos y fotosíntesis | implementada-tanda-07 | tanda-07 | 417 |
| 426 | `quimica` | `chemistry` | Educación | Símbolos, masa molar, pH y estados de la materia | implementada-tanda-07 | tanda-07 | 418 |
| 427 | `fisica-escolar` | `school-physics` | Educación | Fuerza, energía cinética, trabajo, potencia y caída libre | implementada-tanda-07 | tanda-07 | 419 |
| 428 | `astronomia` | `astronomy` | Educación | Distancias de luz, fases de la Luna y años bisiestos | implementada-tanda-07 | tanda-07 | 420 |
| 429 | `planetas` | `planets` | Educación | Datos de los 8 planetas: orden, diámetro y distancia | implementada-tanda-07 | tanda-07 | 421 |
| 430 | `cuerpo-humano` | `human-body` | Educación | Huesos, sistemas por órgano, pulso y sentidos | implementada-tanda-07 | tanda-07 | 422 |
| 431 | `salud-escolar` | `school-health` | Educación | IMC, agua diaria y horas de sueño recomendadas | implementada-tanda-07 | tanda-07 | 423 |
| 432 | `nutricion` | `nutrition` | Educación | Calorías, grupos de alimentos y macros | implementada-tanda-07 | tanda-07 | 424 |
| 433 | `ejercicios-salud` | `health-exercises` | Educación | Calorías quemadas, zona cardíaca y metas semanales | implementada-tanda-07 | tanda-07 | 425 |
| 434 | `arte-educacion` | `art-education` | Educación | Colores primarios, mezclas, cálidos y complementarios | implementada-tanda-07 | tanda-07 | 426 |
| 435 | `dibujo-util` | `drawing-tools` | Educación | Proporciones, cuadrículas, puntos medios y escalas | implementada-tanda-07 | tanda-07 | 427 |
| 436 | `colores-educacion` | `color-education` | Educación | Conversión hex/RGB, aclarar colores y nombres | implementada-tanda-07 | tanda-07 | 428 |
| 437 | `musica-escolar` | `school-music` | Educación | Pulsos por compás, duración de notas y tempos | implementada-tanda-07 | tanda-07 | 429 |
| 438 | `ritmo` | `rhythm` | Educación | Milisegundos por pulso, patrones y síncopa | implementada-tanda-07 | tanda-07 | 430 |
| 439 | `notas-musicales` | `musical-notes` | Educación | Notas Do-Si, siguiente nota y frecuencias | implementada-tanda-07 | tanda-07 | 431 |
| 440 | `acordes` | `chords` | Educación | Acordes mayores, menores, séptimas e inversiones | implementada-tanda-07 | tanda-07 | 432 |
| 441 | `escalas-musicales` | `musical-scales` | Educación | Escalas mayor, menor natural, pentatónica y grados | implementada-tanda-07 | tanda-07 | 433 |
| 442 | `programacion-ninos` | `kids-coding` | Educación | Patrones, secuencias, si-entonces y conteo para niños | implementada-tanda-07 | tanda-07 | 434 |
| 443 | `logica-ninos` | `kids-logic` | Educación | Siguiente número, pares, impares y patrones de colores | implementada-tanda-07 | tanda-07 | 435 |
| 444 | `memoria-estudio` | `study-memory` | Educación | Intervalos de repaso y retención estimada | implementada-tanda-07 | tanda-07 | 436 |
| 445 | `concentracion` | `concentration` | Educación | Plan pomodoro, puntaje de enfoque y bloques | implementada-tanda-07 | tanda-07 | 437 |
| 446 | `habitos-estudio` | `study-habits` | Educación | Rachas, cumplimiento y metas de hábito | implementada-tanda-07 | tanda-07 | 438 |
| 447 | `horarios-clase` | `class-schedules` | Educación | Duración, choques, orden y huecos entre clases | implementada-tanda-07 | tanda-07 | 439 |
| 448 | `notas-escolar` | `school-grades` | Educación | Letras de nota, puntos GPA y nota necesaria | implementada-tanda-07 | tanda-07 | 440 |
| 449 | `promedios-escolar` | `school-averages` | Educación | Promedio, ponderado, mediana y moda | implementada-tanda-07 | tanda-07 | 441 |
| 450 | `asistencia-escolar` | `school-attendance` | Educación | Porcentaje de asistencia, riesgo y días para la meta | implementada-tanda-07 | tanda-07 | 442 |
| 451 | `tareas` | `homework` | Educación | Orden por entrega, vencidas, pendientes y prioridad | implementada-tanda-07 | tanda-07 | 443 |
| 452 | `examenes-util` | `exam-tools` | Educación | Tiempo por pregunta, meta de aciertos y distribución de estudio | implementada-tanda-07 | tanda-07 | 444 |
| 453 | `rubricas` | `rubrics` | Educación | Crear rúbricas, totales, niveles y promedios por criterio | implementada-tanda-07 | tanda-07 | 445 |
| 454 | `certificados-util` | `certificate-tools` | Educación | Códigos y texto de certificados de curso | implementada-tanda-07 | tanda-07 | 446 |
| 455 | `progreso-curso` | `course-progress` | Educación | Porcentaje completado, ritmo y días estimados | implementada-tanda-07 | tanda-07 | 447 |
| 456 | `becas-util` | `scholarship-tools` | Educación | Elegibilidad, monto estimado y documentos faltantes | implementada-tanda-07 | tanda-07 | 448 |
| 457 | `cursos` | `courses` | Educación | Crear cursos, duración total, nivel y precio por hora | implementada-tanda-07 | tanda-07 | 449 |
| 458 | `carreras-profesionales` | `career-tools` | Educación | Compatibilidad con carreras, años de estudio y salarios | implementada-tanda-07 | tanda-07 | 450 |
| 459 | `servidores-util` | `server-tools` | Nube | Capacidad, uso y necesidad de escalar servidores | implementada-tanda-07 | tanda-07 | 451 |
| 460 | `dominios` | `domains` | Nube | Validar dominios, TLD, subdominio y raíz | implementada-tanda-07 | tanda-07 | 452 |
| 461 | `dns-util` | `dns-tools` | Nube | Registros DNS, TTL legible, IPs y nombres reversos | implementada-tanda-07 | tanda-07 | 453 |
| 462 | `certificados-nube` | `cloud-certificates` | Nube | Días restantes y estado de certificados | implementada-tanda-07 | tanda-07 | 454 |
| 463 | `balanceo` | `load-balancing` | Nube | Reparto entre servidores: turno, menos cargado y pesos | implementada-tanda-07 | tanda-07 | 455 |
| 464 | `escalado-nube` | `cloud-scaling` | Nube | Instancias necesarias y decisiones de subir o bajar | implementada-tanda-07 | tanda-07 | 456 |
| 465 | `contenedores-util` | `container-tools` | Nube | Nombres, memoria y límites de CPU de contenedores | implementada-tanda-07 | tanda-07 | 457 |
| 466 | `imagenes-contenedor` | `container-images` | Nube | Parsear referencias de imagen, etiquetas y tamaños | implementada-tanda-07 | tanda-07 | 458 |
| 467 | `orquestacion-util` | `orchestration-tools` | Nube | Réplicas, porcentaje listo y pasos de actualización | implementada-tanda-07 | tanda-07 | 459 |
| 468 | `colas-nube` | `cloud-queues` | Nube | Cola de mensajes con profundidad y espera estimada | implementada-tanda-07 | tanda-07 | 460 |
| 469 | `eventos-nube` | `cloud-events` | Nube | Crear, filtrar y contar eventos por tipo | implementada-tanda-07 | tanda-07 | 461 |
| 470 | `webhooks-util` | `webhook-tools` | Nube | Firmar, verificar y reintentar webhooks | implementada-tanda-07 | tanda-07 | 462 |
| 471 | `api-util` | `api-tools` | Nube | Rutas, consultas y respuestas de API | implementada-tanda-07 | tanda-07 | 463 |
| 472 | `rest-util` | `rest-tools` | Nube | Métodos y estados REST por acción y URLs de recursos | implementada-tanda-07 | tanda-07 | 464 |
| 473 | `graphql-util` | `graphql-tools` | Nube | Construir consultas y mutaciones GraphQL | implementada-tanda-07 | tanda-07 | 465 |
| 474 | `autenticacion-nube` | `cloud-authentication` | Nube | Fuerza de clave, expiración de token y sesión | implementada-tanda-07 | tanda-07 | 466 |
| 475 | `autorizacion` | `authorization` | Nube | Verificar permisos: puede, puede todo y faltantes | implementada-tanda-07 | tanda-07 | 467 |
| 476 | `roles-nube` | `cloud-roles` | Nube | Permisos y nivel por rol | implementada-tanda-08 | tanda-08 | 468 |
| 477 | `permisos` | `permissions` | Nube | Combinar, quitar y resumir permisos | implementada-tanda-08 | tanda-08 | 469 |
| 478 | `claves-api` | `api-keys` | Nube | Generar, enmascarar y validar claves de API | implementada-tanda-08 | tanda-08 | 470 |
| 479 | `secretos-util` | `secret-tools` | Nube | Enmascarar secretos y detectar claves débiles | implementada-tanda-08 | tanda-08 | 471 |
| 480 | `cifrado-nube-util` | `cloud-encryption-tools` | Nube | Cifrado XOR y ROT13 y huellas de texto | implementada-tanda-08 | tanda-08 | 472 |
| 481 | `copias-extra` | `extra-backups` | Nube | Nombres, tamaño estimado, retención y edad de copias | implementada-tanda-08 | tanda-08 | 473 |
| 482 | `restauracion` | `restore-tools` | Nube | Plan de restauración y tiempo estimado | implementada-tanda-08 | tanda-08 | 474 |
| 483 | `migraciones-nube` | `cloud-migrations` | Nube | Orden, pendientes y siguiente migración | implementada-tanda-08 | tanda-08 | 475 |
| 484 | `bases-nube` | `cloud-databases` | Nube | Cadenas de conexión, puertos y tamaño de filas | implementada-tanda-08 | tanda-08 | 476 |
| 485 | `cache-nube` | `cloud-cache` | Nube | Claves, TTL restante, tasa de aciertos y refresco | implementada-tanda-08 | tanda-08 | 477 |
| 486 | `cdn-util` | `cdn-tools` | Nube | URLs de CDN, cacheables, cabeceras y purga | implementada-tanda-08 | tanda-08 | 478 |
| 487 | `almacenamiento-nube` | `cloud-storage` | Nube | Bytes, tamaños legibles y costo mensual | implementada-tanda-08 | tanda-08 | 479 |
| 488 | `archivos-nube` | `cloud-files` | Nube | Extensiones, categorías y nombres seguros | implementada-tanda-08 | tanda-08 | 480 |
| 489 | `imagenes-nube` | `cloud-images` | Nube | Redimensionar, relación de aspecto y miniaturas | implementada-tanda-08 | tanda-08 | 481 |
| 490 | `correos-nube` | `cloud-email` | Nube | Plantillas, asuntos, validación y dominio de correo | implementada-tanda-08 | tanda-08 | 482 |
| 491 | `facturacion-nube` | `cloud-billing` | Nube | Totales, impuesto, prorrateo y vencimientos | implementada-tanda-08 | tanda-08 | 483 |
| 492 | `notificaciones-nube` | `cloud-notifications` | Nube | Crear notificaciones, canales, resumen y prioridad | implementada-tanda-08 | tanda-08 | 484 |
| 493 | `trabajos-fondo` | `background-jobs` | Nube | Trabajos en segundo plano, reintentos y orden | implementada-tanda-08 | tanda-08 | 485 |
| 494 | `cron-util` | `cron-tools` | Nube | Validar, describir y leer expresiones cron | implementada-tanda-08 | tanda-08 | 486 |
| 495 | `programacion-tareas` | `task-scheduling` | Nube | Programar repeticiones, choques y próxima corrida | implementada-tanda-08 | tanda-08 | 487 |
| 496 | `alertas-nube` | `cloud-alerts` | Nube | Nivel, decisión y mensaje de alertas | implementada-tanda-08 | tanda-08 | 488 |
| 497 | `metricas` | `metrics` | Nube | Promedio, percentiles, extremos y tasas | implementada-tanda-08 | tanda-08 | 489 |
| 498 | `trazas` | `traces` | Nube | Trazas con duración, tramo más lento y total | implementada-tanda-08 | tanda-08 | 490 |
| 499 | `errores-nube` | `cloud-errors` | Nube | Clasificar errores HTTP, reintentos y mensajes | implementada-tanda-08 | tanda-08 | 491 |
| 500 | `costos-nube` | `cloud-costs` | Nube | Estimados mensuales, anuales y por petición | implementada-tanda-08 | tanda-08 | 492 |
| 501 | `presupuestos-nube` | `cloud-budgets` | Nube | Restante, uso, estado y proyección de presupuesto | implementada-tanda-08 | tanda-08 | 493 |
| 502 | `regiones` | `regions` | Nube | Regiones disponibles y la más cercana | implementada-tanda-08 | tanda-08 | 494 |
| 503 | `latencias` | `latency-tools` | Nube | Promedio, p95 y clasificación de latencia | implementada-tanda-08 | tanda-08 | 495 |
| 504 | `disponibilidad` | `availability` | Nube | Porcentaje activo, minutos de caída y SLA | implementada-tanda-08 | tanda-08 | 496 |
| 505 | `seguridad-nube` | `cloud-security` | Nube | Puntaje de seguridad, cabeceras y riesgo | implementada-tanda-08 | tanda-08 | 497 |
| 506 | `cortafuegos-util` | `firewall-tools` | Nube | Reglas de cortafuegos, puertos y resumen | implementada-tanda-08 | tanda-08 | 498 |
| 507 | `cuotas` | `quotas` | Nube | Restante, uso, exceso y renovación de cuotas | implementada-tanda-08 | tanda-08 | 499 |
| 508 | `variables-entorno` | `environment-variables` | Nube | Parsear y escribir variables de entorno | implementada-tanda-08 | tanda-08 | 500 |
| 509 | `compatibilidad-total` | `total-compatibility` | Web y apps | Domina Go, Python, HTML, CSS y JavaScript en un solo lenguaje matemático. | implementada-tanda-08 | tanda-08 | 501 |
| 510 | `componentes` | `components` | Web y apps | Componentes, tarjetas, formularios y tablas creados por fórmulas. | implementada-tanda-08 | tanda-08 | 502 |
| 511 | `concurrencia` | `concurrency` | Núcleo | Canales, mutex, contexto y errores como valores, estilo Go. | implementada-tanda-08 | tanda-08 | 503 |
| 512 | `estilo-matematico` | `math-style` | Web y apps | Paleta áurea, escala φ, utilidades, animación y responsive por matemáticas. | implementada-tanda-08 | tanda-08 | 504 |
| 513 | `interop` | `interop` | Nube | Interoperabilidad: Brakvo habla con los lenguajes viejos y los reemplaza pieza a pieza. | implementada-tanda-08 | tanda-08 | 505 |
| 514 | `correos` | `emails` | Web y apps | Crear, estructurar y modificar correos: plantillas, tono formal/pana, botón, firma, exportar .eml/HTML/texto. | implementada-tanda-08 | tanda-08 | 506 |
| 515 | `documentos-word` | `word-documents` | Negocios | Documentos Word .docx reales por recetas: títulos, listas y tablas; importar .docx a estructura editable. | implementada-tanda-08 | tanda-08 | 507 |
| 516 | `hojas-excel` | `excel-sheets` | Datos | Excel .xlsx con fórmulas y estilos por recetas; CSV ida y vuelta; importar .xlsx. | implementada-tanda-08 | tanda-08 | 508 |
| 517 | `presentaciones` | `presentations` | Negocios | PowerPoint .pptx por recetas: portada, puntos y pie Brakvo; importar .pptx a estructura. | implementada-tanda-08 | tanda-08 | 509 |
| 518 | `pdf` | `pdf-files` | Negocios | PDF multipágina por recetas desde la estructura Brakvo; leer texto de PDF. | implementada-tanda-08 | tanda-08 | 510 |
| 519 | `convertir-documentos` | `convert-documents` | Datos | Una estructura, todos los formatos: importar docx/xlsx/pptx/pdf/eml/csv/texto y exportar a cualquiera. | implementada-tanda-08 | tanda-08 | 511 |
| 520 | `secuencia-fibonacci` | `fibonacci-sequence` | Núcleo | Secuencia de números Fibonacci: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 512 |
| 521 | `secuencia-lucas` | `lucas-sequence` | Núcleo | Secuencia de números Lucas: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 513 |
| 522 | `secuencia-tribonacci` | `tribonacci-sequence` | Núcleo | Secuencia de números Tribonacci: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 514 |
| 523 | `secuencia-padovan` | `padovan-sequence` | Núcleo | Secuencia de números Padovan: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 515 |
| 524 | `secuencia-pell` | `pell-sequence` | Núcleo | Secuencia de números Pell: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 516 |
| 525 | `secuencia-jacobsthal` | `jacobsthal-sequence` | Núcleo | Secuencia de números Jacobsthal: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 517 |
| 526 | `secuencia-catalan` | `catalan-sequence` | Núcleo | Secuencia de números Catalán: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 518 |
| 527 | `numeros-triangulares` | `triangular-numbers` | Núcleo | Secuencia de números triangulares: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 519 |
| 528 | `numeros-cuadrados` | `square-numbers` | Núcleo | Secuencia de números cuadrados: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 520 |
| 529 | `numeros-cubicos` | `cube-numbers` | Núcleo | Secuencia de números cúbicos: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 521 |
| 530 | `numeros-pentagonales` | `pentagonal-numbers` | Núcleo | Secuencia de números pentagonales: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 522 |
| 531 | `numeros-hexagonales` | `hexagonal-numbers` | Núcleo | Secuencia de números hexagonales: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 523 |
| 532 | `numeros-tetraedricos` | `tetrahedral-numbers` | Núcleo | Secuencia de números tetraédricos: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 524 |
| 533 | `potencias-de-dos` | `powers-of-two` | Núcleo | Secuencia de números potencias de dos: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 525 |
| 534 | `potencias-de-tres` | `powers-of-three` | Núcleo | Secuencia de números potencias de tres: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 526 |
| 535 | `secuencia-factorial` | `factorial-sequence` | Núcleo | Secuencia de números factoriales: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 527 |
| 536 | `secuencia-primorial` | `primorial-sequence` | Núcleo | Secuencia de números primoriales: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 528 |
| 537 | `numeros-de-mersenne` | `mersenne-numbers` | Núcleo | Secuencia de números de Mersenne: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 529 |
| 538 | `numeros-de-fermat` | `fermat-numbers` | Núcleo | Secuencia de números de Fermat: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 530 |
| 539 | `secuencia-recaman` | `recaman-sequence` | Núcleo | Secuencia de números Recamán: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 531 |
| 540 | `secuencia-stern` | `stern-sequence` | Núcleo | Secuencia de números Stern: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 532 |
| 541 | `secuencia-particiones` | `partition-sequence` | Núcleo | Secuencia de números particiones de enteros: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 533 |
| 542 | `numeros-de-bell` | `bell-numbers` | Núcleo | Secuencia de números de Bell: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 534 |
| 543 | `secuencia-motzkin` | `motzkin-sequence` | Núcleo | Secuencia de números Motzkin: término n-ésimo (desde 0), lista, suma y promedio. | implementada-tanda-08 | tanda-08 | 535 |
| 544 | `constante-pi` | `pi-constant` | Núcleo | Constante matemática pi (π): valor, múltiplos, fracciones y potencias. | implementada-tanda-08 | tanda-08 | 536 |
| 545 | `constante-e` | `e-constant` | Núcleo | Constante matemática e (Euler): valor, múltiplos, fracciones y potencias. | implementada-tanda-08 | tanda-08 | 537 |
| 546 | `constante-tau` | `tau-constant` | Núcleo | Constante matemática tau (τ = 2π): valor, múltiplos, fracciones y potencias. | implementada-tanda-08 | tanda-08 | 538 |
| 547 | `numero-aureo` | `golden-ratio` | Núcleo | Constante matemática áureo (φ): valor, múltiplos, fracciones y potencias. | implementada-tanda-08 | tanda-08 | 539 |
| 548 | `raiz-de-dos` | `square-root-of-two` | Núcleo | Constante matemática raíz cuadrada de dos: valor, múltiplos, fracciones y potencias. | implementada-tanda-08 | tanda-08 | 540 |
| 549 | `raiz-de-tres` | `square-root-of-three` | Núcleo | Constante matemática raíz cuadrada de tres: valor, múltiplos, fracciones y potencias. | implementada-tanda-08 | tanda-08 | 541 |
| 550 | `constante-de-euler-mascheroni` | `euler-mascheroni-constant` | Núcleo | Constante matemática de Euler-Mascheroni (γ): valor, múltiplos, fracciones y potencias. | implementada-tanda-08 | tanda-08 | 542 |
| 551 | `constante-de-catalan` | `catalan-constant` | Núcleo | Constante matemática de Catalan (G): valor, múltiplos, fracciones y potencias. | implementada-tanda-08 | tanda-08 | 543 |
| 552 | `constante-de-apery` | `apery-constant` | Núcleo | Constante matemática de Apéry (ζ(3)): valor, múltiplos, fracciones y potencias. | implementada-tanda-08 | tanda-08 | 544 |
| 553 | `constante-de-khinchin` | `khinchin-constant` | Núcleo | Constante matemática de Khinchin: valor, múltiplos, fracciones y potencias. | implementada-tanda-08 | tanda-08 | 545 |
| 554 | `numero-plastico` | `plastic-number` | Núcleo | Constante matemática plástico: valor, múltiplos, fracciones y potencias. | implementada-tanda-08 | tanda-08 | 546 |
| 555 | `constante-de-feigenbaum` | `feigenbaum-constant` | Núcleo | Constante matemática de Feigenbaum (δ): valor, múltiplos, fracciones y potencias. | implementada-tanda-08 | tanda-08 | 547 |
| 556 | `constante-de-champernowne` | `champernowne-constant` | Núcleo | Constante matemática de Champernowne: valor, múltiplos, fracciones y potencias. | implementada-tanda-08 | tanda-08 | 548 |
| 557 | `constante-de-mills` | `mills-constant` | Núcleo | Constante matemática de Mills: valor, múltiplos, fracciones y potencias. | implementada-tanda-08 | tanda-08 | 549 |
| 558 | `base-dos` | `base-two` | Núcleo | Números en base 2: convertir desde y hacia decimal, sumar y validar dígitos. | implementada-tanda-08 | tanda-08 | 550 |
| 559 | `base-tres` | `base-three` | Núcleo | Números en base 3: convertir desde y hacia decimal, sumar y validar dígitos. | implementada-tanda-08 | tanda-08 | 551 |
| 560 | `base-cuatro` | `base-four` | Núcleo | Números en base 4: convertir desde y hacia decimal, sumar y validar dígitos. | implementada-tanda-08 | tanda-08 | 552 |
| 561 | `base-cinco` | `base-five` | Núcleo | Números en base 5: convertir desde y hacia decimal, sumar y validar dígitos. | implementada-tanda-08 | tanda-08 | 553 |
| 562 | `base-seis` | `base-six` | Núcleo | Números en base 6: convertir desde y hacia decimal, sumar y validar dígitos. | implementada-tanda-08 | tanda-08 | 554 |
| 563 | `base-siete` | `base-seven` | Núcleo | Números en base 7: convertir desde y hacia decimal, sumar y validar dígitos. | implementada-tanda-08 | tanda-08 | 555 |
| 564 | `base-ocho` | `base-eight` | Núcleo | Números en base 8: convertir desde y hacia decimal, sumar y validar dígitos. | implementada-tanda-08 | tanda-08 | 556 |
| 565 | `base-nueve` | `base-nine` | Núcleo | Números en base 9: convertir desde y hacia decimal, sumar y validar dígitos. | implementada-tanda-08 | tanda-08 | 557 |
| 566 | `base-once` | `base-eleven` | Núcleo | Números en base 11: convertir desde y hacia decimal, sumar y validar dígitos. | implementada-tanda-08 | tanda-08 | 558 |
| 567 | `base-doce` | `base-twelve` | Núcleo | Números en base 12: convertir desde y hacia decimal, sumar y validar dígitos. | implementada-tanda-08 | tanda-08 | 559 |
| 568 | `base-dieciseis` | `base-sixteen` | Núcleo | Números en base 16: convertir desde y hacia decimal, sumar y validar dígitos. | implementada-tanda-08 | tanda-08 | 560 |
| 569 | `base-veinte` | `base-twenty` | Núcleo | Números en base 20: convertir desde y hacia decimal, sumar y validar dígitos. | implementada-tanda-08 | tanda-08 | 561 |
| 570 | `base-treinta-y-dos` | `base-thirty-two` | Núcleo | Números en base 32: convertir desde y hacia decimal, sumar y validar dígitos. | implementada-tanda-08 | tanda-08 | 562 |
| 571 | `base-treinta-y-seis` | `base-thirty-six` | Núcleo | Números en base 36: convertir desde y hacia decimal, sumar y validar dígitos. | implementada-tanda-08 | tanda-08 | 563 |
| 572 | `suavizado-cuadratico-entrada` | `ease-in-quad` | Núcleo | Suavizado cuadrático de entrada: aplicar en [0,1], inversa, derivada y muestreo. | implementada-tanda-08 | tanda-08 | 564 |
| 573 | `suavizado-cuadratico-salida` | `ease-out-quad` | Núcleo | Suavizado cuadrático de salida: aplicar en [0,1], inversa, derivada y muestreo. | implementada-tanda-08 | tanda-08 | 565 |
| 574 | `suavizado-cuadratico-ambos` | `ease-in-out-quad` | Núcleo | Suavizado cuadrático de entrada y salida: aplicar en [0,1], inversa, derivada y muestreo. | implementada-tanda-08 | tanda-08 | 566 |
| 575 | `suavizado-cubico-entrada` | `ease-in-cubic` | Núcleo | Suavizado cúbico de entrada: aplicar en [0,1], inversa, derivada y muestreo. | implementada-tanda-08 | tanda-08 | 567 |
| 576 | `suavizado-cubico-salida` | `ease-out-cubic` | Núcleo | Suavizado cúbico de salida: aplicar en [0,1], inversa, derivada y muestreo. | implementada-tanda-09 | tanda-09 | 568 |
| 577 | `suavizado-cubico-ambos` | `ease-in-out-cubic` | Núcleo | Suavizado cúbico de entrada y salida: aplicar en [0,1], inversa, derivada y muestreo. | implementada-tanda-09 | tanda-09 | 569 |
| 578 | `suavizado-seno-entrada` | `ease-in-sine` | Núcleo | Suavizado seno de entrada: aplicar en [0,1], inversa, derivada y muestreo. | implementada-tanda-09 | tanda-09 | 570 |
| 579 | `suavizado-seno-salida` | `ease-out-sine` | Núcleo | Suavizado seno de salida: aplicar en [0,1], inversa, derivada y muestreo. | implementada-tanda-09 | tanda-09 | 571 |
| 580 | `suavizado-seno-ambos` | `ease-in-out-sine` | Núcleo | Suavizado seno de entrada y salida: aplicar en [0,1], inversa, derivada y muestreo. | implementada-tanda-09 | tanda-09 | 572 |
| 581 | `suavizado-exponencial-salida` | `ease-out-expo` | Núcleo | Suavizado exponencial de salida: aplicar en [0,1], inversa, derivada y muestreo. | implementada-tanda-09 | tanda-09 | 573 |
| 582 | `suavizado-circular-salida` | `ease-out-circ` | Núcleo | Suavizado circular de salida: aplicar en [0,1], inversa, derivada y muestreo. | implementada-tanda-09 | tanda-09 | 574 |
| 583 | `suavizado-rebote-salida` | `ease-out-bounce` | Núcleo | Suavizado rebote de salida: aplicar en [0,1], inversa, derivada y muestreo. | implementada-tanda-09 | tanda-09 | 575 |
| 584 | `suavizado-elastico-salida` | `ease-out-elastic` | Núcleo | Suavizado elástico de salida: aplicar en [0,1], inversa, derivada y muestreo. | implementada-tanda-09 | tanda-09 | 576 |
| 585 | `suavizado-retroceso-salida` | `ease-out-back` | Núcleo | Suavizado retroceso de salida: aplicar en [0,1], inversa, derivada y muestreo. | implementada-tanda-09 | tanda-09 | 577 |
| 586 | `figura-circulo` | `circle-figure` | Núcleo | Geometría de círculo (radio): área, perímetro y medida extra. | implementada-tanda-09 | tanda-09 | 578 |
| 587 | `figura-elipse` | `ellipse-figure` | Núcleo | Geometría de elipse (semiejes a, b): área, perímetro y medida extra. | implementada-tanda-09 | tanda-09 | 579 |
| 588 | `figura-triangulo-equilatero` | `equilateral-triangle-figure` | Núcleo | Geometría de triángulo equilátero (lado): área, perímetro y medida extra. | implementada-tanda-09 | tanda-09 | 580 |
| 589 | `figura-rectangulo` | `rectangle-figure` | Núcleo | Geometría de rectángulo (ancho, alto): área, perímetro y medida extra. | implementada-tanda-09 | tanda-09 | 581 |
| 590 | `figura-rombo` | `rhombus-figure` | Núcleo | Geometría de rombo (diagonales): área, perímetro y medida extra. | implementada-tanda-09 | tanda-09 | 582 |
| 591 | `figura-trapecio` | `trapezoid-figure` | Núcleo | Geometría de trapecio isósceles (bases y altura): área, perímetro y medida extra. | implementada-tanda-09 | tanda-09 | 583 |
| 592 | `figura-pentagono-regular` | `regular-pentagon-figure` | Núcleo | Geometría de pentágono regular (lado): área, perímetro y medida extra. | implementada-tanda-09 | tanda-09 | 584 |
| 593 | `figura-hexagono-regular` | `regular-hexagon-figure` | Núcleo | Geometría de hexágono regular (lado): área, perímetro y medida extra. | implementada-tanda-09 | tanda-09 | 585 |
| 594 | `figura-octagono-regular` | `regular-octagon-figure` | Núcleo | Geometría de octágono regular (lado): área, perímetro y medida extra. | implementada-tanda-09 | tanda-09 | 586 |
| 595 | `figura-sector-circular` | `circular-sector-figure` | Núcleo | Geometría de sector circular (radio, grados): área, perímetro y medida extra. | implementada-tanda-09 | tanda-09 | 587 |
| 596 | `solido-esfera` | `sphere-solid` | Núcleo | Geometría de esfera (radio): volumen, superficie y medida extra. | implementada-tanda-09 | tanda-09 | 588 |
| 597 | `solido-cilindro` | `cylinder-solid` | Núcleo | Geometría de cilindro (radio, altura): volumen, superficie y medida extra. | implementada-tanda-09 | tanda-09 | 589 |
| 598 | `solido-cono` | `cone-solid` | Núcleo | Geometría de cono (radio, altura): volumen, superficie y medida extra. | implementada-tanda-09 | tanda-09 | 590 |
| 599 | `solido-cubo` | `cube-solid` | Núcleo | Geometría de cubo (lado): volumen, superficie y medida extra. | implementada-tanda-09 | tanda-09 | 591 |
| 600 | `solido-piramide-cuadrada` | `square-pyramid-solid` | Núcleo | Geometría de pirámide cuadrada (lado, altura): volumen, superficie y medida extra. | implementada-tanda-09 | tanda-09 | 592 |
| 601 | `solido-toro` | `torus-solid` | Núcleo | Geometría de toro (radio mayor, radio menor): volumen, superficie y medida extra. | implementada-tanda-09 | tanda-09 | 593 |
| 602 | `conversion-millas-kilometros` | `miles-to-kilometers` | Núcleo | Conversión de millas a kilómetros: convertir, inverso y tabla de valores. | implementada-tanda-09 | tanda-09 | 594 |
| 603 | `conversion-pies-metros` | `feet-to-meters` | Núcleo | Conversión de pies a metros: convertir, inverso y tabla de valores. | implementada-tanda-09 | tanda-09 | 595 |
| 604 | `conversion-pulgadas-centimetros` | `inches-to-centimeters` | Núcleo | Conversión de pulgadas a centímetros: convertir, inverso y tabla de valores. | implementada-tanda-09 | tanda-09 | 596 |
| 605 | `conversion-libras-kilogramos` | `pounds-to-kilograms` | Núcleo | Conversión de libras a kilogramos: convertir, inverso y tabla de valores. | implementada-tanda-09 | tanda-09 | 597 |
| 606 | `conversion-galones-litros` | `gallons-to-liters` | Núcleo | Conversión de galones a litros: convertir, inverso y tabla de valores. | implementada-tanda-09 | tanda-09 | 598 |
| 607 | `conversion-fahrenheit-celsius` | `fahrenheit-to-celsius` | Núcleo | Conversión de grados Fahrenheit a Celsius: convertir, inverso y tabla de valores. | implementada-tanda-09 | tanda-09 | 599 |
| 608 | `distribucion-normal` | `normal-distribution` | Núcleo | Distribución normal (media, desviación): densidad, acumulada, media y varianza. | implementada-tanda-09 | tanda-09 | 600 |
| 609 | `distribucion-exponencial` | `exponential-distribution` | Núcleo | Distribución exponencial (tasa λ): densidad, acumulada, media y varianza. | implementada-tanda-09 | tanda-09 | 601 |
| 610 | `distribucion-poisson` | `poisson-distribution` | Núcleo | Distribución Poisson (λ): densidad, acumulada, media y varianza. | implementada-tanda-09 | tanda-09 | 602 |
| 611 | `distribucion-uniforme` | `uniform-distribution` | Núcleo | Distribución uniforme continua (a, b): densidad, acumulada, media y varianza. | implementada-tanda-09 | tanda-09 | 603 |
| 612 | `distribucion-laplace` | `laplace-distribution` | Núcleo | Distribución Laplace (posición, escala): densidad, acumulada, media y varianza. | implementada-tanda-09 | tanda-09 | 604 |
| 613 | `distribucion-logistica` | `logistic-distribution` | Núcleo | Distribución logística (posición, escala): densidad, acumulada, media y varianza. | implementada-tanda-09 | tanda-09 | 605 |
| 614 | `distribucion-cauchy` | `cauchy-distribution` | Núcleo | Distribución Cauchy (posición, escala; media y varianza no definidas: null): densidad, acumulada, media y varianza. | implementada-tanda-09 | tanda-09 | 606 |
| 615 | `distribucion-weibull` | `weibull-distribution` | Núcleo | Distribución Weibull (forma k, escala λ): densidad, acumulada, media y varianza. | implementada-tanda-09 | tanda-09 | 607 |
| 616 | `distribucion-gamma` | `gamma-distribution` | Núcleo | Distribución gamma (forma k, escala θ): densidad, acumulada, media y varianza. | implementada-tanda-09 | tanda-09 | 608 |
| 617 | `distribucion-beta` | `beta-distribution` | Núcleo | Distribución beta (α, β) en [0,1]: densidad, acumulada, media y varianza. | implementada-tanda-09 | tanda-09 | 609 |
| 618 | `distribucion-geometrica` | `geometric-distribution` | Núcleo | Distribución geométrica (p; intentos hasta el primer éxito): densidad, acumulada, media y varianza. | implementada-tanda-09 | tanda-09 | 610 |
| 619 | `distribucion-pareto` | `pareto-distribution` | Núcleo | Distribución Pareto (mínimo xm, forma α): densidad, acumulada, media y varianza. | implementada-tanda-09 | tanda-09 | 611 |
| 620 | `cifrado-cesar-1` | `caesar-cipher-1` | Datos | Cifrado César con desplazamiento fijo de 1: cifrar, descifrar y aplicar varias veces. | implementada-tanda-09 | tanda-09 | 612 |
| 621 | `cifrado-cesar-2` | `caesar-cipher-2` | Datos | Cifrado César con desplazamiento fijo de 2: cifrar, descifrar y aplicar varias veces. | implementada-tanda-09 | tanda-09 | 613 |
| 622 | `cifrado-cesar-3` | `caesar-cipher-3` | Datos | Cifrado César con desplazamiento fijo de 3: cifrar, descifrar y aplicar varias veces. | implementada-tanda-09 | tanda-09 | 614 |
| 623 | `cifrado-cesar-4` | `caesar-cipher-4` | Datos | Cifrado César con desplazamiento fijo de 4: cifrar, descifrar y aplicar varias veces. | implementada-tanda-09 | tanda-09 | 615 |
| 624 | `cifrado-cesar-5` | `caesar-cipher-5` | Datos | Cifrado César con desplazamiento fijo de 5: cifrar, descifrar y aplicar varias veces. | implementada-tanda-09 | tanda-09 | 616 |
| 625 | `cifrado-cesar-6` | `caesar-cipher-6` | Datos | Cifrado César con desplazamiento fijo de 6: cifrar, descifrar y aplicar varias veces. | implementada-tanda-09 | tanda-09 | 617 |
| 626 | `cifrado-cesar-7` | `caesar-cipher-7` | Datos | Cifrado César con desplazamiento fijo de 7: cifrar, descifrar y aplicar varias veces. | implementada-tanda-09 | tanda-09 | 618 |
| 627 | `cifrado-cesar-8` | `caesar-cipher-8` | Datos | Cifrado César con desplazamiento fijo de 8: cifrar, descifrar y aplicar varias veces. | implementada-tanda-09 | tanda-09 | 619 |
| 628 | `cifrado-cesar-9` | `caesar-cipher-9` | Datos | Cifrado César con desplazamiento fijo de 9: cifrar, descifrar y aplicar varias veces. | implementada-tanda-09 | tanda-09 | 620 |
| 629 | `cifrado-cesar-10` | `caesar-cipher-10` | Datos | Cifrado César con desplazamiento fijo de 10: cifrar, descifrar y aplicar varias veces. | implementada-tanda-09 | tanda-09 | 621 |
| 630 | `cifrado-cesar-11` | `caesar-cipher-11` | Datos | Cifrado César con desplazamiento fijo de 11: cifrar, descifrar y aplicar varias veces. | implementada-tanda-09 | tanda-09 | 622 |
| 631 | `cifrado-cesar-12` | `caesar-cipher-12` | Datos | Cifrado César con desplazamiento fijo de 12: cifrar, descifrar y aplicar varias veces. | implementada-tanda-09 | tanda-09 | 623 |
| 632 | `cifrado-cesar-13` | `caesar-cipher-13` | Datos | Cifrado César con desplazamiento fijo de 13: cifrar, descifrar y aplicar varias veces. | implementada-tanda-09 | tanda-09 | 624 |
| 633 | `codificacion-base32` | `base32-encoding` | Datos | Codificación Base32 (RFC 4648): codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 625 |
| 634 | `codificacion-base58` | `base58-encoding` | Datos | Codificación Base58 (alfabeto Bitcoin): codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 626 |
| 635 | `codificacion-base62` | `base62-encoding` | Datos | Codificación Base62: codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 627 |
| 636 | `codificacion-base64` | `base64-encoding` | Datos | Codificación Base64 (RFC 4648): codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 628 |
| 637 | `codificacion-base85` | `base85-encoding` | Datos | Codificación Base85 (Ascii85): codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 629 |
| 638 | `codificacion-base45` | `base45-encoding` | Datos | Codificación Base45 (RFC 9285): codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 630 |
| 639 | `codigo-morse` | `morse-code` | Datos | Codificación código Morse internacional: codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 631 |
| 640 | `texto-binario` | `binary-text` | Datos | Codificación texto en binario (bytes de 8 bits): codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 632 |
| 641 | `texto-hexadecimal` | `hex-text` | Datos | Codificación texto en hexadecimal: codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 633 |
| 642 | `texto-octal` | `octal-text` | Datos | Codificación texto en octal (bytes de 3 dígitos): codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 634 |
| 643 | `codificacion-url` | `url-encoding` | Datos | Codificación codificación porcentual de URL: codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 635 |
| 644 | `entidades-html` | `html-entities` | Datos | Codificación entidades HTML: codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 636 |
| 645 | `cifrado-rot47` | `rot47-cipher` | Datos | Codificación ROT47 (imprimibles ASCII): codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 637 |
| 646 | `cifrado-atbash` | `atbash-cipher` | Datos | Codificación Atbash (alfabeto invertido): codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 638 |
| 647 | `texto-braille` | `braille-text` | Datos | Codificación texto en braille Unicode (letras y puntuación básica): codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 639 |
| 648 | `texto-leet` | `leet-text` | Datos | Codificación texto leet (1337): codificar, decodificar y validar. | implementada-tanda-09 | tanda-09 | 640 |
| 649 | `cifrado-vigenere` | `vigenere-cipher` | Datos | Cifrado Vigenère con clave de texto: codificar, decodificar y validar la clave. | implementada-tanda-09 | tanda-09 | 641 |
| 650 | `cifrado-afin` | `affine-cipher` | Datos | Cifrado afín E(x)=(a·x+b) mod 26 con a coprimo con 26: codificar, decodificar y validar parámetros. | implementada-tanda-09 | tanda-09 | 642 |
| 651 | `caso-camel` | `camel-case` | Datos | Caso de texto camelCase: convertir, detectar y separar palabras. | implementada-tanda-09 | tanda-09 | 643 |
| 652 | `caso-pascal` | `pascal-case` | Datos | Caso de texto PascalCase: convertir, detectar y separar palabras. | implementada-tanda-09 | tanda-09 | 644 |
| 653 | `caso-kebab` | `kebab-case` | Datos | Caso de texto kebab-case: convertir, detectar y separar palabras. | implementada-tanda-09 | tanda-09 | 645 |
| 654 | `caso-serpiente` | `snake-case` | Datos | Caso de texto snake_case: convertir, detectar y separar palabras. | implementada-tanda-09 | tanda-09 | 646 |
| 655 | `caso-constante` | `constant-case` | Datos | Caso de texto CONSTANT_CASE: convertir, detectar y separar palabras. | implementada-tanda-09 | tanda-09 | 647 |
| 656 | `caso-titulo` | `title-case` | Datos | Caso de texto Title Case: convertir, detectar y separar palabras. | implementada-tanda-09 | tanda-09 | 648 |
| 657 | `caso-oracion` | `sentence-case` | Datos | Caso de texto Sentence case: convertir, detectar y separar palabras. | implementada-tanda-09 | tanda-09 | 649 |
| 658 | `caso-alternado` | `alternating-case` | Datos | Caso de texto aLtErNaDo: convertir, detectar y separar palabras. | implementada-tanda-09 | tanda-09 | 650 |
| 659 | `caso-invertido` | `swap-case` | Datos | Caso de texto iNVERTIDO (mayúsculas/minúsculas): convertir, detectar y separar palabras. | implementada-tanda-09 | tanda-09 | 651 |
| 660 | `caso-tren` | `train-case` | Datos | Caso de texto Train-Case: convertir, detectar y separar palabras. | implementada-tanda-09 | tanda-09 | 652 |
| 661 | `caso-punto` | `dot-case` | Datos | Caso de texto dot.case: convertir, detectar y separar palabras. | implementada-tanda-09 | tanda-09 | 653 |
| 662 | `caso-ruta` | `path-case` | Datos | Caso de texto path/case: convertir, detectar y separar palabras. | implementada-tanda-09 | tanda-09 | 654 |
| 663 | `validador-isbn-10` | `isbn-10-validator` | Datos | Validador de ISBN-10: comprobar dígito/formato, limpiar y formatear. | implementada-tanda-09 | tanda-09 | 655 |
| 664 | `validador-isbn-13` | `isbn-13-validator` | Datos | Validador de ISBN-13: comprobar dígito/formato, limpiar y formatear. | implementada-tanda-09 | tanda-09 | 656 |
| 665 | `validador-issn` | `issn-validator` | Datos | Validador de ISSN: comprobar dígito/formato, limpiar y formatear. | implementada-tanda-09 | tanda-09 | 657 |
| 666 | `validador-imei` | `imei-validator` | Datos | Validador de IMEI: comprobar dígito/formato, limpiar y formatear. | implementada-tanda-09 | tanda-09 | 658 |
| 667 | `validador-mac` | `mac-address-validator` | Datos | Validador de dirección MAC: comprobar dígito/formato, limpiar y formatear. | implementada-tanda-09 | tanda-09 | 659 |
| 668 | `validador-uuid` | `uuid-validator` | Datos | Validador de UUID: comprobar dígito/formato, limpiar y formatear. | implementada-tanda-09 | tanda-09 | 660 |
| 669 | `validador-ipv4` | `ipv4-validator` | Datos | Validador de dirección IPv4: comprobar dígito/formato, limpiar y formatear. | implementada-tanda-09 | tanda-09 | 661 |
| 670 | `validador-ipv6` | `ipv6-validator` | Datos | Validador de dirección IPv6: comprobar dígito/formato, limpiar y formatear. | implementada-tanda-09 | tanda-09 | 662 |
| 671 | `validador-iban` | `iban-validator` | Datos | Validador de IBAN: comprobar dígito/formato, limpiar y formatear. | implementada-tanda-09 | tanda-09 | 663 |
| 672 | `validador-vin` | `vin-validator` | Datos | Validador de VIN (número de serie vehicular): comprobar dígito/formato, limpiar y formatear. | implementada-tanda-09 | tanda-09 | 664 |
| 673 | `validador-isin` | `isin-validator` | Datos | Validador de ISIN: comprobar dígito/formato, limpiar y formatear. | implementada-tanda-09 | tanda-09 | 665 |
| 674 | `validador-ean-8` | `ean-8-validator` | Datos | Validador de EAN-8: comprobar dígito/formato, limpiar y formatear. | implementada-tanda-09 | tanda-09 | 666 |
| 675 | `validador-doi` | `doi-validator` | Datos | Validador de DOI: comprobar dígito/formato, limpiar y formatear. | implementada-tanda-09 | tanda-09 | 667 |
| 676 | `validador-orcid` | `orcid-validator` | Datos | Validador de ORCID: comprobar dígito/formato, limpiar y formatear. | implementada-tanda-10 | tanda-10 | 668 |
| 677 | `ordenamiento-burbuja` | `bubble-sort` | Datos | Ordenamiento por burbuja: ordenar ascendente, descendente y comprobar si ya está ordenado. | implementada-tanda-10 | tanda-10 | 669 |
| 678 | `ordenamiento-insercion` | `insertion-sort` | Datos | Ordenamiento por inserción: ordenar ascendente, descendente y comprobar si ya está ordenado. | implementada-tanda-10 | tanda-10 | 670 |
| 679 | `ordenamiento-seleccion` | `selection-sort` | Datos | Ordenamiento por selección: ordenar ascendente, descendente y comprobar si ya está ordenado. | implementada-tanda-10 | tanda-10 | 671 |
| 680 | `ordenamiento-mezcla` | `merge-sort` | Datos | Ordenamiento por mezcla (merge): ordenar ascendente, descendente y comprobar si ya está ordenado. | implementada-tanda-10 | tanda-10 | 672 |
| 681 | `ordenamiento-rapido` | `quick-sort` | Datos | Ordenamiento por rápido (quick): ordenar ascendente, descendente y comprobar si ya está ordenado. | implementada-tanda-10 | tanda-10 | 673 |
| 682 | `ordenamiento-monticulo` | `heap-sort` | Datos | Ordenamiento por montículo (heap): ordenar ascendente, descendente y comprobar si ya está ordenado. | implementada-tanda-10 | tanda-10 | 674 |
| 683 | `ordenamiento-concha` | `shell-sort` | Datos | Ordenamiento por concha (Shell): ordenar ascendente, descendente y comprobar si ya está ordenado. | implementada-tanda-10 | tanda-10 | 675 |
| 684 | `ordenamiento-conteo` | `counting-sort` | Datos | Ordenamiento por conteo (enteros no negativos): ordenar ascendente, descendente y comprobar si ya está ordenado. | implementada-tanda-10 | tanda-10 | 676 |
| 685 | `ordenamiento-radix` | `radix-sort` | Datos | Ordenamiento por radix (enteros no negativos): ordenar ascendente, descendente y comprobar si ya está ordenado. | implementada-tanda-10 | tanda-10 | 677 |
| 686 | `ordenamiento-cubetas` | `bucket-sort` | Datos | Ordenamiento por cubetas: ordenar ascendente, descendente y comprobar si ya está ordenado. | implementada-tanda-10 | tanda-10 | 678 |
| 687 | `ordenamiento-gnomo` | `gnome-sort` | Datos | Ordenamiento por gnomo: ordenar ascendente, descendente y comprobar si ya está ordenado. | implementada-tanda-10 | tanda-10 | 679 |
| 688 | `ordenamiento-coctel` | `cocktail-sort` | Datos | Ordenamiento por cóctel (burbuja bidireccional): ordenar ascendente, descendente y comprobar si ya está ordenado. | implementada-tanda-10 | tanda-10 | 680 |
| 689 | `ordenamiento-peine` | `comb-sort` | Datos | Ordenamiento por peine (comb): ordenar ascendente, descendente y comprobar si ya está ordenado. | implementada-tanda-10 | tanda-10 | 681 |
| 690 | `ordenamiento-panqueque` | `pancake-sort` | Datos | Ordenamiento por panqueque (volteos de prefijo): ordenar ascendente, descendente y comprobar si ya está ordenado. | implementada-tanda-10 | tanda-10 | 682 |
| 691 | `busqueda-lineal` | `linear-search` | Datos | Búsqueda lineal (cualquier lista): buscar índice, comprobar si contiene y contar apariciones. | implementada-tanda-10 | tanda-10 | 683 |
| 692 | `busqueda-binaria` | `binary-search` | Datos | Búsqueda binaria (lista ordenada): buscar índice, comprobar si contiene y contar apariciones. | implementada-tanda-10 | tanda-10 | 684 |
| 693 | `busqueda-salto` | `jump-search` | Datos | Búsqueda por salto (lista ordenada): buscar índice, comprobar si contiene y contar apariciones. | implementada-tanda-10 | tanda-10 | 685 |
| 694 | `busqueda-interpolacion` | `interpolation-search` | Datos | Búsqueda por interpolación (lista ordenada): buscar índice, comprobar si contiene y contar apariciones. | implementada-tanda-10 | tanda-10 | 686 |
| 695 | `busqueda-exponencial` | `exponential-search` | Datos | Búsqueda exponencial (lista ordenada): buscar índice, comprobar si contiene y contar apariciones. | implementada-tanda-10 | tanda-10 | 687 |
| 696 | `busqueda-fibonacci` | `fibonacci-search` | Datos | Búsqueda Fibonacci (lista ordenada): buscar índice, comprobar si contiene y contar apariciones. | implementada-tanda-10 | tanda-10 | 688 |
| 697 | `busqueda-ternaria` | `ternary-search` | Datos | Búsqueda ternaria (lista ordenada): buscar índice, comprobar si contiene y contar apariciones. | implementada-tanda-10 | tanda-10 | 689 |
| 698 | `busqueda-centinela` | `sentinel-search` | Datos | Búsqueda con centinela (cualquier lista): buscar índice, comprobar si contiene y contar apariciones. | implementada-tanda-10 | tanda-10 | 690 |
| 699 | `crc-32` | `crc32-checksum` | Datos | Suma de verificación CRC-32 (IEEE): calcular, en hexadecimal y verificar. | implementada-tanda-10 | tanda-10 | 691 |
| 700 | `crc-16` | `crc16-checksum` | Datos | Suma de verificación CRC-16/CCITT-FALSE: calcular, en hexadecimal y verificar. | implementada-tanda-10 | tanda-10 | 692 |
| 701 | `adler-32` | `adler32-checksum` | Datos | Suma de verificación Adler-32: calcular, en hexadecimal y verificar. | implementada-tanda-10 | tanda-10 | 693 |
| 702 | `fnv1a-32` | `fnv1a-32-checksum` | Datos | Suma de verificación FNV-1a de 32 bits: calcular, en hexadecimal y verificar. | implementada-tanda-10 | tanda-10 | 694 |
| 703 | `fnv1-32` | `fnv1-32-checksum` | Datos | Suma de verificación FNV-1 de 32 bits: calcular, en hexadecimal y verificar. | implementada-tanda-10 | tanda-10 | 695 |
| 704 | `djb2` | `djb2-checksum` | Datos | Suma de verificación djb2: calcular, en hexadecimal y verificar. | implementada-tanda-10 | tanda-10 | 696 |
| 705 | `sdbm` | `sdbm-checksum` | Datos | Suma de verificación sdbm: calcular, en hexadecimal y verificar. | implementada-tanda-10 | tanda-10 | 697 |
| 706 | `jenkins` | `jenkins-checksum` | Datos | Suma de verificación Jenkins one-at-a-time: calcular, en hexadecimal y verificar. | implementada-tanda-10 | tanda-10 | 698 |
| 707 | `murmur3-32` | `murmur3-32-checksum` | Datos | Suma de verificación MurmurHash3 de 32 bits (semilla 0): calcular, en hexadecimal y verificar. | implementada-tanda-10 | tanda-10 | 699 |
| 708 | `fletcher-16` | `fletcher16-checksum` | Datos | Suma de verificación Fletcher-16: calcular, en hexadecimal y verificar. | implementada-tanda-10 | tanda-10 | 700 |
| 709 | `xxhash-32` | `xxhash32-checksum` | Datos | Suma de verificación xxHash de 32 bits (semilla 0): calcular, en hexadecimal y verificar. | implementada-tanda-10 | tanda-10 | 701 |
| 710 | `fecha-americana` | `american-date-format` | Datos | Formato de fecha/hora americana MM/DD/AAAA: formatear desde ISO, analizar de vuelta y validar. | implementada-tanda-10 | tanda-10 | 702 |
| 711 | `fecha-europea` | `european-date-format` | Datos | Formato de fecha/hora europea DD/MM/AAAA: formatear desde ISO, analizar de vuelta y validar. | implementada-tanda-10 | tanda-10 | 703 |
| 712 | `fecha-larga` | `long-date-format` | Datos | Formato de fecha/hora larga en español: formatear desde ISO, analizar de vuelta y validar. | implementada-tanda-10 | tanda-10 | 704 |
| 713 | `fecha-rfc-2822` | `rfc-2822-date-format` | Datos | Formato de fecha/hora RFC 2822 (correo): formatear desde ISO, analizar de vuelta y validar. | implementada-tanda-10 | tanda-10 | 705 |
| 714 | `fecha-unix` | `unix-timestamp-format` | Datos | Formato de fecha/hora marca Unix (segundos desde 1970): formatear desde ISO, analizar de vuelta y validar. | implementada-tanda-10 | tanda-10 | 706 |
| 715 | `fecha-juliana` | `julian-date-format` | Datos | Formato de fecha/hora día juliano (JDN): formatear desde ISO, analizar de vuelta y validar. | implementada-tanda-10 | tanda-10 | 707 |
| 716 | `fecha-ordinal` | `ordinal-date-format` | Datos | Formato de fecha/hora ordinal AAAA-DDD: formatear desde ISO, analizar de vuelta y validar. | implementada-tanda-10 | tanda-10 | 708 |
| 717 | `hora-12-horas` | `twelve-hour-time-format` | Datos | Formato de fecha/hora hora de 12 horas: formatear desde ISO, analizar de vuelta y validar. | implementada-tanda-10 | tanda-10 | 709 |
| 718 | `semana-iso` | `iso-week-date-format` | Datos | Formato de fecha/hora semana ISO AAAA-Wss-d: formatear desde ISO, analizar de vuelta y validar. | implementada-tanda-10 | tanda-10 | 710 |
| 719 | `etiqueta-enlace` | `link-tag` | Web y apps | Componente HTML <a> (enlace) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 711 |
| 720 | `etiqueta-imagen` | `image-tag` | Web y apps | Componente HTML <img> (imagen) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 712 |
| 721 | `etiqueta-boton` | `button-tag` | Web y apps | Componente HTML <button> (botón) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 713 |
| 722 | `etiqueta-entrada` | `input-tag` | Web y apps | Componente HTML <input> (entrada de texto) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 714 |
| 723 | `etiqueta-formulario` | `form-tag` | Web y apps | Componente HTML <form> (formulario) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 715 |
| 724 | `etiqueta-tabla` | `table-tag` | Web y apps | Componente HTML <table> (tabla) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 716 |
| 725 | `etiqueta-lista` | `list-tag` | Web y apps | Componente HTML <ul> (lista sin orden) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 717 |
| 726 | `etiqueta-lista-ordenada` | `ordered-list-tag` | Web y apps | Componente HTML <ol> (lista ordenada) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 718 |
| 727 | `etiqueta-titulo` | `heading-tag` | Web y apps | Componente HTML <h2> (título h2) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 719 |
| 728 | `etiqueta-parrafo` | `paragraph-tag` | Web y apps | Componente HTML <p> (párrafo) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 720 |
| 729 | `etiqueta-division` | `division-tag` | Web y apps | Componente HTML <div> (división) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 721 |
| 730 | `etiqueta-seccion` | `section-tag` | Web y apps | Componente HTML <section> (sección) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 722 |
| 731 | `etiqueta-articulo` | `article-tag` | Web y apps | Componente HTML <article> (artículo) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 723 |
| 732 | `etiqueta-encabezado-pagina` | `page-header-tag` | Web y apps | Componente HTML <header> (encabezado de página) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 724 |
| 733 | `etiqueta-pie-pagina` | `page-footer-tag` | Web y apps | Componente HTML <footer> (pie de página) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 725 |
| 734 | `etiqueta-navegacion` | `navigation-tag` | Web y apps | Componente HTML <nav> (navegación) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 726 |
| 735 | `etiqueta-principal` | `main-tag` | Web y apps | Componente HTML <main> (contenido principal) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 727 |
| 736 | `etiqueta-lateral` | `aside-tag` | Web y apps | Componente HTML <aside> (contenido lateral) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 728 |
| 737 | `etiqueta-figura` | `figure-tag` | Web y apps | Componente HTML <figure> (figura) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 729 |
| 738 | `etiqueta-video` | `video-tag` | Web y apps | Componente HTML <video> (video) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 730 |
| 739 | `etiqueta-audio` | `audio-tag` | Web y apps | Componente HTML <audio> (audio) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 731 |
| 740 | `etiqueta-lienzo` | `canvas-tag` | Web y apps | Componente HTML <canvas> (lienzo) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 732 |
| 741 | `etiqueta-seleccion` | `select-tag` | Web y apps | Componente HTML <select> (selección) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 733 |
| 742 | `etiqueta-area-texto` | `textarea-tag` | Web y apps | Componente HTML <textarea> (área de texto) con escapado seguro de texto y atributos. | implementada-tanda-10 | tanda-10 | 734 |
| 743 | `estado-http-200` | `http-status-200` | Web y apps | Estado HTTP 200 OK: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 735 |
| 744 | `estado-http-201` | `http-status-201` | Web y apps | Estado HTTP 201 Creado: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 736 |
| 745 | `estado-http-204` | `http-status-204` | Web y apps | Estado HTTP 204 Sin contenido: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 737 |
| 746 | `estado-http-301` | `http-status-301` | Web y apps | Estado HTTP 301 Movido permanentemente: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 738 |
| 747 | `estado-http-302` | `http-status-302` | Web y apps | Estado HTTP 302 Encontrado: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 739 |
| 748 | `estado-http-304` | `http-status-304` | Web y apps | Estado HTTP 304 No modificado: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 740 |
| 749 | `estado-http-308` | `http-status-308` | Web y apps | Estado HTTP 308 Redirección permanente: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 741 |
| 750 | `estado-http-400` | `http-status-400` | Web y apps | Estado HTTP 400 Solicitud incorrecta: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 742 |
| 751 | `estado-http-401` | `http-status-401` | Web y apps | Estado HTTP 401 No autorizado: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 743 |
| 752 | `estado-http-403` | `http-status-403` | Web y apps | Estado HTTP 403 Prohibido: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 744 |
| 753 | `estado-http-404` | `http-status-404` | Web y apps | Estado HTTP 404 No encontrado: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 745 |
| 754 | `estado-http-405` | `http-status-405` | Web y apps | Estado HTTP 405 Método no permitido: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 746 |
| 755 | `estado-http-409` | `http-status-409` | Web y apps | Estado HTTP 409 Conflicto: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 747 |
| 756 | `estado-http-418` | `http-status-418` | Web y apps | Estado HTTP 418 Soy una tetera: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 748 |
| 757 | `estado-http-422` | `http-status-422` | Web y apps | Estado HTTP 422 Entidad no procesable: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 749 |
| 758 | `estado-http-429` | `http-status-429` | Web y apps | Estado HTTP 429 Demasiadas solicitudes: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 750 |
| 759 | `estado-http-500` | `http-status-500` | Web y apps | Estado HTTP 500 Error interno del servidor: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 751 |
| 760 | `estado-http-502` | `http-status-502` | Web y apps | Estado HTTP 502 Puerta de enlace incorrecta: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 752 |
| 761 | `estado-http-503` | `http-status-503` | Web y apps | Estado HTTP 503 Servicio no disponible: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 753 |
| 762 | `estado-http-504` | `http-status-504` | Web y apps | Estado HTTP 504 Tiempo de espera agotado: mensaje ES/EN, clase, éxito y si conviene reintentar. | implementada-tanda-10 | tanda-10 | 754 |
| 763 | `tipo-mime-html` | `mime-type-html` | Web y apps | Tipo MIME text/html: extensiones, categoría y si es binario. | implementada-tanda-10 | tanda-10 | 755 |
| 764 | `tipo-mime-css` | `mime-type-css` | Web y apps | Tipo MIME text/css: extensiones, categoría y si es binario. | implementada-tanda-10 | tanda-10 | 756 |
| 765 | `tipo-mime-javascript` | `mime-type-javascript` | Web y apps | Tipo MIME text/javascript: extensiones, categoría y si es binario. | implementada-tanda-10 | tanda-10 | 757 |
| 766 | `tipo-mime-json` | `mime-type-json` | Web y apps | Tipo MIME application/json: extensiones, categoría y si es binario. | implementada-tanda-10 | tanda-10 | 758 |
| 767 | `tipo-mime-png` | `mime-type-png` | Web y apps | Tipo MIME image/png: extensiones, categoría y si es binario. | implementada-tanda-10 | tanda-10 | 759 |
| 768 | `tipo-mime-jpeg` | `mime-type-jpeg` | Web y apps | Tipo MIME image/jpeg: extensiones, categoría y si es binario. | implementada-tanda-10 | tanda-10 | 760 |
| 769 | `tipo-mime-gif` | `mime-type-gif` | Web y apps | Tipo MIME image/gif: extensiones, categoría y si es binario. | implementada-tanda-10 | tanda-10 | 761 |
| 770 | `tipo-mime-svg` | `mime-type-svg` | Web y apps | Tipo MIME image/svg+xml: extensiones, categoría y si es binario. | implementada-tanda-10 | tanda-10 | 762 |
| 771 | `tipo-mime-webp` | `mime-type-webp` | Web y apps | Tipo MIME image/webp: extensiones, categoría y si es binario. | implementada-tanda-10 | tanda-10 | 763 |
| 772 | `tipo-mime-pdf` | `mime-type-pdf` | Web y apps | Tipo MIME application/pdf: extensiones, categoría y si es binario. | implementada-tanda-10 | tanda-10 | 764 |
| 773 | `tipo-mime-texto` | `mime-type-texto` | Web y apps | Tipo MIME text/plain: extensiones, categoría y si es binario. | implementada-tanda-10 | tanda-10 | 765 |
| 774 | `tipo-mime-csv` | `mime-type-csv` | Web y apps | Tipo MIME text/csv: extensiones, categoría y si es binario. | implementada-tanda-10 | tanda-10 | 766 |
| 775 | `tipo-mime-xml` | `mime-type-xml` | Web y apps | Tipo MIME application/xml: extensiones, categoría y si es binario. | implementada-tanda-10 | tanda-10 | 767 |
| 776 | `tipo-mime-mp4` | `mime-type-mp4` | Web y apps | Tipo MIME video/mp4: extensiones, categoría y si es binario. | implementada-tanda-11 | tanda-11 | 768 |
| 777 | `tipo-mime-mp3` | `mime-type-mp3` | Web y apps | Tipo MIME audio/mpeg: extensiones, categoría y si es binario. | implementada-tanda-11 | tanda-11 | 769 |
| 778 | `tipo-mime-zip` | `mime-type-zip` | Web y apps | Tipo MIME application/zip: extensiones, categoría y si es binario. | implementada-tanda-11 | tanda-11 | 770 |
| 779 | `cabecera-content-type` | `header-content-type` | Web y apps | Cabecera HTTP Content-Type: construir, parsear y validar sin saltos de línea. | implementada-tanda-11 | tanda-11 | 771 |
| 780 | `cabecera-cache-control` | `header-cache-control` | Web y apps | Cabecera HTTP Cache-Control: construir, parsear y validar sin saltos de línea. | implementada-tanda-11 | tanda-11 | 772 |
| 781 | `cabecera-accept` | `header-accept` | Web y apps | Cabecera HTTP Accept: construir, parsear y validar sin saltos de línea. | implementada-tanda-11 | tanda-11 | 773 |
| 782 | `cabecera-authorization` | `header-authorization` | Web y apps | Cabecera HTTP Authorization: construir, parsear y validar sin saltos de línea. | implementada-tanda-11 | tanda-11 | 774 |
| 783 | `cabecera-user-agent` | `header-user-agent` | Web y apps | Cabecera HTTP User-Agent: construir, parsear y validar sin saltos de línea. | implementada-tanda-11 | tanda-11 | 775 |
| 784 | `cabecera-referer` | `header-referer` | Web y apps | Cabecera HTTP Referer: construir, parsear y validar sin saltos de línea. | implementada-tanda-11 | tanda-11 | 776 |
| 785 | `cabecera-host` | `header-host` | Web y apps | Cabecera HTTP Host: construir, parsear y validar sin saltos de línea. | implementada-tanda-11 | tanda-11 | 777 |
| 786 | `cabecera-origin` | `header-origin` | Web y apps | Cabecera HTTP Origin: construir, parsear y validar sin saltos de línea. | implementada-tanda-11 | tanda-11 | 778 |
| 787 | `cabecera-content-length` | `header-content-length` | Web y apps | Cabecera HTTP Content-Length: construir, parsear y validar sin saltos de línea. | implementada-tanda-11 | tanda-11 | 779 |
| 788 | `cabecera-etag` | `header-etag` | Web y apps | Cabecera HTTP ETag: construir, parsear y validar sin saltos de línea. | implementada-tanda-11 | tanda-11 | 780 |
| 789 | `cabecera-location` | `header-location` | Web y apps | Cabecera HTTP Location: construir, parsear y validar sin saltos de línea. | implementada-tanda-11 | tanda-11 | 781 |
| 790 | `cabecera-set-cookie` | `header-set-cookie` | Web y apps | Cabecera HTTP Set-Cookie: construir, parsear y validar sin saltos de línea. | implementada-tanda-11 | tanda-11 | 782 |
| 791 | `cabecera-accept-language` | `header-accept-language` | Web y apps | Cabecera HTTP Accept-Language: construir, parsear y validar sin saltos de línea. | implementada-tanda-11 | tanda-11 | 783 |
| 792 | `cabecera-if-none-match` | `header-if-none-match` | Web y apps | Cabecera HTTP If-None-Match: construir, parsear y validar sin saltos de línea. | implementada-tanda-11 | tanda-11 | 784 |
| 793 | `metodo-http-get` | `http-method-get` | Web y apps | Método HTTP GET: seguridad, idempotencia, cuerpo y descripción. | implementada-tanda-11 | tanda-11 | 785 |
| 794 | `metodo-http-post` | `http-method-post` | Web y apps | Método HTTP POST: seguridad, idempotencia, cuerpo y descripción. | implementada-tanda-11 | tanda-11 | 786 |
| 795 | `metodo-http-put` | `http-method-put` | Web y apps | Método HTTP PUT: seguridad, idempotencia, cuerpo y descripción. | implementada-tanda-11 | tanda-11 | 787 |
| 796 | `metodo-http-patch` | `http-method-patch` | Web y apps | Método HTTP PATCH: seguridad, idempotencia, cuerpo y descripción. | implementada-tanda-11 | tanda-11 | 788 |
| 797 | `metodo-http-delete` | `http-method-delete` | Web y apps | Método HTTP DELETE: seguridad, idempotencia, cuerpo y descripción. | implementada-tanda-11 | tanda-11 | 789 |
| 798 | `metodo-http-head` | `http-method-head` | Web y apps | Método HTTP HEAD: seguridad, idempotencia, cuerpo y descripción. | implementada-tanda-11 | tanda-11 | 790 |
| 799 | `metodo-http-options` | `http-method-options` | Web y apps | Método HTTP OPTIONS: seguridad, idempotencia, cuerpo y descripción. | implementada-tanda-11 | tanda-11 | 791 |
| 800 | `metodo-http-trace` | `http-method-trace` | Web y apps | Método HTTP TRACE: seguridad, idempotencia, cuerpo y descripción. | implementada-tanda-11 | tanda-11 | 792 |
| 801 | `propiedad-css-color` | `css-property-color` | Web y apps | Propiedad CSS color: generar declaración, con selector, herencia y valores comunes. | implementada-tanda-11 | tanda-11 | 793 |
| 802 | `propiedad-css-fondo` | `css-property-fondo` | Web y apps | Propiedad CSS background-color: generar declaración, con selector, herencia y valores comunes. | implementada-tanda-11 | tanda-11 | 794 |
| 803 | `propiedad-css-margen` | `css-property-margen` | Web y apps | Propiedad CSS margin: generar declaración, con selector, herencia y valores comunes. | implementada-tanda-11 | tanda-11 | 795 |
| 804 | `propiedad-css-relleno` | `css-property-relleno` | Web y apps | Propiedad CSS padding: generar declaración, con selector, herencia y valores comunes. | implementada-tanda-11 | tanda-11 | 796 |
| 805 | `propiedad-css-ancho` | `css-property-ancho` | Web y apps | Propiedad CSS width: generar declaración, con selector, herencia y valores comunes. | implementada-tanda-11 | tanda-11 | 797 |
| 806 | `propiedad-css-alto` | `css-property-alto` | Web y apps | Propiedad CSS height: generar declaración, con selector, herencia y valores comunes. | implementada-tanda-11 | tanda-11 | 798 |
| 807 | `propiedad-css-fuente` | `css-property-fuente` | Web y apps | Propiedad CSS font-family: generar declaración, con selector, herencia y valores comunes. | implementada-tanda-11 | tanda-11 | 799 |
| 808 | `propiedad-css-tamano-fuente` | `css-property-tamano-fuente` | Web y apps | Propiedad CSS font-size: generar declaración, con selector, herencia y valores comunes. | implementada-tanda-11 | tanda-11 | 800 |
| 809 | `propiedad-css-borde-redondeado` | `css-property-borde-redondeado` | Web y apps | Propiedad CSS border-radius: generar declaración, con selector, herencia y valores comunes. | implementada-tanda-11 | tanda-11 | 801 |
| 810 | `propiedad-css-opacidad` | `css-property-opacidad` | Web y apps | Propiedad CSS opacity: generar declaración, con selector, herencia y valores comunes. | implementada-tanda-11 | tanda-11 | 802 |
| 811 | `aria-etiqueta` | `aria-label-attr` | Web y apps | Atributo aria-label: construir con escapado, validar y tipo de valor. | implementada-tanda-11 | tanda-11 | 803 |
| 812 | `aria-etiquetado-por` | `aria-labelledby-attr` | Web y apps | Atributo aria-labelledby: construir con escapado, validar y tipo de valor. | implementada-tanda-11 | tanda-11 | 804 |
| 813 | `aria-descrito-por` | `aria-describedby-attr` | Web y apps | Atributo aria-describedby: construir con escapado, validar y tipo de valor. | implementada-tanda-11 | tanda-11 | 805 |
| 814 | `aria-oculto` | `aria-hidden-attr` | Web y apps | Atributo aria-hidden: construir con escapado, validar y tipo de valor. | implementada-tanda-11 | tanda-11 | 806 |
| 815 | `aria-expandido` | `aria-expanded-attr` | Web y apps | Atributo aria-expanded: construir con escapado, validar y tipo de valor. | implementada-tanda-11 | tanda-11 | 807 |
| 816 | `aria-marcado` | `aria-checked-attr` | Web y apps | Atributo aria-checked: construir con escapado, validar y tipo de valor. | implementada-tanda-11 | tanda-11 | 808 |
| 817 | `aria-seleccionado` | `aria-selected-attr` | Web y apps | Atributo aria-selected: construir con escapado, validar y tipo de valor. | implementada-tanda-11 | tanda-11 | 809 |
| 818 | `aria-deshabilitado` | `aria-disabled-attr` | Web y apps | Atributo aria-disabled: construir con escapado, validar y tipo de valor. | implementada-tanda-11 | tanda-11 | 810 |
| 819 | `panaderia` | `bakery` | Negocios | Cuentas de panadería: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 55%). | implementada-tanda-11 | tanda-11 | 811 |
| 820 | `restaurante` | `restaurant` | Negocios | Cuentas de restaurante: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 65%). | implementada-tanda-11 | tanda-11 | 812 |
| 821 | `cafeteria` | `coffee-shop` | Negocios | Cuentas de cafetería: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 70%). | implementada-tanda-11 | tanda-11 | 813 |
| 822 | `barberia` | `barbershop` | Negocios | Cuentas de barbería: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 60%). | implementada-tanda-11 | tanda-11 | 814 |
| 823 | `salon-belleza` | `beauty-salon` | Negocios | Cuentas de salón de belleza: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 60%). | implementada-tanda-11 | tanda-11 | 815 |
| 824 | `taller-mecanico` | `auto-shop` | Negocios | Cuentas de taller mecánico: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 50%). | implementada-tanda-11 | tanda-11 | 816 |
| 825 | `lavanderia` | `laundromat` | Negocios | Cuentas de lavandería: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 45%). | implementada-tanda-11 | tanda-11 | 817 |
| 826 | `farmacia` | `pharmacy` | Negocios | Cuentas de farmacia: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 30%). | implementada-tanda-11 | tanda-11 | 818 |
| 827 | `ferreteria` | `hardware-store` | Negocios | Cuentas de ferretería: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 40%). | implementada-tanda-11 | tanda-11 | 819 |
| 828 | `colmado` | `grocery-store` | Negocios | Cuentas de colmado: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 25%). | implementada-tanda-11 | tanda-11 | 820 |
| 829 | `tienda-ropa` | `clothing-store` | Negocios | Cuentas de tienda de ropa: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 55%). | implementada-tanda-11 | tanda-11 | 821 |
| 830 | `joyeria` | `jewelry-store` | Negocios | Cuentas de joyería: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 50%). | implementada-tanda-11 | tanda-11 | 822 |
| 831 | `floreria` | `flower-shop` | Negocios | Cuentas de florería: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 60%). | implementada-tanda-11 | tanda-11 | 823 |
| 832 | `gimnasio` | `gym` | Negocios | Cuentas de gimnasio: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 65%). | implementada-tanda-11 | tanda-11 | 824 |
| 833 | `hotel-pequeno` | `small-hotel` | Negocios | Cuentas de hotel pequeño: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 60%). | implementada-tanda-11 | tanda-11 | 825 |
| 834 | `servicio-limpieza` | `cleaning-service` | Negocios | Cuentas de servicio de limpieza: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 55%). | implementada-tanda-11 | tanda-11 | 826 |
| 835 | `plomeria` | `plumbing` | Negocios | Cuentas de plomería: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 55%). | implementada-tanda-11 | tanda-11 | 827 |
| 836 | `electricista` | `electrician-service` | Negocios | Cuentas de electricista: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 55%). | implementada-tanda-11 | tanda-11 | 828 |
| 837 | `jardineria` | `landscaping` | Negocios | Cuentas de jardinería: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 50%). | implementada-tanda-11 | tanda-11 | 829 |
| 838 | `fotografia` | `photography` | Negocios | Cuentas de fotografía: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 65%). | implementada-tanda-11 | tanda-11 | 830 |
| 839 | `diseno-web` | `web-design` | Negocios | Cuentas de diseño web: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 70%). | implementada-tanda-11 | tanda-11 | 831 |
| 840 | `food-truck` | `food-truck-business` | Negocios | Cuentas de food truck: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 60%). | implementada-tanda-11 | tanda-11 | 832 |
| 841 | `reposteria` | `pastry-shop` | Negocios | Cuentas de repostería: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 60%). | implementada-tanda-11 | tanda-11 | 833 |
| 842 | `veterinaria` | `veterinary-clinic` | Negocios | Cuentas de veterinaria: precio desde costo, ganancia por unidad y punto de equilibrio (parámetros de ejemplo: margen 55%). | implementada-tanda-11 | tanda-11 | 834 |
| 843 | `costo-receta` | `recipe-cost` | Negocios | Costo de receta por ingredientes y porción, con precio sugerido por margen. | implementada-tanda-11 | tanda-11 | 835 |
| 844 | `rendimiento-cocina` | `kitchen-yield` | Negocios | Rendimiento de cocina: peso neto, merma y costo efectivo tras limpiar. | implementada-tanda-11 | tanda-11 | 836 |
| 845 | `ocupacion-hotelera` | `hotel-occupancy` | Negocios | Ocupación hotelera: porcentaje, habitaciones libres y noches vendidas. | implementada-tanda-11 | tanda-11 | 837 |
| 846 | `ingreso-por-habitacion` | `revpar` | Negocios | RevPAR e ingreso por habitación disponible según tarifa y ocupación. | implementada-tanda-11 | tanda-11 | 838 |
| 847 | `costo-adquisicion-cliente` | `customer-acquisition-cost` | Negocios | Costo de adquirir un cliente (CAC), recuperación y razón LTV/CAC. | implementada-tanda-11 | tanda-11 | 839 |
| 848 | `valor-vida-cliente` | `customer-lifetime-value` | Negocios | Valor de vida del cliente (LTV) por ticket, frecuencia y años. | implementada-tanda-11 | tanda-11 | 840 |
| 849 | `rotacion-inventario` | `inventory-turnover` | Negocios | Rotación de inventario y costo de ventas desde inventario inicial y final. | implementada-tanda-11 | tanda-11 | 841 |
| 850 | `dias-inventario` | `days-of-inventory` | Negocios | Días de inventario en mano según costo de ventas anual. | implementada-tanda-11 | tanda-11 | 842 |
| 851 | `costo-envio-peso` | `shipping-by-weight` | Negocios | Costo de envío por peso: base más precio por libra y manejo. | implementada-tanda-11 | tanda-11 | 843 |
| 852 | `comision-tarjeta` | `card-processing-fee` | Negocios | Comisión de tarjeta con porcentaje y fijo que tú pasas: neto y precio para neto. | implementada-tanda-11 | tanda-11 | 844 |
| 853 | `descuento-volumen` | `volume-discount` | Negocios | Descuento por volumen con escalones [cantidad, porcentaje] que tú defines. | implementada-tanda-11 | tanda-11 | 845 |
| 854 | `precio-mayorista` | `wholesale-price` | Negocios | Precio mayorista desde detalle y margen de la tienda. | implementada-tanda-11 | tanda-11 | 846 |
| 855 | `alquiler-comercial` | `commercial-rent` | Negocios | Alquiler comercial por pies cuadrados y su peso sobre ventas. | implementada-tanda-11 | tanda-11 | 847 |
| 856 | `costo-empleado` | `employee-cost` | Negocios | Costo total de empleado: salario más cargas en porcentaje que tú pasas. | implementada-tanda-11 | tanda-11 | 848 |
| 857 | `hora-facturable` | `billable-hour` | Negocios | Tarifa por hora facturable para llegar a una meta mensual con gastos. | implementada-tanda-11 | tanda-11 | 849 |
| 858 | `comision-fija-por-venta` | `flat-sale-commission` | Negocios | Comisión fija de ejemplo $25 por venta: calcular, total y cuántas ventas para una meta. | implementada-tanda-11 | tanda-11 | 850 |
| 859 | `comision-escalonada` | `tiered-commission` | Negocios | Comisión escalonada de ejemplo: 5% hasta $5,000, 8% hasta $10,000 y 12% después. | implementada-tanda-11 | tanda-11 | 851 |
| 860 | `comision-doble-nivel` | `two-tier-commission` | Negocios | Comisión doble nivel de ejemplo: 10% directo y 3% del equipo. | implementada-tanda-11 | tanda-11 | 852 |
| 861 | `oferta-2x1` | `bogo-offer` | Negocios | Oferta 2x1: cuánto paga el cliente y cuánto ahorra según unidades. | implementada-tanda-11 | tanda-11 | 853 |
| 862 | `segunda-mitad-precio` | `second-half-price` | Negocios | Segunda unidad a mitad de precio: total y ahorro por pares. | implementada-tanda-11 | tanda-11 | 854 |
| 863 | `descuento-cantidad` | `quantity-discount` | Negocios | Descuento por cantidad de ejemplo: 10% desde 5 y 15% desde 10 unidades. | implementada-tanda-11 | tanda-11 | 855 |
| 864 | `descuento-pronto-pago` | `early-payment-discount` | Negocios | Descuento por pronto pago de ejemplo 2/10: pagar 2% menos si paga en 10 días. | implementada-tanda-11 | tanda-11 | 856 |
| 865 | `recargo-tardio` | `late-fee` | Negocios | Recargo tardío de ejemplo: 5% del balance con tope de $25 que tú defines. | implementada-tanda-11 | tanda-11 | 857 |
| 866 | `precio-paquete` | `bundle-price` | Negocios | Precio de paquete con 15% de ejemplo menos que comprar por separado. | implementada-tanda-11 | tanda-11 | 858 |
| 867 | `suscripcion-anual` | `annual-subscription` | Negocios | Suscripción anual con 20% de ejemplo menos que 12 meses sueltos. | implementada-tanda-11 | tanda-11 | 859 |
| 868 | `prueba-gratis` | `free-trial` | Negocios | Prueba gratis de ejemplo de 14 días: días restantes y conversión a pago. | implementada-tanda-11 | tanda-11 | 860 |
| 869 | `pago-referido` | `referral-payout` | Negocios | Pago por referido de ejemplo: $10 por referido que paga, con tope mensual opcional. | implementada-tanda-11 | tanda-11 | 861 |
| 870 | `prestamo-12-meses` | `12-month-loan` | Negocios | Préstamo a 12 meses: pago mensual, total pagado e intereses con la tasa que pases. | implementada-tanda-11 | tanda-11 | 862 |
| 871 | `prestamo-24-meses` | `24-month-loan` | Negocios | Préstamo a 24 meses: pago mensual, total pagado e intereses con la tasa que pases. | implementada-tanda-11 | tanda-11 | 863 |
| 872 | `prestamo-36-meses` | `36-month-loan` | Negocios | Préstamo a 36 meses: pago mensual, total pagado e intereses con la tasa que pases. | implementada-tanda-11 | tanda-11 | 864 |
| 873 | `prestamo-48-meses` | `48-month-loan` | Negocios | Préstamo a 48 meses: pago mensual, total pagado e intereses con la tasa que pases. | implementada-tanda-11 | tanda-11 | 865 |
| 874 | `prestamo-60-meses` | `60-month-loan` | Negocios | Préstamo a 60 meses: pago mensual, total pagado e intereses con la tasa que pases. | implementada-tanda-11 | tanda-11 | 866 |
| 875 | `prestamo-72-meses` | `72-month-loan` | Negocios | Préstamo a 72 meses: pago mensual, total pagado e intereses con la tasa que pases. | implementada-tanda-11 | tanda-11 | 867 |
| 876 | `ahorro-6-meses` | `6-month-savings` | Negocios | Ahorro a 6 meses: depósito mensual para una meta y valor futuro con la tasa que pases. | implementada-tanda-12 | tanda-12 | 868 |
| 877 | `ahorro-12-meses` | `12-month-savings` | Negocios | Ahorro a 12 meses: depósito mensual para una meta y valor futuro con la tasa que pases. | implementada-tanda-12 | tanda-12 | 869 |
| 878 | `ahorro-24-meses` | `24-month-savings` | Negocios | Ahorro a 24 meses: depósito mensual para una meta y valor futuro con la tasa que pases. | implementada-tanda-12 | tanda-12 | 870 |
| 879 | `ahorro-36-meses` | `36-month-savings` | Negocios | Ahorro a 36 meses: depósito mensual para una meta y valor futuro con la tasa que pases. | implementada-tanda-12 | tanda-12 | 871 |
| 880 | `ahorro-60-meses` | `60-month-savings` | Negocios | Ahorro a 60 meses: depósito mensual para una meta y valor futuro con la tasa que pases. | implementada-tanda-12 | tanda-12 | 872 |
| 881 | `fondo-emergencia` | `emergency-fund` | Negocios | Fondo de emergencia: meta según meses de gastos y depósito mensual para llegar. | implementada-tanda-12 | tanda-12 | 873 |
| 882 | `presupuesto-alquiler` | `rent-budget` | Negocios | Presupuesto de alquiler: asignación de ejemplo 15% del ingreso, uso y restante. | implementada-tanda-12 | tanda-12 | 874 |
| 883 | `presupuesto-nomina` | `payroll-budget` | Negocios | Presupuesto de nómina: asignación de ejemplo 30% del ingreso, uso y restante. | implementada-tanda-12 | tanda-12 | 875 |
| 884 | `presupuesto-mercadeo` | `marketing-budget` | Negocios | Presupuesto de mercadeo: asignación de ejemplo 8% del ingreso, uso y restante. | implementada-tanda-12 | tanda-12 | 876 |
| 885 | `presupuesto-inventario` | `inventory-budget` | Negocios | Presupuesto de inventario: asignación de ejemplo 25% del ingreso, uso y restante. | implementada-tanda-12 | tanda-12 | 877 |
| 886 | `presupuesto-servicios` | `utilities-budget` | Negocios | Presupuesto de servicios (luz, agua, internet): asignación de ejemplo 5% del ingreso, uso y restante. | implementada-tanda-12 | tanda-12 | 878 |
| 887 | `presupuesto-transporte` | `transport-budget` | Negocios | Presupuesto de transporte: asignación de ejemplo 4% del ingreso, uso y restante. | implementada-tanda-12 | tanda-12 | 879 |
| 888 | `presupuesto-seguros` | `insurance-budget` | Negocios | Presupuesto de seguros: asignación de ejemplo 3% del ingreso, uso y restante. | implementada-tanda-12 | tanda-12 | 880 |
| 889 | `presupuesto-equipo` | `equipment-budget` | Negocios | Presupuesto de equipo: asignación de ejemplo 5% del ingreso, uso y restante. | implementada-tanda-12 | tanda-12 | 881 |
| 890 | `presupuesto-capacitacion` | `training-budget` | Negocios | Presupuesto de capacitación: asignación de ejemplo 2% del ingreso, uso y restante. | implementada-tanda-12 | tanda-12 | 882 |
| 891 | `presupuesto-impuestos` | `tax-reserve-budget` | Negocios | Presupuesto de reserva para impuestos (porcentaje de ejemplo, no una tasa oficial): asignación de ejemplo 10% del ingreso, uso y restante. | implementada-tanda-12 | tanda-12 | 883 |
| 892 | `presupuesto-mantenimiento` | `maintenance-budget` | Negocios | Presupuesto de mantenimiento: asignación de ejemplo 3% del ingreso, uso y restante. | implementada-tanda-12 | tanda-12 | 884 |
| 893 | `presupuesto-eventos` | `events-budget` | Negocios | Presupuesto de eventos: asignación de ejemplo 2% del ingreso, uso y restante. | implementada-tanda-12 | tanda-12 | 885 |
| 894 | `inventario-perecedero` | `perishable-inventory` | Negocios | Inventario perecedero: punto de reorden, valor, cobertura y merma esperada de ejemplo 8%. | implementada-tanda-12 | tanda-12 | 886 |
| 895 | `inventario-congelado` | `frozen-inventory` | Negocios | Inventario congelado: punto de reorden, valor, cobertura y merma esperada de ejemplo 3%. | implementada-tanda-12 | tanda-12 | 887 |
| 896 | `inventario-seco` | `dry-goods-inventory` | Negocios | Inventario seco: punto de reorden, valor, cobertura y merma esperada de ejemplo 2%. | implementada-tanda-12 | tanda-12 | 888 |
| 897 | `inventario-ropa` | `apparel-inventory` | Negocios | Inventario ropa: punto de reorden, valor, cobertura y merma esperada de ejemplo 1%. | implementada-tanda-12 | tanda-12 | 889 |
| 898 | `inventario-electronica` | `electronics-inventory` | Negocios | Inventario electrónica: punto de reorden, valor, cobertura y merma esperada de ejemplo 1%. | implementada-tanda-12 | tanda-12 | 890 |
| 899 | `inventario-herramientas` | `tools-inventory` | Negocios | Inventario herramientas: punto de reorden, valor, cobertura y merma esperada de ejemplo 1%. | implementada-tanda-12 | tanda-12 | 891 |
| 900 | `inventario-limpieza` | `cleaning-supplies-inventory` | Negocios | Inventario limpieza: punto de reorden, valor, cobertura y merma esperada de ejemplo 2%. | implementada-tanda-12 | tanda-12 | 892 |
| 901 | `inventario-oficina` | `office-supplies-inventory` | Negocios | Inventario oficina: punto de reorden, valor, cobertura y merma esperada de ejemplo 2%. | implementada-tanda-12 | tanda-12 | 893 |
| 902 | `inventario-bebidas` | `beverages-inventory` | Negocios | Inventario bebidas: punto de reorden, valor, cobertura y merma esperada de ejemplo 4%. | implementada-tanda-12 | tanda-12 | 894 |
| 903 | `inventario-cosmeticos` | `cosmetics-inventory` | Negocios | Inventario cosméticos: punto de reorden, valor, cobertura y merma esperada de ejemplo 3%. | implementada-tanda-12 | tanda-12 | 895 |
| 904 | `inventario-repuestos` | `spare-parts-inventory` | Negocios | Inventario repuestos: punto de reorden, valor, cobertura y merma esperada de ejemplo 1%. | implementada-tanda-12 | tanda-12 | 896 |
| 905 | `inventario-mascotas` | `pet-supplies-inventory` | Negocios | Inventario mascotas: punto de reorden, valor, cobertura y merma esperada de ejemplo 3%. | implementada-tanda-12 | tanda-12 | 897 |
| 906 | `nomina-semanal` | `weekly-payroll` | Negocios | Nómina semanal: pago por periodo desde salario anual, horas y bruto del periodo. | implementada-tanda-12 | tanda-12 | 898 |
| 907 | `nomina-quincenal` | `biweekly-payroll` | Negocios | Nómina quincenal: pago por periodo desde salario anual, horas y bruto del periodo. | implementada-tanda-12 | tanda-12 | 899 |
| 908 | `nomina-mensual` | `monthly-payroll` | Negocios | Nómina mensual: pago por periodo desde salario anual, horas y bruto del periodo. | implementada-tanda-12 | tanda-12 | 900 |
| 909 | `horas-extra` | `overtime-pay` | Negocios | Horas extra: pago con multiplicador que pasas (ejemplo 1.5) y total semanal. | implementada-tanda-12 | tanda-12 | 901 |
| 910 | `precio-99` | `charm-pricing-99` | Negocios | Precio psicológico terminado en .99: ajustar, ahorro percibido y siguiente nivel. | implementada-tanda-12 | tanda-12 | 902 |
| 911 | `precio-redondo` | `round-pricing` | Negocios | Precio redondo sin centavos: ajustar al dólar entero y diferencia. | implementada-tanda-12 | tanda-12 | 903 |
| 912 | `precio-ancla` | `anchor-pricing` | Negocios | Precio ancla: mostrar precio tachado mayor y porcentaje de descuento percibido. | implementada-tanda-12 | tanda-12 | 904 |
| 913 | `precio-premium` | `premium-pricing` | Negocios | Precio premium: recargo porcentual sobre el precio base y margen resultante. | implementada-tanda-12 | tanda-12 | 905 |
| 914 | `embudo-correo` | `email-funnel` | Negocios | Embudo de correo: conversión por etapa, clientes e ingreso (tasa de ejemplo 25%). | implementada-tanda-12 | tanda-12 | 906 |
| 915 | `embudo-redes` | `social-funnel` | Negocios | Embudo de redes sociales: conversión por etapa, clientes e ingreso (tasa de ejemplo 5%). | implementada-tanda-12 | tanda-12 | 907 |
| 916 | `embudo-tienda` | `store-funnel` | Negocios | Embudo de tienda: conversión por etapa, clientes e ingreso (tasa de ejemplo 30%). | implementada-tanda-12 | tanda-12 | 908 |
| 917 | `embudo-llamadas` | `call-funnel` | Negocios | Embudo de llamadas: conversión por etapa, clientes e ingreso (tasa de ejemplo 20%). | implementada-tanda-12 | tanda-12 | 909 |
| 918 | `paleta-tono-rojo` | `red-tone-palette` | Gráficas matemáticas | Paleta HSL analoga centrada en el tono rojo (0 grados): colores, CSS y hex. | implementada-tanda-12 | tanda-12 | 910 |
| 919 | `paleta-tono-naranja` | `orange-tone-palette` | Gráficas matemáticas | Paleta HSL analoga centrada en el tono naranja (30 grados): colores, CSS y hex. | implementada-tanda-12 | tanda-12 | 911 |
| 920 | `paleta-tono-amarillo` | `yellow-tone-palette` | Gráficas matemáticas | Paleta HSL analoga centrada en el tono amarillo (55 grados): colores, CSS y hex. | implementada-tanda-12 | tanda-12 | 912 |
| 921 | `paleta-tono-lima` | `lime-tone-palette` | Gráficas matemáticas | Paleta HSL analoga centrada en el tono lima (90 grados): colores, CSS y hex. | implementada-tanda-12 | tanda-12 | 913 |
| 922 | `paleta-tono-verde` | `green-tone-palette` | Gráficas matemáticas | Paleta HSL analoga centrada en el tono verde (140 grados): colores, CSS y hex. | implementada-tanda-12 | tanda-12 | 914 |
| 923 | `paleta-tono-turquesa` | `turquoise-tone-palette` | Gráficas matemáticas | Paleta HSL analoga centrada en el tono turquesa (175 grados): colores, CSS y hex. | implementada-tanda-12 | tanda-12 | 915 |
| 924 | `paleta-tono-cian` | `cyan-tone-palette` | Gráficas matemáticas | Paleta HSL analoga centrada en el tono cian (195 grados): colores, CSS y hex. | implementada-tanda-12 | tanda-12 | 916 |
| 925 | `paleta-tono-azul` | `blue-tone-palette` | Gráficas matemáticas | Paleta HSL analoga centrada en el tono azul (220 grados): colores, CSS y hex. | implementada-tanda-12 | tanda-12 | 917 |
| 926 | `paleta-tono-violeta` | `violet-tone-palette` | Gráficas matemáticas | Paleta HSL analoga centrada en el tono violeta (265 grados): colores, CSS y hex. | implementada-tanda-12 | tanda-12 | 918 |
| 927 | `paleta-tono-magenta` | `magenta-tone-palette` | Gráficas matemáticas | Paleta HSL analoga centrada en el tono magenta (315 grados): colores, CSS y hex. | implementada-tanda-12 | tanda-12 | 919 |
| 928 | `paleta-complementaria` | `complementary-palette` | Gráficas matemáticas | Armonia de color complementaria por desplazamientos HSL [0, 180] desde cualquier tono base. | implementada-tanda-12 | tanda-12 | 920 |
| 929 | `paleta-analoga` | `analogous-palette` | Gráficas matemáticas | Armonia de color analoga por desplazamientos HSL [-30, 0, 30] desde cualquier tono base. | implementada-tanda-12 | tanda-12 | 921 |
| 930 | `paleta-triadica` | `triadic-palette` | Gráficas matemáticas | Armonia de color triadica por desplazamientos HSL [0, 120, 240] desde cualquier tono base. | implementada-tanda-12 | tanda-12 | 922 |
| 931 | `paleta-tetradica` | `tetradic-palette` | Gráficas matemáticas | Armonia de color tetradica por desplazamientos HSL [0, 60, 180, 240] desde cualquier tono base. | implementada-tanda-12 | tanda-12 | 923 |
| 932 | `paleta-dividida` | `split-complementary-palette` | Gráficas matemáticas | Armonia de color dividida por desplazamientos HSL [0, 150, 210] desde cualquier tono base. | implementada-tanda-12 | tanda-12 | 924 |
| 933 | `paleta-monocromatica` | `monochromatic-palette` | Gráficas matemáticas | Armonia de color monocromatica por desplazamientos HSL [0, 0, 0, 0] desde cualquier tono base. | implementada-tanda-12 | tanda-12 | 925 |
| 934 | `paleta-cuadrada` | `square-harmony-palette` | Gráficas matemáticas | Armonia de color cuadrada por desplazamientos HSL [0, 90, 180, 270] desde cualquier tono base. | implementada-tanda-12 | tanda-12 | 926 |
| 935 | `paleta-doble-complementaria` | `double-complementary-palette` | Gráficas matemáticas | Armonia de color doble-complementaria por desplazamientos HSL [0, 30, 180, 210] desde cualquier tono base. | implementada-tanda-12 | tanda-12 | 927 |
| 936 | `suavizado-cuadratica-entrada` | `easing-quad-in` | Gráficas matemáticas | Curva de suavizado cuadratica-entrada: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 928 |
| 937 | `suavizado-cuadratica-salida` | `easing-quad-out` | Gráficas matemáticas | Curva de suavizado cuadratica-salida: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 929 |
| 938 | `suavizado-cuadratica-ambas` | `easing-quad-in-out` | Gráficas matemáticas | Curva de suavizado cuadratica-ambas: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 930 |
| 939 | `suavizado-cubica-entrada` | `easing-cubic-in` | Gráficas matemáticas | Curva de suavizado cubica-entrada: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 931 |
| 940 | `suavizado-cubica-salida` | `easing-cubic-out` | Gráficas matemáticas | Curva de suavizado cubica-salida: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 932 |
| 941 | `suavizado-cubica-ambas` | `easing-cubic-in-out` | Gráficas matemáticas | Curva de suavizado cubica-ambas: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 933 |
| 942 | `efecto-seno-entrada` | `easing-sine-in` | Gráficas matemáticas | Curva de suavizado seno-entrada: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 934 |
| 943 | `efecto-seno-salida` | `easing-sine-out` | Gráficas matemáticas | Curva de suavizado seno-salida: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 935 |
| 944 | `suavizado-seno-ambas` | `easing-sine-in-out` | Gráficas matemáticas | Curva de suavizado seno-ambas: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 936 |
| 945 | `suavizado-exponencial-entrada` | `easing-expo-in` | Gráficas matemáticas | Curva de suavizado exponencial-entrada: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 937 |
| 946 | `efecto-exponencial-salida` | `easing-expo-out` | Gráficas matemáticas | Curva de suavizado exponencial-salida: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 938 |
| 947 | `efecto-circular-salida` | `easing-circ-out` | Gráficas matemáticas | Curva de suavizado circular-salida: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 939 |
| 948 | `efecto-retroceso-salida` | `easing-back-out` | Gráficas matemáticas | Curva de suavizado retroceso-salida: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 940 |
| 949 | `efecto-rebote-salida` | `easing-bounce-out` | Gráficas matemáticas | Curva de suavizado rebote-salida: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 941 |
| 950 | `suavizado-elastica-salida` | `easing-elastic-out` | Gráficas matemáticas | Curva de suavizado elastica-salida: aplicar en 0..1, puntos de muestreo e inversa numerica. | implementada-tanda-12 | tanda-12 | 942 |
| 951 | `forma-estrella` | `star-shape` | Gráficas matemáticas | Forma SVG estrella por parametros: ruta, puntos, caja envolvente, SVG y perimetro. | implementada-tanda-12 | tanda-12 | 943 |
| 952 | `forma-corazon` | `heart-shape` | Gráficas matemáticas | Forma SVG corazon por parametros: ruta, puntos, caja envolvente, SVG y perimetro. | implementada-tanda-12 | tanda-12 | 944 |
| 953 | `forma-poligono-regular` | `regular-polygon-shape` | Gráficas matemáticas | Forma SVG poligono-regular por parametros: ruta, puntos, caja envolvente, SVG y perimetro. | implementada-tanda-12 | tanda-12 | 945 |
| 954 | `forma-engranaje` | `gear-shape` | Gráficas matemáticas | Forma SVG engranaje por parametros: ruta, puntos, caja envolvente, SVG y perimetro. | implementada-tanda-12 | tanda-12 | 946 |
| 955 | `forma-flecha` | `arrow-shape` | Gráficas matemáticas | Forma SVG flecha por parametros: ruta, puntos, caja envolvente, SVG y perimetro. | implementada-tanda-12 | tanda-12 | 947 |
| 956 | `forma-rayo` | `lightning-bolt-shape` | Gráficas matemáticas | Forma SVG rayo por parametros: ruta, puntos, caja envolvente, SVG y perimetro. | implementada-tanda-12 | tanda-12 | 948 |
| 957 | `forma-gota` | `droplet-shape` | Gráficas matemáticas | Forma SVG gota por parametros: ruta, puntos, caja envolvente, SVG y perimetro. | implementada-tanda-12 | tanda-12 | 949 |
| 958 | `forma-luna-creciente` | `crescent-moon-shape` | Gráficas matemáticas | Forma SVG luna-creciente por parametros: ruta, puntos, caja envolvente, SVG y perimetro. | implementada-tanda-12 | tanda-12 | 950 |
| 959 | `forma-flor` | `flower-shape` | Gráficas matemáticas | Forma SVG flor por parametros: ruta, puntos, caja envolvente, SVG y perimetro. | implementada-tanda-12 | tanda-12 | 951 |
| 960 | `forma-hoja` | `leaf-shape` | Gráficas matemáticas | Forma SVG hoja por parametros: ruta, puntos, caja envolvente, SVG y perimetro. | implementada-tanda-12 | tanda-12 | 952 |
| 961 | `forma-escudo` | `shield-shape` | Gráficas matemáticas | Forma SVG escudo por parametros: ruta, puntos, caja envolvente, SVG y perimetro. | implementada-tanda-12 | tanda-12 | 953 |
| 962 | `forma-corona` | `crown-shape` | Gráficas matemáticas | Forma SVG corona por parametros: ruta, puntos, caja envolvente, SVG y perimetro. | implementada-tanda-12 | tanda-12 | 954 |
| 963 | `forma-diamante` | `diamond-shape` | Gráficas matemáticas | Forma SVG diamante por parametros: ruta, puntos, caja envolvente, SVG y perimetro. | implementada-tanda-12 | tanda-12 | 955 |
| 964 | `forma-espiral` | `spiral-shape` | Gráficas matemáticas | Forma SVG espiral por parametros: ruta, puntos, caja envolvente, SVG y perimetro. | implementada-tanda-12 | tanda-12 | 956 |
| 965 | `patron-puntos` | `dots-pattern` | Gráficas matemáticas | Patron procedural de puntos: celda por formula, CSS de fondo, SVG y periodo. | implementada-tanda-12 | tanda-12 | 957 |
| 966 | `patron-rayas` | `stripes-pattern` | Gráficas matemáticas | Patron procedural de rayas: celda por formula, CSS de fondo, SVG y periodo. | implementada-tanda-12 | tanda-12 | 958 |
| 967 | `patron-cuadricula` | `grid-pattern` | Gráficas matemáticas | Patron procedural de cuadricula: celda por formula, CSS de fondo, SVG y periodo. | implementada-tanda-12 | tanda-12 | 959 |
| 968 | `patron-rombos` | `diamonds-pattern` | Gráficas matemáticas | Patron procedural de rombos: celda por formula, CSS de fondo, SVG y periodo. | implementada-tanda-12 | tanda-12 | 960 |
| 969 | `patron-hexagonos` | `hexagons-pattern` | Gráficas matemáticas | Patron procedural de hexagonos: celda por formula, CSS de fondo, SVG y periodo. | implementada-tanda-12 | tanda-12 | 961 |
| 970 | `patron-ladrillos` | `bricks-pattern` | Gráficas matemáticas | Patron procedural de ladrillos: celda por formula, CSS de fondo, SVG y periodo. | implementada-tanda-12 | tanda-12 | 962 |
| 971 | `patron-chevron` | `chevron-pattern` | Gráficas matemáticas | Patron procedural de chevron: celda por formula, CSS de fondo, SVG y periodo. | implementada-tanda-12 | tanda-12 | 963 |
| 972 | `patron-ondas` | `waves-pattern` | Gráficas matemáticas | Patron procedural de ondas: celda por formula, CSS de fondo, SVG y periodo. | implementada-tanda-12 | tanda-12 | 964 |
| 973 | `patron-cruces` | `crosses-pattern` | Gráficas matemáticas | Patron procedural de cruces: celda por formula, CSS de fondo, SVG y periodo. | implementada-tanda-12 | tanda-12 | 965 |
| 974 | `patron-triangulos` | `triangles-pattern` | Gráficas matemáticas | Patron procedural de triangulos: celda por formula, CSS de fondo, SVG y periodo. | implementada-tanda-12 | tanda-12 | 966 |
| 975 | `material-oro` | `gold-material` | Gráficas matemáticas | Material PBR oro: color #d4af37, rugosidad 0.25, metalicidad 1, Fresnel y brillo. | implementada-tanda-12 | tanda-12 | 967 |
| 976 | `material-plata` | `silver-material` | Gráficas matemáticas | Material PBR plata: color #c0c0c0, rugosidad 0.18, metalicidad 1, Fresnel y brillo. | implementada-tanda-13 | tanda-13 | 968 |
| 977 | `material-cobre` | `copper-material` | Gráficas matemáticas | Material PBR cobre: color #b87333, rugosidad 0.3, metalicidad 1, Fresnel y brillo. | implementada-tanda-13 | tanda-13 | 969 |
| 978 | `material-bronce` | `bronze-material` | Gráficas matemáticas | Material PBR bronce: color #cd7f32, rugosidad 0.38, metalicidad 1, Fresnel y brillo. | implementada-tanda-13 | tanda-13 | 970 |
| 979 | `material-cromo` | `chrome-material` | Gráficas matemáticas | Material PBR cromo: color #e8e8ec, rugosidad 0.08, metalicidad 1, Fresnel y brillo. | implementada-tanda-13 | tanda-13 | 971 |
| 980 | `material-vidrio` | `glass-material` | Gráficas matemáticas | Material PBR vidrio: color #cfe8ef, rugosidad 0.05, metalicidad 0, Fresnel y brillo. | implementada-tanda-13 | tanda-13 | 972 |
| 981 | `material-hielo` | `ice-material` | Gráficas matemáticas | Material PBR hielo: color #bfe3f2, rugosidad 0.15, metalicidad 0, Fresnel y brillo. | implementada-tanda-13 | tanda-13 | 973 |
| 982 | `material-goma` | `rubber-material` | Gráficas matemáticas | Material PBR goma: color #232323, rugosidad 0.92, metalicidad 0, Fresnel y brillo. | implementada-tanda-13 | tanda-13 | 974 |
| 983 | `material-cuero` | `leather-material` | Gráficas matemáticas | Material PBR cuero: color #7a4a2b, rugosidad 0.75, metalicidad 0, Fresnel y brillo. | implementada-tanda-13 | tanda-13 | 975 |
| 984 | `material-ceramica` | `ceramic-material` | Gráficas matemáticas | Material PBR ceramica: color #f2ede4, rugosidad 0.35, metalicidad 0, Fresnel y brillo. | implementada-tanda-13 | tanda-13 | 976 |
| 985 | `material-hormigon` | `concrete-material` | Gráficas matemáticas | Material PBR hormigon: color #9a9a96, rugosidad 0.95, metalicidad 0, Fresnel y brillo. | implementada-tanda-13 | tanda-13 | 977 |
| 986 | `material-arena` | `sand-material` | Gráficas matemáticas | Material PBR arena: color #d9c08a, rugosidad 1, metalicidad 0, Fresnel y brillo. | implementada-tanda-13 | tanda-13 | 978 |
| 987 | `material-obsidiana` | `obsidian-material` | Gráficas matemáticas | Material PBR obsidiana: color #14121c, rugosidad 0.12, metalicidad 0, Fresnel y brillo. | implementada-tanda-13 | tanda-13 | 979 |
| 988 | `material-perla` | `pearl-material` | Gráficas matemáticas | Material PBR perla: color #f4ead8, rugosidad 0.28, metalicidad 0, Fresnel y brillo. | implementada-tanda-13 | tanda-13 | 980 |
| 989 | `luz-amanecer` | `dawn-light` | Gráficas matemáticas | Luz de amanecer (#ffb37a): intensidad segun la hora, RGB, CSS y atenuacion por distancia. | implementada-tanda-13 | tanda-13 | 981 |
| 990 | `luz-manana` | `morning-light` | Gráficas matemáticas | Luz de manana (#ffe9c4): intensidad segun la hora, RGB, CSS y atenuacion por distancia. | implementada-tanda-13 | tanda-13 | 982 |
| 991 | `luz-mediodia` | `noon-light` | Gráficas matemáticas | Luz de mediodia (#ffffff): intensidad segun la hora, RGB, CSS y atenuacion por distancia. | implementada-tanda-13 | tanda-13 | 983 |
| 992 | `luz-tarde` | `afternoon-light` | Gráficas matemáticas | Luz de tarde (#ffd9a0): intensidad segun la hora, RGB, CSS y atenuacion por distancia. | implementada-tanda-13 | tanda-13 | 984 |
| 993 | `luz-atardecer` | `sunset-light` | Gráficas matemáticas | Luz de atardecer (#ff8a5c): intensidad segun la hora, RGB, CSS y atenuacion por distancia. | implementada-tanda-13 | tanda-13 | 985 |
| 994 | `luz-crepusculo` | `twilight-light` | Gráficas matemáticas | Luz de crepusculo (#7a7fc9): intensidad segun la hora, RGB, CSS y atenuacion por distancia. | implementada-tanda-13 | tanda-13 | 986 |
| 995 | `luz-noche` | `night-light` | Gráficas matemáticas | Luz de noche (#33406e): intensidad segun la hora, RGB, CSS y atenuacion por distancia. | implementada-tanda-13 | tanda-13 | 987 |
| 996 | `luz-tormenta` | `storm-light` | Gráficas matemáticas | Luz de tormenta (#8fa3b8): intensidad segun la hora, RGB, CSS y atenuacion por distancia. | implementada-tanda-13 | tanda-13 | 988 |
| 997 | `gradiente-amanecer` | `sunrise-gradient` | Gráficas matemáticas | Gradiente amanecer con 3 paradas: CSS, color en t, paradas y SVG. | implementada-tanda-13 | tanda-13 | 989 |
| 998 | `gradiente-oceano` | `ocean-gradient` | Gráficas matemáticas | Gradiente oceano con 3 paradas: CSS, color en t, paradas y SVG. | implementada-tanda-13 | tanda-13 | 990 |
| 999 | `gradiente-bosque` | `forest-gradient` | Gráficas matemáticas | Gradiente bosque con 3 paradas: CSS, color en t, paradas y SVG. | implementada-tanda-13 | tanda-13 | 991 |
| 1000 | `gradiente-desierto` | `desert-gradient` | Gráficas matemáticas | Gradiente desierto con 3 paradas: CSS, color en t, paradas y SVG. | implementada-tanda-13 | tanda-13 | 992 |
| 1001 | `gradiente-aurora` | `aurora-gradient` | Gráficas matemáticas | Gradiente aurora con 3 paradas: CSS, color en t, paradas y SVG. | implementada-tanda-13 | tanda-13 | 993 |
| 1002 | `gradiente-lava` | `lava-gradient` | Gráficas matemáticas | Gradiente lava con 3 paradas: CSS, color en t, paradas y SVG. | implementada-tanda-13 | tanda-13 | 994 |
| 1003 | `gradiente-hielo` | `ice-gradient` | Gráficas matemáticas | Gradiente hielo con 3 paradas: CSS, color en t, paradas y SVG. | implementada-tanda-13 | tanda-13 | 995 |
| 1004 | `gradiente-atardecer-rosa` | `pink-sunset-gradient` | Gráficas matemáticas | Gradiente atardecer-rosa con 3 paradas: CSS, color en t, paradas y SVG. | implementada-tanda-13 | tanda-13 | 996 |
| 1005 | `textura-vetas-marmol` | `marble-veins-texture` | Gráficas matemáticas | Textura por formula vetas-marmol: valor en (x,y), color, mosaico y normal aproximada. | implementada-tanda-13 | tanda-13 | 997 |
| 1006 | `textura-anillos-madera` | `wood-rings-texture` | Gráficas matemáticas | Textura por formula anillos-madera: valor en (x,y), color, mosaico y normal aproximada. | implementada-tanda-13 | tanda-13 | 998 |
| 1007 | `textura-grano-arena` | `sand-grain-texture` | Gráficas matemáticas | Textura por formula grano-arena: valor en (x,y), color, mosaico y normal aproximada. | implementada-tanda-13 | tanda-13 | 999 |
| 1008 | `textura-nube-suave` | `soft-cloud-texture` | Gráficas matemáticas | Textura por formula nube-suave: valor en (x,y), color, mosaico y normal aproximada. | implementada-tanda-13 | tanda-13 | 1000 |
| 1009 | `textura-lava-fluida` | `flowing-lava-texture` | Gráficas matemáticas | Textura por formula lava-fluida: valor en (x,y), color, mosaico y normal aproximada. | implementada-tanda-13 | tanda-13 | 1001 |
| 1010 | `textura-cristal-hielo` | `ice-crystal-texture` | Gráficas matemáticas | Textura por formula cristal-hielo: valor en (x,y), color, mosaico y normal aproximada. | implementada-tanda-13 | tanda-13 | 1002 |
| 1011 | `textura-tejido-tela` | `woven-fabric-texture` | Gráficas matemáticas | Textura por formula tejido-tela: valor en (x,y), color, mosaico y normal aproximada. | implementada-tanda-13 | tanda-13 | 1003 |
| 1012 | `textura-piedra-rugosa` | `rough-stone-texture` | Gráficas matemáticas | Textura por formula piedra-rugosa: valor en (x,y), color, mosaico y normal aproximada. | implementada-tanda-13 | tanda-13 | 1004 |
| 1013 | `proyeccion-perspectiva` | `perspective-projection` | Gráficas matemáticas | Proyeccion perspectiva (FOV 60): proyectar puntos 3D, FOV horizontal y distancia de encuadre. | implementada-tanda-13 | tanda-13 | 1005 |
| 1014 | `proyeccion-ortografica` | `orthographic-projection` | Gráficas matemáticas | Proyeccion ortografica (FOV 0): proyectar puntos 3D, FOV horizontal y distancia de encuadre. | implementada-tanda-13 | tanda-13 | 1006 |
| 1015 | `proyeccion-isometrica` | `isometric-projection` | Gráficas matemáticas | Proyeccion isometrica (FOV 0): proyectar puntos 3D, FOV horizontal y distancia de encuadre. | implementada-tanda-13 | tanda-13 | 1007 |
| 1016 | `proyeccion-ojo-pez` | `fisheye-projection` | Gráficas matemáticas | Proyeccion ojo-pez (FOV 180): proyectar puntos 3D, FOV horizontal y distancia de encuadre. | implementada-tanda-13 | tanda-13 | 1008 |
| 1017 | `proyeccion-panoramica` | `panoramic-projection` | Gráficas matemáticas | Proyeccion panoramica (FOV 120): proyectar puntos 3D, FOV horizontal y distancia de encuadre. | implementada-tanda-13 | tanda-13 | 1009 |
| 1018 | `dado-d3` | `d3-die` | Juegos | Dado de 3 caras: probabilidad exacta, al menos k, media y varianza. | implementada-tanda-13 | tanda-13 | 1010 |
| 1019 | `dado-d4` | `d4-die` | Juegos | Dado de 4 caras: probabilidad exacta, al menos k, media y varianza. | implementada-tanda-13 | tanda-13 | 1011 |
| 1020 | `dado-d6` | `d6-die` | Juegos | Dado de 6 caras: probabilidad exacta, al menos k, media y varianza. | implementada-tanda-13 | tanda-13 | 1012 |
| 1021 | `dado-d8` | `d8-die` | Juegos | Dado de 8 caras: probabilidad exacta, al menos k, media y varianza. | implementada-tanda-13 | tanda-13 | 1013 |
| 1022 | `dado-d10` | `d10-die` | Juegos | Dado de 10 caras: probabilidad exacta, al menos k, media y varianza. | implementada-tanda-13 | tanda-13 | 1014 |
| 1023 | `dado-d12` | `d12-die` | Juegos | Dado de 12 caras: probabilidad exacta, al menos k, media y varianza. | implementada-tanda-13 | tanda-13 | 1015 |
| 1024 | `dado-d20` | `d20-die` | Juegos | Dado de 20 caras: probabilidad exacta, al menos k, media y varianza. | implementada-tanda-13 | tanda-13 | 1016 |
| 1025 | `dado-d30` | `d30-die` | Juegos | Dado de 30 caras: probabilidad exacta, al menos k, media y varianza. | implementada-tanda-13 | tanda-13 | 1017 |
| 1026 | `xp-guerrero` | `warrior-xp` | Juegos | Curva de experiencia del guerrero: XP por nivel (base 100, exponente 1.55), total y nivel segun XP. | implementada-tanda-13 | tanda-13 | 1018 |
| 1027 | `xp-mago` | `mage-xp` | Juegos | Curva de experiencia del mago: XP por nivel (base 90, exponente 1.65), total y nivel segun XP. | implementada-tanda-13 | tanda-13 | 1019 |
| 1028 | `xp-arquero` | `archer-xp` | Juegos | Curva de experiencia del arquero: XP por nivel (base 95, exponente 1.58), total y nivel segun XP. | implementada-tanda-13 | tanda-13 | 1020 |
| 1029 | `xp-sanador` | `healer-xp` | Juegos | Curva de experiencia del sanador: XP por nivel (base 85, exponente 1.6), total y nivel segun XP. | implementada-tanda-13 | tanda-13 | 1021 |
| 1030 | `xp-explorador` | `explorer-xp` | Juegos | Curva de experiencia del explorador: XP por nivel (base 80, exponente 1.5), total y nivel segun XP. | implementada-tanda-13 | tanda-13 | 1022 |
| 1031 | `xp-alquimista` | `alchemist-xp` | Juegos | Curva de experiencia del alquimista: XP por nivel (base 88, exponente 1.62), total y nivel segun XP. | implementada-tanda-13 | tanda-13 | 1023 |
| 1032 | `xp-bardo` | `bard-xp` | Juegos | Curva de experiencia del bardo: XP por nivel (base 82, exponente 1.52), total y nivel segun XP. | implementada-tanda-13 | tanda-13 | 1024 |
| 1033 | `xp-guardian` | `guardian-xp` | Juegos | Curva de experiencia del guardian: XP por nivel (base 110, exponente 1.57), total y nivel segun XP. | implementada-tanda-13 | tanda-13 | 1025 |
| 1034 | `xp-invocador` | `summoner-xp` | Juegos | Curva de experiencia del invocador: XP por nivel (base 92, exponente 1.66), total y nivel segun XP. | implementada-tanda-13 | tanda-13 | 1026 |
| 1035 | `xp-artesano` | `crafter-xp` | Juegos | Curva de experiencia del artesano: XP por nivel (base 75, exponente 1.48), total y nivel segun XP. | implementada-tanda-13 | tanda-13 | 1027 |
| 1036 | `enemigo-lobo-ceniza` | `ash-wolf-enemy` | Juegos | Enemigo original lobo-ceniza: estadisticas, vida, dano y recompensa escalando por nivel. | implementada-tanda-13 | tanda-13 | 1028 |
| 1037 | `enemigo-golem-sal` | `salt-golem-enemy` | Juegos | Enemigo original golem-sal: estadisticas, vida, dano y recompensa escalando por nivel. | implementada-tanda-13 | tanda-13 | 1029 |
| 1038 | `enemigo-sombra-rio` | `river-shadow-enemy` | Juegos | Enemigo original sombra-rio: estadisticas, vida, dano y recompensa escalando por nivel. | implementada-tanda-13 | tanda-13 | 1030 |
| 1039 | `enemigo-arana-cristal` | `crystal-spider-enemy` | Juegos | Enemigo original arana-cristal: estadisticas, vida, dano y recompensa escalando por nivel. | implementada-tanda-13 | tanda-13 | 1031 |
| 1040 | `enemigo-cuervo-hueso` | `bone-raven-enemy` | Juegos | Enemigo original cuervo-hueso: estadisticas, vida, dano y recompensa escalando por nivel. | implementada-tanda-13 | tanda-13 | 1032 |
| 1041 | `enemigo-sapo-lava` | `lava-toad-enemy` | Juegos | Enemigo original sapo-lava: estadisticas, vida, dano y recompensa escalando por nivel. | implementada-tanda-13 | tanda-13 | 1033 |
| 1042 | `enemigo-espectro-faro` | `lighthouse-wraith-enemy` | Juegos | Enemigo original espectro-faro: estadisticas, vida, dano y recompensa escalando por nivel. | implementada-tanda-13 | tanda-13 | 1034 |
| 1043 | `enemigo-tortuga-coraza` | `shell-turtle-enemy` | Juegos | Enemigo original tortuga-coraza: estadisticas, vida, dano y recompensa escalando por nivel. | implementada-tanda-13 | tanda-13 | 1035 |
| 1044 | `enemigo-murcielago-cueva` | `cave-bat-enemy` | Juegos | Enemigo original murcielago-cueva: estadisticas, vida, dano y recompensa escalando por nivel. | implementada-tanda-13 | tanda-13 | 1036 |
| 1045 | `enemigo-serpiente-duna` | `dune-serpent-enemy` | Juegos | Enemigo original serpiente-duna: estadisticas, vida, dano y recompensa escalando por nivel. | implementada-tanda-13 | tanda-13 | 1037 |
| 1046 | `enemigo-cangrejo-magma` | `magma-crab-enemy` | Juegos | Enemigo original cangrejo-magma: estadisticas, vida, dano y recompensa escalando por nivel. | implementada-tanda-13 | tanda-13 | 1038 |
| 1047 | `enemigo-buho-vigia` | `watch-owl-enemy` | Juegos | Enemigo original buho-vigia: estadisticas, vida, dano y recompensa escalando por nivel. | implementada-tanda-13 | tanda-13 | 1039 |
| 1048 | `jefe-reina-bruma` | `mist-queen-boss` | Juegos | Jefe original reina-bruma: estadisticas por nivel, fases segun vida restante y ataque especial. | implementada-tanda-13 | tanda-13 | 1040 |
| 1049 | `jefe-rey-salitre` | `saltpeter-king-boss` | Juegos | Jefe original rey-salitre: estadisticas por nivel, fases segun vida restante y ataque especial. | implementada-tanda-13 | tanda-13 | 1041 |
| 1050 | `jefe-corazon-volcan` | `volcano-heart-boss` | Juegos | Jefe original corazon-volcan: estadisticas por nivel, fases segun vida restante y ataque especial. | implementada-tanda-13 | tanda-13 | 1042 |
| 1051 | `jefe-guardian-faro` | `lighthouse-keeper-boss` | Juegos | Jefe original guardian-faro: estadisticas por nivel, fases segun vida restante y ataque especial. | implementada-tanda-13 | tanda-13 | 1043 |
| 1052 | `jefe-madre-raices` | `root-mother-boss` | Juegos | Jefe original madre-raices: estadisticas por nivel, fases segun vida restante y ataque especial. | implementada-tanda-13 | tanda-13 | 1044 |
| 1053 | `jefe-espejo-vacio` | `void-mirror-boss` | Juegos | Jefe original espejo-vacio: estadisticas por nivel, fases segun vida restante y ataque especial. | implementada-tanda-13 | tanda-13 | 1045 |
| 1054 | `arma-espada-corta` | `short-sword-weapon` | Juegos | Arma espada-corta: dano por nivel contra defensa, DPS, critico y dano esperado. | implementada-tanda-13 | tanda-13 | 1046 |
| 1055 | `arma-espada-larga` | `long-sword-weapon` | Juegos | Arma espada-larga: dano por nivel contra defensa, DPS, critico y dano esperado. | implementada-tanda-13 | tanda-13 | 1047 |
| 1056 | `arma-hacha-guerra` | `war-axe-weapon` | Juegos | Arma hacha-guerra: dano por nivel contra defensa, DPS, critico y dano esperado. | implementada-tanda-13 | tanda-13 | 1048 |
| 1057 | `arma-lanza` | `spear-weapon` | Juegos | Arma lanza: dano por nivel contra defensa, DPS, critico y dano esperado. | implementada-tanda-13 | tanda-13 | 1049 |
| 1058 | `arma-arco-largo` | `longbow-weapon` | Juegos | Arma arco-largo: dano por nivel contra defensa, DPS, critico y dano esperado. | implementada-tanda-13 | tanda-13 | 1050 |
| 1059 | `arma-ballesta` | `crossbow-weapon` | Juegos | Arma ballesta: dano por nivel contra defensa, DPS, critico y dano esperado. | implementada-tanda-13 | tanda-13 | 1051 |
| 1060 | `arma-daga` | `dagger-weapon` | Juegos | Arma daga: dano por nivel contra defensa, DPS, critico y dano esperado. | implementada-tanda-13 | tanda-13 | 1052 |
| 1061 | `arma-maza` | `mace-weapon` | Juegos | Arma maza: dano por nivel contra defensa, DPS, critico y dano esperado. | implementada-tanda-13 | tanda-13 | 1053 |
| 1062 | `arma-baston-arcano` | `arcane-staff-weapon` | Juegos | Arma baston-arcano: dano por nivel contra defensa, DPS, critico y dano esperado. | implementada-tanda-13 | tanda-13 | 1054 |
| 1063 | `arma-cimitarra` | `scimitar-weapon` | Juegos | Arma cimitarra: dano por nivel contra defensa, DPS, critico y dano esperado. | implementada-tanda-13 | tanda-13 | 1055 |
| 1064 | `armadura-tela` | `cloth-armor` | Juegos | Armadura de tela: defensa por nivel, reduccion de dano, dano recibido y peso. | implementada-tanda-13 | tanda-13 | 1056 |
| 1065 | `armadura-cuero` | `leather-armor` | Juegos | Armadura de cuero: defensa por nivel, reduccion de dano, dano recibido y peso. | implementada-tanda-13 | tanda-13 | 1057 |
| 1066 | `armadura-escamas` | `scale-armor` | Juegos | Armadura de escamas: defensa por nivel, reduccion de dano, dano recibido y peso. | implementada-tanda-13 | tanda-13 | 1058 |
| 1067 | `armadura-malla` | `chainmail-armor` | Juegos | Armadura de malla: defensa por nivel, reduccion de dano, dano recibido y peso. | implementada-tanda-13 | tanda-13 | 1059 |
| 1068 | `armadura-placas` | `plate-armor` | Juegos | Armadura de placas: defensa por nivel, reduccion de dano, dano recibido y peso. | implementada-tanda-13 | tanda-13 | 1060 |
| 1069 | `armadura-obsidiana` | `obsidian-armor` | Juegos | Armadura de obsidiana: defensa por nivel, reduccion de dano, dano recibido y peso. | implementada-tanda-13 | tanda-13 | 1061 |
| 1070 | `pocion-vida` | `health-potion` | Juegos | Pocion de vida: efecto y precio por nivel, duracion y cuando puede reusarse. | implementada-tanda-13 | tanda-13 | 1062 |
| 1071 | `pocion-mana` | `mana-potion` | Juegos | Pocion de mana: efecto y precio por nivel, duracion y cuando puede reusarse. | implementada-tanda-13 | tanda-13 | 1063 |
| 1072 | `pocion-velocidad` | `speed-potion` | Juegos | Pocion de velocidad: efecto y precio por nivel, duracion y cuando puede reusarse. | implementada-tanda-13 | tanda-13 | 1064 |
| 1073 | `pocion-fuerza` | `strength-potion` | Juegos | Pocion de fuerza: efecto y precio por nivel, duracion y cuando puede reusarse. | implementada-tanda-13 | tanda-13 | 1065 |
| 1074 | `pocion-escudo` | `shield-potion` | Juegos | Pocion de escudo: efecto y precio por nivel, duracion y cuando puede reusarse. | implementada-tanda-13 | tanda-13 | 1066 |
| 1075 | `pocion-antidoto` | `antidote-potion` | Juegos | Pocion de antidoto: efecto y precio por nivel, duracion y cuando puede reusarse. | implementada-tanda-13 | tanda-13 | 1067 |
| 1076 | `hechizo-fuego` | `fire-spell` | Juegos | Hechizo de fuego: dano por nivel contra resistencia, costo de mana y DPS con efecto continuo. | implementada-tanda-14 | tanda-14 | 1068 |
| 1077 | `hechizo-hielo` | `ice-spell` | Juegos | Hechizo de hielo: dano por nivel contra resistencia, costo de mana y DPS con efecto continuo. | implementada-tanda-14 | tanda-14 | 1069 |
| 1078 | `hechizo-rayo` | `lightning-spell` | Juegos | Hechizo de rayo: dano por nivel contra resistencia, costo de mana y DPS con efecto continuo. | implementada-tanda-14 | tanda-14 | 1070 |
| 1079 | `hechizo-tierra` | `earth-spell` | Juegos | Hechizo de tierra: dano por nivel contra resistencia, costo de mana y DPS con efecto continuo. | implementada-tanda-14 | tanda-14 | 1071 |
| 1080 | `hechizo-agua` | `water-spell` | Juegos | Hechizo de agua: dano por nivel contra resistencia, costo de mana y DPS con efecto continuo. | implementada-tanda-14 | tanda-14 | 1072 |
| 1081 | `hechizo-viento` | `wind-spell` | Juegos | Hechizo de viento: dano por nivel contra resistencia, costo de mana y DPS con efecto continuo. | implementada-tanda-14 | tanda-14 | 1073 |
| 1082 | `hechizo-luz` | `light-spell` | Juegos | Hechizo de luz: dano por nivel contra resistencia, costo de mana y DPS con efecto continuo. | implementada-tanda-14 | tanda-14 | 1074 |
| 1083 | `hechizo-sombra` | `shadow-spell` | Juegos | Hechizo de sombra: dano por nivel contra resistencia, costo de mana y DPS con efecto continuo. | implementada-tanda-14 | tanda-14 | 1075 |
| 1084 | `rareza-comun` | `common-rarity` | Juegos | Rareza comun: probabilidad 0.55, multiplicadores de estadisticas y precio, y color. | implementada-tanda-14 | tanda-14 | 1076 |
| 1085 | `rareza-poco-comun` | `uncommon-rarity` | Juegos | Rareza poco-comun: probabilidad 0.25, multiplicadores de estadisticas y precio, y color. | implementada-tanda-14 | tanda-14 | 1077 |
| 1086 | `rareza-rara` | `rare-rarity` | Juegos | Rareza rara: probabilidad 0.12, multiplicadores de estadisticas y precio, y color. | implementada-tanda-14 | tanda-14 | 1078 |
| 1087 | `rareza-epica` | `epic-rarity` | Juegos | Rareza epica: probabilidad 0.055, multiplicadores de estadisticas y precio, y color. | implementada-tanda-14 | tanda-14 | 1079 |
| 1088 | `rareza-legendaria` | `legendary-rarity` | Juegos | Rareza legendaria: probabilidad 0.02, multiplicadores de estadisticas y precio, y color. | implementada-tanda-14 | tanda-14 | 1080 |
| 1089 | `rareza-mitica` | `mythic-rarity` | Juegos | Rareza mitica: probabilidad 0.005, multiplicadores de estadisticas y precio, y color. | implementada-tanda-14 | tanda-14 | 1081 |
| 1090 | `botin-cofre` | `chest-loot` | Juegos | Tabla de botin de cofre por pesos: probabilidad de cada premio y valor esperado. | implementada-tanda-14 | tanda-14 | 1082 |
| 1091 | `botin-jefe` | `boss-loot` | Juegos | Tabla de botin de jefe por pesos: probabilidad de cada premio y valor esperado. | implementada-tanda-14 | tanda-14 | 1083 |
| 1092 | `botin-mazmorra` | `dungeon-loot` | Juegos | Tabla de botin de mazmorra por pesos: probabilidad de cada premio y valor esperado. | implementada-tanda-14 | tanda-14 | 1084 |
| 1093 | `mision-caza` | `hunt-quest` | Juegos | Mision de caza: objetivo, recompensa y progreso segun nivel del jugador. | implementada-tanda-14 | tanda-14 | 1085 |
| 1094 | `mision-recoleccion` | `gathering-quest` | Juegos | Mision de recoleccion: objetivo, recompensa y progreso segun nivel del jugador. | implementada-tanda-14 | tanda-14 | 1086 |
| 1095 | `mision-escolta` | `escort-quest` | Juegos | Mision de escolta: objetivo, recompensa y progreso segun nivel del jugador. | implementada-tanda-14 | tanda-14 | 1087 |
| 1096 | `mision-entrega` | `delivery-quest` | Juegos | Mision de entrega: objetivo, recompensa y progreso segun nivel del jugador. | implementada-tanda-14 | tanda-14 | 1088 |
| 1097 | `mision-exploracion` | `exploration-quest` | Juegos | Mision de exploracion: objetivo, recompensa y progreso segun nivel del jugador. | implementada-tanda-14 | tanda-14 | 1089 |
| 1098 | `mision-defensa` | `defense-quest` | Juegos | Mision de defensa: objetivo, recompensa y progreso segun nivel del jugador. | implementada-tanda-14 | tanda-14 | 1090 |
| 1099 | `logro-combate` | `combat-achievement` | Juegos | Logros de combate por umbrales [10, 50, 200, 1000]: nivel alcanzado, siguiente meta y puntos. | implementada-tanda-14 | tanda-14 | 1091 |
| 1100 | `logro-exploracion` | `exploration-achievement` | Juegos | Logros de exploracion por umbrales [5, 25, 100, 300]: nivel alcanzado, siguiente meta y puntos. | implementada-tanda-14 | tanda-14 | 1092 |
| 1101 | `logro-coleccion` | `collection-achievement` | Juegos | Logros de coleccion por umbrales [10, 40, 120, 400]: nivel alcanzado, siguiente meta y puntos. | implementada-tanda-14 | tanda-14 | 1093 |
| 1102 | `logro-velocidad` | `speed-achievement` | Juegos | Logros de velocidad por umbrales [1, 5, 20, 60]: nivel alcanzado, siguiente meta y puntos. | implementada-tanda-14 | tanda-14 | 1094 |
| 1103 | `logro-artesania` | `crafting-achievement` | Juegos | Logros de artesania por umbrales [5, 30, 150, 600]: nivel alcanzado, siguiente meta y puntos. | implementada-tanda-14 | tanda-14 | 1095 |
| 1104 | `puntuacion-beisbol` | `baseball-scoring` | Juegos | Puntuacion de beisbol: puntos por eventos ['carrera', 'jonron', 'ponche'], ganador, diferencia y empate. | implementada-tanda-14 | tanda-14 | 1096 |
| 1105 | `puntuacion-tenis` | `tennis-scoring` | Juegos | Puntuacion de tenis: puntos por eventos ['juego', 'set', 'ace'], ganador, diferencia y empate. | implementada-tanda-14 | tanda-14 | 1097 |
| 1106 | `puntuacion-voleibol` | `volleyball-scoring` | Juegos | Puntuacion de voleibol: puntos por eventos ['punto', 'bloqueo', 'saque_directo'], ganador, diferencia y empate. | implementada-tanda-14 | tanda-14 | 1098 |
| 1107 | `puntuacion-poker` | `poker-scoring` | Juegos | Puntuacion de poker: puntos por eventos ['pareja', 'trio', 'escalera', 'color', 'full', 'poker'], ganador, diferencia y empate. | implementada-tanda-14 | tanda-14 | 1099 |
| 1108 | `puntuacion-blackjack` | `blackjack-scoring` | Juegos | Puntuacion de blackjack: puntos por eventos ['natural', 'ganada', 'empate'], ganador, diferencia y empate. | implementada-tanda-14 | tanda-14 | 1100 |
| 1109 | `puntuacion-bolos` | `bowling-scoring` | Juegos | Puntuacion de bolos: puntos por eventos ['chuza', 'semipleno', 'tiro'], ganador, diferencia y empate. | implementada-tanda-14 | tanda-14 | 1101 |
| 1110 | `generador-nivel-bosque` | `forest-level-generator` | Juegos | Generador de niveles de bosque con semilla: mapa reproducible, conteos, dificultad y recursos. | implementada-tanda-14 | tanda-14 | 1102 |
| 1111 | `generador-nivel-desierto` | `desert-level-generator` | Juegos | Generador de niveles de desierto con semilla: mapa reproducible, conteos, dificultad y recursos. | implementada-tanda-14 | tanda-14 | 1103 |
| 1112 | `generador-nivel-nieve` | `snow-level-generator` | Juegos | Generador de niveles de nieve con semilla: mapa reproducible, conteos, dificultad y recursos. | implementada-tanda-14 | tanda-14 | 1104 |
| 1113 | `generador-nivel-volcan` | `volcano-level-generator` | Juegos | Generador de niveles de volcan con semilla: mapa reproducible, conteos, dificultad y recursos. | implementada-tanda-14 | tanda-14 | 1105 |
| 1114 | `generador-nivel-playa` | `beach-level-generator` | Juegos | Generador de niveles de playa con semilla: mapa reproducible, conteos, dificultad y recursos. | implementada-tanda-14 | tanda-14 | 1106 |
| 1115 | `generador-nivel-cueva` | `cave-level-generator` | Juegos | Generador de niveles de cueva con semilla: mapa reproducible, conteos, dificultad y recursos. | implementada-tanda-14 | tanda-14 | 1107 |
| 1116 | `generador-nivel-pantano` | `swamp-level-generator` | Juegos | Generador de niveles de pantano con semilla: mapa reproducible, conteos, dificultad y recursos. | implementada-tanda-14 | tanda-14 | 1108 |
| 1117 | `palabras-animales-domesticos` | `domestic-animals-words` | Educación | Vocabulario español-inglés de animales domésticos: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1109 |
| 1118 | `palabras-animales-salvajes` | `wild-animals-words` | Educación | Vocabulario español-inglés de animales salvajes: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1110 |
| 1119 | `palabras-aves` | `birds-words` | Educación | Vocabulario español-inglés de aves: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1111 |
| 1120 | `palabras-peces` | `fish-words` | Educación | Vocabulario español-inglés de peces: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1112 |
| 1121 | `palabras-insectos` | `insects-words` | Educación | Vocabulario español-inglés de insectos: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1113 |
| 1122 | `palabras-frutas` | `fruits-words` | Educación | Vocabulario español-inglés de frutas: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1114 |
| 1123 | `palabras-vegetales` | `vegetables-words` | Educación | Vocabulario español-inglés de vegetales: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1115 |
| 1124 | `palabras-comidas` | `foods-words` | Educación | Vocabulario español-inglés de comidas: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1116 |
| 1125 | `palabras-bebidas` | `drinks-words` | Educación | Vocabulario español-inglés de bebidas: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1117 |
| 1126 | `palabras-cuerpo` | `body-words` | Educación | Vocabulario español-inglés de partes del cuerpo: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1118 |
| 1127 | `palabras-ropa` | `clothing-words` | Educación | Vocabulario español-inglés de ropa: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1119 |
| 1128 | `palabras-habitaciones-casa` | `house-rooms-words` | Educación | Vocabulario español-inglés de habitaciones de la casa: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1120 |
| 1129 | `palabras-utiles-escuela` | `school-supplies-words` | Educación | Vocabulario español-inglés de útiles de la escuela: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1121 |
| 1130 | `palabras-transporte` | `transportation-words` | Educación | Vocabulario español-inglés de transporte: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1122 |
| 1131 | `palabras-profesiones` | `professions-words` | Educación | Vocabulario español-inglés de profesiones: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1123 |
| 1132 | `palabras-clima` | `weather-words` | Educación | Vocabulario español-inglés de clima: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1124 |
| 1133 | `palabras-naturaleza` | `nature-words` | Educación | Vocabulario español-inglés de naturaleza: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1125 |
| 1134 | `palabras-deportes` | `sports-words` | Educación | Vocabulario español-inglés de deportes: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1126 |
| 1135 | `palabras-instrumentos` | `instruments-words` | Educación | Vocabulario español-inglés de instrumentos musicales: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1127 |
| 1136 | `palabras-tecnologia-basica` | `basic-technology-words` | Educación | Vocabulario español-inglés de tecnología básica: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1128 |
| 1137 | `palabras-emociones` | `emotions-words` | Educación | Vocabulario español-inglés de emociones: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1129 |
| 1138 | `palabras-familia` | `family-words` | Educación | Vocabulario español-inglés de familia: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1130 |
| 1139 | `palabras-dias-y-meses` | `days-and-months-words` | Educación | Vocabulario español-inglés de días y meses: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1131 |
| 1140 | `palabras-herramientas` | `tools-words` | Educación | Vocabulario español-inglés de herramientas: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1132 |
| 1141 | `palabras-mar-y-playa` | `sea-and-beach-words` | Educación | Vocabulario español-inglés de mar y playa: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1133 |
| 1142 | `palabras-granja` | `farm-words` | Educación | Vocabulario español-inglés de granja: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1134 |
| 1143 | `palabras-espacio` | `space-words` | Educación | Vocabulario español-inglés de espacio: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1135 |
| 1144 | `palabras-colores-basicos` | `basic-colors-words` | Educación | Vocabulario español-inglés de colores básicos: 10 palabras, traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1136 |
| 1145 | `verbos-irregulares-ingles` | `irregular-english-verbs` | Educación | Pasado irregular en inglés: 10 verbos comunes con traducción y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1137 |
| 1146 | `antonimos` | `antonyms` | Educación | Antónimos en español: 10 pares opuestos con quiz con semilla. | implementada-tanda-14 | tanda-14 | 1138 |
| 1147 | `tabla-del-2` | `times-table-2` | Educación | Tabla de multiplicar del 2: filas, múltiplos y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1139 |
| 1148 | `tabla-del-3` | `times-table-3` | Educación | Tabla de multiplicar del 3: filas, múltiplos y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1140 |
| 1149 | `tabla-del-4` | `times-table-4` | Educación | Tabla de multiplicar del 4: filas, múltiplos y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1141 |
| 1150 | `tabla-del-5` | `times-table-5` | Educación | Tabla de multiplicar del 5: filas, múltiplos y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1142 |
| 1151 | `tabla-del-6` | `times-table-6` | Educación | Tabla de multiplicar del 6: filas, múltiplos y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1143 |
| 1152 | `tabla-del-7` | `times-table-7` | Educación | Tabla de multiplicar del 7: filas, múltiplos y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1144 |
| 1153 | `tabla-del-8` | `times-table-8` | Educación | Tabla de multiplicar del 8: filas, múltiplos y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1145 |
| 1154 | `tabla-del-9` | `times-table-9` | Educación | Tabla de multiplicar del 9: filas, múltiplos y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1146 |
| 1155 | `tabla-del-10` | `times-table-10` | Educación | Tabla de multiplicar del 10: filas, múltiplos y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1147 |
| 1156 | `planeta-mercurio` | `planet-mercury` | Educación | Datos reales de Mercurio: distancia, radio, lunas, período y peso según su gravedad. | implementada-tanda-14 | tanda-14 | 1148 |
| 1157 | `planeta-venus` | `planet-venus` | Educación | Datos reales de Venus: distancia, radio, lunas, período y peso según su gravedad. | implementada-tanda-14 | tanda-14 | 1149 |
| 1158 | `planeta-tierra` | `planet-earth` | Educación | Datos reales de Tierra: distancia, radio, lunas, período y peso según su gravedad. | implementada-tanda-14 | tanda-14 | 1150 |
| 1159 | `planeta-marte` | `planet-mars` | Educación | Datos reales de Marte: distancia, radio, lunas, período y peso según su gravedad. | implementada-tanda-14 | tanda-14 | 1151 |
| 1160 | `planeta-jupiter` | `planet-jupiter` | Educación | Datos reales de Júpiter: distancia, radio, lunas, período y peso según su gravedad. | implementada-tanda-14 | tanda-14 | 1152 |
| 1161 | `planeta-saturno` | `planet-saturn` | Educación | Datos reales de Saturno: distancia, radio, lunas, período y peso según su gravedad. | implementada-tanda-14 | tanda-14 | 1153 |
| 1162 | `planeta-urano` | `planet-uranus` | Educación | Datos reales de Urano: distancia, radio, lunas, período y peso según su gravedad. | implementada-tanda-14 | tanda-14 | 1154 |
| 1163 | `planeta-neptuno` | `planet-neptune` | Educación | Datos reales de Neptuno: distancia, radio, lunas, período y peso según su gravedad. | implementada-tanda-14 | tanda-14 | 1155 |
| 1164 | `capitales-caribe` | `caribbean-capitals` | Educación | Capitales de el Caribe: 10 países con su capital y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1156 |
| 1165 | `capitales-norte-y-centroamerica` | `north-and-central-america-capitals` | Educación | Capitales de Norte y Centroamérica: 10 países con su capital y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1157 |
| 1166 | `capitales-america-del-sur` | `south-america-capitals` | Educación | Capitales de América del Sur: 10 países con su capital y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1158 |
| 1167 | `capitales-europa` | `europe-capitals` | Educación | Capitales de Europa: 10 países con su capital y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1159 |
| 1168 | `capitales-asia` | `asia-capitals` | Educación | Capitales de Asia: 10 países con su capital y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1160 |
| 1169 | `capitales-africa` | `africa-capitals` | Educación | Capitales de África: 10 países con su capital y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1161 |
| 1170 | `municipios-metro-pr` | `metro-pr-municipalities` | Educación | Municipios de la región metro de Puerto Rico: lista real, búsqueda y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1162 |
| 1171 | `municipios-norte-pr` | `north-pr-municipalities` | Educación | Municipios de la región norte de Puerto Rico: lista real, búsqueda y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1163 |
| 1172 | `municipios-oeste-pr` | `west-pr-municipalities` | Educación | Municipios de la región oeste de Puerto Rico: lista real, búsqueda y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1164 |
| 1173 | `municipios-sur-pr` | `south-pr-municipalities` | Educación | Municipios de la región sur de Puerto Rico: lista real, búsqueda y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1165 |
| 1174 | `municipios-este-pr` | `east-pr-municipalities` | Educación | Municipios de la región este de Puerto Rico: lista real, búsqueda y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1166 |
| 1175 | `municipios-centro-pr` | `central-pr-municipalities` | Educación | Municipios de la región centro de Puerto Rico: lista real, búsqueda y quiz con semilla. | implementada-tanda-14 | tanda-14 | 1167 |
| 1176 | `elementos-ligeros` | `light-elements` | Educación | Elementos químicos ligeros: símbolo y número atómico correctos, con quiz con semilla. | implementada-tanda-15 | tanda-15 | 1168 |
| 1177 | `elementos-comunes` | `common-elements` | Educación | Elementos químicos comunes: símbolo y número atómico correctos, con quiz con semilla. | implementada-tanda-15 | tanda-15 | 1169 |
| 1178 | `elementos-metales-conocidos` | `well-known-metals` | Educación | Elementos químicos metales conocidos: símbolo y número atómico correctos, con quiz con semilla. | implementada-tanda-15 | tanda-15 | 1170 |
| 1179 | `elementos-gases-nobles` | `noble-gases` | Educación | Elementos químicos gases nobles: símbolo y número atómico correctos, con quiz con semilla. | implementada-tanda-15 | tanda-15 | 1171 |
| 1180 | `elementos-halogenos` | `halogens` | Educación | Elementos químicos halógenos: símbolo y número atómico correctos, con quiz con semilla. | implementada-tanda-15 | tanda-15 | 1172 |
| 1181 | `elementos-alcalinos` | `alkali-metals` | Educación | Elementos químicos metales alcalinos: símbolo y número atómico correctos, con quiz con semilla. | implementada-tanda-15 | tanda-15 | 1173 |
| 1182 | `elementos-alcalinoterreos` | `alkaline-earth-metals` | Educación | Elementos químicos metales alcalinotérreos: símbolo y número atómico correctos, con quiz con semilla. | implementada-tanda-15 | tanda-15 | 1174 |
| 1183 | `elementos-metaloides` | `metalloids` | Educación | Elementos químicos metaloides: símbolo y número atómico correctos, con quiz con semilla. | implementada-tanda-15 | tanda-15 | 1175 |
| 1184 | `acorde-do-mayor` | `c-major-chord` | Educación | Acorde de Do mayor: notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1176 |
| 1185 | `acorde-do-menor` | `c-minor-chord` | Educación | Acorde de Do menor: notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1177 |
| 1186 | `acorde-re-mayor` | `d-major-chord` | Educación | Acorde de Re mayor: notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1178 |
| 1187 | `acorde-re-menor` | `d-minor-chord` | Educación | Acorde de Re menor: notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1179 |
| 1188 | `acorde-mi-mayor` | `e-major-chord` | Educación | Acorde de Mi mayor: notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1180 |
| 1189 | `acorde-mi-menor` | `e-minor-chord` | Educación | Acorde de Mi menor: notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1181 |
| 1190 | `acorde-fa-mayor` | `f-major-chord` | Educación | Acorde de Fa mayor: notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1182 |
| 1191 | `acorde-fa-menor` | `f-minor-chord` | Educación | Acorde de Fa menor: notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1183 |
| 1192 | `acorde-sol-mayor` | `g-major-chord` | Educación | Acorde de Sol mayor: notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1184 |
| 1193 | `acorde-sol-menor` | `g-minor-chord` | Educación | Acorde de Sol menor: notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1185 |
| 1194 | `acorde-la-mayor` | `a-major-chord` | Educación | Acorde de La mayor: notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1186 |
| 1195 | `acorde-la-menor` | `a-minor-chord` | Educación | Acorde de La menor: notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1187 |
| 1196 | `acorde-si-mayor` | `b-major-chord` | Educación | Acorde de Si mayor: notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1188 |
| 1197 | `acorde-si-menor` | `b-minor-chord` | Educación | Acorde de Si menor: notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1189 |
| 1198 | `escala-do-mayor` | `c-major-scale` | Educación | Escala de Do mayor: 7 notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1190 |
| 1199 | `escala-re-mayor` | `d-major-scale` | Educación | Escala de Re mayor: 7 notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1191 |
| 1200 | `escala-mi-mayor` | `e-major-scale` | Educación | Escala de Mi mayor: 7 notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1192 |
| 1201 | `escala-fa-mayor` | `f-major-scale` | Educación | Escala de Fa mayor: 7 notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1193 |
| 1202 | `escala-sol-mayor` | `g-major-scale` | Educación | Escala de Sol mayor: 7 notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1194 |
| 1203 | `escala-la-mayor` | `a-major-scale` | Educación | Escala de La mayor: 7 notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1195 |
| 1204 | `escala-si-mayor` | `b-major-scale` | Educación | Escala de Si mayor: 7 notas, frecuencias por fórmula e intervalos. | implementada-tanda-15 | tanda-15 | 1196 |
| 1205 | `ejercicios-sumas` | `addition-exercises` | Educación | Generador de ejercicios de sumas con semilla y respuesta verificable. | implementada-tanda-15 | tanda-15 | 1197 |
| 1206 | `ejercicios-restas` | `subtraction-exercises` | Educación | Generador de ejercicios de restas con semilla y respuesta verificable. | implementada-tanda-15 | tanda-15 | 1198 |
| 1207 | `ejercicios-multiplicaciones` | `multiplication-exercises` | Educación | Generador de ejercicios de multiplicaciones con semilla y respuesta verificable. | implementada-tanda-15 | tanda-15 | 1199 |
| 1208 | `ejercicios-divisiones` | `division-exercises` | Educación | Generador de ejercicios de divisiones exactas con semilla y respuesta verificable. | implementada-tanda-15 | tanda-15 | 1200 |
| 1209 | `ejercicios-fracciones` | `fraction-exercises` | Educación | Generador de ejercicios de suma de fracciones con igual denominador con semilla y respuesta verificable. | implementada-tanda-15 | tanda-15 | 1201 |
| 1210 | `ejercicios-porcentajes` | `percentage-exercises` | Educación | Generador de ejercicios de porcentajes con semilla y respuesta verificable. | implementada-tanda-15 | tanda-15 | 1202 |
| 1211 | `ejercicios-ecuaciones` | `equation-exercises` | Educación | Generador de ejercicios de ecuaciones de un paso con semilla y respuesta verificable. | implementada-tanda-15 | tanda-15 | 1203 |
| 1212 | `ejercicios-geometria` | `geometry-exercises` | Educación | Generador de ejercicios de área de rectángulos con semilla y respuesta verificable. | implementada-tanda-15 | tanda-15 | 1204 |
| 1213 | `ejercicios-potencias` | `power-exercises` | Educación | Generador de ejercicios de potencias con semilla y respuesta verificable. | implementada-tanda-15 | tanda-15 | 1205 |
| 1214 | `ejercicios-raices` | `root-exercises` | Educación | Generador de ejercicios de raíces cuadradas exactas con semilla y respuesta verificable. | implementada-tanda-15 | tanda-15 | 1206 |
| 1215 | `ejercicios-promedios` | `average-exercises` | Educación | Generador de ejercicios de promedios de tres números con semilla y respuesta verificable. | implementada-tanda-15 | tanda-15 | 1207 |
| 1216 | `ejercicios-secuencias` | `sequence-exercises` | Educación | Generador de ejercicios de secuencias aritméticas con semilla y respuesta verificable. | implementada-tanda-15 | tanda-15 | 1208 |
| 1217 | `sla-99` | `sla-99-percent` | Nube | Nivel SLA 99%: minutos de inactividad permitidos por mes y año y presupuesto de error. | implementada-tanda-15 | tanda-15 | 1209 |
| 1218 | `sla-99-5` | `sla-99-5-percent` | Nube | Nivel SLA 99.5%: minutos de inactividad permitidos por mes y año y presupuesto de error. | implementada-tanda-15 | tanda-15 | 1210 |
| 1219 | `sla-99-9` | `sla-99-9-percent` | Nube | Nivel SLA 99.9%: minutos de inactividad permitidos por mes y año y presupuesto de error. | implementada-tanda-15 | tanda-15 | 1211 |
| 1220 | `sla-99-95` | `sla-99-95-percent` | Nube | Nivel SLA 99.95%: minutos de inactividad permitidos por mes y año y presupuesto de error. | implementada-tanda-15 | tanda-15 | 1212 |
| 1221 | `sla-99-99` | `sla-99-99-percent` | Nube | Nivel SLA 99.99%: minutos de inactividad permitidos por mes y año y presupuesto de error. | implementada-tanda-15 | tanda-15 | 1213 |
| 1222 | `sla-99-999` | `sla-99-999-percent` | Nube | Nivel SLA 99.999%: minutos de inactividad permitidos por mes y año y presupuesto de error. | implementada-tanda-15 | tanda-15 | 1214 |
| 1223 | `costo-servidor-pequeno` | `small-server-cost` | Nube | Costo de servidor pequeño: precio de ejemplo parametrizable y estimación mensual y anual. | implementada-tanda-15 | tanda-15 | 1215 |
| 1224 | `costo-servidor-mediano` | `medium-server-cost` | Nube | Costo de servidor mediano: precio de ejemplo parametrizable y estimación mensual y anual. | implementada-tanda-15 | tanda-15 | 1216 |
| 1225 | `costo-servidor-grande` | `large-server-cost` | Nube | Costo de servidor grande: precio de ejemplo parametrizable y estimación mensual y anual. | implementada-tanda-15 | tanda-15 | 1217 |
| 1226 | `costo-base-datos` | `database-cost` | Nube | Costo de base de datos administrada: precio de ejemplo parametrizable y estimación mensual y anual. | implementada-tanda-15 | tanda-15 | 1218 |
| 1227 | `costo-almacenamiento-objetos` | `object-storage-cost` | Nube | Costo de almacenamiento de objetos: precio de ejemplo parametrizable y estimación mensual y anual. | implementada-tanda-15 | tanda-15 | 1219 |
| 1228 | `costo-transferencia-salida` | `egress-cost` | Nube | Costo de transferencia de salida: precio de ejemplo parametrizable y estimación mensual y anual. | implementada-tanda-15 | tanda-15 | 1220 |
| 1229 | `costo-balanceador` | `load-balancer-cost` | Nube | Costo de balanceador de carga: precio de ejemplo parametrizable y estimación mensual y anual. | implementada-tanda-15 | tanda-15 | 1221 |
| 1230 | `costo-cache` | `cache-cost` | Nube | Costo de cache administrada: precio de ejemplo parametrizable y estimación mensual y anual. | implementada-tanda-15 | tanda-15 | 1222 |
| 1231 | `costo-funciones-sin-servidor` | `serverless-functions-cost` | Nube | Costo de funciones sin servidor: precio de ejemplo parametrizable y estimación mensual y anual. | implementada-tanda-15 | tanda-15 | 1223 |
| 1232 | `despliegue-azul-verde` | `blue-green-deployment` | Nube | Estrategia de despliegue azul-verde: pasos, porcentaje de tráfico por paso y riesgo. | implementada-tanda-15 | tanda-15 | 1224 |
| 1233 | `despliegue-canario` | `canary-deployment` | Nube | Estrategia de despliegue canario: pasos, porcentaje de tráfico por paso y riesgo. | implementada-tanda-15 | tanda-15 | 1225 |
| 1234 | `despliegue-progresivo` | `progressive-deployment` | Nube | Estrategia de despliegue progresivo: pasos, porcentaje de tráfico por paso y riesgo. | implementada-tanda-15 | tanda-15 | 1226 |
| 1235 | `despliegue-recrear` | `recreate-deployment` | Nube | Estrategia de despliegue recrear: pasos, porcentaje de tráfico por paso y riesgo. | implementada-tanda-15 | tanda-15 | 1227 |
| 1236 | `despliegue-sombra` | `shadow-deployment` | Nube | Estrategia de despliegue sombra: pasos, porcentaje de tráfico por paso y riesgo. | implementada-tanda-15 | tanda-15 | 1228 |
| 1237 | `despliegue-con-banderas` | `feature-flag-deployment` | Nube | Estrategia de despliegue con banderas de función: pasos, porcentaje de tráfico por paso y riesgo. | implementada-tanda-15 | tanda-15 | 1229 |
| 1238 | `escalado-por-cpu` | `cpu-based-scaling` | Nube | Escalado automático por uso de CPU: objetivo 70, réplicas necesarias y enfriamiento. | implementada-tanda-15 | tanda-15 | 1230 |
| 1239 | `escalado-por-memoria` | `memory-based-scaling` | Nube | Escalado automático por uso de memoria: objetivo 75, réplicas necesarias y enfriamiento. | implementada-tanda-15 | tanda-15 | 1231 |
| 1240 | `escalado-por-cola` | `queue-based-scaling` | Nube | Escalado automático por profundidad de cola por réplica: objetivo 100, réplicas necesarias y enfriamiento. | implementada-tanda-15 | tanda-15 | 1232 |
| 1241 | `escalado-por-peticiones` | `request-based-scaling` | Nube | Escalado automático por peticiones por segundo por réplica: objetivo 500, réplicas necesarias y enfriamiento. | implementada-tanda-15 | tanda-15 | 1233 |
| 1242 | `escalado-por-latencia` | `latency-based-scaling` | Nube | Escalado automático por latencia en ms: objetivo 300, réplicas necesarias y enfriamiento. | implementada-tanda-15 | tanda-15 | 1234 |
| 1243 | `escalado-por-errores` | `error-based-scaling` | Nube | Escalado automático por tasa de errores en %: objetivo 1, réplicas necesarias y enfriamiento. | implementada-tanda-15 | tanda-15 | 1235 |
| 1244 | `balanceo-round-robin` | `round-robin-balancing` | Nube | Balanceo round robin (turnos): elegir servidor y simular la distribución de peticiones. | implementada-tanda-15 | tanda-15 | 1236 |
| 1245 | `balanceo-menos-conexiones` | `least-connections-balancing` | Nube | Balanceo menos conexiones: elegir servidor y simular la distribución de peticiones. | implementada-tanda-15 | tanda-15 | 1237 |
| 1246 | `balanceo-hash-ip` | `ip-hash-balancing` | Nube | Balanceo hash de IP: elegir servidor y simular la distribución de peticiones. | implementada-tanda-15 | tanda-15 | 1238 |
| 1247 | `balanceo-ponderado` | `weighted-balancing` | Nube | Balanceo ponderado por pesos: elegir servidor y simular la distribución de peticiones. | implementada-tanda-15 | tanda-15 | 1239 |
| 1248 | `balanceo-aleatorio-con-semilla` | `seeded-random-balancing` | Nube | Balanceo aleatorio con semilla: elegir servidor y simular la distribución de peticiones. | implementada-tanda-15 | tanda-15 | 1240 |
| 1249 | `balanceo-menor-latencia` | `least-latency-balancing` | Nube | Balanceo menor latencia: elegir servidor y simular la distribución de peticiones. | implementada-tanda-15 | tanda-15 | 1241 |
| 1250 | `estrategia-cache-aside` | `cache-aside-strategy` | Nube | Estrategia de cache cache-aside: operaciones, lecturas a base de datos y latencia media según aciertos. | implementada-tanda-15 | tanda-15 | 1242 |
| 1251 | `cache-lectura-directa` | `read-through-cache` | Nube | Estrategia de cache lectura directa (read-through): operaciones, lecturas a base de datos y latencia media según aciertos. | implementada-tanda-15 | tanda-15 | 1243 |
| 1252 | `cache-escritura-directa` | `write-through-cache` | Nube | Estrategia de cache escritura directa (write-through): operaciones, lecturas a base de datos y latencia media según aciertos. | implementada-tanda-15 | tanda-15 | 1244 |
| 1253 | `cache-escritura-diferida` | `write-back-cache` | Nube | Estrategia de cache escritura diferida (write-back): operaciones, lecturas a base de datos y latencia media según aciertos. | implementada-tanda-15 | tanda-15 | 1245 |
| 1254 | `cache-escritura-alrededor` | `write-around-cache` | Nube | Estrategia de cache escritura alrededor (write-around): operaciones, lecturas a base de datos y latencia media según aciertos. | implementada-tanda-15 | tanda-15 | 1246 |
| 1255 | `cache-con-ttl` | `ttl-cache` | Nube | Estrategia de cache cache con TTL: operaciones, lecturas a base de datos y latencia media según aciertos. | implementada-tanda-15 | tanda-15 | 1247 |
| 1256 | `respaldo-completo` | `full-backup` | Nube | Respaldo completo: espacio total según copias y cambios, y tiempo de restauración. | implementada-tanda-15 | tanda-15 | 1248 |
| 1257 | `respaldo-incremental` | `incremental-backup` | Nube | Respaldo incremental: espacio total según copias y cambios, y tiempo de restauración. | implementada-tanda-15 | tanda-15 | 1249 |
| 1258 | `respaldo-diferencial` | `differential-backup` | Nube | Respaldo diferencial: espacio total según copias y cambios, y tiempo de restauración. | implementada-tanda-15 | tanda-15 | 1250 |
| 1259 | `respaldo-espejo` | `mirror-backup` | Nube | Respaldo espejo: espacio total según copias y cambios, y tiempo de restauración. | implementada-tanda-15 | tanda-15 | 1251 |
| 1260 | `respaldo-3-2-1` | `backup-3-2-1` | Nube | Respaldo 3-2-1: espacio total según copias y cambios, y tiempo de restauración. | implementada-tanda-15 | tanda-15 | 1252 |
| 1261 | `respaldo-instantaneas` | `snapshot-backup` | Nube | Respaldo instantáneas: espacio total según copias y cambios, y tiempo de restauración. | implementada-tanda-15 | tanda-15 | 1253 |
| 1262 | `metrica-latencia-p95` | `p95-latency-metric` | Nube | Métrica de latencia p95: umbrales de aviso (300 ms) y crítico (800 ms). | implementada-tanda-15 | tanda-15 | 1254 |
| 1263 | `metrica-tasa-errores` | `error-rate-metric` | Nube | Métrica de tasa de errores: umbrales de aviso (1 %) y crítico (5 %). | implementada-tanda-15 | tanda-15 | 1255 |
| 1264 | `metrica-uso-cpu-servidor` | `server-cpu-metric` | Nube | Métrica de uso de CPU del servidor: umbrales de aviso (70 %) y crítico (90 %). | implementada-tanda-15 | tanda-15 | 1256 |
| 1265 | `metrica-uso-memoria-servidor` | `server-memory-metric` | Nube | Métrica de uso de memoria del servidor: umbrales de aviso (75 %) y crítico (90 %). | implementada-tanda-15 | tanda-15 | 1257 |
| 1266 | `metrica-uso-disco` | `disk-usage-metric` | Nube | Métrica de uso de disco: umbrales de aviso (80 %) y crítico (95 %). | implementada-tanda-15 | tanda-15 | 1258 |
| 1267 | `metrica-conexiones-activas` | `active-connections-metric` | Nube | Métrica de conexiones activas: umbrales de aviso (800 conexiones) y crítico (1000 conexiones). | implementada-tanda-15 | tanda-15 | 1259 |
| 1268 | `metrica-profundidad-cola` | `queue-depth-metric` | Nube | Métrica de profundidad de cola: umbrales de aviso (100 mensajes) y crítico (1000 mensajes). | implementada-tanda-15 | tanda-15 | 1260 |
| 1269 | `metrica-peticiones-por-segundo` | `requests-per-second-metric` | Nube | Métrica de peticiones por segundo contra capacidad: umbrales de aviso (800 rps) y crítico (1000 rps). | implementada-tanda-15 | tanda-15 | 1261 |
| 1270 | `metrica-saturacion-hilos` | `thread-saturation-metric` | Nube | Métrica de saturación de hilos: umbrales de aviso (70 %) y crítico (90 %). | implementada-tanda-15 | tanda-15 | 1262 |
| 1271 | `metrica-tiempo-respuesta-db` | `db-response-time-metric` | Nube | Métrica de tiempo de respuesta de la base de datos: umbrales de aviso (100 ms) y crítico (500 ms). | implementada-tanda-15 | tanda-15 | 1263 |
| 1272 | `cola-fifo` | `fifo-queue` | Nube | Cola FIFO (primero en entrar, primero en salir): encolar, desencolar y ordenar mensajes de forma pura. | implementada-tanda-15 | tanda-15 | 1264 |
| 1273 | `cola-de-prioridad` | `priority-queue` | Nube | Cola de prioridad: encolar, desencolar y ordenar mensajes de forma pura. | implementada-tanda-15 | tanda-15 | 1265 |
| 1274 | `cola-con-retraso` | `delay-queue` | Nube | Cola con retraso: encolar, desencolar y ordenar mensajes de forma pura. | implementada-tanda-15 | tanda-15 | 1266 |
| 1275 | `cola-de-muertos` | `dead-letter-queue` | Nube | Cola de mensajes muertos: encolar, desencolar y ordenar mensajes de forma pura. | implementada-tanda-15 | tanda-15 | 1267 |
| 1276 | `cola-publicacion-suscripcion` | `pub-sub-queue` | Nube | Cola publicación-suscripción: encolar, desencolar y ordenar mensajes de forma pura. | implementada-tanda-16 | tanda-16 | 1268 |
| 1277 | `cola-por-lotes` | `batch-queue` | Nube | Cola por lotes: encolar, desencolar y ordenar mensajes de forma pura. | implementada-tanda-16 | tanda-16 | 1269 |
| 1278 | `limite-por-minuto` | `per-minute-limit` | Nube | Límite de peticiones por minuto: 100 por ventana de 60 segundos, restantes y reinicio. | implementada-tanda-16 | tanda-16 | 1270 |
| 1279 | `limite-por-hora` | `per-hour-limit` | Nube | Límite de peticiones por hora: 1000 por ventana de 3600 segundos, restantes y reinicio. | implementada-tanda-16 | tanda-16 | 1271 |
| 1280 | `limite-por-dia` | `per-day-limit` | Nube | Límite de peticiones por día: 10000 por ventana de 86400 segundos, restantes y reinicio. | implementada-tanda-16 | tanda-16 | 1272 |
| 1281 | `limite-ventana-deslizante` | `sliding-window-limit` | Nube | Límite de peticiones de ventana deslizante: 100 por ventana de 60 segundos, restantes y reinicio. | implementada-tanda-16 | tanda-16 | 1273 |
| 1282 | `limite-cubeta-tokens` | `token-bucket-limit` | Nube | Límite de peticiones de cubeta de tokens: 50 por ventana de 60 segundos, restantes y reinicio. | implementada-tanda-16 | tanda-16 | 1274 |
| 1283 | `limite-cubeta-fugas` | `leaky-bucket-limit` | Nube | Límite de peticiones de cubeta con fugas: 20 por ventana de 60 segundos, restantes y reinicio. | implementada-tanda-16 | tanda-16 | 1275 |
| 1284 | `region-norte-nube` | `north-cloud-region` | Nube | Región norte genérica: 3 zonas y latencia estimada por distancia. | implementada-tanda-16 | tanda-16 | 1276 |
| 1285 | `region-sur-nube` | `south-cloud-region` | Nube | Región sur genérica: 2 zonas y latencia estimada por distancia. | implementada-tanda-16 | tanda-16 | 1277 |
| 1286 | `region-este-nube` | `east-cloud-region` | Nube | Región este genérica: 3 zonas y latencia estimada por distancia. | implementada-tanda-16 | tanda-16 | 1278 |
| 1287 | `region-oeste-nube` | `west-cloud-region` | Nube | Región oeste genérica: 3 zonas y latencia estimada por distancia. | implementada-tanda-16 | tanda-16 | 1279 |
| 1288 | `region-central-nube` | `central-cloud-region` | Nube | Región central genérica: 2 zonas y latencia estimada por distancia. | implementada-tanda-16 | tanda-16 | 1280 |
| 1289 | `multirregion` | `multi-region-setup` | Nube | Despliegue multirregión: 9 zonas entre regiones y latencia estimada por distancia. | implementada-tanda-16 | tanda-16 | 1281 |
| 1290 | `cabeceras-seguridad` | `security-headers` | Nube | Cabeceras de seguridad HTTP recomendadas y puntaje de un conjunto dado. | implementada-tanda-16 | tanda-16 | 1282 |
| 1291 | `politica-contrasenas` | `password-policy` | Nube | Política de contraseñas: evaluar largo, mayúsculas, números y símbolos. | implementada-tanda-16 | tanda-16 | 1283 |
| 1292 | `expiracion-tokens` | `token-expiration` | Nube | Expiración de tokens: vigencia, tiempo restante y cuándo renovar. | implementada-tanda-16 | tanda-16 | 1284 |
| 1293 | `rotacion-claves` | `key-rotation` | Nube | Rotación de claves: cuándo rotar según días desde la última rotación. | implementada-tanda-16 | tanda-16 | 1285 |
| 1294 | `cifrado-en-transito` | `encryption-in-transit` | Nube | Cifrado en tránsito: URLs seguras, TLS mínimo y puertos seguros por servicio. | implementada-tanda-16 | tanda-16 | 1286 |
| 1295 | `lista-permitidos-ip` | `ip-allowlist` | Nube | Lista de IPs permitidas: verificar, agregar y quitar direcciones o prefijos. | implementada-tanda-16 | tanda-16 | 1287 |
| 1296 | `presupuesto-mensual-nube` | `monthly-cloud-budget` | Nube | Presupuesto mensual de nube con alerta al 80% y proyección a fin de mes. | implementada-tanda-16 | tanda-16 | 1288 |
| 1297 | `alerta-gasto-50-porciento` | `spend-alert-50-percent` | Nube | Alerta de gasto al llegar al 50% del presupuesto. | implementada-tanda-16 | tanda-16 | 1289 |
| 1298 | `alerta-gasto-80-porciento` | `spend-alert-80-percent` | Nube | Alerta de gasto al llegar al 80% del presupuesto. | implementada-tanda-16 | tanda-16 | 1290 |
| 1299 | `alerta-gasto-100-porciento` | `spend-alert-100-percent` | Nube | Alerta de gasto al llegar al 100% del presupuesto. | implementada-tanda-16 | tanda-16 | 1291 |
| 1300 | `pronostico-gasto-nube` | `cloud-spend-forecast` | Nube | Pronóstico de gasto de nube según el ritmo diario del mes. | implementada-tanda-16 | tanda-16 | 1292 |
| 1301 | `alerta-anomalia-costo` | `cost-anomaly-alert` | Nube | Alerta de anomalía: gasto contra el promedio, aviso al 120% y crítico al 150%. | implementada-tanda-16 | tanda-16 | 1293 |
| 1302 | `reintento-exponencial` | `exponential-retry` | Nube | Reintentos con espera exponencial: espera por intento y espera total en milisegundos. | implementada-tanda-16 | tanda-16 | 1294 |
| 1303 | `reintento-lineal` | `linear-retry` | Nube | Reintentos con espera lineal: espera por intento y espera total en milisegundos. | implementada-tanda-16 | tanda-16 | 1295 |
| 1304 | `reintento-fijo` | `fixed-retry` | Nube | Reintentos con espera fijo: espera por intento y espera total en milisegundos. | implementada-tanda-16 | tanda-16 | 1296 |
| 1305 | `reintento-con-variacion` | `jitter-retry` | Nube | Reintentos con espera exponencial con variación (jitter): espera por intento y espera total en milisegundos. | implementada-tanda-16 | tanda-16 | 1297 |
| 1306 | `cortocircuito` | `circuit-breaker` | Nube | Cortocircuito: abrir cuando la tasa de fallos supera el umbral y tiempo de enfriamiento. | implementada-tanda-16 | tanda-16 | 1298 |
| 1307 | `tiempo-espera-servicio` | `service-timeout` | Nube | Tiempo de espera de servicio: límite recomendado desde el p95 y presupuesto total. | implementada-tanda-16 | tanda-16 | 1299 |
| 1308 | `chequeo-salud` | `health-check` | Nube | Chequeo de salud: evaluar dependencias, listar las que fallan y puntaje. | implementada-tanda-16 | tanda-16 | 1300 |
| 1309 | `sonda-listo` | `readiness-probe` | Nube | Sonda de listo: dependencias y migraciones listas antes de recibir tráfico. | implementada-tanda-16 | tanda-16 | 1301 |
| 1310 | `sonda-vivo` | `liveness-probe` | Nube | Sonda de vivo: el proceso responde y no está atascado. | implementada-tanda-16 | tanda-16 | 1302 |
| 1311 | `drenaje-conexiones` | `connection-draining` | Nube | Drenaje de conexiones: tiempo para vaciar conexiones antes de apagar. | implementada-tanda-16 | tanda-16 | 1303 |
| 1312 | `apagado-ordenado` | `graceful-shutdown` | Nube | Apagado ordenado: pasos correctos y tiempo máximo de gracia. | implementada-tanda-16 | tanda-16 | 1304 |
| 1313 | `versionado-api-url` | `url-api-versioning` | Nube | Versionado de API por URL: extraer y construir rutas /vN/. | implementada-tanda-16 | tanda-16 | 1305 |
| 1314 | `versionado-api-cabecera` | `header-api-versioning` | Nube | Versionado de API por cabecera Accept-Version. | implementada-tanda-16 | tanda-16 | 1306 |
| 1315 | `deprecacion-api` | `api-deprecation` | Nube | Deprecación de API: días restantes hasta el retiro y aviso para clientes. | implementada-tanda-16 | tanda-16 | 1307 |
| 1316 | `medidas-cocina` | `kitchen-measures` | Núcleo | Cocina: tazas, cucharadas y mililitros. | implementada-tanda-16 | tanda-16 | 1308 |
| 1317 | `medidas-hogar` | `home-measures` | Núcleo | Hogar: pies, pulgadas, yardas y metros. | implementada-tanda-16 | tanda-16 | 1309 |
| 1318 | `temperatura-cotidiana` | `everyday-temperature` | Núcleo | Temperatura diaria y de horno entre Celsius y Fahrenheit. | implementada-tanda-16 | tanda-16 | 1310 |
| 1319 | `tiempo-cocina` | `cooking-time` | Núcleo | Tiempos de cocina: minutos, horas y cocción por libra. | implementada-tanda-16 | tanda-16 | 1311 |
| 1320 | `porcentajes-cotidianos` | `everyday-percents` | Núcleo | Porcentajes de todos los días: parte, total y cambio. | implementada-tanda-16 | tanda-16 | 1312 |
| 1321 | `proporciones-receta` | `recipe-ratios` | Núcleo | Escalar recetas por porciones sin perder la proporción. | implementada-tanda-16 | tanda-16 | 1313 |
| 1322 | `velocidad-viaje` | `travel-speed` | Núcleo | Velocidad y tiempo de viaje en carretera. | implementada-tanda-16 | tanda-16 | 1314 |
| 1323 | `consumo-gasolina` | `fuel-consumption` | Núcleo | Consumo de gasolina: millas por galón y costo del viaje. | implementada-tanda-16 | tanda-16 | 1315 |
| 1324 | `distancias-mapa` | `map-distances` | Núcleo | Distancia y rumbo entre dos puntos del mapa. | implementada-tanda-16 | tanda-16 | 1316 |
| 1325 | `coordenadas-gps` | `gps-coordinates` | Núcleo | Coordenadas GPS: decimal, grados-minutos-segundos y validez. | implementada-tanda-16 | tanda-16 | 1317 |
| 1326 | `reloj-24h` | `clock-24h` | Núcleo | Reloj de 12 y 24 horas y diferencia entre horas. | implementada-tanda-16 | tanda-16 | 1318 |
| 1327 | `calendario-lunar-practico` | `practical-lunar-calendar` | Núcleo | Luna práctica: edad, fase e iluminación aproximadas. | implementada-tanda-16 | tanda-16 | 1319 |
| 1328 | `amanecer-atardecer` | `sunrise-sunset-estimates` | Núcleo | Estimación solar: declinación, duración del día y mediodía. | implementada-tanda-16 | tanda-16 | 1320 |
| 1329 | `indice-calor` | `heat-index` | Núcleo | Índice de calor educativo según temperatura y humedad. | implementada-tanda-16 | tanda-16 | 1321 |
| 1330 | `sensacion-frio` | `wind-chill` | Núcleo | Sensación de frío por viento, fórmula general. | implementada-tanda-16 | tanda-16 | 1322 |
| 1331 | `punto-rocio` | `dew-point` | Núcleo | Punto de rocío y humedad relativa con fórmula de Magnus. | implementada-tanda-16 | tanda-16 | 1323 |
| 1332 | `lluvia-medidas` | `rain-measures` | Núcleo | Lluvia: pulgadas, milímetros y volumen recogido en un techo. | implementada-tanda-16 | tanda-16 | 1324 |
| 1333 | `viento-escala` | `wind-scale` | Núcleo | Viento: escala Beaufort y conversión de nudos. | implementada-tanda-16 | tanda-16 | 1325 |
| 1334 | `presion-atmosferica` | `air-pressure` | Núcleo | Presión atmosférica: hPa, pulgadas de mercurio y altitud. | implementada-tanda-16 | tanda-16 | 1326 |
| 1335 | `mareas-practicas` | `practical-tides` | Núcleo | Mareas con la regla de los doceavos entre pleamar y bajamar. | implementada-tanda-16 | tanda-16 | 1327 |
| 1336 | `fases-sueno` | `sleep-cycles` | Núcleo | Ciclos de sueño de 90 minutos para planificar despertar. | implementada-tanda-16 | tanda-16 | 1328 |
| 1337 | `hidratacion-diaria` | `daily-hydration` | Núcleo | Hidratación general educativa: mililitros por peso y vasos. | implementada-tanda-16 | tanda-16 | 1329 |
| 1338 | `pasos-actividad` | `step-activity` | Núcleo | Pasos diarios: distancia y calorías aproximadas al caminar. | implementada-tanda-16 | tanda-16 | 1330 |
| 1339 | `ritmo-corredor` | `running-pace` | Núcleo | Ritmo de corredor: paso por kilómetro y tiempo meta. | implementada-tanda-16 | tanda-16 | 1331 |
| 1340 | `energia-hogar` | `home-energy` | Núcleo | Energía del hogar: kWh, costo mensual y vatios. | implementada-tanda-16 | tanda-16 | 1332 |
| 1341 | `foto-exposicion` | `photo-exposure` | Gráficas matemáticas | Exposición fotográfica: valor EV y pasos de luz. | implementada-tanda-16 | tanda-16 | 1333 |
| 1342 | `foto-distancia-focal` | `focal-length` | Gráficas matemáticas | Distancia focal: ángulo de visión y factor de recorte. | implementada-tanda-16 | tanda-16 | 1334 |
| 1343 | `foto-profundidad-campo` | `depth-of-field` | Gráficas matemáticas | Profundidad de campo e hiperfocal aproximadas. | implementada-tanda-16 | tanda-16 | 1335 |
| 1344 | `foto-resolucion-impresion` | `print-resolution` | Gráficas matemáticas | Resolución para imprimir fotos en pulgadas y DPI. | implementada-tanda-16 | tanda-16 | 1336 |
| 1345 | `video-tasa-bits` | `video-bitrate` | Gráficas matemáticas | Video: tasa de bits, tamaño por minuto y tiempo de subida. | implementada-tanda-16 | tanda-16 | 1337 |
| 1346 | `video-resoluciones` | `video-resolutions` | Gráficas matemáticas | Resoluciones de video comunes: píxeles y relación de aspecto. | implementada-tanda-16 | tanda-16 | 1338 |
| 1347 | `pantalla-aspecto` | `screen-aspect` | Gráficas matemáticas | Relación de aspecto de pantallas y videos. | implementada-tanda-16 | tanda-16 | 1339 |
| 1348 | `color-rgb-hsl-practico` | `practical-rgb-hsl` | Gráficas matemáticas | Color práctico entre RGB, HSL y hexadecimal. | implementada-tanda-16 | tanda-16 | 1340 |
| 1349 | `texto-sobre-fondo` | `text-on-background` | Gráficas matemáticas | Legibilidad de texto sobre fondo con contraste WCAG. | implementada-tanda-16 | tanda-16 | 1341 |
| 1350 | `paleta-foto-temperatura` | `color-temperature` | Gráficas matemáticas | Temperatura de color en kelvin para foto y hogar. | implementada-tanda-16 | tanda-16 | 1342 |
| 1351 | `impresion-papel` | `paper-printing` | Gráficas matemáticas | Papel de impresión: tamaños comunes y área útil. | implementada-tanda-16 | tanda-16 | 1343 |
| 1352 | `foto-tamanos-redes` | `social-photo-sizes` | Gráficas matemáticas | Tamaños de imagen genéricos para redes sociales. | implementada-tanda-16 | tanda-16 | 1344 |
| 1353 | `miniatura-video` | `video-thumbnails` | Gráficas matemáticas | Miniaturas de video: tamaño, escala y zona segura. | implementada-tanda-16 | tanda-16 | 1345 |
| 1354 | `audio-niveles-db` | `audio-levels-db` | Gráficas matemáticas | Niveles de audio en decibeles y ganancia. | implementada-tanda-16 | tanda-16 | 1346 |
| 1355 | `audio-frecuencias-notas` | `note-frequencies` | Gráficas matemáticas | Frecuencia de notas musicales desde La 440 Hz. | implementada-tanda-16 | tanda-16 | 1347 |
| 1356 | `audio-muestreo` | `audio-sampling` | Gráficas matemáticas | Audio digital: tamaño WAV y tasa de bits. | implementada-tanda-16 | tanda-16 | 1348 |
| 1357 | `luz-lumenes-hogar` | `home-lumens` | Gráficas matemáticas | Iluminación del hogar: lúmenes por cuarto y LED equivalente. | implementada-tanda-16 | tanda-16 | 1349 |
| 1358 | `sombra-solar` | `solar-shadow` | Gráficas matemáticas | Largo de sombra según altura y ángulo del sol. | implementada-tanda-16 | tanda-16 | 1350 |
| 1359 | `cartel-letras` | `sign-lettering` | Gráficas matemáticas | Tamaño de letras de cartel según distancia de lectura. | implementada-tanda-16 | tanda-16 | 1351 |
| 1360 | `foto-encuadre-tercios` | `rule-of-thirds-framing` | Gráficas matemáticas | Encuadre por tercios: puntos y líneas guía. | implementada-tanda-16 | tanda-16 | 1352 |
| 1361 | `video-cuadros-segundo` | `video-frame-rates` | Gráficas matemáticas | Cuadros por segundo, duración y cámara lenta. | implementada-tanda-16 | tanda-16 | 1353 |
| 1362 | `imagen-peso-archivo` | `image-file-size` | Gráficas matemáticas | Peso estimado de imágenes según megapíxeles y formato. | implementada-tanda-16 | tanda-16 | 1354 |
| 1363 | `color-imprenta-cmyk` | `print-cmyk` | Gráficas matemáticas | Color de imprenta: RGB a CMYK en porcentajes. | implementada-tanda-16 | tanda-16 | 1355 |
| 1364 | `pantalla-ppi` | `screen-ppi` | Gráficas matemáticas | Densidad de pantalla en píxeles por pulgada. | implementada-tanda-16 | tanda-16 | 1356 |
| 1365 | `foto-regla-sunny16` | `sunny-16-rule` | Gráficas matemáticas | Regla Sunny 16 para exponer a pleno sol sin fotómetro. | implementada-tanda-16 | tanda-16 | 1357 |
| 1366 | `beisbol-estadisticas` | `baseball-stats` | Juegos | Béisbol: promedio, embasado y slugging. | implementada-tanda-16 | tanda-16 | 1358 |
| 1367 | `baloncesto-tiros` | `basketball-shooting` | Juegos | Baloncesto: porcentaje de tiros y tiro efectivo. | implementada-tanda-16 | tanda-16 | 1359 |
| 1368 | `futbol-puntos-liga` | `soccer-league-points` | Juegos | Liga de fútbol: puntos, diferencia de goles y forma. | implementada-tanda-16 | tanda-16 | 1360 |
| 1369 | `voleibol-marcador` | `volleyball-score` | Juegos | Voleibol: sets, puntos para ganar y rotación. | implementada-tanda-16 | tanda-16 | 1361 |
| 1370 | `tenis-marcador` | `tennis-score` | Juegos | Tenis: puntos del juego, sets y tiebreak. | implementada-tanda-16 | tanda-16 | 1362 |
| 1371 | `golf-handicap-practico` | `practical-golf-handicap` | Juegos | Golf práctico: golpes netos y diferencial. | implementada-tanda-16 | tanda-16 | 1363 |
| 1372 | `boliche-puntuacion` | `bowling-score` | Juegos | Boliche: puntuación completa por frames. | implementada-tanda-16 | tanda-16 | 1364 |
| 1373 | `domino-parejas-pr` | `pr-domino-pairs` | Juegos | Dominó en parejas estilo PR: puntos de la mano y meta. | implementada-tanda-16 | tanda-16 | 1365 |
| 1374 | `baraja-espanola-puntos` | `spanish-deck-points` | Juegos | Baraja española: puntos de brisca por carta. | implementada-tanda-16 | tanda-16 | 1366 |
| 1375 | `ajedrez-reloj` | `chess-clock` | Juegos | Reloj de ajedrez: tiempo por jugada e incremento. | implementada-tanda-16 | tanda-16 | 1367 |
| 1376 | `carrera-5k-plan` | `5k-race-plan` | Juegos | Plan 5K: parciales por kilómetro y ritmo meta. | implementada-tanda-17 | tanda-17 | 1368 |
| 1377 | `maraton-ritmos` | `marathon-pacing` | Juegos | Maratón: ritmo por milla y parciales de mitad. | implementada-tanda-17 | tanda-17 | 1369 |
| 1378 | `ciclismo-velocidad` | `cycling-speed` | Juegos | Ciclismo: desarrollo, cadencia y velocidad. | implementada-tanda-17 | tanda-17 | 1370 |
| 1379 | `natacion-ritmo` | `swimming-pace` | Juegos | Natación: ritmo por 100 metros y vueltas de piscina. | implementada-tanda-17 | tanda-17 | 1371 |
| 1380 | `boxeo-cronometro-asaltos` | `boxing-round-timer` | Juegos | Boxeo: asaltos, descansos y tiempo total de combate. | implementada-tanda-17 | tanda-17 | 1372 |
| 1381 | `artes-marciales-cinturones` | `martial-arts-belts` | Juegos | Cinturones de artes marciales: orden general de colores. | implementada-tanda-17 | tanda-17 | 1373 |
| 1382 | `pesca-medidas` | `fishing-measures` | Juegos | Pesca: línea, peso y largo en medidas comunes. | implementada-tanda-17 | tanda-17 | 1374 |
| 1383 | `senderismo-ruta` | `hiking-route` | Juegos | Senderismo: tiempo de ruta con la regla de Naismith. | implementada-tanda-17 | tanda-17 | 1375 |
| 1384 | `camping-equipo-peso` | `camping-gear-weight` | Juegos | Camping: peso de mochila y porcentaje del peso corporal. | implementada-tanda-17 | tanda-17 | 1376 |
| 1385 | `kayak-remada` | `kayak-paddling` | Juegos | Kayak: velocidad, tiempo de ruta y distancia. | implementada-tanda-17 | tanda-17 | 1377 |
| 1386 | `surf-olas-practico` | `practical-surf-waves` | Juegos | Surf práctico: altura de ola y energía aproximada. | implementada-tanda-17 | tanda-17 | 1378 |
| 1387 | `patineta-trucos-puntos` | `skateboard-trick-points` | Juegos | Patineta: promedio de jueces y mejor ronda. | implementada-tanda-17 | tanda-17 | 1379 |
| 1388 | `curva-niveles-rpg` | `rpg-level-curve` | Juegos | Curva de niveles RPG: experiencia por nivel y acumulado. | implementada-tanda-17 | tanda-17 | 1380 |
| 1389 | `llave-eliminacion-directa` | `single-elimination-bracket` | Juegos | Eliminación directa: rondas, partidos y byes. | implementada-tanda-17 | tanda-17 | 1381 |
| 1390 | `liga-calendario-partidos` | `league-fixture-rounds` | Juegos | Liga todos contra todos: rondas y partidos totales. | implementada-tanda-17 | tanda-17 | 1382 |
| 1391 | `calendario-contenido-redes` | `social-content-calendar` | Web y apps | Calendario de contenido: publicaciones por semana y mes. | implementada-tanda-17 | tanda-17 | 1383 |
| 1392 | `texto-redes-limites` | `social-text-limits` | Web y apps | Texto para redes: caracteres, palabras y hashtags. | implementada-tanda-17 | tanda-17 | 1384 |
| 1393 | `hashtags-utiles` | `hashtag-tools` | Web y apps | Hashtags limpios desde frases y listas. | implementada-tanda-17 | tanda-17 | 1385 |
| 1394 | `enlaces-codigo-corto` | `short-link-codes` | Web y apps | Códigos cortos para enlaces propios desde un número. | implementada-tanda-17 | tanda-17 | 1386 |
| 1395 | `formulario-solicitud-servicio` | `service-request-form` | Web y apps | Formulario de solicitud de servicio: campos y resumen. | implementada-tanda-17 | tanda-17 | 1387 |
| 1396 | `accesibilidad-lectura-web` | `web-reading-accessibility` | Web y apps | Lectura web accesible: fuente, interlineado y ancho de línea. | implementada-tanda-17 | tanda-17 | 1388 |
| 1397 | `accesibilidad-teclado` | `keyboard-accessibility` | Web y apps | Navegación por teclado: orden de foco y atajos claros. | implementada-tanda-17 | tanda-17 | 1389 |
| 1398 | `contraste-botones-web` | `web-button-contrast` | Web y apps | Contraste de botones web y texto grande accesible. | implementada-tanda-17 | tanda-17 | 1390 |
| 1399 | `imagenes-alt-texto` | `image-alt-text` | Web y apps | Texto alternativo de imágenes: largo y plantilla útil. | implementada-tanda-17 | tanda-17 | 1391 |
| 1400 | `video-subtitulos-tiempos` | `subtitle-timing` | Web y apps | Subtítulos: caracteres por segundo y duración de línea. | implementada-tanda-17 | tanda-17 | 1392 |
| 1401 | `audio-podcast-web` | `web-podcast-audio` | Web y apps | Podcast web: duración, tamaño y marcas de capítulo. | implementada-tanda-17 | tanda-17 | 1393 |
| 1402 | `boletin-correo-asuntos` | `email-newsletter-subjects` | Web y apps | Boletín por correo: asunto, preencabezado y largo ideal. | implementada-tanda-17 | tanda-17 | 1394 |
| 1403 | `pagina-aterrizaje-secciones` | `landing-page-sections` | Web y apps | Página de aterrizaje: secciones clave y orden sugerido. | implementada-tanda-17 | tanda-17 | 1395 |
| 1404 | `moderacion-comentarios-web` | `web-comment-moderation` | Web y apps | Moderación de comentarios con lista propia de palabras. | implementada-tanda-17 | tanda-17 | 1396 |
| 1405 | `reservas-mesa-web` | `web-table-reservations` | Web y apps | Reservas de mesa: cupo por turno y mesas necesarias. | implementada-tanda-17 | tanda-17 | 1397 |
| 1406 | `menu-restaurante-web` | `restaurant-menu-web` | Web y apps | Menú de restaurante web: precios, categorías y etiquetas. | implementada-tanda-17 | tanda-17 | 1398 |
| 1407 | `catalogo-productos-web` | `web-product-catalog` | Web y apps | Catálogo web: buscar, filtrar por precio y ordenar. | implementada-tanda-17 | tanda-17 | 1399 |
| 1408 | `opiniones-clientes-web` | `web-customer-reviews` | Web y apps | Opiniones de clientes: promedio y distribución de estrellas. | implementada-tanda-17 | tanda-17 | 1400 |
| 1409 | `preguntas-frecuentes-web` | `web-faq-tools` | Web y apps | Preguntas frecuentes: buscar respuesta por palabras clave. | implementada-tanda-17 | tanda-17 | 1401 |
| 1410 | `enlace-direccion-mapa` | `map-address-link` | Web y apps | Enlace de mapa desde una dirección escrita. | implementada-tanda-17 | tanda-17 | 1402 |
| 1411 | `enlace-mensaje-comercio` | `shop-message-link` | Web y apps | Enlace de mensaje para comercio con teléfono de PR. | implementada-tanda-17 | tanda-17 | 1403 |
| 1412 | `qr-contenido-practico` | `practical-qr-content` | Web y apps | Contenido para códigos QR: texto, wifi y contacto. | implementada-tanda-17 | tanda-17 | 1404 |
| 1413 | `vcard-contacto` | `contact-vcard` | Web y apps | Tarjeta de contacto vCard en texto listo para guardar. | implementada-tanda-17 | tanda-17 | 1405 |
| 1414 | `calendario-evento-web` | `web-event-calendar` | Web y apps | Evento de calendario en formato ICS desde la web. | implementada-tanda-17 | tanda-17 | 1406 |
| 1415 | `encuesta-rapida-web` | `quick-web-poll` | Web y apps | Encuesta rápida web: porcentajes y opción ganadora. | implementada-tanda-17 | tanda-17 | 1407 |
| 1416 | `finanzas-presupuesto-503020` | `budget-50-30-20` | Negocios | Presupuesto 50/30/20: necesidades, gustos y ahorro. | implementada-tanda-17 | tanda-17 | 1408 |
| 1417 | `finanzas-fondo-emergencia` | `emergency-fund-planner` | Negocios | Fondo de emergencia: meta por meses de gastos. | implementada-tanda-17 | tanda-17 | 1409 |
| 1418 | `finanzas-interes-compuesto` | `compound-interest` | Negocios | Interés compuesto con aportación mensual. | implementada-tanda-17 | tanda-17 | 1410 |
| 1419 | `finanzas-tarjeta-pago-minimo` | `card-minimum-payment` | Negocios | Tarjeta: meses para saldar pagando una cantidad fija. | implementada-tanda-17 | tanda-17 | 1411 |
| 1420 | `finanzas-credito-utilizacion` | `credit-utilization` | Negocios | Uso de crédito: porcentaje y pago para bajarlo. | implementada-tanda-17 | tanda-17 | 1412 |
| 1421 | `comercio-ivu-pr` | `puerto-rico-sales-tax` | Negocios | IVU de Puerto Rico: añadir, separar y total con impuesto. | implementada-tanda-17 | tanda-17 | 1413 |
| 1422 | `pago-movil-pr-registro` | `pr-mobile-payment-records` | Negocios | Registro de pagos móviles en PR: teléfono y referencia. | implementada-tanda-17 | tanda-17 | 1414 |
| 1423 | `comercio-precio-venta-local` | `local-selling-price` | Negocios | Precio de venta local desde costo y margen deseado. | implementada-tanda-17 | tanda-17 | 1415 |
| 1424 | `comercio-inventario-reorden` | `inventory-reorder-point` | Negocios | Inventario: punto de reorden y días de existencia. | implementada-tanda-17 | tanda-17 | 1416 |
| 1425 | `comercio-turnos-empleados-horas` | `employee-shift-hours` | Negocios | Horas de empleados por semana y horas extra. | implementada-tanda-17 | tanda-17 | 1417 |
| 1426 | `comercio-nomina-horas-extra` | `shop-overtime-pay` | Negocios | Pago de horas extra a tiempo y medio. | implementada-tanda-17 | tanda-17 | 1418 |
| 1427 | `cuenta-grupo-restaurante` | `restaurant-group-bill` | Negocios | Cuenta de grupo: dividir total, propina e IVU. | implementada-tanda-17 | tanda-17 | 1419 |
| 1428 | `finanzas-alquiler-vs-comprar` | `rent-vs-buy` | Negocios | Alquiler contra compra: costo simple en varios años. | implementada-tanda-17 | tanda-17 | 1420 |
| 1429 | `finanzas-auto-costo-milla` | `car-cost-per-mile` | Negocios | Costo del auto por milla: gasolina y mantenimiento. | implementada-tanda-17 | tanda-17 | 1421 |
| 1430 | `finanzas-seguro-deducible` | `insurance-deductible` | Negocios | Seguro: deducible, pago de la aseguradora y conveniencia. | implementada-tanda-17 | tanda-17 | 1422 |
| 1431 | `comercio-citas-recordatorio` | `appointment-reminders` | Negocios | Recordatorios de citas: cuándo avisar y texto listo. | implementada-tanda-17 | tanda-17 | 1423 |
| 1432 | `comercio-lista-espera` | `waitlist-tools` | Negocios | Lista de espera: posición y tiempo estimado. | implementada-tanda-17 | tanda-17 | 1424 |
| 1433 | `comercio-entrega-zonas-pr` | `pr-delivery-zones` | Negocios | Entregas locales: tarifa por distancia y envío gratis. | implementada-tanda-17 | tanda-17 | 1425 |
| 1434 | `horario-negocio-semana` | `shop-weekly-hours` | Negocios | Horario semanal del negocio: abierto ahora y horas totales. | implementada-tanda-17 | tanda-17 | 1426 |
| 1435 | `finanzas-metas-viaje` | `travel-savings-goal` | Negocios | Meta de viaje: ahorro semanal y diario. | implementada-tanda-17 | tanda-17 | 1427 |
| 1436 | `finanzas-deuda-bola-nieve` | `debt-snowball` | Negocios | Deudas bola de nieve: orden por balance menor. | implementada-tanda-17 | tanda-17 | 1428 |
| 1437 | `finanzas-deuda-avalancha` | `debt-avalanche` | Negocios | Deudas avalancha: orden por interés mayor. | implementada-tanda-17 | tanda-17 | 1429 |
| 1438 | `comercio-descuento-volumen` | `volume-discount-tiers` | Negocios | Descuento por volumen con niveles de cantidad. | implementada-tanda-17 | tanda-17 | 1430 |
| 1439 | `comercio-costo-receta-venta` | `recipe-cost-for-sale` | Negocios | Costo de receta para vender: por porción y precio sugerido. | implementada-tanda-17 | tanda-17 | 1431 |
| 1440 | `comercio-feria-artesanal` | `craft-fair-sales` | Negocios | Feria artesanal: cuota de mesa y ventas para cubrirla. | implementada-tanda-17 | tanda-17 | 1432 |
| 1441 | `municipios-pr-coordenadas` | `pr-municipality-coordinates` | Datos | Coordenadas aproximadas de municipios de Puerto Rico. | implementada-tanda-17 | tanda-17 | 1433 |
| 1442 | `municipios-pr-distancias` | `pr-municipality-distances` | Datos | Distancia en línea recta entre municipios de PR. | implementada-tanda-17 | tanda-17 | 1434 |
| 1443 | `playas-pr-datos` | `pr-beach-data` | Datos | Playas conocidas de PR: municipio y coordenadas aprox. | implementada-tanda-17 | tanda-17 | 1435 |
| 1444 | `montanas-pr-datos` | `pr-mountain-data` | Datos | Picos altos de PR con altura aproximada en metros. | implementada-tanda-17 | tanda-17 | 1436 |
| 1445 | `clima-escala-huracan` | `hurricane-scale` | Datos | Escala Saffir-Simpson por viento sostenido en mph. | implementada-tanda-17 | tanda-17 | 1437 |
| 1446 | `clima-lluvia-acumulada` | `rainfall-totals` | Datos | Lluvia acumulada: totales, promedios y días de lluvia. | implementada-tanda-17 | tanda-17 | 1438 |
| 1447 | `astro-fase-lunar-datos` | `moon-phase-data` | Datos | Datos de la Luna: ciclo, iluminación y próxima fase. | implementada-tanda-17 | tanda-17 | 1439 |
| 1448 | `astro-planetas-datos` | `planet-data` | Datos | Planetas: periodo orbital en años y distancia en UA. | implementada-tanda-17 | tanda-17 | 1440 |
| 1449 | `astro-constelaciones-mes` | `constellations-by-month` | Datos | Constelación destacada del hemisferio norte por mes. | implementada-tanda-17 | tanda-17 | 1441 |
| 1450 | `astro-eclipses-conceptos` | `eclipse-concepts` | Datos | Eclipses: tipos, ciclo de Saros y seguridad para mirar. | implementada-tanda-17 | tanda-17 | 1442 |
| 1451 | `mapas-rumbo-compas` | `compass-bearings` | Datos | Rumbo de brújula: grados a punto cardinal de 16 vientos. | implementada-tanda-17 | tanda-17 | 1443 |
| 1452 | `mapas-escala-distancia` | `map-scale-distance` | Datos | Escala de mapa: distancia real desde centímetros. | implementada-tanda-17 | tanda-17 | 1444 |
| 1453 | `documentos-lista-verificacion` | `document-checklist` | Datos | Lista de documentos genéricos: progreso y faltantes. | implementada-tanda-17 | tanda-17 | 1445 |
| 1454 | `documentos-vencimientos` | `document-expirations` | Datos | Vencimientos de documentos: días restantes y estado. | implementada-tanda-17 | tanda-17 | 1446 |
| 1455 | `hogar-despensa-caducidad` | `pantry-expiration` | Datos | Despensa: caducidad, faltantes y lista de compra. | implementada-tanda-17 | tanda-17 | 1447 |
| 1456 | `hogar-lista-compra` | `grocery-list-tools` | Datos | Lista de compra: agrupar por pasillo y total estimado. | implementada-tanda-17 | tanda-17 | 1448 |
| 1457 | `hogar-consumo-agua` | `home-water-use` | Datos | Agua en el hogar: galones por uso y costo mensual. | implementada-tanda-17 | tanda-17 | 1449 |
| 1458 | `hogar-limpieza-calendario` | `cleaning-schedule` | Datos | Calendario de limpieza por frecuencia de cada tarea. | implementada-tanda-17 | tanda-17 | 1450 |
| 1459 | `hogar-plantas-riego` | `plant-watering` | Datos | Riego de plantas: frecuencia guía y próximo riego. | implementada-tanda-17 | tanda-17 | 1451 |
| 1460 | `hogar-mascotas-edad` | `pet-age` | Datos | Edad de mascotas en años humanos aproximados, educativo. | implementada-tanda-17 | tanda-17 | 1452 |
| 1461 | `hogar-mascotas-comida` | `pet-food-portions` | Datos | Comida de mascotas: gramos guía por peso, educativo. | implementada-tanda-17 | tanda-17 | 1453 |
| 1462 | `viajes-equipaje-peso` | `luggage-weight` | Datos | Equipaje: libras, kilos y exceso sobre el límite común. | implementada-tanda-17 | tanda-17 | 1454 |
| 1463 | `ciudades-diferencia-horaria` | `city-time-differences` | Datos | Diferencia horaria entre ciudades con offsets fijos guía. | implementada-tanda-17 | tanda-17 | 1455 |
| 1464 | `viajes-presupuesto-diario` | `daily-travel-budget` | Datos | Presupuesto de viaje por día y por categoría. | implementada-tanda-17 | tanda-17 | 1456 |
| 1465 | `datos-telefonos-pr-area` | `pr-area-codes` | Datos | Códigos de área 787 y 939 de Puerto Rico. | implementada-tanda-17 | tanda-17 | 1457 |
| 1466 | `salud-imc-educativo` | `educational-bmi` | Educación | Índice de masa corporal educativo, sin diagnóstico. | implementada-tanda-17 | tanda-17 | 1458 |
| 1467 | `salud-frecuencia-cardiaca-zonas` | `heart-rate-zones` | Educación | Zonas de frecuencia cardíaca por edad, educativo. | implementada-tanda-17 | tanda-17 | 1459 |
| 1468 | `salud-calorias-mantenimiento` | `maintenance-calories` | Educación | Calorías de mantenimiento con Mifflin-St Jeor, educativo. | implementada-tanda-17 | tanda-17 | 1460 |
| 1469 | `salud-proteina-diaria` | `daily-protein` | Educación | Proteína diaria guía por peso y actividad, educativo. | implementada-tanda-17 | tanda-17 | 1461 |
| 1470 | `fitness-repeticion-maxima` | `one-rep-max` | Educación | Repetición máxima estimada con la fórmula de Epley. | implementada-tanda-17 | tanda-17 | 1462 |
| 1471 | `fitness-volumen-entrenamiento` | `training-volume` | Educación | Volumen de entrenamiento: series, repeticiones y tonelaje. | implementada-tanda-17 | tanda-17 | 1463 |
| 1472 | `fitness-flexiones-progreso` | `pushup-progress` | Educación | Progreso de flexiones: plan semanal de incremento. | implementada-tanda-17 | tanda-17 | 1464 |
| 1473 | `fitness-estiramientos-tiempos` | `stretching-times` | Educación | Estiramientos: tiempo total de rutina por lados. | implementada-tanda-17 | tanda-17 | 1465 |
| 1474 | `cocina-temperaturas-horno` | `oven-temperatures` | Educación | Horno: gas mark, Celsius y Fahrenheit en tabla guía. | implementada-tanda-17 | tanda-17 | 1466 |
| 1475 | `cocina-tiempos-coccion` | `cooking-times-guide` | Educación | Tiempos guía de cocción de alimentos comunes. | implementada-tanda-17 | tanda-17 | 1467 |
| 1476 | `cocina-sustituciones` | `ingredient-substitutions` | Educación | Sustituciones comunes de ingredientes en la cocina. | implementada-tanda-18 | tanda-18 | 1468 |
| 1477 | `cocina-pesos-ingredientes` | `ingredient-weights` | Educación | Peso en gramos de una taza de ingredientes comunes. | implementada-tanda-18 | tanda-18 | 1469 |
| 1478 | `musica-tempo-bpm` | `tempo-bpm` | Educación | Tempo musical: milisegundos por pulso y duración del compás. | implementada-tanda-18 | tanda-18 | 1470 |
| 1479 | `musica-compases` | `musical-measures` | Educación | Compases: pulsos, notas por compás y compases totales. | implementada-tanda-18 | tanda-18 | 1471 |
| 1480 | `musica-afinacion-instrumentos` | `instrument-tuning` | Educación | Afinación guía de guitarra, ukelele y cuatro puertorriqueño. | implementada-tanda-18 | tanda-18 | 1472 |
| 1481 | `musica-transponer-notas` | `note-transposition` | Educación | Transponer notas por semitonos en la escala cromática. | implementada-tanda-18 | tanda-18 | 1473 |
| 1482 | `musica-escala-mayor-notas` | `major-scale-notes` | Educación | Notas de la escala mayor desde cualquier raíz. | implementada-tanda-18 | tanda-18 | 1474 |
| 1483 | `musica-lectura-ritmica` | `rhythm-reading` | Educación | Figuras rítmicas: duración en pulsos de negra. | implementada-tanda-18 | tanda-18 | 1475 |
| 1484 | `idiomas-saludos-viaje` | `travel-greetings` | Educación | Saludos de viaje en español, inglés, francés y portugués. | implementada-tanda-18 | tanda-18 | 1476 |
| 1485 | `geografia-capitales-caribe` | `caribbean-capitals-study` | Educación | Capitales del Caribe para estudiar geografía. | implementada-tanda-18 | tanda-18 | 1477 |
| 1486 | `historia-fechas-pr` | `pr-history-dates` | Educación | Fechas clave de la historia de Puerto Rico. | implementada-tanda-18 | tanda-18 | 1478 |
| 1487 | `ciencias-diluciones-laboratorio` | `lab-dilutions` | Educación | Diluciones de laboratorio escolar: C1V1 igual a C2V2. | implementada-tanda-18 | tanda-18 | 1479 |
| 1488 | `matematicas-dinero-escolar` | `school-money-math` | Educación | Dinero escolar: cambio y conteo de monedas y billetes. | implementada-tanda-18 | tanda-18 | 1480 |
| 1489 | `lectura-velocidad-libros` | `reading-speed-books` | Educación | Velocidad de lectura: tiempo para terminar un libro. | implementada-tanda-18 | tanda-18 | 1481 |
| 1490 | `nube-respaldo-fotos` | `photo-backup-planning` | Nube | Respaldo de fotos: espacio y meses para llenar el plan. | implementada-tanda-18 | tanda-18 | 1482 |
| 1491 | `nube-archivos-plan` | `cloud-storage-plan-fit` | Nube | Plan de almacenamiento: si cabe y cuánto queda. | implementada-tanda-18 | tanda-18 | 1483 |
| 1492 | `nube-sincronizacion-conflictos` | `sync-conflict-tools` | Nube | Conflictos de sincronización: versión reciente y copia. | implementada-tanda-18 | tanda-18 | 1484 |
| 1493 | `nube-carpetas-organizacion` | `folder-organization` | Nube | Organizar carpetas por año, mes y tema. | implementada-tanda-18 | tanda-18 | 1485 |
| 1494 | `nube-nombres-archivo-seguros` | `safe-file-names` | Nube | Nombres de archivo seguros sin espacios ni acentos. | implementada-tanda-18 | tanda-18 | 1486 |
| 1495 | `productividad-lista-tareas-prioridad` | `task-priority-list` | Nube | Prioridad de tareas: urgente e importante primero. | implementada-tanda-18 | tanda-18 | 1487 |
| 1496 | `productividad-pomodoro-plan` | `pomodoro-planning` | Nube | Plan pomodoro: sesiones, descansos y hora de terminar. | implementada-tanda-18 | tanda-18 | 1488 |
| 1497 | `productividad-bloques-tiempo` | `time-blocking` | Nube | Bloques de tiempo del día y huecos libres. | implementada-tanda-18 | tanda-18 | 1489 |
| 1498 | `productividad-reunion-agenda` | `meeting-agenda-tools` | Nube | Agenda de reunión: tiempos por tema y total. | implementada-tanda-18 | tanda-18 | 1490 |
| 1499 | `productividad-notas-accion` | `action-notes` | Nube | Notas con acciones marcadas y pendientes claros. | implementada-tanda-18 | tanda-18 | 1491 |
| 1500 | `documentos-carta-formal` | `formal-letter-tools` | Nube | Carta formal genérica: saludo, cierre y estructura. | implementada-tanda-18 | tanda-18 | 1492 |
| 1501 | `documentos-resume-secciones` | `resume-sections` | Nube | Resumé: secciones clave y años de experiencia. | implementada-tanda-18 | tanda-18 | 1493 |
| 1502 | `documentos-recibo-digital` | `digital-receipt-text` | Nube | Recibo digital en texto: líneas, total y referencia. | implementada-tanda-18 | tanda-18 | 1494 |
| 1503 | `documentos-acuerdo-simple-lista` | `simple-agreement-checklist` | Nube | Lista genérica para un acuerdo simple entre dos partes. | implementada-tanda-18 | tanda-18 | 1495 |
| 1504 | `nube-correo-archivo-busqueda` | `email-archive-search` | Nube | Buscar en archivo de correo por remitente, año o palabra. | implementada-tanda-18 | tanda-18 | 1496 |
| 1505 | `nube-calendario-respaldo-ics` | `calendar-backup-ics` | Nube | Respaldo de calendario: eventos a texto ICS. | implementada-tanda-18 | tanda-18 | 1497 |
| 1506 | `nube-contactos-respaldo` | `contacts-backup-tools` | Nube | Respaldo de contactos: duplicados por teléfono. | implementada-tanda-18 | tanda-18 | 1498 |
| 1507 | `nube-claves-recuperacion-lista` | `recovery-key-checklist` | Nube | Lista de recuperación de cuentas: respaldo y verificación. | pendiente | extra-pendiente | 1499 |
| 1508 | `productividad-habitos-racha` | `habit-streaks` | Nube | Hábitos: racha actual y porcentaje del mes. | pendiente | extra-pendiente | 1500 |
| 1509 | `productividad-metas-semanales` | `weekly-goals` | Nube | Metas semanales: progreso y lo que falta. | pendiente | extra-pendiente | 1501 |
| 1510 | `nube-subida-tiempo` | `upload-time-estimator` | Nube | Tiempo de subida según tamaño y velocidad. | pendiente | extra-pendiente | 1502 |
| 1511 | `nube-ancho-banda-hogar` | `home-bandwidth-needs` | Nube | Ancho de banda del hogar según usos simultáneos. | pendiente | extra-pendiente | 1503 |
| 1512 | `nube-video-respaldo-tamano` | `video-backup-size` | Nube | Tamaño de respaldo de video por minutos y calidad. | pendiente | extra-pendiente | 1504 |
| 1513 | `productividad-enfoque-sesiones` | `focus-session-planner` | Nube | Sesiones de enfoque con pausas entre bloques. | pendiente | extra-pendiente | 1505 |
| 1514 | `nube-compartir-enlaces-permisos` | `shared-link-permissions` | Nube | Enlaces compartidos: nivel de acceso y vencimiento. | pendiente | extra-pendiente | 1506 |
