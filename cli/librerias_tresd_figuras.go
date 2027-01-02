// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Figuras articuladas del módulo tresd en el binario: el personaje y el
// monstruo. Mismas medidas y mismo orden de dibujo que el motor web
// (docs/brakvo-engine.js), para que la escena salga igual en los dos lados.

import (
	"fmt"
	"io"
	"math"
	"strings"
)

func tresdPinta(in *interp, caras []caraTresd, color string, giro, centro [3]float64) int {
	return tresdPintarCaras(in, caras, color, giro, centro)
}

func tresdSumar(a, b [3]float64) [3]float64 {
	return [3]float64{a[0] + b[0], a[1] + b[1], a[2] + b[2]}
}

func tresdEmiteCirculo(in *interp, p [3]float64, radio float64, color string) {
	x, y, _ := tresdProyectar(in, tresdDeCtx(in), p)
	io.WriteString(in.out, "@DIBUJO|C|"+tresdNumero(x)+"|"+tresdNumero(y)+"|"+tresdNumero(radio)+"|"+color+"\n")
}

// tresdColgar: coloca una pieza que cuelga de una articulación: se gira y se
// baja desde el hueso hasta su extremo.
func tresdColgar(giro [3]float64, articulacion [3]float64, alto float64) [3]float64 {
	r := tresdRotar([3]float64{0, -alto, 0}, giro[0], giro[1], giro[2])
	return tresdSumar(articulacion, r)
}

