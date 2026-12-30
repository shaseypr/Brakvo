/* Pruebas tanda-11: 100 librerías en Brakvo puro, embebidas web/CLI/compilado.
   Catálogo 875, sonda real ES+EN mismo resultado. */
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');
await import(join(raiz, 'docs/brakvo-engine.js'));
const Brakvo = globalThis.BrakvoPlayground;
assert.equal(Brakvo.modules.length, 1475, 'catálogo total 1475');
const SONDAS = {
 "tipo-mime-mp4": [
  "imprimir(tipo_mime_mp4.tipo())",
  "print(mime_type_mp4.type())"
 ],
 "tipo-mime-mp3": [
  "imprimir(tipo_mime_mp3.tipo())",
  "print(mime_type_mp3.type())"
 ],
 "tipo-mime-zip": [
  "imprimir(tipo_mime_zip.tipo())",
  "print(mime_type_zip.type())"
 ],
 "cabecera-content-type": [
  "imprimir(cabecera_content_type.construir(\"text/html; charset=utf-8\"))",
  "print(header_content_type.build(\"text/html; charset=utf-8\"))"
 ],
 "cabecera-cache-control": [
  "imprimir(cabecera_cache_control.construir(\"max-age=3600, public\"))",
  "print(header_cache_control.build(\"max-age=3600, public\"))"
 ],
 "cabecera-accept": [
  "imprimir(cabecera_accept.construir(\"text/html, application/json\"))",
  "print(header_accept.build(\"text/html, application/json\"))"
 ],
 "cabecera-authorization": [
  "imprimir(cabecera_authorization.construir(\"Bearer abc123\"))",
  "print(header_authorization.build(\"Bearer abc123\"))"
 ],
 "cabecera-user-agent": [
  "imprimir(cabecera_user_agent.construir(\"Brakvo/1.0 (Puerto Rico)\"))",
  "print(header_user_agent.build(\"Brakvo/1.0 (Puerto Rico)\"))"
 ],
 "cabecera-referer": [
  "imprimir(cabecera_referer.construir(\"https://brakvo.pages.dev/\"))",
  "print(header_referer.build(\"https://brakvo.pages.dev/\"))"
 ],
 "cabecera-host": [
  "imprimir(cabecera_host.construir(\"brakvo.pages.dev\"))",
  "print(header_host.build(\"brakvo.pages.dev\"))"
 ],
 "cabecera-origin": [
  "imprimir(cabecera_origin.construir(\"https://brakvo.pages.dev\"))",
  "print(header_origin.build(\"https://brakvo.pages.dev\"))"
 ],
 "cabecera-content-length": [
  "imprimir(cabecera_content_length.construir(\"1234\"))",
  "print(header_content_length.build(\"1234\"))"
 ],
 "cabecera-etag": [
  "imprimir(cabecera_etag.construir(\"\\\"abc123\\\"\"))",
  "print(header_etag.build(\"\\\"abc123\\\"\"))"
 ],
 "cabecera-location": [
  "imprimir(cabecera_location.construir(\"/tienda.html\"))",
  "print(header_location.build(\"/tienda.html\"))"
 ],
 "cabecera-set-cookie": [
  "imprimir(cabecera_set_cookie.construir(\"sesion=abc; Path=/; HttpOnly\"))",
  "print(header_set_cookie.build(\"sesion=abc; Path=/; HttpOnly\"))"
 ],
 "cabecera-accept-language": [
  "imprimir(cabecera_accept_language.construir(\"es-PR, es;q=0.9, en;q=0.8\"))",
  "print(header_accept_language.build(\"es-PR, es;q=0.9, en;q=0.8\"))"
 ],
 "cabecera-if-none-match": [
  "imprimir(cabecera_if_none_match.construir(\"\\\"abc123\\\"\"))",
  "print(header_if_none_match.build(\"\\\"abc123\\\"\"))"
 ],
 "metodo-http-get": [
  "imprimir(metodo_http_get.nombre() + \" \" + metodo_http_get.descripcion())",
  "print(http_method_get.name() + \" \" + http_method_get.description())"
 ],
 "metodo-http-post": [
  "imprimir(metodo_http_post.nombre() + \" \" + metodo_http_post.descripcion())",
  "print(http_method_post.name() + \" \" + http_method_post.description())"
 ],
 "metodo-http-put": [
  "imprimir(metodo_http_put.nombre() + \" \" + metodo_http_put.descripcion())",
  "print(http_method_put.name() + \" \" + http_method_put.description())"
 ],
 "metodo-http-patch": [
  "imprimir(metodo_http_patch.nombre() + \" \" + metodo_http_patch.descripcion())",
  "print(http_method_patch.name() + \" \" + http_method_patch.description())"
 ],
 "metodo-http-delete": [
  "imprimir(metodo_http_delete.nombre() + \" \" + metodo_http_delete.descripcion())",
  "print(http_method_delete.name() + \" \" + http_method_delete.description())"
 ],
 "metodo-http-head": [
  "imprimir(metodo_http_head.nombre() + \" \" + metodo_http_head.descripcion())",
  "print(http_method_head.name() + \" \" + http_method_head.description())"
 ],
 "metodo-http-options": [
  "imprimir(metodo_http_options.nombre() + \" \" + metodo_http_options.descripcion())",
  "print(http_method_options.name() + \" \" + http_method_options.description())"
 ],
 "metodo-http-trace": [
  "imprimir(metodo_http_trace.nombre() + \" \" + metodo_http_trace.descripcion())",
  "print(http_method_trace.name() + \" \" + http_method_trace.description())"
 ],
 "propiedad-css-color": [
  "imprimir(propiedad_css_color.regla(\".caja\", \"#c9a227\"))",
  "print(css_property_color.rule(\".caja\", \"#c9a227\"))"
 ],
 "propiedad-css-fondo": [
  "imprimir(propiedad_css_fondo.regla(\".caja\", \"#101828\"))",
  "print(css_property_fondo.rule(\".caja\", \"#101828\"))"
 ],
 "propiedad-css-margen": [
  "imprimir(propiedad_css_margen.regla(\".caja\", \"16px\"))",
  "print(css_property_margen.rule(\".caja\", \"16px\"))"
 ],
 "propiedad-css-relleno": [
  "imprimir(propiedad_css_relleno.regla(\".caja\", \"12px\"))",
  "print(css_property_relleno.rule(\".caja\", \"12px\"))"
 ],
 "propiedad-css-ancho": [
  "imprimir(propiedad_css_ancho.regla(\".caja\", \"100%\"))",
  "print(css_property_ancho.rule(\".caja\", \"100%\"))"
 ],
 "propiedad-css-alto": [
  "imprimir(propiedad_css_alto.regla(\".caja\", \"240px\"))",
  "print(css_property_alto.rule(\".caja\", \"240px\"))"
 ],
 "propiedad-css-fuente": [
  "imprimir(propiedad_css_fuente.regla(\".caja\", \"Arial, sans-serif\"))",
  "print(css_property_fuente.rule(\".caja\", \"Arial, sans-serif\"))"
 ],
 "propiedad-css-tamano-fuente": [
  "imprimir(propiedad_css_tamano_fuente.regla(\".caja\", \"16px\"))",
  "print(css_property_tamano_fuente.rule(\".caja\", \"16px\"))"
 ],
 "propiedad-css-borde-redondeado": [
  "imprimir(propiedad_css_borde_redondeado.regla(\".caja\", \"8px\"))",
  "print(css_property_borde_redondeado.rule(\".caja\", \"8px\"))"
 ],
 "propiedad-css-opacidad": [
  "imprimir(propiedad_css_opacidad.regla(\".caja\", \"0.5\"))",
  "print(css_property_opacidad.rule(\".caja\", \"0.5\"))"
 ],
 "aria-etiqueta": [
  "imprimir(aria_etiqueta.construir(\"Cerrar\"))",
  "print(aria_label_attr.build(\"Cerrar\"))"
 ],
 "aria-etiquetado-por": [
  "imprimir(aria_etiquetado_por.construir(\"titulo-principal\"))",
  "print(aria_labelledby_attr.build(\"titulo-principal\"))"
 ],
 "aria-descrito-por": [
  "imprimir(aria_descrito_por.construir(\"ayuda-precio\"))",
  "print(aria_describedby_attr.build(\"ayuda-precio\"))"
 ],
 "aria-oculto": [
  "imprimir(aria_oculto.construir(\"true\"))",
  "print(aria_hidden_attr.build(\"true\"))"
 ],
 "aria-expandido": [
  "imprimir(aria_expandido.construir(\"false\"))",
  "print(aria_expanded_attr.build(\"false\"))"
 ],
 "aria-marcado": [
  "imprimir(aria_marcado.construir(\"true\"))",
  "print(aria_checked_attr.build(\"true\"))"
 ],
 "aria-seleccionado": [
  "imprimir(aria_seleccionado.construir(\"true\"))",
  "print(aria_selected_attr.build(\"true\"))"
 ],
 "aria-deshabilitado": [
  "imprimir(aria_deshabilitado.construir(\"true\"))",
  "print(aria_disabled_attr.build(\"true\"))"
 ],
 "panaderia": [
  "imprimir(panaderia.precio_con_margen(50, 50))",
  "print(bakery.price_with_margin(50, 50))"
 ],
 "restaurante": [
  "imprimir(restaurante.precio_con_margen(50, 50))",
  "print(restaurant.price_with_margin(50, 50))"
 ],
 "cafeteria": [
  "imprimir(cafeteria.precio_con_margen(50, 50))",
  "print(coffee_shop.price_with_margin(50, 50))"
 ],
 "barberia": [
  "imprimir(barberia.precio_con_margen(50, 50))",
  "print(barbershop.price_with_margin(50, 50))"
 ],
 "salon-belleza": [
  "imprimir(salon_belleza.precio_con_margen(50, 50))",
  "print(beauty_salon.price_with_margin(50, 50))"
 ],
 "taller-mecanico": [
  "imprimir(taller_mecanico.precio_con_margen(50, 50))",
  "print(auto_shop.price_with_margin(50, 50))"
 ],
 "lavanderia": [
  "imprimir(lavanderia.precio_con_margen(50, 50))",
  "print(laundromat.price_with_margin(50, 50))"
 ],
 "farmacia": [
  "imprimir(farmacia.precio_con_margen(50, 50))",
  "print(pharmacy.price_with_margin(50, 50))"
 ],
 "ferreteria": [
  "imprimir(ferreteria.precio_con_margen(50, 50))",
  "print(hardware_store.price_with_margin(50, 50))"
 ],
 "colmado": [
  "imprimir(colmado.precio_con_margen(50, 50))",
  "print(grocery_store.price_with_margin(50, 50))"
 ],
 "tienda-ropa": [
  "imprimir(tienda_ropa.precio_con_margen(50, 50))",
  "print(clothing_store.price_with_margin(50, 50))"
 ],
 "joyeria": [
  "imprimir(joyeria.precio_con_margen(50, 50))",
  "print(jewelry_store.price_with_margin(50, 50))"
 ],
 "floreria": [
  "imprimir(floreria.precio_con_margen(50, 50))",
  "print(flower_shop.price_with_margin(50, 50))"
 ],
 "gimnasio": [
  "imprimir(gimnasio.precio_con_margen(50, 50))",
  "print(gym.price_with_margin(50, 50))"
 ],
 "hotel-pequeno": [
  "imprimir(hotel_pequeno.precio_con_margen(50, 50))",
  "print(small_hotel.price_with_margin(50, 50))"
 ],
 "servicio-limpieza": [
  "imprimir(servicio_limpieza.precio_con_margen(50, 50))",
  "print(cleaning_service.price_with_margin(50, 50))"
 ],
 "plomeria": [
  "imprimir(plomeria.precio_con_margen(50, 50))",
  "print(plumbing.price_with_margin(50, 50))"
 ],
 "electricista": [
  "imprimir(electricista.precio_con_margen(50, 50))",
  "print(electrician_service.price_with_margin(50, 50))"
 ],
 "jardineria": [
  "imprimir(jardineria.precio_con_margen(50, 50))",
  "print(landscaping.price_with_margin(50, 50))"
 ],
 "fotografia": [
  "imprimir(fotografia.precio_con_margen(50, 50))",
  "print(photography.price_with_margin(50, 50))"
 ],
 "diseno-web": [
  "imprimir(diseno_web.precio_con_margen(50, 50))",
  "print(web_design.price_with_margin(50, 50))"
 ],
 "food-truck": [
  "imprimir(food_truck.precio_con_margen(50, 50))",
  "print(food_truck_business.price_with_margin(50, 50))"
 ],
 "reposteria": [
  "imprimir(reposteria.precio_con_margen(50, 50))",
  "print(pastry_shop.price_with_margin(50, 50))"
 ],
 "veterinaria": [
  "imprimir(veterinaria.precio_con_margen(50, 50))",
  "print(veterinary_clinic.price_with_margin(50, 50))"
 ],
 "costo-receta": [
  "imprimir(costo_receta.costo_por_porcion([10, 5, 5], 4))",
  "print(recipe_cost.cost_per_serving([10, 5, 5], 4))"
 ],
 "rendimiento-cocina": [
  "imprimir(rendimiento_cocina.peso_neto(10, 20))",
  "print(kitchen_yield.net_weight(10, 20))"
 ],
 "ocupacion-hotelera": [
  "imprimir(ocupacion_hotelera.porcentaje(15, 20))",
  "print(hotel_occupancy.percent(15, 20))"
 ],
 "ingreso-por-habitacion": [
  "imprimir(ingreso_por_habitacion.revpar(100, 75))",
  "print(revpar.revpar(100, 75))"
 ],
 "costo-adquisicion-cliente": [
  "imprimir(costo_adquisicion_cliente.cac(1000, 50))",
  "print(customer_acquisition_cost.cac(1000, 50))"
 ],
 "valor-vida-cliente": [
  "imprimir(valor_vida_cliente.ltv(25, 4, 3))",
  "print(customer_lifetime_value.ltv(25, 4, 3))"
 ],
 "rotacion-inventario": [
  "imprimir(rotacion_inventario.rotacion(1000, 100, 300))",
  "print(inventory_turnover.turnover(1000, 100, 300))"
 ],
 "dias-inventario": [
  "imprimir(dias_inventario.dias(100, 365))",
  "print(days_of_inventory.days(100, 365))"
 ],
 "costo-envio-peso": [
  "imprimir(costo_envio_peso.costo(5, 2, 10, 3))",
  "print(shipping_by_weight.cost(5, 2, 10, 3))"
 ],
 "comision-tarjeta": [
  "imprimir(comision_tarjeta.neto(100, 3, 1))",
  "print(card_processing_fee.net(100, 3, 1))"
 ],
 "descuento-volumen": [
  "imprimir(descuento_volumen.total(10, 10, [[5, 10], [10, 15]]))",
  "print(volume_discount.total(10, 10, [[5, 10], [10, 15]]))"
 ],
 "precio-mayorista": [
  "imprimir(precio_mayorista.mayorista(100, 40))",
  "print(wholesale_price.wholesale(100, 40))"
 ],
 "alquiler-comercial": [
  "imprimir(alquiler_comercial.mensual(1000, 2))",
  "print(commercial_rent.monthly(1000, 2))"
 ],
 "costo-empleado": [
  "imprimir(costo_empleado.total(2000, 25))",
  "print(employee_cost.total(2000, 25))"
 ],
 "hora-facturable": [
  "imprimir(hora_facturable.tarifa(3000, 1000, 80))",
  "print(billable_hour.rate(3000, 1000, 80))"
 ],
 "comision-fija-por-venta": [
  "imprimir(comision_fija_por_venta.total(8))",
  "print(flat_sale_commission.total(8))"
 ],
 "comision-escalonada": [
  "imprimir(comision_escalonada.comision(10000))",
  "print(tiered_commission.commission(10000))"
 ],
 "comision-doble-nivel": [
  "imprimir(comision_doble_nivel.total(1000, 1000))",
  "print(two_tier_commission.total(1000, 1000))"
 ],
 "oferta-2x1": [
  "imprimir(oferta_2x1.total(10, 5))",
  "print(bogo_offer.total(10, 5))"
 ],
 "segunda-mitad-precio": [
  "imprimir(segunda_mitad_precio.total(10, 4))",
  "print(second_half_price.total(10, 4))"
 ],
 "descuento-cantidad": [
  "imprimir(descuento_cantidad.total(10, 10))",
  "print(quantity_discount.total(10, 10))"
 ],
 "descuento-pronto-pago": [
  "imprimir(descuento_pronto_pago.total(1000, 5))",
  "print(early_payment_discount.total(1000, 5))"
 ],
 "recargo-tardio": [
  "imprimir(recargo_tardio.total(1000, 25))",
  "print(late_fee.total(1000, 25))"
 ],
 "precio-paquete": [
  "imprimir(precio_paquete.paquete([40, 60]))",
  "print(bundle_price.bundle([40, 60]))"
 ],
 "suscripcion-anual": [
  "imprimir(suscripcion_anual.anual(10))",
  "print(annual_subscription.annual(10))"
 ],
 "prueba-gratis": [
  "imprimir(prueba_gratis.dias_restantes(4))",
  "print(free_trial.days_left(4))"
 ],
 "pago-referido": [
  "imprimir(pago_referido.total(7))",
  "print(referral_payout.total(7))"
 ],
 "prestamo-12-meses": [
  "imprimir(prestamo_12_meses.pago_mensual(1200, 0))",
  "print(month_loan_12.monthly_payment(1200, 0))"
 ],
 "prestamo-24-meses": [
  "imprimir(prestamo_24_meses.pago_mensual(2400, 0))",
  "print(month_loan_24.monthly_payment(2400, 0))"
 ],
 "prestamo-36-meses": [
  "imprimir(prestamo_36_meses.pago_mensual(3600, 0))",
  "print(month_loan_36.monthly_payment(3600, 0))"
 ],
 "prestamo-48-meses": [
  "imprimir(prestamo_48_meses.pago_mensual(4800, 0))",
  "print(month_loan_48.monthly_payment(4800, 0))"
 ],
 "prestamo-60-meses": [
  "imprimir(prestamo_60_meses.pago_mensual(6000, 0))",
  "print(month_loan_60.monthly_payment(6000, 0))"
 ],
 "prestamo-72-meses": [
  "imprimir(prestamo_72_meses.pago_mensual(7200, 0))",
  "print(month_loan_72.monthly_payment(7200, 0))"
 ]
};


