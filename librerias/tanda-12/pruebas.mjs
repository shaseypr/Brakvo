/* Pruebas tanda-12: 100 librerías en Brakvo puro, embebidas web/CLI/compilado.
   Catálogo 975, sonda real ES+EN mismo resultado. */
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..', '..');
await import(join(raiz, 'docs/brakvo-engine.js'));
const Brakvo = globalThis.BrakvoPlayground;
assert.equal(Brakvo.modules.length, 1375, 'catálogo total 1375');
const SONDAS = {
 "ahorro-6-meses": [
  "imprimir(ahorro_6_meses.deposito_mensual(600, 0))",
  "print(month_savings_6.monthly_deposit(600, 0))"
 ],
 "ahorro-12-meses": [
  "imprimir(ahorro_12_meses.deposito_mensual(1200, 0))",
  "print(month_savings_12.monthly_deposit(1200, 0))"
 ],
 "ahorro-24-meses": [
  "imprimir(ahorro_24_meses.deposito_mensual(2400, 0))",
  "print(month_savings_24.monthly_deposit(2400, 0))"
 ],
 "ahorro-36-meses": [
  "imprimir(ahorro_36_meses.deposito_mensual(3600, 0))",
  "print(month_savings_36.monthly_deposit(3600, 0))"
 ],
 "ahorro-60-meses": [
  "imprimir(ahorro_60_meses.deposito_mensual(6000, 0))",
  "print(month_savings_60.monthly_deposit(6000, 0))"
 ],
 "fondo-emergencia": [
  "imprimir(fondo_emergencia.meta(1000, 3))",
  "print(emergency_fund.goal(1000, 3))"
 ],
 "presupuesto-alquiler": [
  "imprimir(presupuesto_alquiler.asignacion(1000))",
  "print(rent_budget.allocation(1000))"
 ],
 "presupuesto-nomina": [
  "imprimir(presupuesto_nomina.asignacion(1000))",
  "print(payroll_budget.allocation(1000))"
 ],
 "presupuesto-mercadeo": [
  "imprimir(presupuesto_mercadeo.asignacion(1000))",
  "print(marketing_budget.allocation(1000))"
 ],
 "presupuesto-inventario": [
  "imprimir(presupuesto_inventario.asignacion(1000))",
  "print(inventory_budget.allocation(1000))"
 ],
 "presupuesto-servicios": [
  "imprimir(presupuesto_servicios.asignacion(1000))",
  "print(utilities_budget.allocation(1000))"
 ],
 "presupuesto-transporte": [
  "imprimir(presupuesto_transporte.asignacion(1000))",
  "print(transport_budget.allocation(1000))"
 ],
 "presupuesto-seguros": [
  "imprimir(presupuesto_seguros.asignacion(1000))",
  "print(insurance_budget.allocation(1000))"
 ],
 "presupuesto-equipo": [
  "imprimir(presupuesto_equipo.asignacion(1000))",
  "print(equipment_budget.allocation(1000))"
 ],
 "presupuesto-capacitacion": [
  "imprimir(presupuesto_capacitacion.asignacion(1000))",
  "print(training_budget.allocation(1000))"
 ],
 "presupuesto-impuestos": [
  "imprimir(presupuesto_impuestos.asignacion(1000))",
  "print(tax_reserve_budget.allocation(1000))"
 ],
 "presupuesto-mantenimiento": [
  "imprimir(presupuesto_mantenimiento.asignacion(1000))",
  "print(maintenance_budget.allocation(1000))"
 ],
 "presupuesto-eventos": [
  "imprimir(presupuesto_eventos.asignacion(1000))",
  "print(events_budget.allocation(1000))"
 ],
 "inventario-perecedero": [
  "imprimir(inventario_perecedero.valor(10, 5))",
  "print(perishable_inventory.stock_value(10, 5))"
 ],
 "inventario-congelado": [
  "imprimir(inventario_congelado.valor(10, 5))",
  "print(frozen_inventory.stock_value(10, 5))"
 ],
 "inventario-seco": [
  "imprimir(inventario_seco.valor(10, 5))",
  "print(dry_goods_inventory.stock_value(10, 5))"
 ],
 "inventario-ropa": [
  "imprimir(inventario_ropa.valor(10, 5))",
  "print(apparel_inventory.stock_value(10, 5))"
 ],
 "inventario-electronica": [
  "imprimir(inventario_electronica.valor(10, 5))",
  "print(electronics_inventory.stock_value(10, 5))"
 ],
 "inventario-herramientas": [
  "imprimir(inventario_herramientas.valor(10, 5))",
  "print(tools_inventory.stock_value(10, 5))"
 ],
 "inventario-limpieza": [
  "imprimir(inventario_limpieza.valor(10, 5))",
  "print(cleaning_supplies_inventory.stock_value(10, 5))"
 ],
 "inventario-oficina": [
  "imprimir(inventario_oficina.valor(10, 5))",
  "print(office_supplies_inventory.stock_value(10, 5))"
 ],
 "inventario-bebidas": [
  "imprimir(inventario_bebidas.valor(10, 5))",
  "print(beverages_inventory.stock_value(10, 5))"
 ],
 "inventario-cosmeticos": [
  "imprimir(inventario_cosmeticos.valor(10, 5))",
  "print(cosmetics_inventory.stock_value(10, 5))"
 ],
 "inventario-repuestos": [
  "imprimir(inventario_repuestos.valor(10, 5))",
  "print(spare_parts_inventory.stock_value(10, 5))"
 ],
 "inventario-mascotas": [
  "imprimir(inventario_mascotas.valor(10, 5))",
  "print(pet_supplies_inventory.stock_value(10, 5))"
 ],
 "nomina-semanal": [
  "imprimir(nomina_semanal.pago_periodo(52000))",
  "print(weekly_payroll.period_pay(52000))"
 ],
 "nomina-quincenal": [
  "imprimir(nomina_quincenal.pago_periodo(52000))",
  "print(biweekly_payroll.period_pay(52000))"
 ],
 "nomina-mensual": [
  "imprimir(nomina_mensual.pago_periodo(60000))",
  "print(monthly_payroll.period_pay(60000))"
 ],
 "horas-extra": [
  "imprimir(horas_extra.pago(20, 5, 1.5))",
  "print(overtime_pay.pay(20, 5, 1.5))"
 ],
 "precio-99": [
  "imprimir(precio_99.ajustar(20))",
  "print(charm_pricing_99.adjust(20))"
 ],
 "precio-redondo": [
  "imprimir(precio_redondo.ajustar(19.6))",
  "print(round_pricing.adjust(19.6))"
 ],
 "precio-ancla": [
  "imprimir(precio_ancla.ajustar(80, 20))",
  "print(anchor_pricing.adjust(80, 20))"
 ],
 "precio-premium": [
  "imprimir(precio_premium.ajustar(100, 25))",
  "print(premium_pricing.adjust(100, 25))"
 ],
 "embudo-correo": [
  "imprimir(embudo_correo.clientes(1000))",
  "print(email_funnel.customers(1000))"
 ],
 "embudo-redes": [
  "imprimir(embudo_redes.clientes(1000))",
  "print(social_funnel.customers(1000))"
 ],
 "embudo-tienda": [
  "imprimir(embudo_tienda.clientes(1000))",
  "print(store_funnel.customers(1000))"
 ],
 "embudo-llamadas": [
  "imprimir(embudo_llamadas.clientes(1000))",
  "print(call_funnel.customers(1000))"
 ],
 "paleta-tono-rojo": [
  "imprimir(paleta_tono_rojo.hex(1, 0.5))",
  "print(red_tone_palette.hex(1, 0.5))"
 ],
 "paleta-tono-naranja": [
  "imprimir(paleta_tono_naranja.hex(1, 0.5))",
  "print(orange_tone_palette.hex(1, 0.5))"
 ],
 "paleta-tono-amarillo": [
  "imprimir(paleta_tono_amarillo.hex(1, 0.5))",
  "print(yellow_tone_palette.hex(1, 0.5))"
 ],
 "paleta-tono-lima": [
  "imprimir(paleta_tono_lima.hex(1, 0.5))",
  "print(lime_tone_palette.hex(1, 0.5))"
 ],
 "paleta-tono-verde": [
  "imprimir(paleta_tono_verde.hex(1, 0.5))",
  "print(green_tone_palette.hex(1, 0.5))"
 ],
 "paleta-tono-turquesa": [
  "imprimir(paleta_tono_turquesa.hex(1, 0.5))",
  "print(turquoise_tone_palette.hex(1, 0.5))"
 ],
 "paleta-tono-cian": [
  "imprimir(paleta_tono_cian.hex(1, 0.5))",
  "print(cyan_tone_palette.hex(1, 0.5))"
 ],
 "paleta-tono-azul": [
  "imprimir(paleta_tono_azul.hex(1, 0.5))",
  "print(blue_tone_palette.hex(1, 0.5))"
 ],
 "paleta-tono-violeta": [
  "imprimir(paleta_tono_violeta.hex(2))",
  "print(violet_tone_palette.hex(2))"
 ],
 "paleta-tono-magenta": [
  "imprimir(paleta_tono_magenta.hex(2))",
  "print(magenta_tone_palette.hex(2))"
 ],
 "paleta-complementaria": [
  "imprimir(paleta_complementaria.hexes(0, 1, 0.5))",
  "print(complementary_palette.hexes(0, 1, 0.5))"
 ],
 "paleta-analoga": [
  "imprimir(paleta_analoga.hexes(0, 1, 0.5))",
  "print(analogous_palette.hexes(0, 1, 0.5))"
 ],
 "paleta-triadica": [
  "imprimir(paleta_triadica.hexes(0, 1, 0.5))",
  "print(triadic_palette.hexes(0, 1, 0.5))"
 ],
 "paleta-tetradica": [
  "imprimir(paleta_tetradica.hexes(0, 1, 0.5))",
  "print(tetradic_palette.hexes(0, 1, 0.5))"
 ],
 "paleta-dividida": [
  "imprimir(paleta_dividida.hexes(0, 1, 0.5))",
  "print(split_complementary_palette.hexes(0, 1, 0.5))"
 ],
 "paleta-monocromatica": [
  "imprimir(paleta_monocromatica.hexes(0, 1, 0.5))",
  "print(monochromatic_palette.hexes(0, 1, 0.5))"
 ],
 "paleta-cuadrada": [
  "imprimir(paleta_cuadrada.hexes(0, 1, 0.5))",
  "print(square_harmony_palette.hexes(0, 1, 0.5))"
 ],
 "paleta-doble-complementaria": [
  "imprimir(paleta_doble_complementaria.hexes(0, 1, 0.5))",
  "print(double_complementary_palette.hexes(0, 1, 0.5))"
 ],
 "suavizado-cuadratica-entrada": [
  "imprimir(suavizado_cuadratica_entrada.aplicar(0.5))",
  "print(easing_quad_in.apply(0.5))"
 ],
 "suavizado-cuadratica-salida": [
  "imprimir(suavizado_cuadratica_salida.aplicar(0.5))",
  "print(easing_quad_out.apply(0.5))"
 ],
 "suavizado-cuadratica-ambas": [
  "imprimir(suavizado_cuadratica_ambas.aplicar(0.5))",
  "print(easing_quad_in_out.apply(0.5))"
 ],
 "suavizado-cubica-entrada": [
  "imprimir(suavizado_cubica_entrada.aplicar(0.5))",
  "print(easing_cubic_in.apply(0.5))"
 ],
 "suavizado-cubica-salida": [
  "imprimir(suavizado_cubica_salida.aplicar(0.5))",
  "print(easing_cubic_out.apply(0.5))"
 ],
 "suavizado-cubica-ambas": [
  "imprimir(suavizado_cubica_ambas.aplicar(0.5))",
  "print(easing_cubic_in_out.apply(0.5))"
 ],
 "efecto-seno-entrada": [
  "imprimir(efecto_seno_entrada.aplicar(0.5))",
  "print(easing_sine_in.apply(0.5))"
 ],
 "efecto-seno-salida": [
  "imprimir(efecto_seno_salida.aplicar(0.5))",
  "print(easing_sine_out.apply(0.5))"
 ],
 "suavizado-seno-ambas": [
  "imprimir(suavizado_seno_ambas.aplicar(0.5))",
  "print(easing_sine_in_out.apply(0.5))"
 ],
 "suavizado-exponencial-entrada": [
  "imprimir(suavizado_exponencial_entrada.aplicar(0.5))",
  "print(easing_expo_in.apply(0.5))"
 ],
 "efecto-exponencial-salida": [
  "imprimir(efecto_exponencial_salida.aplicar(0.5))",
  "print(easing_expo_out.apply(0.5))"
 ],
 "efecto-circular-salida": [
  "imprimir(efecto_circular_salida.aplicar(0.5))",
  "print(easing_circ_out.apply(0.5))"
 ],
 "efecto-retroceso-salida": [
  "imprimir(efecto_retroceso_salida.aplicar(0.5))",
  "print(easing_back_out.apply(0.5))"
 ],
 "efecto-rebote-salida": [
  "imprimir(efecto_rebote_salida.aplicar(0.5))",
  "print(easing_bounce_out.apply(0.5))"
 ],
 "suavizado-elastica-salida": [
  "imprimir(suavizado_elastica_salida.aplicar(0.5))",
  "print(easing_elastic_out.apply(0.5))"
 ],
 "forma-estrella": [
  "imprimir(entero(forma_estrella.perimetro(0, 0, 10, 5) * 1000 + 0.5) / 1000.0)",
  "print(int(star_shape.perimeter(0, 0, 10, 5) * 1000 + 0.5) / 1000.0)"
 ],
 "forma-corazon": [
  "imprimir(entero(forma_corazon.perimetro(0, 0, 10, 36) * 1000 + 0.5) / 1000.0)",
  "print(int(heart_shape.perimeter(0, 0, 10, 36) * 1000 + 0.5) / 1000.0)"
 ],
 "forma-poligono-regular": [
  "imprimir(entero(forma_poligono_regular.perimetro(0, 0, 10, 6) * 1000 + 0.5) / 1000.0)",
  "print(int(regular_polygon_shape.perimeter(0, 0, 10, 6) * 1000 + 0.5) / 1000.0)"
 ],
 "forma-engranaje": [
  "imprimir(entero(forma_engranaje.perimetro(0, 0, 10, 8) * 1000 + 0.5) / 1000.0)",
  "print(int(gear_shape.perimeter(0, 0, 10, 8) * 1000 + 0.5) / 1000.0)"
 ],
 "forma-flecha": [
  "imprimir(entero(forma_flecha.perimetro(0, 0, 10, 0) * 1000 + 0.5) / 1000.0)",
  "print(int(arrow_shape.perimeter(0, 0, 10, 0) * 1000 + 0.5) / 1000.0)"
 ],
 "forma-rayo": [
  "imprimir(entero(forma_rayo.perimetro(0, 0, 10, 0) * 1000 + 0.5) / 1000.0)",
  "print(int(lightning_bolt_shape.perimeter(0, 0, 10, 0) * 1000 + 0.5) / 1000.0)"
 ],
 "forma-gota": [
  "imprimir(entero(forma_gota.perimetro(0, 0, 10, 36) * 1000 + 0.5) / 1000.0)",
  "print(int(droplet_shape.perimeter(0, 0, 10, 36) * 1000 + 0.5) / 1000.0)"
 ],
 "forma-luna-creciente": [
  "imprimir(entero(forma_luna_creciente.perimetro(0, 0, 10, 12) * 1000 + 0.5) / 1000.0)",
  "print(int(crescent_moon_shape.perimeter(0, 0, 10, 12) * 1000 + 0.5) / 1000.0)"
 ],
 "forma-flor": [
  "imprimir(entero(forma_flor.perimetro(0, 0, 10, 6) * 1000 + 0.5) / 1000.0)",
  "print(int(flower_shape.perimeter(0, 0, 10, 6) * 1000 + 0.5) / 1000.0)"
 ],
 "forma-hoja": [
  "imprimir(entero(forma_hoja.perimetro(0, 0, 10, 12) * 1000 + 0.5) / 1000.0)",
  "print(int(leaf_shape.perimeter(0, 0, 10, 12) * 1000 + 0.5) / 1000.0)"
 ],
 "forma-escudo": [
  "imprimir(entero(forma_escudo.perimetro(0, 0, 10, 10) * 1000 + 0.5) / 1000.0)",
  "print(int(shield_shape.perimeter(0, 0, 10, 10) * 1000 + 0.5) / 1000.0)"
 ],
 "forma-corona": [
  "imprimir(entero(forma_corona.perimetro(0, 0, 10, 3) * 1000 + 0.5) / 1000.0)",
  "print(int(crown_shape.perimeter(0, 0, 10, 3) * 1000 + 0.5) / 1000.0)"
 ],
 "forma-diamante": [
  "imprimir(entero(forma_diamante.perimetro(0, 0, 10, 0) * 1000 + 0.5) / 1000.0)",
  "print(int(diamond_shape.perimeter(0, 0, 10, 0) * 1000 + 0.5) / 1000.0)"
 ],
 "forma-espiral": [
  "imprimir(entero(forma_espiral.perimetro(0, 0, 10, 3) * 1000 + 0.5) / 1000.0)",
  "print(int(spiral_shape.perimeter(0, 0, 10, 3) * 1000 + 0.5) / 1000.0)"
 ],
 "patron-puntos": [
  "imprimir(largo(patron_puntos.css(24, \"#d4af37\", \"#111111\")))",
  "print(len(dots_pattern.css(24, \"#d4af37\", \"#111111\")))"
 ],
 "patron-rayas": [
  "imprimir(largo(patron_rayas.css(24, \"#d4af37\", \"#111111\")))",
  "print(len(stripes_pattern.css(24, \"#d4af37\", \"#111111\")))"
 ],
 "patron-cuadricula": [
  "imprimir(largo(patron_cuadricula.css(24, \"#d4af37\", \"#111111\")))",
  "print(len(grid_pattern.css(24, \"#d4af37\", \"#111111\")))"
 ],
 "patron-rombos": [
  "imprimir(largo(patron_rombos.css(24, \"#d4af37\", \"#111111\")))",
  "print(len(diamonds_pattern.css(24, \"#d4af37\", \"#111111\")))"
 ],
 "patron-hexagonos": [
  "imprimir(largo(patron_hexagonos.css(24, \"#d4af37\", \"#111111\")))",
  "print(len(hexagons_pattern.css(24, \"#d4af37\", \"#111111\")))"
 ],
 "patron-ladrillos": [
  "imprimir(largo(patron_ladrillos.css(24, \"#d4af37\", \"#111111\")))",
  "print(len(bricks_pattern.css(24, \"#d4af37\", \"#111111\")))"
 ],
 "patron-chevron": [
  "imprimir(largo(patron_chevron.css(24, \"#d4af37\", \"#111111\")))",
  "print(len(chevron_pattern.css(24, \"#d4af37\", \"#111111\")))"
 ],
 "patron-ondas": [
  "imprimir(largo(patron_ondas.css(24, \"#d4af37\", \"#111111\")))",
  "print(len(waves_pattern.css(24, \"#d4af37\", \"#111111\")))"
 ],
 "patron-cruces": [
  "imprimir(largo(patron_cruces.css(24, \"#d4af37\", \"#111111\")))",
  "print(len(crosses_pattern.css(24, \"#d4af37\", \"#111111\")))"
 ],
 "patron-triangulos": [
  "imprimir(largo(patron_triangulos.css(24, \"#d4af37\", \"#111111\")))",
  "print(len(triangles_pattern.css(24, \"#d4af37\", \"#111111\")))"
 ],
 "material-oro": [
  "imprimir(entero(material_oro.brillo(1) * 1000 + 0.5) / 1000.0)",
  "print(int(gold_material.shine(1) * 1000 + 0.5) / 1000.0)"
 ]
};


const archivos = readdirSync(aqui).filter(f => f.endsWith('.brakvo'));
assert.equal(archivos.length, 100, '100 fuentes .brakvo en tanda-12');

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
console.log('100/100 librerías tanda-12 OK (ES+EN, web) · ' + funciones + ' funciones · catálogo total 1375');
