# Brakvo Cloud — API segura para IA y empresas

Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
© 2026 Israel Requena Arzuaga. Todos los derechos reservados. Licencia Propietaria Brakvo.

Brakvo Cloud ejecuta código Brakvo en un **sandbox sin archivos, sin red, sin
shell y sin entorno**, con límites de tamaño, pasos, profundidad y salida.
Ideal para compañías de IA que necesitan correr código generado sin darle
acceso a su servidor.

**URL base:** `https://brakvo-cloud.shaseytheproducer.workers.dev`

## Probar gratis (clave demo pública)

La clave demo `brakvo-demo` permite **20 ejecuciones/día por IP** (tope global
2,000/día). No es para producción.

```bash
curl -X POST https://brakvo-cloud.shaseytheproducer.workers.dev/ejecutar \
  -H 'content-type: application/json' \
  -H 'X-Brakvo-Clave: brakvo-demo' \
  -d '{"codigo":"// brakvo:es\nimprimir(\"Hola desde Juncos\")"}'
```

Respuesta:

```json
{"ok":true,"salida":"Hola desde Juncos\n","error":null,"ejecuciones_restantes":19,"demo":true}
```

## Endpoints

### `GET /salud`

Estado del servicio, versión y paquetes.

### `POST /ejecutar`

Header requerido: `X-Brakvo-Clave: tu-clave`
Cuerpo JSON: `{ "codigo": "..." }` (también acepta `"code"`).

Respuesta JSON: `{ ok, salida, error, ejecuciones_restantes }`.

- La ejecución se cobra al aceptarse, aunque el código dé error (consumió sandbox).
- Validaciones (sin clave, clave mala, código gigante) no cobran.
- Límites: código ≤ 20,000 caracteres, cuerpo ≤ 64 KB, salida ≤ 20,000
  caracteres, 250,000 pasos, 60 ejecuciones/minuto por clave.
- Errores: `401` sin clave o clave inválida · `402` paquete agotado ·
  `413` código gigante · `429` ritmo/demo agotada.

Ejemplo con `fetch` (JavaScript):

```js
const r = await fetch('https://brakvo-cloud.shaseytheproducer.workers.dev/ejecutar', {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'X-Brakvo-Clave': process.env.BRAKVO_CLAVE },
  body: JSON.stringify({ codigo: 'imprimir(2 + 3)' }),
});
const datos = await r.json();
console.log(datos.salida, datos.ejecuciones_restantes);
```

Ejemplo con Python:

```python
import os, requests
r = requests.post(
    'https://brakvo-cloud.shaseytheproducer.workers.dev/ejecutar',
    headers={'X-Brakvo-Clave': os.environ['BRAKVO_CLAVE']},
    json={'codigo': 'imprimir(2 + 3)'},
)
print(r.json())
```

## Paquetes y cómo comprar tu clave

- **10,000 ejecuciones — $10**
- **100,000 ejecuciones — $50**

1. Escríbele a Israel por WhatsApp **787 914 8153** con el paquete que quieres.
2. Pagas por PayPal (él te confirma el enlace y el total antes de cobrar).
3. Recibes tu clave `brk_live_...` por el mismo chat. Guárdala: en el
   servidor solo queda su hash SHA-256, no se puede recuperar.
4. Cuando se agote, recargas el mismo paquete y se suma a tu misma clave.

## Seguridad

- El código Brakvo no tiene acceso a archivos, red, shell ni variables de entorno.
- Bucles infinitos se cortan por límite de pasos; recursión y salida limitadas.
- Las claves se guardan solo como hash SHA-256; el descuento de ejecuciones
  es atómico en base de datos (metering exacto).
- Límite de ritmo por clave e IP para la demo.

## Para el dueño: emitir claves

Con el secreto admin del Worker (nunca en el repo):

```bash
curl -X POST https://brakvo-cloud.shaseytheproducer.workers.dev/admin/claves \
  -H 'content-type: application/json' \
  -H 'X-Brakvo-Admin: TU_SECRETO' \
  -d '{"ejecuciones":10000,"etiqueta":"cliente - paquete $10"}'

curl -X POST https://brakvo-cloud.shaseytheproducer.workers.dev/admin/recargar \
  -H 'content-type: application/json' \
  -H 'X-Brakvo-Admin: TU_SECRETO' \
  -d '{"clave":"brk_live_...","ejecuciones":10000}'
```

Despliegue y código: carpeta [`cloud/`](../cloud/) del repo
(Cloudflare Worker + D1, $0 en el plan gratis).
