# Paquetes de Brakvo

El gestor de paquetes de Brakvo es gratis y no necesita servidores: **el
almacén es GitHub**. Un paquete es un repositorio público con un archivo
`brakvo-paquete.json` y sus archivos `.brakvo`.

```bash
brakvo instalar usuario/paquete            # lo baja y lo deja listo
brakvo instalar usuario/paquete@1.2.3      # una versión exacta
brakvo instalar                            # reinstala lo de brakvo-paquetes.json
brakvo listar                              # qué hay instalado aquí
brakvo quitar usuario/paquete              # lo borra del proyecto
brakvo buscar dados                        # busca en el índice central
brakvo publicar                            # revisa tu paquete y prepara la entrada
```

## Dónde queda lo instalado

```
tu-proyecto/
  juego.brakvo
  brakvo-paquetes.json        <- qué versión quedó puesta (con su sha256)
  brakvo_paquetes/
    shaseypr/
      dados/
        brakvo-paquete.json
        principal.brakvo
```

Se instala **dentro del proyecto**, igual que los módulos locales, para no
romper el confinamiento: un programa solo puede leer lo que vive en su
carpeta. Dentro del programa se usa con la forma corta:

```brakvo
// brakvo:es
usar "shaseypr/dados"
imprimir(dados.tirar(6))
```

La ruta larga también funciona y es la que entiende cualquier versión:

```brakvo
usar "./brakvo_paquetes/shaseypr/dados/principal.brakvo"
```

Al compilar, el paquete se empaqueta dentro del binario: el ejecutable corre
sin Brakvo, sin Go y sin la carpeta de paquetes al lado.

## Escribir un paquete

```
mi-paquete/
  brakvo-paquete.json
  principal.brakvo
  otros.brakvo
```

`brakvo-paquete.json`:

```json
{
  "nombre": "dados",
  "usuario": "shaseypr",
  "version": "0.1.0",
  "descripcion": "Tirar dados de 6, 8 y 20 caras, sin dependencias.",
  "description": "Roll 6, 8 and 20 sided dice, no dependencies.",
  "principal": "principal.brakvo",
  "licencia": "MIT",
  "brakvo": "0.4.0",
  "palabras": ["dados", "juego", "aleatorio"],
  "autor": "Tu Nombre",
  "repo": "https://github.com/usuario/mi-paquete"
}
```

| Campo | Obligatorio | Qué es |
| --- | --- | --- |
| `nombre` | sí para publicar | Nombre del paquete: minúsculas, números, `.`, `-`, `_`. Debe coincidir con el repo. |
| `usuario` | sí para publicar | Dueño en GitHub. Debe coincidir con el repo. |
| `version` | sí | `1.2.3` o `1.2.3-beta`. El tag del repo debe ser `v1.2.3` (o `1.2.3`). |
| `descripcion` | sí para publicar | Una línea en español. |
| `description` | no | La misma línea en inglés. |
| `principal` | no | Archivo de entrada; por defecto `principal.brakvo`. |
| `licencia` | sí para publicar | Ej. `MIT`. |
| `brakvo` | no | Versión mínima de Brakvo (ej. `0.4.0`). |
| `palabras` | no | Palabras para la búsqueda. |
| `autor`, `repo` | no | Crédito y enlace. |

Reglas del paquete:

- Solo archivos y carpetas. **Nada de symlinks**, ni rutas absolutas, ni `..`.
- Máximo 600 archivos, 4 MiB por archivo, 64 MiB descomprimido.
- Nada se ejecuta al instalar: Brakvo descarga, verifica y copia.
- El paquete no puede salirse de su carpeta: hereda el sandbox de Brakvo.

## Publicar

1. Sube el repo a GitHub, público, con el `brakvo-paquete.json` y el tag de
   la versión (`git tag v0.1.0 && git push --tags`).
2. Revisa que todo esté bien:

   ```bash
   brakvo publicar
   ```

   Escribe `publicacion.json` con la entrada del índice y la huella `sha256`
   del manifiesto.
3. Manda la entrada al índice central:

   ```bash
   brakvo publicar --enviar --token TU_TOKEN_DE_GITHUB
   ```

   Eso abre un issue público en el repo del índice con la entrada. También
   puedes abrir un PR que agregue la entrada a `indice.json`.

Mientras el paquete no esté en el índice, igual se puede instalar por su
nombre completo: `brakvo instalar usuario/paquete`. El índice es para que la
gente lo **encuentre**.

## El índice central

Un solo archivo, en un repo público, servido por GitHub (costo $0):

```json
{
  "registro": "Brakvo",
  "version_formato": 1,
  "actualizado": "2027-01-02",
  "paquetes": [
    {
      "usuario": "shaseypr",
      "nombre": "dados",
      "version": "0.1.0",
      "descripcion": "Tirar dados de 6, 8 y 20 caras, sin dependencias.",
      "licencia": "MIT",
      "principal": "principal.brakvo",
      "sha256": "f02d11de...",
      "repo": "https://github.com/shaseypr/dados"
    }
  ]
}
```

El `sha256` es la huella del manifiesto con las claves ordenadas. Si el repo
cambia el manifiesto sin subir la versión, el `sha256` no coincide y Brakvo
**no instala** (a menos que uses `--forzar`).

## Seguridad

- Solo `https` y solo hosts conocidos (`codeload.github.com`,
  `raw.githubusercontent.com`, `api.github.com`).
- Se rechazan rutas absolutas, `..`, symlinks, hardlinks y archivos enormes.
- La huella del índice manda: si no cuadra, no se instala.
- Variables para espejos o pruebas: `BRAKVO_INDICE` (dirección del índice) y
  `BRAKVO_PAQUETES_DESCARGA` (base de descargas). `GITHUB_TOKEN` para repos
  privados o para publicar.
