// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Etapa B del port del 3D: módulo tresd en el binario.
//
// Misma API y mismas cuentas que el motor web (docs/brakvo-engine.js), pero
// en Go nativo para que 9,000 polígonos por cuadro no cuesten tiempo. Cada
// cara se emite como polígono relleno con el formato de la carcasa
// (@DIBUJO|P|x1,y1;x2,y2;...|color) y las aristas como líneas.

import (
	"fmt"
	"io"
	"math"
	"strconv"
	"strings"
)

type tresdLuz2 struct {
	x, y, z    float64
	color      [3]float64
	intensidad float64
}

type tresdEstado struct {
	focal    float64
	cz       float64
	inclinar float64
	aristas  int // 1 sí, -1 no, 0 auto
	luz      [3]float64
	luz2     *tresdLuz2
	mejorado bool
	ambiente float64
	brillo   float64
	dureza   float64
	niebla   float64
	nieblaR  float64
	nieblaG  float64
	nieblaB  float64
	textura  float64
	calidad  int
	ancho    int
	alto     int
}

type caraTresd struct {
	p [][3]float64
	n [][3]float64
	c string
}

type caraPintada struct {
	plano []float64
	prof  float64
	color string
	suave bool
}

const tresdRad = math.Pi / 180

func tresdDeCtx(in *interp) *tresdEstado {
	if in.tresd == nil {
		in.tresd = &tresdEstado{
			focal: 620, cz: 6.5, aristas: 0,
			luz:      [3]float64{-0.4, -0.68, 0.66},
			mejorado: true, ambiente: 0.34, brillo: 0.5, dureza: 24,
			nieblaR: 10, nieblaG: 14, nieblaB: 22,
			calidad: 1,
			ancho:   lienzoEnteroAmbiente("BRAKVO_LIENZO_ANCHO", 320),
			alto:    lienzoEnteroAmbiente("BRAKVO_LIENZO_ALTO", 240),
		}
	}
	return in.tresd
}

func tresdRotar(p [3]float64, ax, ay, az float64) [3]float64 {
	x, y, z := p[0], p[1], p[2]
	cx, sx := math.Cos(ax*tresdRad), math.Sin(ax*tresdRad)
	y, z = y*cx-z*sx, y*sx+z*cx
	cy, sy := math.Cos(ay*tresdRad), math.Sin(ay*tresdRad)
	x, z = x*cy+z*sy, -x*sy+z*cy
	cz, sz := math.Cos(az*tresdRad), math.Sin(az*tresdRad)
	return [3]float64{x*cz - y*sz, x*sz + y*cz, z}
}

func tresdProyectar(in *interp, m *tresdEstado, p [3]float64) (float64, float64, float64) {
	x, y, z := p[0], p[1], p[2]
	if m.inclinar != 0 {
		c0, s0 := math.Cos(m.inclinar*tresdRad), math.Sin(m.inclinar*tresdRad)
		y, z = y*c0-z*s0, y*s0+z*c0
	}
	dz := m.cz - z
	prof := dz
	if prof < 0.2 {
		prof = 0.2
	}
	s := m.focal / prof
	return float64(m.ancho)/2 + x*s, float64(m.alto)/2 - y*s, dz
}

func tresdNormal(pts [][3]float64) [3]float64 {
	if len(pts) < 3 {
		return [3]float64{0, 0, 1}
	}
	a, b, c := pts[0], pts[1], pts[2]
	u := [3]float64{b[0] - a[0], b[1] - a[1], b[2] - a[2]}
	v := [3]float64{c[0] - a[0], c[1] - a[1], c[2] - a[2]}
	n := [3]float64{u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]}
	return tresdNormalizar(n)
}

func tresdNormalizar(v [3]float64) [3]float64 {
	l := math.Hypot(math.Hypot(v[0], v[1]), v[2])
	if l == 0 {
		return [3]float64{0, 0, 1}
	}
	return [3]float64{v[0] / l, v[1] / l, v[2] / l}
}

func tresdNormalCamara(m *tresdEstado, n [3]float64) [3]float64 {
	if m.inclinar == 0 {
		return n
	}
	c0, s0 := math.Cos(m.inclinar*tresdRad), math.Sin(m.inclinar*tresdRad)
	return [3]float64{n[0], n[1]*c0 - n[2]*s0, n[1]*s0 + n[2]*c0}
}

// tresdRuido: ruido determinista por posición; la misma cara da siempre el
// mismo valor, así la textura no baila entre cuadros.
func tresdRuido(x, y, z float64) float64 {
	h := math.Sin(x*12.9898+y*78.233+z*37.719) * 43758.5453
	return h - math.Floor(h)
}

func tresdHexRgb(hex string) [3]float64 {
	s := strings.TrimPrefix(hex, "#")
	if len(s) == 3 {
		s = string([]byte{s[0], s[0], s[1], s[1], s[2], s[2]})
	}
	if len(s) > 6 {
		s = s[:6]
	}
	if len(s) < 6 {
		return [3]float64{0, 0, 0}
	}
	v := func(i int) float64 {
		n, err := strconv.ParseInt(s[i:i+2], 16, 32)
		if err != nil {
			return 0
		}
		return float64(n)
	}
	return [3]float64{v(0), v(2), v(4)}
}