// tresdPersonaje: muñeco articulado de proporciones humanas armado con
// elipsoides. paso en grados mueve brazos y piernas; melena 0..1 alarga el
// pelo. Mismo orden de dibujo que el motor web.
func tresdPersonaje(in *interp, x, y, z, s float64, color string, paso float64, piel, peloPropio string, melena float64) int {
	rad := paso * tresdRad
	vaiven := math.Sin(rad)
	pierna := vaiven * 26
	brazo := -vaiven * 24
	rodilla := math.Max(0, -vaiven) * 42
	codo := math.Max(0, vaiven) * 26
	rebote := math.Abs(math.Cos(rad)) * 0.03 * s
	base := y + rebote
	// el cuerpo se mece de lado al caminar: los pies quedan plantados y el
	// tronco, los brazos y la cabeza acompañan el paso
	meneo := vaiven * 0.014 * s
	xT := x + meneo
	seg := int(math.Max(6, math.Round(10*float64(tresdDeCtx(in).calidad)/2)))
	segP := int(math.Max(6, math.Round(float64(seg)/2)))
	pantalon := tresdSombrear(color, 0.5)
	zapa := tresdSombrear(color, 0.24)
	suela := tresdSombrear(color, 0.12)
	pelo := tresdSombrear(color, 0.3)
	if peloPropio != "" {
		pelo = peloPropio
	}
	camisa := color
	cuello := tresdSombrear(color, 0.72)
	cinto := tresdSombrear(color, 0.2)
	boca := tresdSombrear(piel, 0.42)
	pielSombra := tresdSombrear(piel, 0.8)
	sinGiro := [3]float64{0, 0, 0}
	cabeceo := [3]float64{0, vaiven * 5, 0}
	n := 0
	// la nuca va primero: el pintor dibuja en orden de llamada
	n += tresdPinta(in, tresdCarasElipsoide(0.135*s, 0.13*s, 0.13*s, seg), pelo, cabeceo, [3]float64{xT, base + 1.79*s, z - 0.05*s})
	if melena > 0 {
		// melena: masa que cae por la espalda y dos mechones a los lados
		caida := 0.1 + 0.14*melena
		n += tresdPinta(in, tresdCarasElipsoide(0.142*s, (0.15+0.1*melena)*s, 0.085*s, seg), pelo, cabeceo, [3]float64{xT, base + (1.78 - 0.1*melena) * s, z - 0.1*s})
		n += tresdPinta(in, tresdCarasElipsoide(0.13*s, (0.1+caida)*s, 0.075*s, seg), pelo, cabeceo, [3]float64{xT, base + (1.62 - 0.12*melena) * s, z - 0.085*s})
		for _, lado := range []float64{-1, 1} {
			n += tresdPinta(in, tresdCarasElipsoide(0.045*s, (0.09+0.09*melena)*s, 0.07*s, seg), pelo, sinGiro, [3]float64{xT + lado*0.128*s, base + (1.72 - 0.06*melena) * s, z - 0.015*s})
		}
	}
	// piernas: muslo, rodilla, espinilla, caña del zapato, zapato y suela
	for _, lado := range []float64{-1, 1} {
		cadera := [3]float64{x + lado*0.108*s, base + 0.92*s, z}
		a1 := pierna
		if lado < 0 {
			a1 = -pierna
		}
		muslo := [3]float64{0.079 * s, 0.235 * s, 0.085 * s}
		gMuslo := [3]float64{a1, 0, 0}
		n += tresdPinta(in, tresdCarasElipsoide(muslo[0], muslo[1], muslo[2], seg), pantalon, gMuslo, tresdColgar(gMuslo, cadera, muslo[1]))
		rodillaPos := tresdColgar(gMuslo, cadera, muslo[1]*2)
		n += tresdPinta(in, tresdCarasEsfera(0.082*s, seg), pantalon, sinGiro, rodillaPos)
		a2 := a1 + rodilla
		espinilla := [3]float64{0.064 * s, 0.205 * s, 0.07 * s}
		gEsp := [3]float64{a2, 0, 0}
		n += tresdPinta(in, tresdCarasElipsoide(espinilla[0], espinilla[1], espinilla[2], seg), pantalon, gEsp, tresdColgar(gEsp, rodillaPos, espinilla[1]))
		pie := tresdColgar(gEsp, rodillaPos, espinilla[1]*2)
		n += tresdPinta(in, tresdCarasCilindro(0.074*s, 0.03*s, segP), tresdSombrear(color, 0.62), gEsp, [3]float64{pie[0], pie[1] + 0.045*s, pie[2]})
		n += tresdPinta(in, tresdCarasColgante(0.16*s, 0.085*s, 0.28*s), zapa, sinGiro, pie)
		n += tresdPinta(in, tresdCarasCaja(0.145*s, 0.05*s, 0.075*s), tresdSombrear(color, 0.34), sinGiro, [3]float64{pie[0], pie[1] - 0.012*s, pie[2] + 0.115*s})
		n += tresdPinta(in, tresdCarasCaja(0.165*s, 0.026*s, 0.29*s), suela, sinGiro, [3]float64{pie[0], pie[1] - 0.052*s, pie[2]})
	}
	// cadera, cinturón, cintura y pecho
	n += tresdPinta(in, tresdCarasElipsoide(0.158*s, 0.115*s, 0.122*s, seg), pantalon, sinGiro, [3]float64{xT, base + 0.96*s, z})
	n += tresdPinta(in, tresdCarasElipsoide(0.166*s, 0.03*s, 0.127*s, seg), cinto, sinGiro, [3]float64{xT, base + 1.04*s, z})
	n += tresdPinta(in, tresdCarasElipsoide(0.152*s, 0.115*s, 0.12*s, seg), camisa, sinGiro, [3]float64{xT, base + 1.13*s, z})
	n += tresdPinta(in, tresdCarasElipsoide(0.212*s, 0.185*s, 0.148*s, seg), camisa, sinGiro, [3]float64{xT, base + 1.3*s, z})
	n += tresdPinta(in, tresdCarasElipsoide(0.188*s, 0.058*s, 0.135*s, seg), camisa, sinGiro, [3]float64{xT, base + 1.44*s, z})
	// cuello de camisa en V y botones
	for _, lado := range []float64{-1, 1} {
		n += tresdPinta(in, tresdCarasCaja(0.05*s, 0.07*s, 0.02*s), cuello, [3]float64{0, 0, lado * 26}, [3]float64{xT + lado*0.045*s, base + 1.43*s, z + 0.128*s})
	}
	n += tresdPinta(in, tresdCarasCaja(0.02*s, 0.09*s, 0.015*s), tresdSombrear(color, 0.3), sinGiro, [3]float64{xT, base + 1.4*s, z + 0.13*s})
	for b := 0; b < 3; b++ {
		n += tresdPinta(in, tresdCarasEsfera(0.009*s, segP), tresdSombrear(color, 0.35), sinGiro, [3]float64{xT, base + (1.34 - float64(b)*0.075) * s, z + 0.142*s})
	}
	n += tresdPinta(in, tresdCarasCaja(0.05*s, 0.035*s, 0.02*s), "#c9ccd4", sinGiro, [3]float64{xT, base + 1.04*s, z + 0.126*s})
	// brazos: hombro, manga, puño, codo, antebrazo y mano con pulgar
	for _, lado := range []float64{-1, 1} {
		hombro := [3]float64{xT + lado*0.196*s, base + 1.398*s, z}
		n += tresdPinta(in, tresdCarasElipsoide(0.078*s, 0.084*s, 0.084*s, seg), camisa, sinGiro, hombro)
		b1 := brazo
		if lado < 0 {
			b1 = -brazo
		}
		gManga := [3]float64{b1, 0, lado * -5}
		manga := [3]float64{0.068 * s, 0.155 * s, 0.07 * s}
		n += tresdPinta(in, tresdCarasElipsoide(manga[0], manga[1], manga[2], seg), camisa, gManga, tresdColgar(gManga, hombro, manga[1]))
		codoPos := tresdColgar(gManga, hombro, manga[1]*2)
		n += tresdPinta(in, tresdCarasElipsoide(0.07*s, 0.026*s, 0.07*s, seg), camisa, gManga, [3]float64{codoPos[0], codoPos[1] + 0.02*s, codoPos[2]})
		n += tresdPinta(in, tresdCarasEsfera(0.06*s, seg), piel, sinGiro, codoPos)
		b2 := b1 + codo + 8
		gAnte := [3]float64{b2, 0, lado * -5}
		antebrazo := [3]float64{0.052 * s, 0.15 * s, 0.055 * s}
		n += tresdPinta(in, tresdCarasElipsoide(antebrazo[0], antebrazo[1], antebrazo[2], seg), piel, gAnte, tresdColgar(gAnte, codoPos, antebrazo[1]))
		mano := tresdColgar(gAnte, codoPos, antebrazo[1]*2)
		n += tresdPinta(in, tresdCarasCaja(0.072*s, 0.07*s, 0.05*s), piel, sinGiro, [3]float64{mano[0], mano[1] - 0.025*s, mano[2]})
		for dedo := -1.0; dedo <= 1; dedo++ {
			n += tresdPinta(in, tresdCarasCaja(0.018*s, 0.05*s, 0.038*s), piel, sinGiro, [3]float64{mano[0] + dedo*0.021*s, mano[1] - 0.078*s, mano[2]})
		}
		n += tresdPinta(in, tresdCarasCaja(0.024*s, 0.042*s, 0.032*s), pielSombra, [3]float64{0, 0, lado * 26}, [3]float64{mano[0] + lado*0.038*s, mano[1] - 0.03*s, mano[2] + 0.008*s})
	}
	// cuello, cabeza ovalada, mandíbula y mentón
	n += tresdPinta(in, tresdCarasCilindro(0.052*s, 0.16*s, segP), piel, sinGiro, [3]float64{xT, base + 1.55*s, z})
	n += tresdPinta(in, tresdCarasCilindro(0.072*s, 0.04*s, segP), cuello, sinGiro, [3]float64{xT, base + 1.49*s, z})
	n += tresdPinta(in, tresdCarasElipsoide(0.139*s, 0.16*s, 0.144*s, seg), piel, cabeceo, [3]float64{xT, base + 1.8*s, z - 0.005*s})
	n += tresdPinta(in, tresdCarasElipsoide(0.116*s, 0.116*s, 0.12*s, seg), piel, cabeceo, [3]float64{xT, base + 1.712*s, z + 0.012*s})
	n += tresdPinta(in, tresdCarasElipsoide(0.086*s, 0.092*s, 0.09*s, seg), piel, cabeceo, [3]float64{xT, base + 1.645*s, z + 0.022*s})
	// pómulos y orejas
	for _, lado := range []float64{-1, 1} {
		n += tresdPinta(in, tresdCarasEsfera(0.038*s, segP), piel, sinGiro, [3]float64{xT + lado*0.078*s, base + 1.694*s, z + 0.052*s})
	}
	for _, lado := range []float64{-1, 1} {
		n += tresdPinta(in, tresdCarasEsfera(0.028*s, segP), pielSombra, sinGiro, [3]float64{xT + lado*0.136*s, base + 1.722*s, z - 0.01*s})
	}
	// pelo: cúpula que sigue la curva del cráneo, con mechones al frente
	n += tresdPinta(in, tresdCarasCilindro(0.148*s, 0.05*s, seg), pelo, cabeceo, [3]float64{xT, base + 1.845*s, z - 0.005*s})
	n += tresdPinta(in, tresdCarasCilindro(0.14*s, 0.045*s, seg), pelo, cabeceo, [3]float64{xT, base + 1.888*s, z - 0.005*s})
	n += tresdPinta(in, tresdCarasCilindro(0.114*s, 0.04*s, seg), pelo, cabeceo, [3]float64{xT, base + 1.925*s, z - 0.005*s})
	n += tresdPinta(in, tresdCarasCilindro(0.072*s, 0.03*s, seg), pelo, cabeceo, [3]float64{xT, base + 1.955*s, z - 0.005*s})
	n += tresdPinta(in, tresdCarasCaja(0.068*s, 0.032*s, 0.048*s), pelo, [3]float64{0, 0, 7}, [3]float64{xT - 0.052*s, base + 1.832*s, z + 0.09*s})
	n += tresdPinta(in, tresdCarasCaja(0.08*s, 0.024*s, 0.044*s), pelo, [3]float64{0, 0, -5}, [3]float64{xT + 0.044*s, base + 1.838*s, z + 0.088*s})
	// cejas, nariz con punta, boca con labios y ojos de dos capas
	for _, lado := range []float64{-1, 1} {
		n += tresdPinta(in, tresdCarasCaja(0.055*s, 0.011*s, 0.024*s), pelo, [3]float64{0, 0, lado * 9}, [3]float64{xT + lado*0.052*s, base + 1.79*s, z + 0.135*s})
	}
	n += tresdPinta(in, tresdCarasCaja(0.021*s, 0.05*s, 0.028*s), pielSombra, sinGiro, [3]float64{xT, base + 1.714*s, z + 0.134*s})
	n += tresdPinta(in, tresdCarasCaja(0.038*s, 0.025*s, 0.048*s), pielSombra, sinGiro, [3]float64{xT, base + 1.687*s, z + 0.142*s})
	n += tresdPinta(in, tresdCarasCaja(0.056*s, 0.011*s, 0.02*s), boca, sinGiro, [3]float64{xT, base + 1.66*s, z + 0.136*s})
	n += tresdPinta(in, tresdCarasCaja(0.044*s, 0.012*s, 0.018*s), tresdSombrear(piel, 0.66), sinGiro, [3]float64{xT, base + 1.649*s, z + 0.138*s})
	segOjo := int(math.Max(6, math.Round(float64(seg)/2)))
	for _, lado := range []float64{-1, 1} {
		ox := xT + lado*0.053*s
		oy := base + 1.753*s
		oz := z + 0.12*s
		n += tresdPinta(in, tresdCarasEsfera(0.018*s, segOjo), "#f7f2e9", sinGiro, [3]float64{ox, oy, oz})
		n += tresdPinta(in, tresdCarasEsfera(0.0125*s, segOjo), "#2b1f16", sinGiro, [3]float64{ox, oy, oz + 0.008*s})
	}
	return n
}

