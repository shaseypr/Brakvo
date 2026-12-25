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
| 0.3.0-dev.1 (núcleo independiente) | Sí, línea actual |
| 0.2.0-dev.2 y anteriores (dependían de Blood) | No; actualiza a 0.3+ |

## Política de divulgación

Confirmación de recibo lo antes posible, corrección en una versión nueva y
crédito a quien reporta si lo desea, una vez publicada la corrección. Por
favor da un tiempo razonable para corregir antes de divulgar públicamente.

## Modelo de seguridad del núcleo

- **Sandbox por defecto:** los programas `.brakvo` no tienen acceso a
  shell/comandos, red, variables de entorno ni sistema de archivos. No hay
  `eval` ni carga dinámica de código. Cualquier capacidad futura de ese tipo
  requerirá un flag explícito del usuario.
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