func tresdRgbHex(r, g, b float64) string {
	dos := func(n float64) string {
		v := int(math.Round(n))
		if v < 0 {
			v = 0
		}
		if v > 255 {
			v = 255
		}
		return fmt.Sprintf("%02x", v)
	}
	return "#" + dos(r) + dos(g) + dos(b)
}

func tresdSombrear(hex string, brillo float64) string {
	c := tresdHexRgb(hex)
	return tresdRgbHex(c[0]*brillo, c[1]*brillo, c[2]*brillo)
}

func tresdColorCara(m *tresdEstado, color string, n, centro [3]float64, profundidad float64) string {
	base := tresdHexRgb(color)
	luz := n[0]*m.luz[0] + n[1]*m.luz[1] + n[2]*m.luz[2]
	if !m.mejorado {
		b := 0.32 + 0.68*math.Max(0, luz)
		return tresdRgbHex(base[0]*b, base[1]*b, base[2]*b)
	}
	v := tresdNormalizar([3]float64{-centro[0], -centro[1], m.cz - centro[2]})
	cielo := 0.62 + 0.38*math.Max(0, n[1])
	suelo := 0.62 + 0.38*math.Max(0, -n[1])
	amb := m.ambiente * (cielo*0.75 + suelo*0.25)
	dif := math.Max(0, luz)
	r, g, b := base[0]*(amb+dif), base[1]*(amb+dif), base[2]*(amb+dif)
	if m.textura > 0 {
		gruesa := tresdRuido(centro[0]*1.7, centro[1]*1.7, centro[2]*1.7) - 0.5
		fina := tresdRuido(centro[0]*6.1+11, centro[1]*6.1, centro[2]*6.1) - 0.5
		k := 1 + (gruesa*0.7+fina*0.3)*2*m.textura*0.75
		r, g, b = r*k, g*k, b*k
	}
	if m.luz2 != nil {
		d2 := math.Max(0, n[0]*m.luz2.x+n[1]*m.luz2.y+n[2]*m.luz2.z) * m.luz2.intensidad
		if d2 > 0 {
			r += m.luz2.color[0] * d2
			g += m.luz2.color[1] * d2
			b += m.luz2.color[2] * d2
		}
	}
	r += 12 * m.ambiente
	g += 16 * m.ambiente
	b += 26 * m.ambiente
	if m.brillo > 0 {
		h := tresdNormalizar([3]float64{m.luz[0] + v[0], m.luz[1] + v[1], m.luz[2] + v[2]})
		nh := math.Max(0, n[0]*h[0]+n[1]*h[1]+n[2]*h[2])
		ancho := math.Pow(nh, math.Max(2, m.dureza*0.45))
		fino := math.Pow(nh, math.Min(240, m.dureza*1.8))
		esp := (ancho*0.62 + fino*0.38) * m.brillo
		if esp > 0.002 {
			e := esp * 255
			r += e * 0.94
			g += e * 0.97
			b += e
		}
	}
	fres := math.Pow(1-math.Max(0, n[0]*v[0]+n[1]*v[1]+n[2]*v[2]), 3) * 0.16
	r += base[0] * fres
	g += base[1] * fres
	b += base[2] * fres
	if m.niebla > 0 {
		f := 1 - math.Exp(-m.niebla*math.Max(0, profundidad))
		r += (m.nieblaR - r) * f
		g += (m.nieblaG - g) * f
		b += (m.nieblaB - b) * f
	}
	return tresdRgbHex(r, g, b)
}

