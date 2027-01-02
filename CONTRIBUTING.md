# Contribuir a Brakvo

¡Gracias por querer aportar a Brakvo! Brakvo es un lenguaje súper seguro
creado en Juncos, Puerto Rico. **Dueño: Israel Requena Arzuaga, de Juncos,
Puerto Rico.** Sitio: https://brakvo.pages.dev/ ·
Comunidad: https://brakvo.pages.dev/comunidad.html

Hay muchas formas de ayudar sin tocar el núcleo del lenguaje: probar Brakvo,
reportar errores con un ejemplo claro, proponer ideas, mejorar la
documentación y compartir proyectos hechos en Brakvo.

## Nota honesta sobre la licencia

Brakvo es **software libre bajo licencia MIT** desde el 1 de enero de 2027
(ver [LICENSE](LICENSE), [NOTICE.md](NOTICE.md) y [TRADEMARK.md](TRADEMARK.md)).
En resumen:

- Puedes usar gratis los binarios oficiales y el playground, y escribir,
  ejecutar y vender **tus propios programas hechos en Brakvo**.
- **El código es abierto:** puedes copiarlo, forkearlo, modificarlo y
  redistribuirlo bajo los términos de la licencia MIT, conservando el aviso
  de copyright y el texto de la licencia.
- Las contribuciones de **ejemplos, documentación, retos, traducciones y
  proyectos de la comunidad** son bienvenidas. Al enviarlas por este
  repositorio aceptas que se publiquen en el proyecto Brakvo con tu crédito,
  bajo los términos del proyecto.
- Si tienes una propuesta que toca el núcleo (lexer, parser, intérprete,
  compilador, motor de juegos), primero ábrela como idea en GitHub Issues y
  espera el visto bueno del dueño antes de escribir código.

## Reportar un error

Usa la plantilla de error: https://github.com/shaseypr/Brakvo/issues/new?template=error.yml

Un buen reporte incluye:

1. **Qué esperabas** que pasara y **qué pasó** en realidad.
2. **Código Brakvo mínimo** que reproduce el problema (pégalo completo, en un
   bloque de código). Si el error sale en el playground o en un juego 3D,
   di en cuál página y qué plantilla.
3. **Cómo lo corriste**: playground web, Brakvo Fácil, juego 3D o la CLI
   (`brakvo ejecutar ...`), con sistema operativo y navegador si aplica.
4. **Mensaje de error exacto**, con línea y columna si lo muestra.
5. Versión de Brakvo si la sabes (por ejemplo `0.4.0-dev.1`).

Antes de abrir uno nuevo, revisa los temas abiertos:
https://github.com/shaseypr/Brakvo/issues

## Proponer una idea

Usa la plantilla de idea: https://github.com/shaseypr/Brakvo/issues/new?template=idea.yml

Cuenta el problema que resuelve, un ejemplo de cómo se vería en código Brakvo
y para quién sirve (principiantes, negocios, juegos, web…). Las ideas claras
y pequeñas tienen más oportunidad que las enormes y vagas.

## Compartir tu proyecto

Usa la plantilla «Muestra tu proyecto»:
https://github.com/shaseypr/Brakvo/issues/new?template=muestra-tu-proyecto.yml

O escríbenos por WhatsApp al **787 914 8153**
(https://wa.me/17879148153). Los proyectos destacados se muestran en la
galería de la comunidad: https://brakvo.pages.dev/comunidad.html

Comparte solo proyectos tuyos o con permiso de su autor, y da crédito cuando
partas del código de otra persona.

## Probar Brakvo

Sin instalar nada:

- **Playground:** https://brakvo.pages.dev/
- **Brakvo Fácil** (editor en español, sin terminal):
  https://brakvo.pages.dev/facil.html
- **Curso gratis de 10 minutos:** https://brakvo.pages.dev/aprende.html
- **Juegos 3D:** https://brakvo.pages.dev/juegos.html

Con la CLI, descarga el binario de tu sistema en
https://brakvo.pages.dev/descargar.html o en
https://github.com/shaseypr/Brakvo/releases y corre los ejemplos de
[`ejemplos/`](ejemplos/):

```sh
./brakvo ejecutar ejemplos/01-hola.brakvo
./brakvo verificar ejemplos/04-listas-mapas.brakvo
./brakvo ejecutar ejemplos/notas.brakvo --permitir-archivos=./datos -- agregar "comprar cafe"
```

Si algo no corre como dice la guía, eso ya es un reporte de error valioso.

## Estilo de código Brakvo

Brakvo se escribe en español o en inglés; ambos son oficiales. Elige uno por
archivo y sé consistente.

**En español**, el archivo empieza con el encabezado `// brakvo:es`:

```brakvo
// brakvo:es
funcion total(precio, cantidad) {
    retorna precio * cantidad
}

sea cuenta = total(25, 4)
imprimir("Total: ${cuenta}")
```

**In English**, no header is needed:

```brakvo
fn total(price, quantity) {
    return price * quantity
}

let bill = total(25, 4)
print("Total: ${bill}")
```

Reglas de estilo para ejemplos y documentación:

- Nombres claros en el idioma del archivo: `precio_total`, no `pt`.
- Una idea por línea; sangría de 4 espacios dentro de bloques.
- Comentarios cortos que expliquen el *porqué*, no lo obvio.
- Ejemplos que corran tal cual, sin pasos escondidos. Si un ejemplo necesita
  una capacidad (`--permitir-archivos=...`, `--permitir-ui`, `--permitir-red`),
  dilo en un comentario al principio, como hacen los de `ejemplos/`.
- Nada de datos personales ni contraseñas en el código de ejemplo.
- Corre `brakvo formatear tu-archivo.brakvo --escribir` antes de compartir
  código largo, si tienes la CLI.

## Documentación

La documentación vive en [`docs/`](docs/) (páginas del sitio) y en las guías
`docs/guia.md` y `docs/gramatica.md`. Correcciones de ortografía, ejemplos
más claros y traducciones ES/EN son bienvenidas: abre un tema en GitHub
Issues describiendo el cambio, o compártelo por WhatsApp al 787 914 8153.

## Conducta

Toda participación sigue el [Código de Conducta](CODE_OF_CONDUCT.md):
respeto, cero spam, cero acoso. Pregunta sin miedo: aquí mucha gente está
aprendiendo.

---

Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
© 2026 Israel Requena Arzuaga. Todos los derechos reservados.