// tresdMonstruo: criatura pesada y original, armada con las mismas piezas.
func tresdMonstruo(in *interp, x, y, z, s float64, color string, paso, boca float64) int {
	rad := paso * tresdRad
	vaiven := math.Sin(rad)
	balanceo := math.Cos(rad)
	piel := color
	cuero := tresdSombrear(color, 0.55)
	hueso := "#e2d5b6"
	m := tresdDeCtx(in)
	seg := 10 * m.calidad
	base := y + math.Abs(balanceo)*0.05*s
	caderaY := base + 1.06*s
	sinGiro := [3]float64{0, 0, 0}
	n := 0
	// primero lo de atrás (espinas), al final lo de adelante (ojos)
	for i := 0; i < 5; i++ {
		sy := base + (1.5+float64(i)*0.19)*s
		n += tresdPinta(in, tresdCarasCono((0.12-float64(i)*0.013)*s, (0.34-float64(i)*0.045)*s, 5), hueso,
			[3]float64{-64, 0, 0}, [3]float64{x, sy, z - 0.34*s})
	}
	// piernas digitígradas
	for _, lado := range []float64{-1, 1} {
		cadera := [3]float64{x + lado*0.33*s, caderaY, z}
		v := vaiven
		if lado < 0 {
			v = -vaiven
		}
		a1 := -16 + v*24
		n += tresdPinta(in, tresdCarasColganteCil(0.24*s, 0.54*s, seg), piel, [3]float64{a1, 0, 0}, cadera)
		r1 := tresdRotar([3]float64{0, -0.54 * s, 0}, a1, 0, 0)
		rodilla := tresdSumar(cadera, r1)
		n += tresdPinta(in, tresdCarasEsfera(0.2*s, seg), piel, sinGiro, rodilla)
		a2 := a1 + 54
		n += tresdPinta(in, tresdCarasColganteCil(0.15*s, 0.5*s, seg), piel, [3]float64{a2, 0, 0}, rodilla)
		r2 := tresdRotar([3]float64{0, -0.5 * s, 0}, a2, 0, 0)
		tobillo := tresdSumar(rodilla, r2)
		n += tresdPinta(in, tresdCarasColgante(0.4*s, 0.17*s, 0.52*s), cuero, [3]float64{4, 0, 0}, tobillo)
		n += tresdPinta(in, tresdCarasCono(0.07*s, 0.18*s, 5), hueso, [3]float64{112, 0, 0},
			[3]float64{tobillo[0], tobillo[1] - 0.02*s, tobillo[2] + 0.26*s})
	}
	// cadera, abdomen y placas de los abdominales
	n += tresdPinta(in, tresdCarasEsfera(0.42*s, seg), cuero, sinGiro, [3]float64{x, caderaY + 0.04*s, z})
	n += tresdPinta(in, tresdCarasCaja(0.66*s, 0.52*s, 0.5*s), piel, sinGiro, [3]float64{x, base + 1.44*s, z})
	for fila := 0; fila < 3; fila++ {
		for _, lado := range []float64{-1, 1} {
			ancho := (0.13 - float64(fila)*0.01) * s
			n += tresdPinta(in, tresdCarasCaja(ancho, 0.11*s, 0.06*s), tresdSombrear(piel, 0.74),
				[3]float64{0, 0, lado * 6}, [3]float64{x + lado*0.11*s, base + (1.3+float64(fila)*0.15)*s, z + 0.26*s})
		}
	}
	// pecho ancho con dos pectorales marcados
	n += tresdPinta(in, tresdCarasCaja(1.1*s, 0.62*s, 0.62*s), piel, sinGiro, [3]float64{x, base + 1.95*s, z})
	for _, lado := range []float64{-1, 1} {
		n += tresdPinta(in, tresdCarasEsfera(0.34*s, seg), piel, sinGiro, [3]float64{x + lado*0.29*s, base + 1.99*s, z + 0.22*s})
		n += tresdPinta(in, tresdCarasCaja(0.34*s, 0.16*s, 0.36*s), piel, [3]float64{0, 0, lado * 26},
			[3]float64{x + lado*0.34*s, base + 2.2*s, z})
		n += tresdPinta(in, tresdCarasEsfera(0.3*s, seg), cuero, sinGiro, [3]float64{x + lado*0.7*s, base + 2.02*s, z})
	}
	// brazos: manga, bíceps, codo, antebrazo y garras
	for _, lado := range []float64{-1, 1} {
		hombro := [3]float64{x + lado*0.7*s, base + 1.98*s, z}
		v := vaiven
		if lado > 0 {
			v = -vaiven
		}
		b1 := v*14 + lado*8
		n += tresdPinta(in, tresdCarasColganteCil(0.18*s, 0.66*s, seg), piel, [3]float64{b1, 0, lado * -9}, hombro)
		medio := tresdRotar([3]float64{0, -0.3 * s, 0}, b1, 0, lado*-9)
		n += tresdPinta(in, tresdCarasEsfera(0.19*s, seg), piel, sinGiro, tresdSumar(hombro, medio))
		q1 := tresdRotar([3]float64{0, -0.66 * s, 0}, b1, 0, lado*-9)
		codo := tresdSumar(hombro, q1)
		n += tresdPinta(in, tresdCarasEsfera(0.16*s, seg), cuero, sinGiro, codo)
		b2 := b1 - 26
		n += tresdPinta(in, tresdCarasColganteCil(0.15*s, 0.58*s, seg), piel, [3]float64{b2, 0, lado * -6}, codo)
		q2 := tresdRotar([3]float64{0, -0.58 * s, 0}, b2, 0, lado*-6)
		mano := tresdSumar(codo, q2)
		n += tresdPinta(in, tresdCarasCaja(0.3*s, 0.22*s, 0.32*s), cuero, [3]float64{b2 * 0.4, 0, 0}, mano)
		for k := -1; k <= 1; k++ {
			n += tresdPinta(in, tresdCarasCono(0.05*s, 0.24*s, 5), hueso, [3]float64{204, 0, float64(k) * 14},
				[3]float64{mano[0] + float64(k)*0.1*s, mano[1] - 0.1*s, mano[2] + 0.07*s})
		}
	}
	// cuello corto
	n += tresdPinta(in, tresdCarasCilindro(0.3*s, 0.34*s, maxInt(6, seg/2)), piel, sinGiro, [3]float64{x, base + 2.56*s, z + 0.02*s})
	// cabeza
	cabezaY := base + 2.98*s
	hz := z + 0.1*s
	// cresta de la coronilla
	for c := -1; c <= 1; c++ {
		altoCresta := 0.17
		if c == 0 {
			altoCresta = 0.26
		}
		n += tresdPinta(in, tresdCarasCono(0.06*s, altoCresta*s, 5), hueso, [3]float64{-34, 0, float64(c) * 12},
			[3]float64{x + float64(c)*0.15*s, cabezaY + 0.34*s, hz - 0.02*s})
	}
	// collar
	n += tresdPinta(in, tresdCarasCaja(0.66*s, 0.14*s, 0.56*s), cuero, sinGiro, [3]float64{x, base + 2.3*s, z})
	// cuernos antes del cráneo: la cabeza tapa su nacimiento
	for _, lado := range []float64{-1, 1} {
		b0 := [3]float64{x + lado*0.18*s, cabezaY + 0.1*s, hz - 0.14*s}
		g1 := [3]float64{-18, 0, lado * -40}
		n += tresdPinta(in, tresdCarasCono(0.16*s, 1.02*s, 7), hueso, g1, b0)
		q := tresdRotar([3]float64{0, 0.46 * s, 0}, g1[0], 0, g1[2])
		n += tresdPinta(in, tresdCarasCono(0.1*s, 0.62*s, 6), hueso, [3]float64{-34, 0, lado * -58}, tresdSumar(b0, q))
		n += tresdPinta(in, tresdCarasCono(0.11*s, 0.34*s, 6), hueso, [3]float64{-20, 0, lado * -34},
			[3]float64{x + lado*0.88*s, base + 2.3*s, z})
	}
	n += tresdPinta(in, tresdCarasCaja(0.62*s, 0.42*s, 0.6*s), piel, sinGiro, [3]float64{x, cabezaY, hz})
	n += tresdPinta(in, tresdCarasCaja(0.44*s, 0.2*s, 0.42*s), piel, [3]float64{-12, 0, 0}, [3]float64{x, cabezaY + 0.25*s, hz + 0.04*s})
	n += tresdPinta(in, tresdCarasCaja(0.64*s, 0.12*s, 0.26*s), piel, [3]float64{-8, 0, 0}, [3]float64{x, cabezaY + 0.1*s, hz + 0.32*s})
	for _, lado := range []float64{-1, 1} {
		n += tresdPinta(in, tresdCarasCaja(0.22*s, 0.16*s, 0.1*s), "#150c09", sinGiro,
			[3]float64{x + lado*0.19*s, cabezaY - 0.02*s, hz + 0.34*s})
		n += tresdPinta(in, tresdCarasCaja(0.18*s, 0.24*s, 0.2*s), piel, [3]float64{0, 0, lado * 8},
			[3]float64{x + lado*0.31*s, cabezaY - 0.12*s, hz + 0.26*s})
		n += tresdPinta(in, tresdCarasCono(0.045*s, 0.17*s, 5), hueso, [3]float64{8, 0, lado * -78},
			[3]float64{x + lado*0.37*s, cabezaY - 0.1*s, hz + 0.2*s})
		n += tresdPinta(in, tresdCarasCaja(0.1*s, 0.28*s, 0.18*s), piel, sinGiro,
			[3]float64{x + lado*0.24*s, cabezaY - 0.3*s, hz + 0.2*s})
	}
	n += tresdPinta(in, tresdCarasCaja(0.13*s, 0.22*s, 0.14*s), piel, [3]float64{-10, 0, 0}, [3]float64{x, cabezaY + 0.02*s, hz + 0.37*s})
	n += tresdPinta(in, tresdCarasCaja(0.44*s, 0.24*s, 0.3*s), piel, sinGiro, [3]float64{x, cabezaY - 0.17*s, hz + 0.44*s})
	apertura := math.Max(0, math.Min(1, boca)) * 34
	n += tresdPinta(in, tresdCarasCaja(0.34*s, 0.14*s, 0.22*s), "#2a0d0d", sinGiro, [3]float64{x, cabezaY - 0.31*s, hz + 0.42*s})
	quijada := [3]float64{x, cabezaY - 0.35*s, hz + 0.2*s}
	n += tresdPinta(in, tresdCarasColgante(0.42*s, 0.22*s, 0.46*s), piel, [3]float64{apertura, 0, 0}, quijada)
	n += tresdPinta(in, tresdCarasCaja(0.3*s, 0.1*s, 0.16*s), piel, [3]float64{apertura, 0, 0},
		[3]float64{x, quijada[1] - 0.12*s, quijada[2] + 0.26*s})
	// dientes: dos hileras
	for k := -2; k <= 2; k++ {
		n += tresdPinta(in, tresdCarasCono(0.03*s, 0.12*s, 5), hueso, [3]float64{186, 0, 0},
			[3]float64{x + float64(k)*0.072*s, cabezaY - 0.27*s, hz + 0.46*s})
		n += tresdPinta(in, tresdCarasCono(0.026*s, 0.1*s, 5), hueso, [3]float64{180 + apertura, 0, 0},
			[3]float64{x + float64(k)*0.072*s, quijada[1] - 0.02*s, quijada[2] + 0.38*s})
	}
	// ojos encendidos, al final
	radio := math.Max(1.6, (0.06*s*m.focal)/math.Max(0.6, m.cz-z))
	for _, lado := range []float64{-1, 1} {
		ojo := [3]float64{x + lado*0.19*s, cabezaY - 0.02*s, hz + 0.37*s}
		tresdEmiteCirculo(in, ojo, radio, "#ff9a2e")
		tresdEmiteCirculo(in, ojo, radio*0.55, "#fff0b8")
	}
	return n
}

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}

// tresdCuentaPolygonos cuenta las caras emitidas en una salida, para la
// prueba de paridad con el motor web.
func tresdCuentaPolygonos(salida string) int {
	n := 0
	for _, linea := range strings.Split(salida, "\n") {
		if strings.HasPrefix(linea, "@DIBUJO|P|") {
			n++
		}
	}
	return n
}

var _ = fmt.Sprintf