// tresdPintarCaras gira, descarta las caras de espaldas, sombrea y ordena por
// profundidad antes de emitir los polígonos.
func tresdPintarCaras(in *interp, caras []caraTresd, color string, giro [3]float64, centro [3]float64) int {
	m := tresdDeCtx(in)
	salida := make([]caraPintada, 0, len(caras))
	for _, cara := range caras {
		pts := make([][3]float64, len(cara.p))
		nrm := make([][3]float64, len(cara.n))
		for i, punto := range cara.p {
			q := tresdRotar(punto, giro[0], giro[1], giro[2])
			pts[i] = [3]float64{q[0] + centro[0], q[1] + centro[1], q[2] + centro[2]}
			if i < len(cara.n) {
				nrm[i] = tresdRotar(cara.n[i], giro[0], giro[1], giro[2])
			}
		}
		colorCara := color
		if cara.c != "" {
			colorCara = cara.c
		}
		var n [3]float64
		suave := len(nrm) == len(pts)
		if suave && m.mejorado {
			var sx, sy, sz float64
			for _, nv := range nrm {
				sx += nv[0]
				sy += nv[1]
				sz += nv[2]
			}
			n = tresdNormalizar([3]float64{sx, sy, sz})
		} else if suave {
			var sx, sy, sz float64
			for _, nv := range nrm {
				sx += nv[0]
				sy += nv[1]
				sz += nv[2]
			}
			n = tresdNormalizar([3]float64{sx, sy, sz})
		} else {
			n = tresdNormal(pts)
		}
		nc := tresdNormalCamara(m, n)
		if nc[2] <= 0.001 {
			continue
		}
		plano := make([]float64, 0, len(pts)*2)
		var prof, cx, cy, cz float64
		for _, p := range pts {
			px, py, pz := tresdProyectar(in, m, p)
			plano = append(plano, px, py)
			prof += pz
			cx += p[0]
			cy += p[1]
			cz += p[2]
		}
		k := float64(len(pts))
		centroCara := [3]float64{cx / k, cy / k, cz / k}
		media := prof / k
		salida = append(salida, caraPintada{plano: plano, prof: media,
			color: tresdColorCara(m, colorCara, nc, centroCara, media), suave: suave})
	}
	// de atrás hacia adelante: así lo de adelante tapa lo de atrás
	for i := 1; i < len(salida); i++ {
		for j := i; j > 0 && salida[j].prof > salida[j-1].prof; j-- {
			salida[j], salida[j-1] = salida[j-1], salida[j]
		}
	}
	for _, cara := range salida {
		var sb strings.Builder
		for i := 0; i < len(cara.plano); i += 2 {
			if i > 0 {
				sb.WriteByte(';')
			}
			sb.WriteString(tresdNumero(cara.plano[i]))
			sb.WriteByte(',')
			sb.WriteString(tresdNumero(cara.plano[i+1]))
		}
		if _, err := io.WriteString(in.out, "@DIBUJO|P|"+sb.String()+"|"+cara.color+"\n"); err != nil {
			return 0
		}
		in.dibujos++
		conBorde := m.aristas == 1 || (m.aristas == 0 && !cara.suave)
		pl := cara.plano
		if !conBorde && cara.suave && m.mejorado {
			// cerrar la costura con el propio color: sin esto quedan hilos oscuros
			for k := 0; k < len(pl); k += 2 {
				j := (k + 2) % len(pl)
				io.WriteString(in.out, "@DIBUJO|l|"+tresdNumero(pl[k])+"|"+tresdNumero(pl[k+1])+"|"+
					tresdNumero(pl[j])+"|"+tresdNumero(pl[j+1])+"|"+cara.color+"|1\n")
			}
		}
		if conBorde {
			borde := tresdSombrear(cara.color, 0.62)
			for k := 0; k < len(pl); k += 2 {
				j := (k + 2) % len(pl)
				io.WriteString(in.out, "@DIBUJO|l|"+tresdNumero(pl[k])+"|"+tresdNumero(pl[k+1])+"|"+
					tresdNumero(pl[j])+"|"+tresdNumero(pl[j+1])+"|"+borde+"|1\n")
			}
		}
	}
	return len(salida)
}

func tresdNumero(v float64) string {
	if v == math.Trunc(v) && math.Abs(v) < 1e15 {
		return strconv.FormatInt(int64(v), 10)
	}
	return strconv.FormatFloat(v, 'f', 2, 64)
}

// ---------- primitivas ----------

func tresdCarasCaja(w, h, d float64) []caraTresd {
	hw, hh, hd := w/2, h/2, d/2
	v := [][3]float64{
		{-hw, -hh, -hd}, {hw, -hh, -hd}, {hw, hh, -hd}, {-hw, hh, -hd},
		{-hw, -hh, hd}, {hw, -hh, hd}, {hw, hh, hd}, {-hw, hh, hd},
	}
	return tresdIndicesACaras([][]int{{4, 5, 6, 7}, {1, 0, 3, 2}, {5, 1, 2, 6}, {0, 4, 7, 3}, {3, 7, 6, 2}, {4, 0, 1, 5}}, v)
}

func tresdIndicesACaras(idx [][]int, v [][3]float64) []caraTresd {
	out := make([]caraTresd, 0, len(idx))
	for _, cara := range idx {
		pts := make([][3]float64, len(cara))
		for i, k := range cara {
			pts[i] = v[k]
		}
		out = append(out, caraTresd{p: pts})
	}
	return out
}

// carasColgante: el pivote queda en (0,0,0) y la caja baja hasta -h.
func tresdCarasColgante(w, h, d float64) []caraTresd {
	hw, hd := w/2, d/2
	v := [][3]float64{
		{-hw, -h, -hd}, {hw, -h, -hd}, {hw, 0, -hd}, {-hw, 0, -hd},
		{-hw, -h, hd}, {hw, -h, hd}, {hw, 0, hd}, {-hw, 0, hd},
	}
	return tresdIndicesACaras([][]int{{4, 5, 6, 7}, {1, 0, 3, 2}, {5, 1, 2, 6}, {0, 4, 7, 3}, {3, 7, 6, 2}, {4, 0, 1, 5}}, v)
}

func tresdCarasColganteCil(radio, alto float64, segmentos int) []caraTresd {
	caras := make([]caraTresd, 0, segmentos*3)
	for j := 0; j < segmentos; j++ {
		a0 := 2 * math.Pi * (float64(j) / float64(segmentos))
		a1 := 2 * math.Pi * (float64(j+1) / float64(segmentos))
		c0, s0 := math.Cos(a0), math.Sin(a0)
		c1, s1 := math.Cos(a1), math.Sin(a1)
		caras = append(caras, caraTresd{
			p: [][3]float64{{radio * c0, -alto, radio * s0}, {radio * c0, 0, radio * s0}, {radio * c1, 0, radio * s1}, {radio * c1, -alto, radio * s1}},
			n: [][3]float64{{c0, 0, s0}, {c0, 0, s0}, {c1, 0, s1}, {c1, 0, s1}},
		})
		caras = append(caras, caraTresd{
			p: [][3]float64{{0, -alto, 0}, {radio * c0, -alto, radio * s0}, {radio * c1, -alto, radio * s1}},
			n: [][3]float64{{0, -1, 0}, {0, -1, 0}, {0, -1, 0}},
		})
		caras = append(caras, caraTresd{
			p: [][3]float64{{0, 0, 0}, {radio * c1, 0, radio * s1}, {radio * c0, 0, radio * s0}},
			n: [][3]float64{{0, 1, 0}, {0, 1, 0}, {0, 1, 0}},
		})
	}
	return caras
}

