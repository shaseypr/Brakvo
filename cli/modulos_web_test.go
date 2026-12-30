// © 2026 Israel Requena Arzuaga. Todos los derechos reservados.
package main

import (
	"strings"
	"testing"
)

// Paridad con el motor JS (docs/brakvo-engine.js líneas 2832-3500):
// creacion extra (6) + assets/juegos3d/apps/voz/pagos/nube/comunidad
// (37) = 43 funciones. Valores dorados tomados del JS con semilla 7;
// la única diferencia de formato es la preexistente del CLI (listas de
// textos sin comillas, JS las imprime con comillas).
func TestModulosWebEspanol(t *testing.T) {
	casos := []struct{ src, want string }{
		{`usar "creacion"
sea p = creacion.plataforma()
imprimir(p.nombre, p.estilo, p.secciones, p.interactiva, p.assets)
sea pg = creacion.pagina_viva("Panadería Sol", "oro")
imprimir(pg.nombre, pg.estilo, pg.secciones)
sea a = creacion.app_viva()
imprimir(a.nombre, a.estilo, a.secciones)
sea j = creacion.juego_vivo(7)
imprimir(j.semilla, j.mundo, j.niveles, j.jefe, j.rasgos, j.assets)
sea ar = creacion.arte()
imprimir(ar.motivo, ar.estilo, ar.hechoDe, ar.assets)
sea h = creacion.persona_humana()
imprimir(h.descripcion, h.genero, h.edad, h.piel, h.ojos, h.cabello, h.barba, h.sonrisa, h.pecas, h.quijada, h.manzana_adam, h.hechoDe, h.assets)
sea h2 = creacion.persona_humana("mujer piel clara, ojos verdes, cabello rubio largo rizado, sonrisa amplia, pecas, 28 años")
imprimir(h2.genero, h2.edad, h2.piel, h2.ojos, h2.cabello, h2.barba, h2.sonrisa, h2.pecas, h2.manzana_adam)`,
			"Mi Plataforma neon [hero-arte, estadisticas, publicar, filtros, busqueda, feed, likes, comentarios, tendencias, perfil, nav-movil] verdadero 0\n" +
				"Panadería Sol oro [hero-arte, estadisticas, busqueda, servicios, precios, opiniones, contacto]\n" +
				"Mi App aurora [panel, estadisticas, pestanas, grafica, tareas, progreso, ajustes, nav-movil]\n" +
				"7 Kalamia 5 Vanador [parallax, particulas, enemigos, monedas, jefe, sonido-formula, controles-tactiles] 0\n" +
				"montañas neon números 0\n" +
				"persona trigueña, ojos marrones, cabello negro corto, sonrisa leve, 35 años hombre 35 trigueña marrones negro corto lacio falso leve falso marcada verdadero números 0\n" +
				"mujer 28 clara verdes rubio largo rizado falso amplia verdadero falso\n"},
		{`usar "assets"
sea s = assets.sprite(7)
imprimir(s.semilla, s.ancho, s.alto, s.colores, s.pixeles)
imprimir(s.paleta)
sea s2 = assets.sprite(7, 8, 6)
imprimir(s2.ancho, s2.alto, s2.pixeles, s2.corridas)
sea r = assets.sprite_desde_numeros(s.ancho, s.alto, 0, s.paleta, s.corridas)
imprimir(r.ancho, r.alto, r.colores, r.pixeles, r.identico)
sea r2 = assets.sprite_desde_numeros(2, 2, 1, [0, 255], [2, 1, 2, 0], [1, 1], [0, 1])
imprimir(r2.pixeles, r2.identico)
sea m = assets.malla(7)
imprimir(m.semilla, m.lados, m.vertices, m.caras)
imprimir(m.puntos)
imprimir(m.indices)
sea md = assets.malla_desde_numeros(1000, 3, m.puntos, m.indices)
imprimir(md.escala, md.lados, md.vertices, md.caras, md.identico)`,
			"7 24 24 6 300\n" +
				"[0, 3274515199, 920810751, 1797231615, 4119890431, 437923583]\n" +
				"8 6 12 [8, 0, 2, 0, 1, 3, 2, 2, 1, 3, 2, 0, 1, 0, 1, 1, 1, 5, 2, 0, 1, 5, 1, 1, 1, 0, 2, 0, 1, 3, 2, 0, 1, 3, 2, 0, 3, 0, 2, 2, 3, 0, 8, 0]\n" +
				"24 24 6 576 verdadero\n4 verdadero\n7 12 14 24\n" +
				"[907, 0, 189, 672, 388, 152, 354, 613, 26, 0, 1095, -187, -579, 1002, 71, -968, 559, 185, -1186, 0, 101, -765, -442, 9, -396, -685, -73, 0, -796, -194, 411, -711, -200, 844, -487, -223, 0, 0, 1000, 0, 0, -1000]\n" +
				"[12, 0, 1, 13, 1, 0, 12, 1, 2, 13, 2, 1, 12, 2, 3, 13, 3, 2, 12, 3, 4, 13, 4, 3, 12, 4, 5, 13, 5, 4, 12, 5, 6, 13, 6, 5, 12, 6, 7, 13, 7, 6, 12, 7, 8, 13, 8, 7, 12, 8, 9, 13, 9, 8, 12, 9, 10, 13, 10, 9, 12, 10, 11, 13, 11, 10, 12, 11, 0, 13, 0, 11]\n" +
				"1000 3 14 24 verdadero\n"},
		{`usar "juegos3d"
sea c = juegos3d.camara(7)
imprimir(c.distancia, c.angulo, c.altura, c.fov)
imprimir(juegos3d.distancia3d(0,0,0,3,4,0))
imprimir(juegos3d.colision(0,0,0,1, 2,0,0,1), juegos3d.colision(0,0,0,1, 3,0,0,1))
sea s = juegos3d.salto()
imprimir(s.altura, s.tiempo_aire)
sea s2 = juegos3d.salto(10, 25)
imprimir(s2.altura, s2.tiempo_aire)
sea n = juegos3d.nivel(7)
imprimir(n.nombre, n.plataformas, n.meta)
sea l = juegos3d.luz(7)
imprimir(l.color, l.intensidad, l.sombras)`,
			"14 327 2 60\n5\nverdadero falso\n1.6 0.8\n2 0.8\n" +
				"Kalamia [[0, 0, 4], [4, 0, 4], [7, 0, 4], [11, 0, 1], [14, 1, 0], [19, 2, 1], [24, 4, 0], [30, 2, 0]] [33, 2, 0]\n" +
				"#b8382e 0.77 verdadero\n"},
		{`usar "apps"
sea t = apps.tema(7)
imprimir(t.primario, t.acento, t.fondo, t.texto, t.radio)
sea p = apps.pantalla()
imprimir(p.titulo, p.botones, p.primario, p.acento)
sea p2 = apps.pantalla("Tienda", 9)
imprimir(p2.titulo, p2.primario)
sea f = apps.formulario()
imprimir(f.tipo, f.campos, f.boton)
sea f2 = apps.formulario("venta")
imprimir(f2.tipo, f2.campos, f2.boton)
imprimir(apps.navegacion())
sea b = apps.boton()
imprimir(b.texto, b.color, b.radio)
sea b2 = apps.boton("Comprar", 9)
imprimir(b2.texto, b2.color)
sea l = apps.lista(["a", "b", 3])
imprimir(l.elementos, l.cantidad)`,
			"#b8382e #6fec9c #b971e0 #eee559 14\n" +
				"Mi app [Empezar, Mi cuenta, Ayuda] #b8382e #6fec9c\nTienda #9db82e\n" +
				"registro [nombre, correo, clave] Enviar\nventa [nombre, correo, precio] Enviar\n" +
				"[Inicio, Crear, Tienda, Comunidad, Perfil]\nEmpezar #b8382e 12\nComprar #9db82e\n[a, b, 3] 3\n"},
		{`usar "voz"
imprimir(voz.melodia(7))
sea r = voz.ritmo()
imprimir(r.bpm, r.golpe_ms, r.compas_ms)
sea r2 = voz.ritmo(120)
imprimir(r2.bpm, r2.golpe_ms, r2.compas_ms)
imprimir(voz.duracion_texto("hola mundo otra vez mas"), voz.duracion_texto(""))
sea t = voz.tono(7)
imprimir(t.base_hz, t.calidez)
imprimir(voz.nota(), voz.nota(1), voz.nota(8), voz.nota(-1))`,
			"[392, 587.33, 293.66, 587.33, 261.63, 440, 587.33, 293.66]\n" +
				"100 600 2400\n120 500 2000\n2 0\n124 0.25\n261.63 293.66 261.63 659.25\n"},
		{`usar "pagos"
sea r = pagos.reparto(100)
imprimir(r.precio, r.fee_paypal, r.neto, r.creador_85, r.plataforma_15, r.reclamo_minimo)
sea r0 = pagos.reparto(0)
imprimir(r0.fee_paypal, r0.neto, r0.creador_85, r0.plataforma_15)
imprimir(pagos.puede_reclamar(9.99), pagos.puede_reclamar(10))
imprimir(pagos.con_ivu(100), pagos.cuotas(100), pagos.cuotas(90, 3), pagos.descuento(80, 25))`,
			"100 3.2 96.8 82.28 14.52 10\n0.3 -0.3 -0.25 -0.05\nfalso verdadero\n111.5 25 30 60\n"},
		{`usar "nube"
sea p1 = nube.plan(600)
imprimir(p1.plan, p1.precio, p1.ejecuciones)
sea p2 = nube.plan(601)
imprimir(p2.plan, p2.precio)
sea p3 = nube.plan(10001)
imprimir(p3.plan, p3.precio)
imprimir(nube.huella("hola"), nube.huella(""))
imprimir(nube.ruta("Mi Página Bonita!"), nube.ruta("  --Hola--  "))
imprimir(nube.respaldo("datos"), nube.respaldo("datos", "2026-12-30"))
imprimir(nube.restantes(600, 150), nube.restantes(600, 700))`,
			"Gratis 0 600\nInicial 10\nCrecimiento 50\nb2c65197 811c9dc5\n" +
				"/mi-pagina-bonita.html /hola.html\ndatos-hoy.bak datos-2026-12-30.bak\n450 0\n"},
		{`usar "comunidad"
imprimir(comunidad.nivel(0), comunidad.nivel(100), comunidad.nivel(10000))
imprimir(comunidad.insignia(0), comunidad.insignia(100), comunidad.insignia(500), comunidad.insignia(2500), comunidad.insignia(10000))
imprimir(comunidad.reto(7))
sea p = comunidad.perfil(7)
imprimir(p.nombre, p.color, p.nivel, p.insignia)
imprimir(comunidad.siguiente_nivel(0), comunidad.siguiente_nivel(150), comunidad.siguiente_nivel(10000))`,
			"1 2 11\nnuevo activo creador maestro leyenda\ncompón una melodía de 8 notas\n" +
				"Kalamia #b8382e 1 nuevo\n100 250 2100\n"},
		// Alias de módulo y de función ES/EN conviven, como en el JS.
		{`usar "sprites", "juegos", "aplicaciones", "audio", "cobros", "servidor", "social"
imprimir(assets.sprite(7, 4, 4).ancho, juegos3d.camara(7).fov, apps.navegacion()[0], voz.nota(0), pagos.con_ivu(10), nube.restantes(5, 2), comunidad.insignia(100))`,
			"4 60 Inicio 261.63 11.15 3 activo\n"},
	}
	for _, c := range casos {
		if got := runOK(t, c.src); got != c.want {
			t.Errorf("src=%q\ngot  %q\nwant %q", c.src, got, c.want)
		}
	}
	// codigo_sprite: el código generado corre y reconstruye idéntico.
	src := "usar \"assets\"\nimprimir(assets.codigo_sprite(7))"
	got := runOK(t, src)
	for _, frag := range []string{"// brakvo:es\nusar \"assets\"\nsea sprite_ancho = 24\n",
		"sea sprite_paleta = [0,3274515199,920810751,1797231615,4119890431,437923583]\n",
		"sea mi_sprite = assets.sprite_desde_numeros(sprite_ancho, sprite_alto, sprite_modo, sprite_paleta, sprite_corridas)\n"} {
		if !strings.Contains(got, frag) {
			t.Errorf("codigo_sprite sin %q:\n%s", frag, got)
		}
	}
	if out := runOK(t, strings.TrimSpace(got)+"\nimprimir(mi_sprite.pixeles, mi_sprite.identico)"); out != "576 verdadero\n" {
		t.Errorf("código de codigo_sprite no reconstruye: %q", out)
	}
}

