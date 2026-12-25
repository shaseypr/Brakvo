# Seguridad de Brakvo

**Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.**

Propietario/Dueño: Israel Requena Arzuaga.
Copyright © 2026 Israel Requena Arzuaga.

## Reportar una vulnerabilidad

Repórtala en privado mediante **GitHub Security Advisories** de este
repositorio: pestaña **Security → Report a vulnerability**
(https://github.com/shaseypr/Brakvo/security/advisories/new).
No abras un issue público con detalles explotables ni publiques secretos,
tokens o claves. Incluye versión, pasos para reproducir y un ejemplo mínimo
`.brakvo` si aplica.

## Versiones soportadas

| Versión | Soporte |
|---|---|
| 0.4.0-dev.1 (nativo/WASM + baterías seguras) | Sí, línea actual |
| 0.3.0-dev.1 y anteriores | No; actualiza a 0.4+ |

## Política de divulgación

Confirmación de recibo lo antes posible, corrección en una versión nueva y
crédito a quien reporta si lo desea, una vez publicada la corrección. Por
favor da un tiempo razonable para corregir antes de divulgar públicamente.

## Modelo de seguridad del núcleo

- **Sandbox por defecto:** los programas `.brakvo` no tienen acceso a
  shell/comandos, red, variables de entorno ni sistema de archivos. No hay
  `eval` ni carga dinámica de código.
- **Capacidades explícitas (0.4):** `archivos.*`/`bd.*` solo con
  `--permitir-archivos=RUTA_BASE`, confinados a esa carpeta (rutas relativas,
  sin `../`, symlinks que escapen rechazados, máx 4 MiB por archivo, bd máx
  16 MiB con guardado atómico). `http.*` cliente solo con `--permitir-red`:
  solo http/https, timeout 10 s, respuesta máx 1 MiB, máximo 5 redirecciones
  y bloqueo anti-SSRF de IPs privadas/loopback/link-local resueltas en el
  dialer; `--permitir-red-local` lo levanta a propósito. Servidores
  `http.servidor`/`ui.servir` escuchan **solo en 127.0.0.1**, con timeouts y
  cuerpo máx 1 MiB; UI escapa todo HTML y envía CSP restrictiva. Sin el flag
  correspondiente, cada llamada de batería falla con error claro (probado en
  tests). Los ejecutables compilados exigen los mismos flags al correr.
- **Sin `unsafe`** en el código Go del núcleo y sin dependencias externas
  (solo biblioteca estándar de Go).
- **Límites seguros:** archivo fuente máximo 8 MiB y regular (symlinks solo
  si resuelven a un archivo regular); límite de pasos de ejecución, recursión
  máxima, y topes de tamaño para rangos, listas y textos generados.
- **Validación estricta:** índices, claves, aridad de funciones, constantes,
  división/módulo por cero y tipos en operaciones, con errores de
  línea/columna que no filtran rutas internas ni secretos.
- La CLI ejecuta únicamente el archivo que el usuario indica con
  `ejecutar/run`, `verificar/check` o `probar/test`. Aun así, revisa código
  de terceros antes de correrlo, como con cualquier lenguaje.
- Nunca subas tokens, claves, archivos `.env` ni keystores a este repo.


## Licencia y autoría

Desde v0.4.0-dev.1 Brakvo es software propietario de Israel Requena
Arzuaga, de Juncos, Puerto Rico (© 2026, todos los derechos reservados;
ver LICENSE y TRADEMARK.md). Reportar vulnerabilidades no concede derechos
sobre el código fuente. Las versiones v0.2/v0.3 bajo MIT siguen bajo MIT.