func tresdCarasEsfera(radio float64, segmentos int) []caraTresd {
	anillos := int(math.Max(3, math.Round(float64(segmentos)/2)))
	caras := make([]caraTresd, 0, anillos*segmentos)
	punto := func(t, p float64) [3]float64 {
		return [3]float64{radio * math.Sin(t) * math.Cos(p), radio * math.Cos(t), radio * math.Sin(t) * math.Sin(p)}
	}
	normal := func(t, p float64) [3]float64 {
		return [3]float64{math.Sin(t) * math.Cos(p), math.Cos(t), math.Sin(t) * math.Sin(p)}
	}
	for i := 0; i < anillos; i++ {
		t0 := math.Pi * (float64(i) / float64(anillos))
		t1 := math.Pi * (float64(i+1) / float64(anillos))
		for j := 0; j < segmentos; j++ {
			p0 := 2 * math.Pi * (float64(j) / float64(segmentos))
			p1 := 2 * math.Pi * (float64(j+1) / float64(segmentos))
			caras = append(caras, caraTresd{
				p: [][3]float64{punto(t0, p0), punto(t0, p1), punto(t1, p1), punto(t1, p0)},
				n: [][3]float64{normal(t0, p0), normal(t0, p1), normal(t1, p1), normal(t1, p0)},
			})
		}
	}
	return caras
}

func tresdCarasCilindro(radio, alto float64, segmentos int) []caraTresd {
	h := alto / 2
	caras := make([]caraTresd, 0, segmentos*3)
	for j := 0; j < segmentos; j++ {
		a0 := 2 * math.Pi * (float64(j) / float64(segmentos))
		a1 := 2 * math.Pi * (float64(j+1) / float64(segmentos))
		c0, s0 := math.Cos(a0), math.Sin(a0)
		c1, s1 := math.Cos(a1), math.Sin(a1)
		caras = append(caras, caraTresd{
			p: [][3]float64{{radio * c0, -h, radio * s0}, {radio * c0, h, radio * s0}, {radio * c1, h, radio * s1}, {radio * c1, -h, radio * s1}},
			n: [][3]float64{{c0, 0, s0}, {c0, 0, s0}, {c1, 0, s1}, {c1, 0, s1}},
		})
		caras = append(caras, caraTresd{
			p: [][3]float64{{0, -h, 0}, {radio * c0, -h, radio * s0}, {radio * c1, -h, radio * s1}},
			n: [][3]float64{{0, -1, 0}, {0, -1, 0}, {0, -1, 0}},
		})
		caras = append(caras, caraTresd{
			p: [][3]float64{{0, h, 0}, {radio * c1, h, radio * s1}, {radio * c0, h, radio * s0}},
			n: [][3]float64{{0, 1, 0}, {0, 1, 0}, {0, 1, 0}},
		})
	}
	return caras
}

func tresdCarasCono(radio, alto float64, segmentos int) []caraTresd {
	h := alto / 2
	inclinacion := radio / math.Max(alto, 1)
	caras := make([]caraTresd, 0, segmentos*2)
	for j := 0; j < segmentos; j++ {
		a0 := 2 * math.Pi * (float64(j) / float64(segmentos))
		a1 := 2 * math.Pi * (float64(j+1) / float64(segmentos))
		c0, s0 := math.Cos(a0), math.Sin(a0)
		c1, s1 := math.Cos(a1), math.Sin(a1)
		n0 := tresdNormalizar([3]float64{c0, inclinacion, s0})
		n1 := tresdNormalizar([3]float64{c1, inclinacion, s1})
		nm := tresdNormalizar([3]float64{(n0[0] + n1[0]) / 2, inclinacion, (n0[2] + n1[2]) / 2})
		caras = append(caras, caraTresd{
			p: [][3]float64{{radio * c0, -h, radio * s0}, {0, h, 0}, {radio * c1, -h, radio * s1}},
			n: [][3]float64{n0, nm, n1},
		})
		caras = append(caras, caraTresd{
			p: [][3]float64{{0, -h, 0}, {radio * c0, -h, radio * s0}, {radio * c1, -h, radio * s1}},
			n: [][3]float64{{0, -1, 0}, {0, -1, 0}, {0, -1, 0}},
		})
	}
	return caras
}

func tresdCarasPiramide(t float64) []caraTresd {
	h := t / 2
	base := [][3]float64{{-h, -h, -h}, {h, -h, -h}, {h, -h, h}, {-h, -h, h}}
	cima := [3]float64{0, h * 1.3, 0}
	return []caraTresd{
		{p: [][3]float64{base[3], base[2], base[1], base[0]}},
		{p: [][3]float64{base[0], base[1], cima}},
		{p: [][3]float64{base[1], base[2], cima}},
		{p: [][3]float64{base[2], base[3], cima}},
		{p: [][3]float64{base[3], base[0], cima}},
	}
}

