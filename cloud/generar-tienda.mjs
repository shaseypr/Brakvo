// Genera cloud/tienda-contenido.mjs desde archivos reales del repo.
// Los packs de la Tienda Brakvo se arman en el Worker como ZIP y solo se
// entregan con orden pagada + token. Este archivo generado NO va a GitHub
// (ver .gitignore); desplegar.sh lo regenera antes de desplegar.
// Uso: node cloud/generar-tienda.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (ruta) => readFileSync(join(raiz, ruta), 'utf8');

const FIRMA = `Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
© 2026 Israel Requena Arzuaga. Todos los derechos reservados.
Soporte WhatsApp: 787 914 8153 · https://brakvo.pages.dev
`;

const LEEME_JUEGOS = `# Pack Plantillas Juegos 3D — Tienda Brakvo

Gracias por tu compra. Este pack trae las tres plantillas oficiales de
juegos 3D de Brakvo con su código editable:

- **Fortaleza Brakvo 3D** — recoge monedas, esquiva enemigos, llega a la fortaleza.
- **Carrera 3D** — maneja, esquiva conos y llega a la meta.
- **Pelota 3D** — bateo completo con jugadores, estadio, bolas, strikes y entradas.

## Cómo abrirlo

1. Descomprime el ZIP en una carpeta.
2. Abre \`juego-3d.html\` en tu navegador (doble clic). No necesita internet:
   el motor (\`motor-juegos.js\`) y el lenguaje (\`brakvo-engine.js\`) van incluidos.
3. Escoge la plantilla arriba: Fortaleza, Carrera o Pelota.
4. Abajo verás el **código Brakvo editable** de la plantilla. Cámbialo y
   pulsa **«Ejecutar mi versión»** para jugar tu versión al instante.

## Qué puedes cambiar primero

- En Pelota: \`entradas_totales\`, \`velocidad_lanzamiento\`, \`dificultad\` y
  \`meta_carreras\` están al principio del código, en español o inglés.
- En Fortaleza: velocidad del jugador, puntos por moneda y vidas.
- En Carrera: velocidad del carro y puntos por cono esquivado.

La guía corta \`GUIA-JUEGOS-3D.md\` explica las funciones del motor
(\`crear_caja\`, \`crear_esfera\`, \`mover_objeto\`, \`tecla\`, \`sonido\` y sus
nombres en inglés) para que hagas tu propio juego desde cero.

## Tu licencia de uso

Puedes usar estas plantillas para crear y **vender tus propios juegos**.
Las librerías estándar de Brakvo son gratis también en programas
comerciales, sin regalías. Lo que no puedes es revender este pack tal
cual, copiar el código fuente de Brakvo para otro lenguaje, ni quitar
los avisos de titularidad. Detalle completo en \`LICENSE.txt\`.

${FIRMA}`;

const GUIA_JUEGOS = `# Guía corta: Motor Brakvo Juegos 3D

Motor 3D potente pero liviano (unos 29 KB), sin librerías externas.
Tu lógica va en **Brakvo** (español o inglés); el motor dibuja en WebGL.

## La idea en 5 pasos

1. Abre \`juego-3d.html\` y escoge una plantilla.
2. Lee su código Brakvo: primero se crea la escena, después
   \`funcion actualizar(dt)\` corre en cada cuadro (dt = segundos).
3. Cambia un número, pulsa «Ejecutar mi versión» y mira qué pasa.
4. Añade tus objetos con las funciones de abajo.
5. Cuando tu juego esté listo, súbelo a la Tienda Brakvo y quédate
   con el 85% del neto de cada venta: https://brakvo.pages.dev/tienda.html

## Funciones principales (español / inglés)

- \`crear_caja(x, y, z, ancho, alto, fondo, color)\` / \`create_box(...)\`
- \`crear_esfera(x, y, z, radio, color)\` / \`create_sphere(...)\`
- \`mover_objeto(objeto, x, y, z)\` / \`move_object(...)\`
- \`girar_objeto(objeto, grados)\` / \`rotate_object(...)\`
- \`poner_color(objeto, color)\` / \`set_color(...)\`
- \`tecla("espacio")\` / \`key("space")\` — también flechas y WASD
- \`eje_x()\` / \`axis_x()\` y \`eje_z()\` — joystick y teclado juntos
- \`saltar()\` / \`jump()\`
- \`sonido("recoger")\` / \`sound("collect")\`
- \`sumar_puntos(n)\` / \`add_score(n)\`
- \`ganar()\` / \`win()\` y \`perder()\` / \`lose()\`

## Ejemplo mínimo

\`\`\`brakvo
sea moneda = crear_esfera(0, 1, -6, 0.5, "#f5b921")
sea puntos = 0

funcion actualizar(dt) {
  girar_objeto(moneda, dt * 120)
  si tecla("espacio") {
    puntos += 1
    sonido("recoger")
    imprimir("Puntos: \${puntos}")
  }
}
\`\`\`

## Consejos

- Empieza copiando una plantilla y cambiando poco a poco.
- Si algo falla, el error sale en español con la línea: léelo, casi
  siempre es una llave o una comilla.
- En celular funciona con joystick táctil y botón de salto.
- Curso gratis: https://brakvo.pages.dev/aprende.html
- Juegos en línea: https://brakvo.pages.dev/juegos.html

${FIRMA}`;