func TestModulosWebEnglish(t *testing.T) {
	english = true
	defer func() { english = false }()
	casos := []struct{ src, want string }{
		{`use "creation"
let p = creation.platform("My Place", "neon")
print(p.name, p.style, p.sections, p.interactive, p.assets)
let pg = creation.live_page()
print(pg.name, pg.style, pg.sections)
let a = creation.live_app("Dash", "aurora")
print(a.name, a.style, a.sections)
let j = creation.live_game(7)
print(j.seed, j.world, j.levels, j.boss, j.features)
let ar = creation.art("mountains", "neon")
print(ar.motif, ar.style, ar.madeOf, ar.assets)
let h = creation.human_person("woman, fair skin, green eyes, long curly blonde hair, big smile, freckles, 28 years")
print(h.gender, h.age, h.skin, h.eyes, h.hair, h.beard, h.smile, h.freckles, h.jaw, h.adamApple, h.madeOf)`,
			"My Place neon [hero-art, stats, publish, filters, search, feed, likes, comments, trending, profile, mobile-nav] true 0\n" +
				"Mi Negocio oro [hero-art, stats, search, services, pricing, reviews, contact]\n" +
				"Dash aurora [dashboard, stats, tabs, chart, tasks, progress, settings, mobile-nav]\n" +
				"7 Kalamia 5 Vanador [parallax, particles, enemies, coins, boss, formula-sound, touch-controls]\n" +
				"mountains neon numbers 0\n" +
				"woman 28 clara verdes rubio largo rizado false wide true marcada false numbers\n"},
		{`use "assets"
let s = assets.sprite(7)
print(s.seed, s.width, s.height, s.colors, s.pixels)
let r = assets.sprite_from_numbers(s.width, s.height, 0, s.palette, s.runs)
print(r.width, r.height, r.colors, r.pixels, r.identical)
let m = assets.mesh(7, 4)
print(m.seed, m.sides, m.vertices, m.faces, m.points, m.indices)
let md = assets.mesh_from_numbers(1000, 3, m.points, m.indices)
print(md.scale, md.sides, md.vertices, md.faces, md.identical)`,
			"7 24 24 6 300\n24 24 6 576 true\n" +
				"7 4 6 8 [907, 0, 189, 0, 776, 152, -708, 0, 26, 0, -1095, -187, 0, 0, 1000, 0, 0, -1000] [4, 0, 1, 5, 1, 0, 4, 1, 2, 5, 2, 1, 4, 2, 3, 5, 3, 2, 4, 3, 0, 5, 0, 3]\n" +
				"1000 3 6 8 true\n"},
		{`use "games3d"
let c = games3d.camera(7)
print(c.distance, c.angle, c.height, c.fov)
print(games3d.distance3d(0,0,0,1,2,2), games3d.collision(0,0,0,1,2,0,0,1))
let s = games3d.jump()
print(s.height, s.air_time)
let n = games3d.level(7)
print(n.name, n.platforms, n.goal)
let l = games3d.light(7)
print(l.color, l.intensity, l.shadows)`,
			"14 327 2 60\n3 true\n1.6 0.8\n" +
				"Kalamia [[0, 0, 4], [4, 0, 4], [7, 0, 4], [11, 0, 1], [14, 1, 0], [19, 2, 1], [24, 4, 0], [30, 2, 0]] [33, 2, 0]\n" +
				"#b8382e 0.77 true\n"},
		{`use "apps"
let t = apps.theme(7)
print(t.primary, t.accent, t.background, t.text, t.radius)
let p = apps.screen()
print(p.title, p.buttons, p.primary, p.accent)
let f = apps.form("sale")
print(f.type, f.fields, f.button)
print(apps.navigation())
let b = apps.button()
print(b.text, b.color, b.radius)
let l = apps.list_screen([1,2])
print(l.items, l.count)`,
			"#b8382e #6fec9c #b971e0 #eee559 14\n" +
				"My app [Start, My account, Help] #b8382e #6fec9c\n" +
				"sale [name, email, price] Send\n[Home, Create, Store, Community, Profile]\n" +
				"Start #b8382e 12\n[1, 2] 2\n"},
		{`use "voice"
print(voice.melody(7))
let r = voice.rhythm(90)
print(r.bpm, r.beat_ms, r.bar_ms)
print(voice.text_duration("one two three four five"))
let t = voice.tone(7)
print(t.base_hz, t.warmth)
print(voice.note(3))`,
			"[392, 587.33, 293.66, 587.33, 261.63, 440, 587.33, 293.66]\n" +
				"90 667 2668\n2\n124 0.25\n392\n"},
		{`use "payments"
let r = payments.split(19.99)
print(r.price, r.paypal_fee, r.net, r.creator_85, r.platform_15, r.claim_minimum)
print(payments.can_claim(10), payments.with_tax(10), payments.installments(50, 4), payments.discount(50, 10))`,
			"19.99 0.88 19.11 16.24 2.87 10\ntrue 11.15 12.5 45\n"},
		{`use "cloud"
let p1 = cloud.plan(600)
print(p1.plan, p1.price, p1.executions)
let p2 = cloud.plan(10000)
print(p2.plan, p2.price)
let p3 = cloud.plan(10001)
print(p3.plan, p3.price)
print(cloud.fingerprint("hello"), cloud.route("My Cool Page!"), cloud.backup_name("data", "today"), cloud.remaining(10, 3))`,
			"Free 0 600\nStarter 10\nGrowth 50\n4f9f2cab /my-cool-page.html data-today.bak 7\n"},
		{`use "community"
print(community.level(250), community.badge(500), community.challenge(7))
let p = community.profile(7)
print(p.name, p.color, p.level, p.badge)
print(community.next_level(150))`,
			"2 creator compose an 8-note melody\nKalamia #b8382e 1 new\n250\n"},
	}
	for _, c := range casos {
		if got := runOK(t, c.src); got != c.want {
			t.Errorf("src=%q\ngot  %q\nwant %q", c.src, got, c.want)
		}
	}
}