func tresdCarasToro(radio, grueso float64, segmentos int) []caraTresd {
	anillos := int(math.Max(4, math.Round(float64(segmentos)/2)))
	caras := make([]caraTresd, 0, segmentos*anillos)
	punto := func(u, v float64) [3]float64 {
		return [3]float64{(radio + grueso*math.Cos(v)) * math.Cos(u), grueso * math.Sin(v), (radio + grueso*math.Cos(v)) * math.Sin(u)}
	}
	normal := func(u, v float64) [3]float64 {
		return [3]float64{math.Cos(v) * math.Cos(u), math.Sin(v), math.Cos(v) * math.Sin(u)}
	}
	for i := 0; i < segmentos; i++ {
		u0 := 2 * math.Pi * (float64(i) / float64(segmentos))
		u1 := 2 * math.Pi * (float64(i+1) / float64(segmentos))
		for j := 0; j < anillos; j++ {
			v0 := 2 * math.Pi * (float64(j) / float64(anillos))
			v1 := 2 * math.Pi * (float64(j+1) / float64(anillos))
			caras = append(caras, caraTresd{
				p: [][3]float64{punto(u0, v0), punto(u1, v0), punto(u1, v1), punto(u0, v1)},
				n: [][3]float64{normal(u0, v0), normal(u1, v0), normal(u1, v1), normal(u0, v1)},
			})
		}
	}
	return caras
}

func tresdCarasPiso(y, tamano float64, divisiones int, colorA, colorB string) []caraTresd {
	paso := tamano / float64(divisiones)
	x0 := -tamano / 2
	z0 := -tamano / 2
	caras := make([]caraTresd, 0, divisiones*divisiones)
	for i := 0; i < divisiones; i++ {
		for j := 0; j < divisiones; j++ {
			xa := x0 + float64(i)*paso
			xb := xa + paso
			za := z0 + float64(j)*paso
			zb := za + paso
			color := colorA
			if (i+j)%2 != 0 {
				color = colorB
			}
			caras = append(caras, caraTresd{
				p: [][3]float64{{xa, y, za}, {xb, y, za}, {xb, y, zb}, {xa, y, zb}},
				n: [][3]float64{{0, 1, 0}, {0, 1, 0}, {0, 1, 0}, {0, 1, 0}},
				c: color,
			})
		}
	}
	return caras
}

// ---------- módulo ----------

// figuraConPosicion: cubo(x, y, z, tamaño, color, giro_x, giro_y, giro_z),
// igual que el motor web. Así un programa 3D de la web corre igual aquí.
func figuraConPosicion(in *interp, nombre string, args []any, p pos, generador func(float64) []caraTresd) (any, error) {
	if err := needArgs(nombre, args, 5, 8, p); err != nil {
		return nil, err
	}
	var v [3]float64
	for i := 0; i < 3; i++ {
		f, err := needNum(nombre, args[i], p)
		if err != nil {
			return nil, err
		}
		v[i] = f
	}
	t, err := needNum(nombre+": el tamaño", args[3], p)
	if err != nil {
		return nil, err
	}
	if t <= 0 || t > 40 {
		return nil, errAt(p, nombre+": el tamaño va de 0 a 40", nombre+": size goes from 0 to 40")
	}
	color, err := lienzoColor(nombre, args[4], p)
	if err != nil {
		return nil, err
	}
	giro := [3]float64{0, 0, 0}
	for k := 0; k < 3 && 5+k < len(args); k++ {
		f, err := needNum(nombre+": el giro", args[5+k], p)
		if err != nil {
			return nil, err
		}
		giro[k] = f
	}
	return numResult(float64(tresdPintarCaras(in, generador(t), color, giro, v))), nil
}

// cuerpoRedondo: esfera(x,y,z,radio,color,gx,gy,gz,segmentos) y sus primas
// cilindro, cono y toro con dos medidas. Misma firma que el motor web.
func cuerpoRedondo(in *interp, nombre string, args []any, p pos, medidas int, generador func([]float64, int) []caraTresd) (any, error) {
	min := 3 + medidas + 1 // x, y, z + medidas + color
	max := min + 3 + 1     // + giro + segmentos
	if err := needArgs(nombre, args, min, max, p); err != nil {
		return nil, err
	}
	var v [3]float64
	for i := 0; i < 3; i++ {
		f, err := needNum(nombre, args[i], p)
		if err != nil {
			return nil, err
		}
		v[i] = f
	}
	m := make([]float64, medidas)
	for i := 0; i < medidas; i++ {
		f, err := needNum(nombre, args[3+i], p)
		if err != nil {
			return nil, err
		}
		if f <= 0 || f > 40 {
			return nil, errAt(p, nombre+": las medidas van de 0 a 40", nombre+": sizes go from 0 to 40")
		}
		m[i] = f
	}
	color, err := lienzoColor(nombre, args[3+medidas], p)
	if err != nil {
		return nil, err
	}
	giro := [3]float64{0, 0, 0}
	for k := 0; k < 3 && 4+medidas+k < len(args); k++ {
		f, err := needNum(nombre+": el giro", args[4+medidas+k], p)
		if err != nil {
			return nil, err
		}
		giro[k] = f
	}
	segmentos := 12 * tresdDeCtx(in).calidad
	if len(args) > 4+medidas+3 {
		f, err := needNum(nombre+": los segmentos", args[4+medidas+3], p)
		if err != nil {
			return nil, err
		}
		if f < 4 || f > 64 {
			return nil, errAt(p, nombre+": los segmentos van de 4 a 64", nombre+": segments go from 4 to 64")
		}
		segmentos = int(f)
	}
	return numResult(float64(tresdPintarCaras(in, generador(m, segmentos), color, giro, v))), nil
}

