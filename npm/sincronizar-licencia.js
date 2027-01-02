/* Copia la licencia y los avisos del repo dentro del paquete antes de
   empaquetar. npm solo publica lo que esta dentro de la carpeta del paquete,
   asi que sin esto el tarball sale sin LICENSE y el registry muestra el
   paquete como si no tuviera licencia. */
'use strict';
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const copias = [
  ['LICENSE', 'LICENSE'],
  ['NOTICE.md', 'NOTICE.md']
];

for (const [origen, destino] of copias) {
  const desde = path.join(raiz, origen);
  const hasta = path.join(__dirname, destino);
  if (!fs.existsSync(desde)) {
    console.error('falta ' + origen + ' en la raiz del repo');
    process.exit(1);
  }
  fs.copyFileSync(desde, hasta);
  console.log('licencia: ' + origen + ' -> npm/' + destino);
}
