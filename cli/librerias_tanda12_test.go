package main

// Tanda-12: 100 librerías en Brakvo puro, embebidas en CLI.
// Mismas sondas que librerias/tanda-12/pruebas.mjs (web): paridad CLI=web ES=EN.
import (
	"bytes"
	"strings"
	"testing"
)

func TestLibreriasTanda12Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 1075 {
		t.Fatalf("catálogo: %d módulos, quiero 1075", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"ahorro-6-meses", "6-month-savings", "imprimir(ahorro_6_meses.deposito_mensual(600, 0))", "print(month_savings_6.monthly_deposit(600, 0))", "100"},
		{"ahorro-12-meses", "12-month-savings", "imprimir(ahorro_12_meses.deposito_mensual(1200, 0))", "print(month_savings_12.monthly_deposit(1200, 0))", "100"},
		{"ahorro-24-meses", "24-month-savings", "imprimir(ahorro_24_meses.deposito_mensual(2400, 0))", "print(month_savings_24.monthly_deposit(2400, 0))", "100"},
		{"ahorro-36-meses", "36-month-savings", "imprimir(ahorro_36_meses.deposito_mensual(3600, 0))", "print(month_savings_36.monthly_deposit(3600, 0))", "100"},
		{"ahorro-60-meses", "60-month-savings", "imprimir(ahorro_60_meses.deposito_mensual(6000, 0))", "print(month_savings_60.monthly_deposit(6000, 0))", "100"},
		{"fondo-emergencia", "emergency-fund", "imprimir(fondo_emergencia.meta(1000, 3))", "print(emergency_fund.goal(1000, 3))", "3000"},
		{"presupuesto-alquiler", "rent-budget", "imprimir(presupuesto_alquiler.asignacion(1000))", "print(rent_budget.allocation(1000))", "150"},
		{"presupuesto-nomina", "payroll-budget", "imprimir(presupuesto_nomina.asignacion(1000))", "print(payroll_budget.allocation(1000))", "300"},
		{"presupuesto-mercadeo", "marketing-budget", "imprimir(presupuesto_mercadeo.asignacion(1000))", "print(marketing_budget.allocation(1000))", "80"},
		{"presupuesto-inventario", "inventory-budget", "imprimir(presupuesto_inventario.asignacion(1000))", "print(inventory_budget.allocation(1000))", "250"},
		{"presupuesto-servicios", "utilities-budget", "imprimir(presupuesto_servicios.asignacion(1000))", "print(utilities_budget.allocation(1000))", "50"},
		{"presupuesto-transporte", "transport-budget", "imprimir(presupuesto_transporte.asignacion(1000))", "print(transport_budget.allocation(1000))", "40"},
		{"presupuesto-seguros", "insurance-budget", "imprimir(presupuesto_seguros.asignacion(1000))", "print(insurance_budget.allocation(1000))", "30"},
		{"presupuesto-equipo", "equipment-budget", "imprimir(presupuesto_equipo.asignacion(1000))", "print(equipment_budget.allocation(1000))", "50"},
		{"presupuesto-capacitacion", "training-budget", "imprimir(presupuesto_capacitacion.asignacion(1000))", "print(training_budget.allocation(1000))", "20"},
		{"presupuesto-impuestos", "tax-reserve-budget", "imprimir(presupuesto_impuestos.asignacion(1000))", "print(tax_reserve_budget.allocation(1000))", "100"},
		{"presupuesto-mantenimiento", "maintenance-budget", "imprimir(presupuesto_mantenimiento.asignacion(1000))", "print(maintenance_budget.allocation(1000))", "30"},
		{"presupuesto-eventos", "events-budget", "imprimir(presupuesto_eventos.asignacion(1000))", "print(events_budget.allocation(1000))", "20"},
		{"inventario-perecedero", "perishable-inventory", "imprimir(inventario_perecedero.valor(10, 5))", "print(perishable_inventory.stock_value(10, 5))", "50"},
		{"inventario-congelado", "frozen-inventory", "imprimir(inventario_congelado.valor(10, 5))", "print(frozen_inventory.stock_value(10, 5))", "50"},
		{"inventario-seco", "dry-goods-inventory", "imprimir(inventario_seco.valor(10, 5))", "print(dry_goods_inventory.stock_value(10, 5))", "50"},
		{"inventario-ropa", "apparel-inventory", "imprimir(inventario_ropa.valor(10, 5))", "print(apparel_inventory.stock_value(10, 5))", "50"},
		{"inventario-electronica", "electronics-inventory", "imprimir(inventario_electronica.valor(10, 5))", "print(electronics_inventory.stock_value(10, 5))", "50"},
		{"inventario-herramientas", "tools-inventory", "imprimir(inventario_herramientas.valor(10, 5))", "print(tools_inventory.stock_value(10, 5))", "50"},
		{"inventario-limpieza", "cleaning-supplies-inventory", "imprimir(inventario_limpieza.valor(10, 5))", "print(cleaning_supplies_inventory.stock_value(10, 5))", "50"},
		{"inventario-oficina", "office-supplies-inventory", "imprimir(inventario_oficina.valor(10, 5))", "print(office_supplies_inventory.stock_value(10, 5))", "50"},
		{"inventario-bebidas", "beverages-inventory", "imprimir(inventario_bebidas.valor(10, 5))", "print(beverages_inventory.stock_value(10, 5))", "50"},
		{"inventario-cosmeticos", "cosmetics-inventory", "imprimir(inventario_cosmeticos.valor(10, 5))", "print(cosmetics_inventory.stock_value(10, 5))", "50"},
		{"inventario-repuestos", "spare-parts-inventory", "imprimir(inventario_repuestos.valor(10, 5))", "print(spare_parts_inventory.stock_value(10, 5))", "50"},
		{"inventario-mascotas", "pet-supplies-inventory", "imprimir(inventario_mascotas.valor(10, 5))", "print(pet_supplies_inventory.stock_value(10, 5))", "50"},
		{"nomina-semanal", "weekly-payroll", "imprimir(nomina_semanal.pago_periodo(52000))", "print(weekly_payroll.period_pay(52000))", "1000"},
		{"nomina-quincenal", "biweekly-payroll", "imprimir(nomina_quincenal.pago_periodo(52000))", "print(biweekly_payroll.period_pay(52000))", "2000"},
		{"nomina-mensual", "monthly-payroll", "imprimir(nomina_mensual.pago_periodo(60000))", "print(monthly_payroll.period_pay(60000))", "5000"},
		{"horas-extra", "overtime-pay", "imprimir(horas_extra.pago(20, 5, 1.5))", "print(overtime_pay.pay(20, 5, 1.5))", "150"},
		{"precio-99", "charm-pricing-99", "imprimir(precio_99.ajustar(20))", "print(charm_pricing_99.adjust(20))", "19.99"},
		{"precio-redondo", "round-pricing", "imprimir(precio_redondo.ajustar(19.6))", "print(round_pricing.adjust(19.6))", "20"},
		{"precio-ancla", "anchor-pricing", "imprimir(precio_ancla.ajustar(80, 20))", "print(anchor_pricing.adjust(80, 20))", "100"},
		{"precio-premium", "premium-pricing", "imprimir(precio_premium.ajustar(100, 25))", "print(premium_pricing.adjust(100, 25))", "125"},
		{"embudo-correo", "email-funnel", "imprimir(embudo_correo.clientes(1000))", "print(email_funnel.customers(1000))", "250"},
		{"embudo-redes", "social-funnel", "imprimir(embudo_redes.clientes(1000))", "print(social_funnel.customers(1000))", "50"},
		{"embudo-tienda", "store-funnel", "imprimir(embudo_tienda.clientes(1000))", "print(store_funnel.customers(1000))", "300"},
		{"embudo-llamadas", "call-funnel", "imprimir(embudo_llamadas.clientes(1000))", "print(call_funnel.customers(1000))", "200"},
		{"paleta-tono-rojo", "red-tone-palette", "imprimir(paleta_tono_rojo.hex(1, 0.5))", "print(red_tone_palette.hex(1, 0.5))", "#FF0000"},
		{"paleta-tono-naranja", "orange-tone-palette", "imprimir(paleta_tono_naranja.hex(1, 0.5))", "print(orange_tone_palette.hex(1, 0.5))", "#FF8000"},
		{"paleta-tono-amarillo", "yellow-tone-palette", "imprimir(paleta_tono_amarillo.hex(1, 0.5))", "print(yellow_tone_palette.hex(1, 0.5))", "#FFEA00"},
		{"paleta-tono-lima", "lime-tone-palette", "imprimir(paleta_tono_lima.hex(1, 0.5))", "print(lime_tone_palette.hex(1, 0.5))", "#80FF00"},
		{"paleta-tono-verde", "green-tone-palette", "imprimir(paleta_tono_verde.hex(1, 0.5))", "print(green_tone_palette.hex(1, 0.5))", "#00FF55"},
		{"paleta-tono-turquesa", "turquoise-tone-palette", "imprimir(paleta_tono_turquesa.hex(1, 0.5))", "print(turquoise_tone_palette.hex(1, 0.5))", "#00FFEA"},
		{"paleta-tono-cian", "cyan-tone-palette", "imprimir(paleta_tono_cian.hex(1, 0.5))", "print(cyan_tone_palette.hex(1, 0.5))", "#00BFFF"},
		{"paleta-tono-azul", "blue-tone-palette", "imprimir(paleta_tono_azul.hex(1, 0.5))", "print(blue_tone_palette.hex(1, 0.5))", "#0055FF"},
		{"paleta-tono-violeta", "violet-tone-palette", "imprimir(paleta_tono_violeta.hex(2))", "print(violet_tone_palette.hex(2))", "#7126d9"},
		{"paleta-tono-magenta", "magenta-tone-palette", "imprimir(paleta_tono_magenta.hex(2))", "print(magenta_tone_palette.hex(2))", "#d926ac"},
		{"paleta-complementaria", "complementary-palette", "imprimir(paleta_complementaria.hexes(0, 1, 0.5))", "print(complementary_palette.hexes(0, 1, 0.5))", "[\"#ff0000\", \"#00ffff\"]"},
		{"paleta-analoga", "analogous-palette", "imprimir(paleta_analoga.hexes(0, 1, 0.5))", "print(analogous_palette.hexes(0, 1, 0.5))", "[\"#ff0080\", \"#ff0000\", \"#ff8000\"]"},
		{"paleta-triadica", "triadic-palette", "imprimir(paleta_triadica.hexes(0, 1, 0.5))", "print(triadic_palette.hexes(0, 1, 0.5))", "[\"#ff0000\", \"#00ff00\", \"#0000ff\"]"},
		{"paleta-tetradica", "tetradic-palette", "imprimir(paleta_tetradica.hexes(0, 1, 0.5))", "print(tetradic_palette.hexes(0, 1, 0.5))", "[\"#ff0000\", \"#ffff00\", \"#00ffff\", \"#0000ff\"]"},
		{"paleta-dividida", "split-complementary-palette", "imprimir(paleta_dividida.hexes(0, 1, 0.5))", "print(split_complementary_palette.hexes(0, 1, 0.5))", "[\"#ff0000\", \"#00ff80\", \"#0080ff\"]"},
		{"paleta-monocromatica", "monochromatic-palette", "imprimir(paleta_monocromatica.hexes(0, 1, 0.5))", "print(monochromatic_palette.hexes(0, 1, 0.5))", "[\"#660000\", \"#cc0000\", \"#ff3333\", \"#ff9999\"]"},
		{"paleta-cuadrada", "square-harmony-palette", "imprimir(paleta_cuadrada.hexes(0, 1, 0.5))", "print(square_harmony_palette.hexes(0, 1, 0.5))", "[\"#ff0000\", \"#80ff00\", \"#00ffff\", \"#8000ff\"]"},
		{"paleta-doble-complementaria", "double-complementary-palette", "imprimir(paleta_doble_complementaria.hexes(0, 1, 0.5))", "print(double_complementary_palette.hexes(0, 1, 0.5))", "[\"#ff0000\", \"#ff8000\", \"#00ffff\", \"#0080ff\"]"},
		{"suavizado-cuadratica-entrada", "easing-quad-in", "imprimir(suavizado_cuadratica_entrada.aplicar(0.5))", "print(easing_quad_in.apply(0.5))", "0.25"},
		{"suavizado-cuadratica-salida", "easing-quad-out", "imprimir(suavizado_cuadratica_salida.aplicar(0.5))", "print(easing_quad_out.apply(0.5))", "0.75"},
		{"suavizado-cuadratica-ambas", "easing-quad-in-out", "imprimir(suavizado_cuadratica_ambas.aplicar(0.5))", "print(easing_quad_in_out.apply(0.5))", "0.5"},
		{"suavizado-cubica-entrada", "easing-cubic-in", "imprimir(suavizado_cubica_entrada.aplicar(0.5))", "print(easing_cubic_in.apply(0.5))", "0.125"},
		{"suavizado-cubica-salida", "easing-cubic-out", "imprimir(suavizado_cubica_salida.aplicar(0.5))", "print(easing_cubic_out.apply(0.5))", "0.875"},
		{"suavizado-cubica-ambas", "easing-cubic-in-out", "imprimir(suavizado_cubica_ambas.aplicar(0.5))", "print(easing_cubic_in_out.apply(0.5))", "0.5"},
		{"efecto-seno-entrada", "easing-sine-in", "imprimir(efecto_seno_entrada.aplicar(0.5))", "print(easing_sine_in.apply(0.5))", "0.292893218813"},
		{"efecto-seno-salida", "easing-sine-out", "imprimir(efecto_seno_salida.aplicar(0.5))", "print(easing_sine_out.apply(0.5))", "0.707106781187"},
		{"suavizado-seno-ambas", "easing-sine-in-out", "imprimir(suavizado_seno_ambas.aplicar(0.5))", "print(easing_sine_in_out.apply(0.5))", "0.5"},
		{"suavizado-exponencial-entrada", "easing-expo-in", "imprimir(suavizado_exponencial_entrada.aplicar(0.5))", "print(easing_expo_in.apply(0.5))", "0.03125"},
		{"efecto-exponencial-salida", "easing-expo-out", "imprimir(efecto_exponencial_salida.aplicar(0.5))", "print(easing_expo_out.apply(0.5))", "0.96875"},
		{"efecto-circular-salida", "easing-circ-out", "imprimir(efecto_circular_salida.aplicar(0.5))", "print(easing_circ_out.apply(0.5))", "0.866025403784"},
		{"efecto-retroceso-salida", "easing-back-out", "imprimir(efecto_retroceso_salida.aplicar(0.5))", "print(easing_back_out.apply(0.5))", "1.0876975"},
		{"efecto-rebote-salida", "easing-bounce-out", "imprimir(efecto_rebote_salida.aplicar(0.5))", "print(easing_bounce_out.apply(0.5))", "0.765625"},
		{"suavizado-elastica-salida", "easing-elastic-out", "imprimir(suavizado_elastica_salida.aplicar(0.5))", "print(easing_elastic_out.apply(0.5))", "1.015625"},
		{"forma-estrella", "star-shape", "imprimir(entero(forma_estrella.perimetro(0, 0, 10, 5) * 1000 + 0.5) / 1000.0)", "print(int(star_shape.perimeter(0, 0, 10, 5) * 1000 + 0.5) / 1000.0)", "68.876"},
		{"forma-corazon", "heart-shape", "imprimir(entero(forma_corazon.perimetro(0, 0, 10, 36) * 1000 + 0.5) / 1000.0)", "print(int(heart_shape.perimeter(0, 0, 10, 36) * 1000 + 0.5) / 1000.0)", "59.871"},
		{"forma-poligono-regular", "regular-polygon-shape", "imprimir(entero(forma_poligono_regular.perimetro(0, 0, 10, 6) * 1000 + 0.5) / 1000.0)", "print(int(regular_polygon_shape.perimeter(0, 0, 10, 6) * 1000 + 0.5) / 1000.0)", "60"},
		{"forma-engranaje", "gear-shape", "imprimir(entero(forma_engranaje.perimetro(0, 0, 10, 8) * 1000 + 0.5) / 1000.0)", "print(int(gear_shape.perimeter(0, 0, 10, 8) * 1000 + 0.5) / 1000.0)", "77.955"},
		{"forma-flecha", "arrow-shape", "imprimir(entero(forma_flecha.perimetro(0, 0, 10, 0) * 1000 + 0.5) / 1000.0)", "print(int(arrow_shape.perimeter(0, 0, 10, 0) * 1000 + 0.5) / 1000.0)", "56"},
		{"forma-rayo", "lightning-bolt-shape", "imprimir(entero(forma_rayo.perimetro(0, 0, 10, 0) * 1000 + 0.5) / 1000.0)", "print(int(lightning_bolt_shape.perimeter(0, 0, 10, 0) * 1000 + 0.5) / 1000.0)", "52.39"},
		{"forma-gota", "droplet-shape", "imprimir(entero(forma_gota.perimetro(0, 0, 10, 36) * 1000 + 0.5) / 1000.0)", "print(int(droplet_shape.perimeter(0, 0, 10, 36) * 1000 + 0.5) / 1000.0)", "69.771"},
		{"forma-luna-creciente", "crescent-moon-shape", "imprimir(entero(forma_luna_creciente.perimetro(0, 0, 10, 12) * 1000 + 0.5) / 1000.0)", "print(int(crescent_moon_shape.perimeter(0, 0, 10, 12) * 1000 + 0.5) / 1000.0)", "68.75"},
		{"forma-flor", "flower-shape", "imprimir(entero(forma_flor.perimetro(0, 0, 10, 6) * 1000 + 0.5) / 1000.0)", "print(int(flower_shape.perimeter(0, 0, 10, 6) * 1000 + 0.5) / 1000.0)", "106.829"},
		{"forma-hoja", "leaf-shape", "imprimir(entero(forma_hoja.perimetro(0, 0, 10, 12) * 1000 + 0.5) / 1000.0)", "print(int(leaf_shape.perimeter(0, 0, 10, 12) * 1000 + 0.5) / 1000.0)", "44.979"},
		{"forma-escudo", "shield-shape", "imprimir(entero(forma_escudo.perimetro(0, 0, 10, 10) * 1000 + 0.5) / 1000.0)", "print(int(shield_shape.perimeter(0, 0, 10, 10) * 1000 + 0.5) / 1000.0)", "60.316"},
		{"forma-corona", "crown-shape", "imprimir(entero(forma_corona.perimetro(0, 0, 10, 3) * 1000 + 0.5) / 1000.0)", "print(int(crown_shape.perimeter(0, 0, 10, 3) * 1000 + 0.5) / 1000.0)", "70.284"},
		{"forma-diamante", "diamond-shape", "imprimir(entero(forma_diamante.perimetro(0, 0, 10, 0) * 1000 + 0.5) / 1000.0)", "print(int(diamond_shape.perimeter(0, 0, 10, 0) * 1000 + 0.5) / 1000.0)", "50.736"},
		{"forma-espiral", "spiral-shape", "imprimir(entero(forma_espiral.perimetro(0, 0, 10, 3) * 1000 + 0.5) / 1000.0)", "print(int(spiral_shape.perimeter(0, 0, 10, 3) * 1000 + 0.5) / 1000.0)", "95.059"},
		{"patron-puntos", "dots-pattern", "imprimir(largo(patron_puntos.css(24, \"#d4af37\", \"#111111\")))", "print(len(dots_pattern.css(24, \"#d4af37\", \"#111111\")))", "135"},
		{"patron-rayas", "stripes-pattern", "imprimir(largo(patron_rayas.css(24, \"#d4af37\", \"#111111\")))", "print(len(stripes_pattern.css(24, \"#d4af37\", \"#111111\")))", "89"},
		{"patron-cuadricula", "grid-pattern", "imprimir(largo(patron_cuadricula.css(24, \"#d4af37\", \"#111111\")))", "print(len(grid_pattern.css(24, \"#d4af37\", \"#111111\")))", "191"},
		{"patron-rombos", "diamonds-pattern", "imprimir(largo(patron_rombos.css(24, \"#d4af37\", \"#111111\")))", "print(len(diamonds_pattern.css(24, \"#d4af37\", \"#111111\")))", "187"},
		{"patron-hexagonos", "hexagons-pattern", "imprimir(largo(patron_hexagonos.css(24, \"#d4af37\", \"#111111\")))", "print(len(hexagons_pattern.css(24, \"#d4af37\", \"#111111\")))", "379"},
		{"patron-ladrillos", "bricks-pattern", "imprimir(largo(patron_ladrillos.css(24, \"#d4af37\", \"#111111\")))", "print(len(bricks_pattern.css(24, \"#d4af37\", \"#111111\")))", "677"},
		{"patron-chevron", "chevron-pattern", "imprimir(largo(patron_chevron.css(24, \"#d4af37\", \"#111111\")))", "print(len(chevron_pattern.css(24, \"#d4af37\", \"#111111\")))", "188"},
		{"patron-ondas", "waves-pattern", "imprimir(largo(patron_ondas.css(24, \"#d4af37\", \"#111111\")))", "print(len(waves_pattern.css(24, \"#d4af37\", \"#111111\")))", "172"},
		{"patron-cruces", "crosses-pattern", "imprimir(largo(patron_cruces.css(24, \"#d4af37\", \"#111111\")))", "print(len(crosses_pattern.css(24, \"#d4af37\", \"#111111\")))", "444"},
		{"patron-triangulos", "triangles-pattern", "imprimir(largo(patron_triangulos.css(24, \"#d4af37\", \"#111111\")))", "print(len(triangles_pattern.css(24, \"#d4af37\", \"#111111\")))", "151"},
		{"material-oro", "gold-material", "imprimir(entero(material_oro.brillo(1) * 1000 + 0.5) / 1000.0)", "print(int(gold_material.shine(1) * 1000 + 0.5) / 1000.0)", "81.487"},
	}
	if len(casos) != 100 {
		t.Fatalf("sondas tanda-12: %d, quiero 100", len(casos))
	}
	for _, c := range casos {
		for _, ruta := range []struct{ nombre, src string }{
			{"ES", "// brakvo:es\nusar \"" + c.es + "\"\n" + c.codigoES},
			{"EN", "use \"" + c.en + "\"\n" + c.codigoEN},
		} {
			var salida, errores bytes.Buffer
			codigo, err := runSource(ruta.src, &salida, &errores, nil)
			if err != nil || codigo != 0 {
				t.Errorf("%s %s: codigo=%d err=%v salida=%q", c.es, ruta.nombre, codigo, err, salida.String())
				continue
			}
			got := strings.TrimSpace(salida.String())
			norm := func(s string) string {
				s = strings.ReplaceAll(s, "\"", "")
				s = strings.ReplaceAll(s, ".0]", "]")
				s = strings.ReplaceAll(s, ".0,", ",")
				return strings.TrimSuffix(s, ".0")
			}
			if norm(got) != norm(c.esperado) {
				t.Errorf("%s %s: salida %q, quiero %q (paridad con web)", c.es, ruta.nombre, got, c.esperado)
			}
		}
	}
}