func makeTresdModule() *moduleNS {
	// centrar: lee tres números
	tres := func(nombre string, args []any, p pos) ([3]float64, error) {
		var v [3]float64
		for i := 0; i < 3; i++ {
			f, err := needNum(nombre, args[i], p)
			if err != nil {
				return v, err
			}
			v[i] = f
		}
		return v, nil
	}
	pintar := func(in *interp, caras []caraTresd, color string, giro, centro [3]float64) (any, error) {
		return numResult(float64(tresdPintarCaras(in, caras, color, giro, centro))), nil
	}


	funcs := []libFunc{
		{"camara", "camera", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("camara/camera", args, 0, 2, p); err != nil {
				return nil, err
			}
			m := tresdDeCtx(in)
			if len(args) > 0 {
				d, err := needNum("camara: la distancia", args[0], p)
				if err != nil {
					return nil, err
				}
				if d < 1.2 || d > 40 {
					return nil, errAt(p, "camara: la distancia va de 1.2 a 40", "camera: distance goes from 1.2 to 40")
				}
				m.cz = d
			}
			if len(args) > 1 {
				f, err := needNum("camara: el foco", args[1], p)
				if err != nil {
					return nil, err
				}
				if f < 50 || f > 3000 {
					return nil, errAt(p, "camara: el foco va de 50 a 3000", "camera: focal goes from 50 to 3000")
				}
				m.focal = f
			}
			return nil, nil
		}},
		{"luz", "light", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("luz/light", args, 3, 3, p); err != nil {
				return nil, err
			}
			v, err := tres("luz/light", args, p)
			if err != nil {
				return nil, err
			}
			tresdDeCtx(in).luz = tresdNormalizar(v)
			return nil, nil
		}},
		{"luz2", "light2", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("luz2/light2", args, 3, 5, p); err != nil {
				return nil, err
			}
			v, err := tres("luz2/light2", args, p)
			if err != nil {
				return nil, err
			}
			color := "#5f7fd0"
			if len(args) > 3 {
				c, err := lienzoColor("luz2/light2", args[3], p)
				if err != nil {
					return nil, err
				}
				color = c
			}
			intensidad := 0.35
			if len(args) > 4 {
				f, err := needNum("luz2: la intensidad", args[4], p)
				if err != nil {
					return nil, err
				}
				if f < 0 || f > 1 {
					return nil, errAt(p, "luz2: la intensidad va de 0 a 1", "light2: intensity goes from 0 to 1")
				}
				intensidad = f
			}
			rgb := tresdHexRgb(color)
			n := tresdNormalizar(v)
			tresdDeCtx(in).luz2 = &tresdLuz2{x: n[0], y: n[1], z: n[2],
				color:      [3]float64{rgb[0] * intensidad * 0.9, rgb[1] * intensidad * 0.9, rgb[2] * intensidad * 0.9},
				intensidad: intensidad}
			return nil, nil
		}},
		{"ambiente", "ambient", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("ambiente/ambient", args, 1, 1, p); err != nil {
				return nil, err
			}
			v, err := needNum("ambiente/ambient", args[0], p)
			if err != nil {
				return nil, err
			}
			if v < 0 || v > 1 {
				return nil, errAt(p, "ambiente: va de 0 a 1", "ambient: goes from 0 to 1")
			}
			tresdDeCtx(in).ambiente = v
			return nil, nil
		}},
		{"brillo", "shine", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("brillo/shine", args, 1, 2, p); err != nil {
				return nil, err
			}
			v, err := needNum("brillo/shine", args[0], p)
			if err != nil {
				return nil, err
			}
			if v < 0 || v > 1 {
				return nil, errAt(p, "brillo: va de 0 a 1", "shine: goes from 0 to 1")
			}
			m := tresdDeCtx(in)
			m.brillo = v
			if len(args) > 1 {
				d, err := needNum("brillo: la dureza", args[1], p)
				if err != nil {
					return nil, err
				}
				m.dureza = d
			}
			return nil, nil
		}},
		{"textura", "texture", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("textura/texture", args, 1, 1, p); err != nil {
				return nil, err
			}
			v, err := needNum("textura/texture", args[0], p)
			if err != nil {
				return nil, err
			}
			if v < 0 || v > 1 {
				return nil, errAt(p, "textura: va de 0 a 1", "texture: goes from 0 to 1")
			}
			tresdDeCtx(in).textura = v
			return nil, nil
		}},
		{"niebla", "fog", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("niebla/fog", args, 0, 2, p); err != nil {
				return nil, err
			}
			m := tresdDeCtx(in)
			if len(args) > 0 {
				v, err := needNum("niebla/fog", args[0], p)
				if err != nil {
					return nil, err
				}
				if v < 0 || v > 2 {
					return nil, errAt(p, "niebla: va de 0 a 2", "fog: goes from 0 to 2")
				}
				m.niebla = v
			}
			if len(args) > 1 {
				c, err := lienzoColor("niebla/fog", args[1], p)
				if err != nil {
					return nil, err
				}
				rgb := tresdHexRgb(c)
				m.nieblaR, m.nieblaG, m.nieblaB = rgb[0], rgb[1], rgb[2]
			}
			return nil, nil
		}},
		{"calidad", "quality", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("calidad/quality", args, 1, 1, p); err != nil {
				return nil, err
			}
			v, err := needNum("calidad/quality", args[0], p)
			if err != nil {
				return nil, err
			}
			if v < 1 || v > 3 {
				return nil, errAt(p, "calidad: va de 1 a 3", "quality: goes from 1 to 3")
			}
			tresdDeCtx(in).calidad = int(v)
			return nil, nil
		}},
		{"mejorado", "enhanced", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("mejorado/enhanced", args, 1, 1, p); err != nil {
				return nil, err
			}
			b, ok := args[0].(bool)
			if !ok {
				return nil, errAt(p, "mejorado espera verdadero o falso", "enhanced expects true or false")
			}
			tresdDeCtx(in).mejorado = b
			return nil, nil
		}},
		{"aristas", "edges", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("aristas/edges", args, 0, 1, p); err != nil {
				return nil, err
			}
			m := tresdDeCtx(in)
			if len(args) == 0 {
				return normWord("auto"), nil
			}
			if s, ok := args[0].(string); ok && normWord(s) == "auto" {
				m.aristas = 0
				return normWord("auto"), nil
			}
			if b, ok := args[0].(bool); ok {
				if b {
					m.aristas = 1
				} else {
					m.aristas = -1
				}
			}
			return nil, nil
		}},
		{"inclinar", "tilt", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("inclinar/tilt", args, 1, 1, p); err != nil {
				return nil, err
			}
			g, err := needNum("inclinar/tilt", args[0], p)
			if err != nil {
				return nil, err
			}
			if g < -60 || g > 60 {
				return nil, errAt(p, "inclinar: los grados van de -60 a 60", "tilt: degrees go from -60 to 60")
			}
			tresdDeCtx(in).inclinar = g
			return numResult(g), nil
		}},
		{"girar", "rotate", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("girar/rotate", args, 6, 6, p); err != nil {
				return nil, err
			}
			v := make([]float64, 6)
			for i := 0; i < 6; i++ {
				f, err := needNum("girar/rotate", args[i], p)
				if err != nil {
					return nil, err
				}
				v[i] = f
			}
			q := tresdRotar([3]float64{v[0], v[1], v[2]}, v[3], v[4], v[5])
			return []any{numResult(q[0]), numResult(q[1]), numResult(q[2])}, nil
		}},
		{"proyectar", "project", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("proyectar/project", args, 3, 3, p); err != nil {
				return nil, err
			}
			v, err := tres("proyectar/project", args, p)
			if err != nil {
				return nil, err
			}
			x, y, _ := tresdProyectar(in, tresdDeCtx(in), v)
			return []any{numResult(x), numResult(y)}, nil
		}},
		{"cubo", "cube", func(in *interp, args []any, p pos) (any, error) {
			return figuraConPosicion(in, "cubo/cube", args, p, func(t float64) []caraTresd {
				return tresdCarasCaja(t, t, t)
			})
		}},
		{"piramide", "pyramid", func(in *interp, args []any, p pos) (any, error) {
			return figuraConPosicion(in, "piramide/pyramid", args, p, tresdCarasPiramide)
		}},
		{"esfera", "sphere", func(in *interp, args []any, p pos) (any, error) {
			return cuerpoRedondo(in, "esfera/sphere", args, p, 1, func(a []float64, seg int) []caraTresd {
				return tresdCarasEsfera(a[0], seg)
			})
		}},
		{"cilindro", "cylinder", func(in *interp, args []any, p pos) (any, error) {
			return cuerpoRedondo(in, "cilindro/cylinder", args, p, 2, func(a []float64, seg int) []caraTresd {
				return tresdCarasCilindro(a[0], a[1], seg)
			})
		}},
		{"cono", "cone", func(in *interp, args []any, p pos) (any, error) {
			return cuerpoRedondo(in, "cono/cone", args, p, 2, func(a []float64, seg int) []caraTresd {
				return tresdCarasCono(a[0], a[1], seg)
			})
		}},
		{"toro", "torus", func(in *interp, args []any, p pos) (any, error) {
			return cuerpoRedondo(in, "toro/torus", args, p, 2, func(a []float64, seg int) []caraTresd {
				return tresdCarasToro(a[0], a[1], seg)
			})
		}},
		{"piso", "floor", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("piso/floor", args, 0, 5, p); err != nil {
				return nil, err
			}
			y, tamano := -1.0, 24.0
			divisiones := 12
			colorA, colorB := "#2b2b30", "#35353c"
			var err error
			if len(args) > 0 {
				if y, err = needNum("piso: la altura", args[0], p); err != nil {
					return nil, err
				}
			}
			if len(args) > 1 {
				if tamano, err = needNum("piso: el tamaño", args[1], p); err != nil {
					return nil, err
				}
			}
			// piso(y, tamaño, colorA, divisiones, colorB), igual que el motor web
			if len(args) > 2 {
				if colorA, err = lienzoColor("piso/floor", args[2], p); err != nil {
					return nil, err
				}
			}
			if len(args) > 3 {
				d, err := needNum("piso: las divisiones", args[3], p)
				if err != nil {
					return nil, err
				}
				divisiones = int(d)
				if divisiones < 1 || divisiones > 60 {
					return nil, errAt(p, "piso: las divisiones van de 1 a 60", "floor: divisions go from 1 to 60")
				}
			}
			if len(args) > 4 {
				if colorB, err = lienzoColor("piso/floor", args[4], p); err != nil {
					return nil, err
				}
			}
			return pintar(in, tresdCarasPiso(y, tamano, divisiones, colorA, colorB), colorA, [3]float64{0, 0, 0}, [3]float64{0, 0, 0})
		}},
		{"sombra", "shadow", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("sombra/shadow", args, 3, 5, p); err != nil {
				return nil, err
			}
			x, err := needNum("sombra", args[0], p)
			if err != nil {
				return nil, err
			}
			z, err := needNum("sombra", args[1], p)
			if err != nil {
				return nil, err
			}
			r, err := needNum("sombra: el radio", args[2], p)
			if err != nil {
				return nil, err
			}
			if r <= 0 || r > 20 {
				return nil, errAt(p, "sombra: el radio va de 0 a 20", "shadow: radius goes from 0 to 20")
			}
			op := 0.45
			if len(args) > 3 {
				v, err := needNum("sombra: la opacidad", args[3], p)
				if err != nil {
					return nil, err
				}
				if v < 0 || v > 1 {
					return nil, errAt(p, "sombra: la opacidad va de 0 a 1", "shadow: opacity goes from 0 to 1")
				}
				op = v
			}
			altura := 0.0
			if len(args) > 4 {
				v, err := needNum("sombra: la altura", args[4], p)
				if err != nil {
					return nil, err
				}
				altura = v
			}
			m := tresdDeCtx(in)
			alfa := int(math.Max(0, math.Min(255, math.Round(op*255))))
			var sb strings.Builder
			for i := 0; i < 14; i++ {
				a := 2 * math.Pi * (float64(i) / 14)
				px, py, _ := tresdProyectar(in, m, [3]float64{x + math.Cos(a)*r, altura + 0.004, z + math.Sin(a)*r*1.15})
				if i > 0 {
					sb.WriteByte(';')
				}
				sb.WriteString(tresdNumero(px))
				sb.WriteByte(',')
				sb.WriteString(tresdNumero(py))
			}
			if _, err := io.WriteString(in.out, "@DIBUJO|P|"+sb.String()+"|"+fmt.Sprintf("#000000%02x", alfa)+"\n"); err != nil {
				return nil, err
			}
			return nil, nil
		}},
		{"personaje", "character", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("personaje/character", args, 5, 7, p); err != nil {
				return nil, err
			}
			x, err := needNum("personaje", args[0], p)
			if err != nil {
				return nil, err
			}
			y, err := needNum("personaje", args[1], p)
			if err != nil {
				return nil, err
			}
			z, err := needNum("personaje", args[2], p)
			if err != nil {
				return nil, err
			}
			s, err := needNum("personaje: la escala", args[3], p)
			if err != nil {
				return nil, err
			}
			if s <= 0 || s > 10 {
				return nil, errAt(p, "personaje: la escala va de 0 a 10", "character: scale goes from 0 to 10")
			}
			color, err := lienzoColor("personaje/character", args[4], p)
			if err != nil {
				return nil, err
			}
			paso := 0.0
			if len(args) > 5 {
				v, err := needNum("personaje: el paso", args[5], p)
				if err != nil {
					return nil, err
				}
				paso = v
			}
			piel := "#d9a06b"
			if len(args) > 6 {
				c, err := lienzoColor("personaje/character", args[6], p)
				if err != nil {
					return nil, err
				}
				piel = c
			}
			return numResult(float64(tresdPersonaje(in, x, y, z, s, color, paso, piel))), nil
		}},
		{"monstruo", "monster", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("monstruo/monster", args, 5, 7, p); err != nil {
				return nil, err
			}
			x, err := needNum("monstruo", args[0], p)
			if err != nil {
				return nil, err
			}
			y, err := needNum("monstruo", args[1], p)
			if err != nil {
				return nil, err
			}
			z, err := needNum("monstruo", args[2], p)
			if err != nil {
				return nil, err
			}
			s, err := needNum("monstruo: la escala", args[3], p)
			if err != nil {
				return nil, err
			}
			if s <= 0 || s > 10 {
				return nil, errAt(p, "monstruo: la escala va de 0 a 10", "monster: scale goes from 0 to 10")
			}
			color, err := lienzoColor("monstruo/monster", args[4], p)
			if err != nil {
				return nil, err
			}
			paso := 0.0
			if len(args) > 5 {
				v, err := needNum("monstruo: el paso", args[5], p)
				if err != nil {
					return nil, err
				}
				paso = v
			}
			boca := 0.0
			if len(args) > 6 {
				v, err := needNum("monstruo: la boca", args[6], p)
				if err != nil {
					return nil, err
				}
				if v < 0 || v > 1 {
					return nil, errAt(p, "monstruo: la boca va de 0 a 1", "monster: mouth goes from 0 to 1")
				}
				boca = v
			}
			return numResult(float64(tresdMonstruo(in, x, y, z, s, color, paso, boca))), nil
		}},
	}

	ns := &moduleNS{es: "tresd", en: "threed", members: map[string]any{}}
	for _, f := range funcs {
		for _, k := range []string{f.es, f.en} {
			if _, ok := ns.members[k]; !ok {
				ns.order = append(ns.order, k)
			}
			ns.members[k] = f.fn
		}
	}
	return ns
}