const LEEME_EJEMPLOS = `# Pack Ejemplos y Librerías — Tienda Brakvo

Gracias por tu compra. Aquí tienes ejemplos Brakvo listos para correr,
editar y usar como base de tus programas:

- \`ejemplos/09-tienda-dinero.brakvo\` — una tienda con precios, descuento,
  impuesto, dividir entre personas y cambio, usando las librerías
  \`dinero\`, \`listas\` y \`texto\`.
- \`ejemplos/10-estadistica.brakvo\` — promedio, mediana y resumen de datos.
- \`ejemplos/11-colores-mini-juego.brakvo\` — colores y base de mini-juego.
- \`ejemplos/inventario.brakvo\` y \`ejemplos/notas.brakvo\` — programas
  completos de inventario y notas.
- \`ejemplos/01\` a \`08\` — lo esencial del lenguaje paso a paso, en
  español y un ejemplo en inglés.

## Cómo correrlos

- Sin instalar: pega el código en https://brakvo.pages.dev/ y dale Ejecutar.
- En tu computadora, con Brakvo descargado gratis desde
  https://brakvo.pages.dev/descargar.html :

\`\`\`
brakvo ejecutar ejemplos/09-tienda-dinero.brakvo
\`\`\`

## Las 12 librerías

matematicas, texto, listas, mapas, fechas, json, aleatorio,
estadistica, dinero, validacion, colores y utilidades. Se importan así:

\`\`\`brakvo
usar "matematicas", "dinero"
imprimir(matematicas.raiz(81))
imprimir(dinero.formatear(1234.5))
\`\`\`

La guía \`GUIA-LIBRERIAS.md\` trae el resumen de cada una con ejemplos.
Catálogo completo en línea: https://brakvo.pages.dev/librerias.html

## Tu licencia de uso

Las librerías estándar de Brakvo son **gratis para usarlas en tus
programas, incluidos programas que vendas, sin regalías**. Puedes
vender lo que crees con estos ejemplos. No puedes revender este pack
tal cual ni copiar el código fuente de Brakvo para otro lenguaje.
Detalle en \`LICENSE.txt\`.

¿Creaste algo bueno? Véndelo en la Tienda Brakvo y quédate con el 85%
del neto: https://brakvo.pages.dev/tienda.html

${FIRMA}`;

