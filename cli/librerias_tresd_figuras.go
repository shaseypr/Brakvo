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

// tresdPersonaje: muñeco articulado. paso en grados mueve brazos y piernas.
func tresdPersonaje(in *interp, x, y, z, s float64, color string, paso float64, piel string) int {
	rad := paso * tresdRad
	vaiven := math.Sin(rad)
	pierna := vaiven * 34
	brazo := -vaiven * 30
	rodilla := math.Max(0, -vaiven) * 44
	codo := math.Max(0, vaiven) * 34
	rebote := math.Abs(math.Cos(rad)) * 0.035 * s
	base := y + rebote
	caderaY := base + 0.86*s
	pantalon := tresdSombrear(color, 0.52)
	zapa := tresdSombrear(color, 0.3)
	seg := 10 * tresdDeCtx(in).calidad
	sinGiro := [3]float64{0, 0, 0}
	n := 0
	for _, lado := range []float64{-1, 1} {
		// piernas: muslo, espinilla y zapato, cada tramo colgando de su hueso
		cadera := [3]float64{x + lado*0.17*s, caderaY, z}
		a1 := pierna
		if lado < 0 {
			a1 = -pierna
		}
		n += tresdPinta(in, tresdCarasColgante(0.22*s, 0.44*s, 0.24*s), pantalon, [3]float64{a1, 0, 0}, cadera)
		r1 := tresdRotar([3]float64{0, -0.44 * s, 0}, a1, 0, 0)
		rodillaPos := tresdSumar(cadera, r1)
		a2 := a1 + rodilla
		n += tresdPinta(in, tresdCarasColgante(0.19*s, 0.42*s, 0.21*s), pantalon, [3]float64{a2, 0, 0}, rodillaPos)
		r2 := tresdRotar([3]float64{0, -0.42 * s, 0}, a2, 0, 0)
		pie := tresdSumar(rodillaPos, r2)
		n += tresdPinta(in, tresdCarasColgante(0.21*s, 0.09*s, 0.34*s), zapa, sinGiro, pie)
		// brazos: manga, antebrazo y mano
		hombro := [3]float64{x + lado*0.43*s, base + 1.36*s, z}
		b1 := brazo
		if lado < 0 {
			b1 = -brazo
		}
		n += tresdPinta(in, tresdCarasColgante(0.17*s, 0.33*s, 0.18*s), color, [3]float64{b1, 0, 0}, hombro)
		q1 := tresdRotar([3]float64{0, -0.33 * s, 0}, b1, 0, 0)
		codoPos := tresdSumar(hombro, q1)
		b2 := b1 + codo
		n += tresdPinta(in, tresdCarasColgante(0.14*s, 0.3*s, 0.15*s), piel, [3]float64{b2, 0, 0}, codoPos)
		q2 := tresdRotar([3]float64{0, -0.3 * s, 0}, b2, 0, 0)
		mano := tresdSumar(codoPos, q2)
		n += tresdPinta(in, tresdCarasColgante(0.14*s, 0.12*s, 0.14*s), piel, sinGiro, mano)
	}
	// torso, cuello y cabeza
	n += tresdPinta(in, tresdCarasCaja(0.62*s, 0.66*s, 0.38*s), color, sinGiro, [3]float64{x, base + 1.14*s, z})
	n += tresdPinta(in, tresdCarasCilindro(0.09*s, 0.14*s, maxInt(6, seg/2)), piel, sinGiro, [3]float64{x, base + 1.52*s, z})
	n += tresdPinta(in, tresdCarasEsfera(0.2*s, seg), piel, [3]float64{0, vaiven * 6, 0}, [3]float64{x, base + 1.74*s, z})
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