const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 100, '100 fuentes .brakvo en tanda-11');

let funciones = 0;
for (const archivo of archivos) {
  const fuente = readFileSync(join(aqui, archivo), 'utf8');
  const m = fuente.match(/\/\/ modulo:\s*(\S+)\s*\|\s*(\S+)\s*\|\s*funciones:\s*(.+)/);
  assert.ok(m, archivo + ': encabezado modulo');
  const [, es, en, lista] = m;
  const pares = lista.split(',').map(x => x.trim().split('=').map(y => y.trim()));
  funciones += pares.length;
  const def = Brakvo.modules.find(x => x.es === es);
  assert.ok(def, es + ' en catálogo web');
  assert.equal(def.en, en, es + ' nombre EN');
  assert.deepEqual(def.funciones, pares.map(p => p[0]), es + ' funciones ES en catálogo');
  assert.deepEqual(def.functions, pares.map(p => p[1]), es + ' funciones EN en catálogo');
  assert.ok(SONDAS[es], es + ' tiene sonda');
  const rEs = Brakvo.runBrakvo('// brakvo:es\nusar "' + es + '"\n' + SONDAS[es][0]);
  assert.equal(rEs.error, null, es + ' ES: ' + rEs.error);
  const rEn = Brakvo.runBrakvo('use "' + en + '"\n' + SONDAS[es][1]);
  assert.equal(rEn.error, null, es + ' EN: ' + rEn.error);
  assert.equal(rEn.output, rEs.output, es + ' paridad ES/EN: ' + rEs.output + ' vs ' + rEn.output);
  assert.ok(rEs.output.trim().length > 0, es + ' sonda con salida');
  console.log('OK ' + es + ' / ' + en + ' -> ' + rEs.output.trim());
}
console.log('100/100 librerías tanda-11 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1475');