// Errores con el mismo mensaje que el JS (ES y EN).
func TestModulosWebErrores(t *testing.T) {
	for _, c := range []struct{ src, patron string }{
		{"usar \"assets\"\nimprimir(assets.sprite(7, 3))", "sprite pide un número entre 4 y 128"},
		{"usar \"assets\"\nimprimir(assets.sprite(\"x\"))", "sprite espera un número pero recibió texto"},
		{"usar \"assets\"\nimprimir(assets.sprite_desde_numeros(2,2,0,[],[4,0]))", "sprite_desde_numeros: paleta vacía o corridas incompletas"},
		{"usar \"assets\"\nimprimir(assets.sprite_desde_numeros(2,2,0,[0],[3,0]))", "sprite_desde_numeros: los números dan 3 pixeles, no 4"},
		{"usar \"assets\"\nimprimir(assets.sprite_desde_numeros(2,2,1,[0,255],[2,1,2,0]))", "sprite_desde_numeros espera una lista pero recibió nulo"},
		{"usar \"assets\"\nimprimir(assets.malla_desde_numeros(1000,3,[0,0],[0,1,2]))", "malla_desde_numeros: puntos o caras incompletos"},
		{"usar \"assets\"\nimprimir(assets.malla(7,2))", "malla/mesh pide un número entre 3 y 64"},
		{"usar \"voz\"\nimprimir(voz.ritmo(10))", "ritmo pide 30 a 240 bpm"},
		{"usar \"voz\"\nimprimir(voz.duracion_texto(5))", "duracion_texto/text_duration espera texto"},
		{"usar \"pagos\"\nimprimir(pagos.reparto(501))", "reparto pide precio de $0 a $500"},
		{"usar \"pagos\"\nimprimir(pagos.cuotas(100,0))", "cuotas pide 1 a 24 pagos"},
		{"usar \"pagos\"\nimprimir(pagos.descuento(100,101))", "descuento pide 0 a 100"},
		{"usar \"apps\"\nimprimir(apps.lista(5))", "lista espera una lista"},
		{"usar \"apps\"\nimprimir(apps.pantalla(5))", "pantalla/screen espera texto"},
		{"usar \"apps\"\nimprimir(apps.navegacion(1))", "navegacion/navigation espera 0 argumentos pero recibió 1"},
		{"usar \"juegos3d\"\nimprimir(juegos3d.distancia3d(1,2,3))", "distancia3d/distance3d espera 6 argumentos pero recibió 3"},
		{"usar \"nube\"\nimprimir(nube.huella(5))", "huella/fingerprint espera texto"},
		{"usar \"comunidad\"\nimprimir(comunidad.nivel(\"x\"))", "nivel/level espera un número pero recibió texto"},
		{"usar \"creacion\"\nimprimir(creacion.plataforma(1,2,3))", "plataforma/platform espera 0..2 argumentos pero recibió 3"},
	} {
		runModErr(t, c.src, c.patron)
	}
	english = true
	defer func() { english = false }()
	runModErr(t, "use \"payments\"\nprint(payments.split(501))", "split asks for a price from $0 to $500")
	runModErr(t, "use \"voice\"\nprint(voice.rhythm(300))", "rhythm asks for 30 to 240 bpm")
	runModErr(t, "use \"assets\"\nprint(assets.sprite(7,3))", "sprite asks for a number between 4 and 128")
}

// Compilado: usar/use cae a la ruta embebida, que ahora incluye
// modulos_web.go; el binario corre los 8 módulos sin el fuente al lado.
func TestModulosWebCompilado(t *testing.T) {
	src := "// brakvo:es\n" +
		"usar \"creacion\", \"assets\", \"juegos3d\", \"apps\", \"voz\", \"pagos\", \"nube\", \"comunidad\"\n" +
		"imprimir(creacion.juego_vivo(7).mundo, assets.sprite(7).pixeles, juegos3d.camara(7).distancia, apps.tema(7).primario, voz.nota(1), pagos.reparto(100).creador_85, nube.huella(\"hola\"), comunidad.reto(7))\n"
	method, out := compileAndRun(t, src, compileOptions{})
	if !strings.Contains(method, "embebido") {
		t.Fatalf("módulos deben ir por ruta embebida: %s", method)
	}
	want := "Kalamia 300 14 #b8382e 293.66 82.28 b2c65197 compón una melodía de 8 notas\n"
	if out != want {
		t.Fatalf("compilado got %q want %q", out, want)
	}
	if got := runOK(t, src); got != want {
		t.Fatalf("interpretado got %q want %q", got, want)
	}
}
