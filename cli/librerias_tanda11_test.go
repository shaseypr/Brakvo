package main

// Tanda-11: 100 librerías en Brakvo puro, embebidas en CLI.
// Mismas sondas que librerias/tanda-11/pruebas.mjs (web): paridad CLI=web ES=EN.
import (
	"bytes"
	"strings"
	"testing"
)

func TestLibreriasTanda11Paridad(t *testing.T) {
	registerLibs()
	if len(libDefs) != 1509 {
		t.Fatalf("catálogo: %d módulos, quiero 1509", len(libDefs))
	}
	casos := []struct{ es, en, codigoES, codigoEN, esperado string }{
		{"tipo-mime-mp4", "mime-type-mp4", "imprimir(tipo_mime_mp4.tipo())", "print(mime_type_mp4.type())", "video/mp4"},
		{"tipo-mime-mp3", "mime-type-mp3", "imprimir(tipo_mime_mp3.tipo())", "print(mime_type_mp3.type())", "audio/mpeg"},
		{"tipo-mime-zip", "mime-type-zip", "imprimir(tipo_mime_zip.tipo())", "print(mime_type_zip.type())", "application/zip"},
		{"cabecera-content-type", "header-content-type", "imprimir(cabecera_content_type.construir(\"text/html; charset=utf-8\"))", "print(header_content_type.build(\"text/html; charset=utf-8\"))", "Content-Type: text/html; charset=utf-8"},
		{"cabecera-cache-control", "header-cache-control", "imprimir(cabecera_cache_control.construir(\"max-age=3600, public\"))", "print(header_cache_control.build(\"max-age=3600, public\"))", "Cache-Control: max-age=3600, public"},
		{"cabecera-accept", "header-accept", "imprimir(cabecera_accept.construir(\"text/html, application/json\"))", "print(header_accept.build(\"text/html, application/json\"))", "Accept: text/html, application/json"},
		{"cabecera-authorization", "header-authorization", "imprimir(cabecera_authorization.construir(\"Bearer abc123\"))", "print(header_authorization.build(\"Bearer abc123\"))", "Authorization: Bearer abc123"},
		{"cabecera-user-agent", "header-user-agent", "imprimir(cabecera_user_agent.construir(\"Brakvo/1.0 (Puerto Rico)\"))", "print(header_user_agent.build(\"Brakvo/1.0 (Puerto Rico)\"))", "User-Agent: Brakvo/1.0 (Puerto Rico)"},
		{"cabecera-referer", "header-referer", "imprimir(cabecera_referer.construir(\"https://brakvo.pages.dev/\"))", "print(header_referer.build(\"https://brakvo.pages.dev/\"))", "Referer: https://brakvo.pages.dev/"},
		{"cabecera-host", "header-host", "imprimir(cabecera_host.construir(\"brakvo.pages.dev\"))", "print(header_host.build(\"brakvo.pages.dev\"))", "Host: brakvo.pages.dev"},
		{"cabecera-origin", "header-origin", "imprimir(cabecera_origin.construir(\"https://brakvo.pages.dev\"))", "print(header_origin.build(\"https://brakvo.pages.dev\"))", "Origin: https://brakvo.pages.dev"},
		{"cabecera-content-length", "header-content-length", "imprimir(cabecera_content_length.construir(\"1234\"))", "print(header_content_length.build(\"1234\"))", "Content-Length: 1234"},
		{"cabecera-etag", "header-etag", "imprimir(cabecera_etag.construir(\"\\\"abc123\\\"\"))", "print(header_etag.build(\"\\\"abc123\\\"\"))", "ETag: \"abc123\""},
		{"cabecera-location", "header-location", "imprimir(cabecera_location.construir(\"/tienda.html\"))", "print(header_location.build(\"/tienda.html\"))", "Location: /tienda.html"},
		{"cabecera-set-cookie", "header-set-cookie", "imprimir(cabecera_set_cookie.construir(\"sesion=abc; Path=/; HttpOnly\"))", "print(header_set_cookie.build(\"sesion=abc; Path=/; HttpOnly\"))", "Set-Cookie: sesion=abc; Path=/; HttpOnly"},
		{"cabecera-accept-language", "header-accept-language", "imprimir(cabecera_accept_language.construir(\"es-PR, es;q=0.9, en;q=0.8\"))", "print(header_accept_language.build(\"es-PR, es;q=0.9, en;q=0.8\"))", "Accept-Language: es-PR, es;q=0.9, en;q=0.8"},
		{"cabecera-if-none-match", "header-if-none-match", "imprimir(cabecera_if_none_match.construir(\"\\\"abc123\\\"\"))", "print(header_if_none_match.build(\"\\\"abc123\\\"\"))", "If-None-Match: \"abc123\""},
		{"metodo-http-get", "http-method-get", "imprimir(metodo_http_get.nombre() + \" \" + metodo_http_get.descripcion())", "print(http_method_get.name() + \" \" + http_method_get.description())", "GET Lee un recurso sin cambiarlo."},
		{"metodo-http-post", "http-method-post", "imprimir(metodo_http_post.nombre() + \" \" + metodo_http_post.descripcion())", "print(http_method_post.name() + \" \" + http_method_post.description())", "POST Crea un recurso o envía datos."},
		{"metodo-http-put", "http-method-put", "imprimir(metodo_http_put.nombre() + \" \" + metodo_http_put.descripcion())", "print(http_method_put.name() + \" \" + http_method_put.description())", "PUT Reemplaza un recurso completo."},
		{"metodo-http-patch", "http-method-patch", "imprimir(metodo_http_patch.nombre() + \" \" + metodo_http_patch.descripcion())", "print(http_method_patch.name() + \" \" + http_method_patch.description())", "PATCH Modifica parte de un recurso."},
		{"metodo-http-delete", "http-method-delete", "imprimir(metodo_http_delete.nombre() + \" \" + metodo_http_delete.descripcion())", "print(http_method_delete.name() + \" \" + http_method_delete.description())", "DELETE Borra un recurso."},
		{"metodo-http-head", "http-method-head", "imprimir(metodo_http_head.nombre() + \" \" + metodo_http_head.descripcion())", "print(http_method_head.name() + \" \" + http_method_head.description())", "HEAD Como GET pero sin cuerpo de respuesta."},
		{"metodo-http-options", "http-method-options", "imprimir(metodo_http_options.nombre() + \" \" + metodo_http_options.descripcion())", "print(http_method_options.name() + \" \" + http_method_options.description())", "OPTIONS Pregunta qué métodos acepta el servidor."},
		{"metodo-http-trace", "http-method-trace", "imprimir(metodo_http_trace.nombre() + \" \" + metodo_http_trace.descripcion())", "print(http_method_trace.name() + \" \" + http_method_trace.description())", "TRACE Devuelve la petición recibida (diagnóstico)."},
		{"propiedad-css-color", "css-property-color", "imprimir(propiedad_css_color.regla(\".caja\", \"#c9a227\"))", "print(css_property_color.rule(\".caja\", \"#c9a227\"))", ".caja { color: #c9a227; }"},
		{"propiedad-css-fondo", "css-property-fondo", "imprimir(propiedad_css_fondo.regla(\".caja\", \"#101828\"))", "print(css_property_fondo.rule(\".caja\", \"#101828\"))", ".caja { background-color: #101828; }"},
		{"propiedad-css-margen", "css-property-margen", "imprimir(propiedad_css_margen.regla(\".caja\", \"16px\"))", "print(css_property_margen.rule(\".caja\", \"16px\"))", ".caja { margin: 16px; }"},
		{"propiedad-css-relleno", "css-property-relleno", "imprimir(propiedad_css_relleno.regla(\".caja\", \"12px\"))", "print(css_property_relleno.rule(\".caja\", \"12px\"))", ".caja { padding: 12px; }"},
		{"propiedad-css-ancho", "css-property-ancho", "imprimir(propiedad_css_ancho.regla(\".caja\", \"100%\"))", "print(css_property_ancho.rule(\".caja\", \"100%\"))", ".caja { width: 100%; }"},
		{"propiedad-css-alto", "css-property-alto", "imprimir(propiedad_css_alto.regla(\".caja\", \"240px\"))", "print(css_property_alto.rule(\".caja\", \"240px\"))", ".caja { height: 240px; }"},
		{"propiedad-css-fuente", "css-property-fuente", "imprimir(propiedad_css_fuente.regla(\".caja\", \"Arial, sans-serif\"))", "print(css_property_fuente.rule(\".caja\", \"Arial, sans-serif\"))", ".caja { font-family: Arial, sans-serif; }"},
		{"propiedad-css-tamano-fuente", "css-property-tamano-fuente", "imprimir(propiedad_css_tamano_fuente.regla(\".caja\", \"16px\"))", "print(css_property_tamano_fuente.rule(\".caja\", \"16px\"))", ".caja { font-size: 16px; }"},
		{"propiedad-css-borde-redondeado", "css-property-borde-redondeado", "imprimir(propiedad_css_borde_redondeado.regla(\".caja\", \"8px\"))", "print(css_property_borde_redondeado.rule(\".caja\", \"8px\"))", ".caja { border-radius: 8px; }"},
		{"propiedad-css-opacidad", "css-property-opacidad", "imprimir(propiedad_css_opacidad.regla(\".caja\", \"0.5\"))", "print(css_property_opacidad.rule(\".caja\", \"0.5\"))", ".caja { opacity: 0.5; }"},
		{"aria-etiqueta", "aria-label-attr", "imprimir(aria_etiqueta.construir(\"Cerrar\"))", "print(aria_label_attr.build(\"Cerrar\"))", "aria-label=\"Cerrar\""},
		{"aria-etiquetado-por", "aria-labelledby-attr", "imprimir(aria_etiquetado_por.construir(\"titulo-principal\"))", "print(aria_labelledby_attr.build(\"titulo-principal\"))", "aria-labelledby=\"titulo-principal\""},
		{"aria-descrito-por", "aria-describedby-attr", "imprimir(aria_descrito_por.construir(\"ayuda-precio\"))", "print(aria_describedby_attr.build(\"ayuda-precio\"))", "aria-describedby=\"ayuda-precio\""},
		{"aria-oculto", "aria-hidden-attr", "imprimir(aria_oculto.construir(\"true\"))", "print(aria_hidden_attr.build(\"true\"))", "aria-hidden=\"true\""},
		{"aria-expandido", "aria-expanded-attr", "imprimir(aria_expandido.construir(\"false\"))", "print(aria_expanded_attr.build(\"false\"))", "aria-expanded=\"false\""},
		{"aria-marcado", "aria-checked-attr", "imprimir(aria_marcado.construir(\"true\"))", "print(aria_checked_attr.build(\"true\"))", "aria-checked=\"true\""},
		{"aria-seleccionado", "aria-selected-attr", "imprimir(aria_seleccionado.construir(\"true\"))", "print(aria_selected_attr.build(\"true\"))", "aria-selected=\"true\""},
		{"aria-deshabilitado", "aria-disabled-attr", "imprimir(aria_deshabilitado.construir(\"true\"))", "print(aria_disabled_attr.build(\"true\"))", "aria-disabled=\"true\""},
		{"panaderia", "bakery", "imprimir(panaderia.precio_con_margen(50, 50))", "print(bakery.price_with_margin(50, 50))", "100"},
		{"restaurante", "restaurant", "imprimir(restaurante.precio_con_margen(50, 50))", "print(restaurant.price_with_margin(50, 50))", "100"},
		{"cafeteria", "coffee-shop", "imprimir(cafeteria.precio_con_margen(50, 50))", "print(coffee_shop.price_with_margin(50, 50))", "100"},
		{"barberia", "barbershop", "imprimir(barberia.precio_con_margen(50, 50))", "print(barbershop.price_with_margin(50, 50))", "100"},
		{"salon-belleza", "beauty-salon", "imprimir(salon_belleza.precio_con_margen(50, 50))", "print(beauty_salon.price_with_margin(50, 50))", "100"},
		{"taller-mecanico", "auto-shop", "imprimir(taller_mecanico.precio_con_margen(50, 50))", "print(auto_shop.price_with_margin(50, 50))", "100"},
		{"lavanderia", "laundromat", "imprimir(lavanderia.precio_con_margen(50, 50))", "print(laundromat.price_with_margin(50, 50))", "100"},
		{"farmacia", "pharmacy", "imprimir(farmacia.precio_con_margen(50, 50))", "print(pharmacy.price_with_margin(50, 50))", "100"},
		{"ferreteria", "hardware-store", "imprimir(ferreteria.precio_con_margen(50, 50))", "print(hardware_store.price_with_margin(50, 50))", "100"},
		{"colmado", "grocery-store", "imprimir(colmado.precio_con_margen(50, 50))", "print(grocery_store.price_with_margin(50, 50))", "100"},
		{"tienda-ropa", "clothing-store", "imprimir(tienda_ropa.precio_con_margen(50, 50))", "print(clothing_store.price_with_margin(50, 50))", "100"},
		{"joyeria", "jewelry-store", "imprimir(joyeria.precio_con_margen(50, 50))", "print(jewelry_store.price_with_margin(50, 50))", "100"},
		{"floreria", "flower-shop", "imprimir(floreria.precio_con_margen(50, 50))", "print(flower_shop.price_with_margin(50, 50))", "100"},
		{"gimnasio", "gym", "imprimir(gimnasio.precio_con_margen(50, 50))", "print(gym.price_with_margin(50, 50))", "100"},
		{"hotel-pequeno", "small-hotel", "imprimir(hotel_pequeno.precio_con_margen(50, 50))", "print(small_hotel.price_with_margin(50, 50))", "100"},
		{"servicio-limpieza", "cleaning-service", "imprimir(servicio_limpieza.precio_con_margen(50, 50))", "print(cleaning_service.price_with_margin(50, 50))", "100"},
		{"plomeria", "plumbing", "imprimir(plomeria.precio_con_margen(50, 50))", "print(plumbing.price_with_margin(50, 50))", "100"},
		{"electricista", "electrician-service", "imprimir(electricista.precio_con_margen(50, 50))", "print(electrician_service.price_with_margin(50, 50))", "100"},
		{"jardineria", "landscaping", "imprimir(jardineria.precio_con_margen(50, 50))", "print(landscaping.price_with_margin(50, 50))", "100"},
		{"fotografia", "photography", "imprimir(fotografia.precio_con_margen(50, 50))", "print(photography.price_with_margin(50, 50))", "100"},
		{"diseno-web", "web-design", "imprimir(diseno_web.precio_con_margen(50, 50))", "print(web_design.price_with_margin(50, 50))", "100"},
		{"food-truck", "food-truck-business", "imprimir(food_truck.precio_con_margen(50, 50))", "print(food_truck_business.price_with_margin(50, 50))", "100"},
		{"reposteria", "pastry-shop", "imprimir(reposteria.precio_con_margen(50, 50))", "print(pastry_shop.price_with_margin(50, 50))", "100"},
		{"veterinaria", "veterinary-clinic", "imprimir(veterinaria.precio_con_margen(50, 50))", "print(veterinary_clinic.price_with_margin(50, 50))", "100"},
		{"costo-receta", "recipe-cost", "imprimir(costo_receta.costo_por_porcion([10, 5, 5], 4))", "print(recipe_cost.cost_per_serving([10, 5, 5], 4))", "5"},
		{"rendimiento-cocina", "kitchen-yield", "imprimir(rendimiento_cocina.peso_neto(10, 20))", "print(kitchen_yield.net_weight(10, 20))", "8"},
		{"ocupacion-hotelera", "hotel-occupancy", "imprimir(ocupacion_hotelera.porcentaje(15, 20))", "print(hotel_occupancy.percent(15, 20))", "75"},
		{"ingreso-por-habitacion", "revpar", "imprimir(ingreso_por_habitacion.revpar(100, 75))", "print(revpar.revpar(100, 75))", "75"},
		{"costo-adquisicion-cliente", "customer-acquisition-cost", "imprimir(costo_adquisicion_cliente.cac(1000, 50))", "print(customer_acquisition_cost.cac(1000, 50))", "20"},
		{"valor-vida-cliente", "customer-lifetime-value", "imprimir(valor_vida_cliente.ltv(25, 4, 3))", "print(customer_lifetime_value.ltv(25, 4, 3))", "300"},
		{"rotacion-inventario", "inventory-turnover", "imprimir(rotacion_inventario.rotacion(1000, 100, 300))", "print(inventory_turnover.turnover(1000, 100, 300))", "5"},
		{"dias-inventario", "days-of-inventory", "imprimir(dias_inventario.dias(100, 365))", "print(days_of_inventory.days(100, 365))", "100"},
		{"costo-envio-peso", "shipping-by-weight", "imprimir(costo_envio_peso.costo(5, 2, 10, 3))", "print(shipping_by_weight.cost(5, 2, 10, 3))", "28"},
		{"comision-tarjeta", "card-processing-fee", "imprimir(comision_tarjeta.neto(100, 3, 1))", "print(card_processing_fee.net(100, 3, 1))", "96"},
		{"descuento-volumen", "volume-discount", "imprimir(descuento_volumen.total(10, 10, [[5, 10], [10, 15]]))", "print(volume_discount.total(10, 10, [[5, 10], [10, 15]]))", "85"},
		{"precio-mayorista", "wholesale-price", "imprimir(precio_mayorista.mayorista(100, 40))", "print(wholesale_price.wholesale(100, 40))", "60"},
		{"alquiler-comercial", "commercial-rent", "imprimir(alquiler_comercial.mensual(1000, 2))", "print(commercial_rent.monthly(1000, 2))", "2000"},
		{"costo-empleado", "employee-cost", "imprimir(costo_empleado.total(2000, 25))", "print(employee_cost.total(2000, 25))", "2500"},
		{"hora-facturable", "billable-hour", "imprimir(hora_facturable.tarifa(3000, 1000, 80))", "print(billable_hour.rate(3000, 1000, 80))", "50"},
		{"comision-fija-por-venta", "flat-sale-commission", "imprimir(comision_fija_por_venta.total(8))", "print(flat_sale_commission.total(8))", "200"},
		{"comision-escalonada", "tiered-commission", "imprimir(comision_escalonada.comision(10000))", "print(tiered_commission.commission(10000))", "650"},
		{"comision-doble-nivel", "two-tier-commission", "imprimir(comision_doble_nivel.total(1000, 1000))", "print(two_tier_commission.total(1000, 1000))", "130"},
		{"oferta-2x1", "bogo-offer", "imprimir(oferta_2x1.total(10, 5))", "print(bogo_offer.total(10, 5))", "30"},
		{"segunda-mitad-precio", "second-half-price", "imprimir(segunda_mitad_precio.total(10, 4))", "print(second_half_price.total(10, 4))", "30"},
		{"descuento-cantidad", "quantity-discount", "imprimir(descuento_cantidad.total(10, 10))", "print(quantity_discount.total(10, 10))", "85"},
		{"descuento-pronto-pago", "early-payment-discount", "imprimir(descuento_pronto_pago.total(1000, 5))", "print(early_payment_discount.total(1000, 5))", "980"},
		{"recargo-tardio", "late-fee", "imprimir(recargo_tardio.total(1000, 25))", "print(late_fee.total(1000, 25))", "1025"},
		{"precio-paquete", "bundle-price", "imprimir(precio_paquete.paquete([40, 60]))", "print(bundle_price.bundle([40, 60]))", "85"},
		{"suscripcion-anual", "annual-subscription", "imprimir(suscripcion_anual.anual(10))", "print(annual_subscription.annual(10))", "96"},
		{"prueba-gratis", "free-trial", "imprimir(prueba_gratis.dias_restantes(4))", "print(free_trial.days_left(4))", "10"},
		{"pago-referido", "referral-payout", "imprimir(pago_referido.total(7))", "print(referral_payout.total(7))", "70"},
		{"prestamo-12-meses", "12-month-loan", "imprimir(prestamo_12_meses.pago_mensual(1200, 0))", "print(month_loan_12.monthly_payment(1200, 0))", "100"},
		{"prestamo-24-meses", "24-month-loan", "imprimir(prestamo_24_meses.pago_mensual(2400, 0))", "print(month_loan_24.monthly_payment(2400, 0))", "100"},
		{"prestamo-36-meses", "36-month-loan", "imprimir(prestamo_36_meses.pago_mensual(3600, 0))", "print(month_loan_36.monthly_payment(3600, 0))", "100"},
		{"prestamo-48-meses", "48-month-loan", "imprimir(prestamo_48_meses.pago_mensual(4800, 0))", "print(month_loan_48.monthly_payment(4800, 0))", "100"},
		{"prestamo-60-meses", "60-month-loan", "imprimir(prestamo_60_meses.pago_mensual(6000, 0))", "print(month_loan_60.monthly_payment(6000, 0))", "100"},
		{"prestamo-72-meses", "72-month-loan", "imprimir(prestamo_72_meses.pago_mensual(7200, 0))", "print(month_loan_72.monthly_payment(7200, 0))", "100"},
	}
	if len(casos) != 100 {
		t.Fatalf("sondas tanda-11: %d, quiero 100", len(casos))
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