const GUIA_LIBRERIAS = `# Guía corta: las 12 librerías de Brakvo

Se importan con \`usar "nombre"\` (o \`use "name"\` en inglés) y sus
funciones viven bajo su nombre: \`dinero.formatear(...)\`. Todo funciona
igual en el playground, en tu computadora y en Brakvo Cloud.

## matematicas / math
\`raiz\`, \`potencia\`, \`absoluto\`, \`redondear\`, \`minimo\`, \`maximo\`,
\`seno\`, \`coseno\`, \`pi\`. Ejemplo: \`matematicas.raiz(81)\` da 9.

## texto / text
\`mayusculas\`, \`minusculas\`, \`capitalizar\`, \`recortar\`, \`dividir\`,
\`unir\`, \`contiene\`, \`reemplazar\`. Para nombres, mensajes y limpieza
de datos que escribe la gente.

## listas / lists
\`sumar\`, \`mapear\`, \`filtrar\`, \`reducir\`, \`ordenar\`, \`buscar\`,
\`promedio\`. Aceptan tus funciones Brakvo como callback:
\`listas.mapear(precios, funcion(p) { retorna p * 1.115 })\`.

## mapas / maps
Trabajar fichas nombre-valor: claves, valores, mezclar, buscar con
valor por defecto. Ideal para clientes, productos e inventario.

## fechas / dates
Fecha de hoy, sumar días, diferencia entre fechas y formato legible
en español. Para vencimientos, turnos y recordatorios.

## json
Convertir texto JSON a datos Brakvo y de vuelta, sin eval y con
errores claros. Para guardar datos y hablar con otros sistemas.

## aleatorio / random
\`dado()\`, \`entero(min, max)\`, \`escoger(lista)\`, \`mezclar(lista)\` y
semilla fija cuando quieres resultados repetibles en pruebas/juegos.

## estadistica / stats
\`promedio\`, \`mediana\`, \`moda\`, \`desviacion\`, \`resumen(lista)\`.
Ver \`ejemplos/10-estadistica.brakvo\`.

## dinero / money
\`formatear(1234.5)\` da \`$1,234.50\`. También \`precio_con_descuento\`,
\`con_impuesto\`, \`dividir_entre\`, \`cambio\`. Ver
\`ejemplos/09-tienda-dinero.brakvo\` completo.

## validacion / validation
Comprobar email, número, texto no vacío y rangos antes de guardar o
cobrar. Errores claros en español para tu usuario.

## colores / colors
Nombres de colores, mezclas y paletas listas para juegos e
interfaces. Ver \`ejemplos/11-colores-mini-juego.brakvo\`.

## utilidades / utils
Atajos de todos los días: esperar, repetir, medir tiempo de una
función y formatear números grandes con comas.

## Reglas de oro

- Importa solo lo que uses: \`usar "dinero", "listas"\`.
- También puedes importar tus propios módulos locales:
  \`usar "./mi_modulo.brakvo"\` (confinado a tu carpeta, por seguridad).
- Catálogo con ejemplos copiables: https://brakvo.pages.dev/librerias.html

${FIRMA}`;

const LEEME_TODO = `# Todo Creador Brakvo — Tienda Brakvo

Gracias por tu compra. Traes el paquete completo:

- \`juegos-3d/\` — Pack Plantillas Juegos 3D (Fortaleza, Carrera y
  Pelota con código editable, motor incluido y guía corta).
- \`ejemplos-librerias/\` — Pack Ejemplos y Librerías (ejemplos listos
  y guía de las 12 librerías).
- \`manual-brakvo.pdf\` — el manual completo de Brakvo.
- \`LICENSE.txt\` — tu licencia de uso.

Empieza por el manual o por el curso gratis de 10 minutos:
https://brakvo.pages.dev/aprende.html

Cuando crees tu juego o programa, véndelo en la Tienda Brakvo y
quédate con el 85% del neto de cada venta:
https://brakvo.pages.dev/tienda.html

${FIRMA}`;

const ejemplos = [
  '01-hola.brakvo', '02-funciones-segun.brakvo', '03-estructura-tipos.brakvo',
  '04-listas-mapas.brakvo', '05-intenta-captura.brakvo', '06-capacidades.brakvo',
  '07-ui-pagina.brakvo', '08-english.brakvo', '09-tienda-dinero.brakvo',
  '10-estadistica.brakvo', '11-colores-mini-juego.brakvo',
  'inventario.brakvo', 'notas.brakvo',
];

const contenido = {
  'LICENSE.txt': leer('LICENSE'),
  'juegos/LEEME.md': LEEME_JUEGOS,
  'juegos/GUIA-JUEGOS-3D.md': GUIA_JUEGOS,
  'juegos/juego-3d.html': leer('docs/juego-3d.html'),
  'juegos/motor-juegos.js': leer('docs/motor-juegos.js'),
  'juegos/brakvo-engine.js': leer('docs/brakvo-engine.js'),
  'ejemplos-pack/LEEME.md': LEEME_EJEMPLOS,
  'ejemplos-pack/GUIA-LIBRERIAS.md': GUIA_LIBRERIAS,
  'todo/LEEME.md': LEEME_TODO,
};
for (const nombre of ejemplos) {
  contenido['ejemplos-pack/ejemplos/' + nombre] = leer('ejemplos/' + nombre);
}

const salida =
  '// GENERADO por cloud/generar-tienda.mjs desde archivos reales del repo.\n' +
  '// No editar a mano ni subir a GitHub: se regenera al desplegar.\n' +
  'export const CONTENIDO_TIENDA = ' + JSON.stringify(contenido) + ';\n';
writeFileSync(join(raiz, 'cloud/tienda-contenido.mjs'), salida);
const total = Object.values(contenido).reduce((n, t) => n + t.length, 0);
console.log(`tienda-contenido.mjs: ${Object.keys(contenido).length} archivos, ${total} caracteres`);
