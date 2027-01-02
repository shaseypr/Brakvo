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

type tresdRayones struct {
	fuerza float64
	escala float64
}

// tresdPliegue: arruga local alrededor de un punto, solo color.
type tresdPliegue struct {
	c        [3]float64
	radio    float64
	veces    float64
	amplitud float64
}

// tresdPerfil: luz de contra que recorta la silueta, solo color.
type tresdPerfil struct {
	fuerza float64
	color  string
}

// tresdRebote: luz que vuelve del piso, solo color.
type tresdRebote struct {
	fuerza float64
	tono   float64
}

// tresdCuero: celda, grieta y poro del cuero, solo color.
type tresdCuero struct {
	fuerza float64
	escala float64
}

// tresdTejido: trama y urdimbre de la tela, solo color.
type tresdTejido struct {
	fuerza float64
	escala float64
}

type tresdArruga struct {
	veces    float64
	amplitud float64
}

type tresdGaste struct {
	c      [3]float64
	radio  float64
	fuerza float64
}

type tresdRaya struct {
	a, b   [3]float64
	ancho  float64
	fuerza float64
}

type tresdOclusor struct {
	x, y, z, r, fuerza float64
}

type tresdTela struct {
	pliegues int
	amplitud float64
	anillos  int
	caida    float64
}

type tresdEstado struct {
	focal       float64
	cz          float64
	inclinar    float64
	orbitar     float64
	tela        *tresdTela
	contornoF   float64
	contornoC   *[3]float64
	aristas     int // 1 sí, -1 no, 0 auto
	luz         [3]float64
	luz2        *tresdLuz2
	mejorado    bool
	ambiente    float64
	brillo      float64
	dureza      float64
	niebla      float64
	nieblaR     float64
	nieblaG     float64
	nieblaB     float64
	textura     float64
	tono        float64
	detalle     float64
	metal       float64
	rayas       []tresdRaya
	gastes      []tresdGaste
	arrugas     *tresdArruga
	grano       float64
	granoEscala float64
	tejido      *tresdTejido
	cuero       *tresdCuero
	rebote      *tresdRebote
	perfil      *tresdPerfil
	pliegues    []tresdPliegue
	rayones     *tresdRayones
	oclusores   []tresdOclusor
	calidad     int
	ancho       int
	alto        int
	mira        *[3]float64
	alcance     float64
	grabando    string
	modelos     map[string][]caraTresd
	ordenar     bool
	pendientes  []caraPintada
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
			focal: 420, cz: 6.5, aristas: 0,
			luz:      [3]float64{-0.4, -0.68, 0.66},
			mejorado: true, ambiente: 0.34, brillo: 0.5, dureza: 24, contornoF: 0.16,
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
	if m.mira != nil {
		x -= m.mira[0]
		y -= m.mira[1]
		z -= m.mira[2]
	}
	if m.orbitar != 0 {
		co, so := math.Cos(m.orbitar*tresdRad), math.Sin(m.orbitar*tresdRad)
		x, z = x*co-z*so, x*so+z*co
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
	nx, ny, nz := n[0], n[1], n[2]
	if m.inclinar != 0 {
		c0, s0 := math.Cos(m.inclinar*tresdRad), math.Sin(m.inclinar*tresdRad)
		ny, nz = ny*c0-nz*s0, ny*s0+nz*c0
	}
	if m.orbitar != 0 {
		co, so := math.Cos(m.orbitar*tresdRad), math.Sin(m.orbitar*tresdRad)
		nx, nz = nx*co-nz*so, nx*so+nz*co
	}
	return [3]float64{nx, ny, nz}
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
	if len(m.rayas) > 0 {
		oscuro := 0.0
		for _, ry := range m.rayas {
			ax, ay, az := ry.b[0]-ry.a[0], ry.b[1]-ry.a[1], ry.b[2]-ry.a[2]
			largo2 := ax*ax + ay*ay + az*az
			if largo2 == 0 {
				largo2 = 1
			}
			t := ((centro[0]-ry.a[0])*ax + (centro[1]-ry.a[1])*ay + (centro[2]-ry.a[2])*az) / largo2
			t = math.Max(0, math.Min(1, t))
			px, py, pz := ry.a[0]+ax*t, ry.a[1]+ay*t, ry.a[2]+az*t
			dx, dy, dz := centro[0]-px, centro[1]-py, centro[2]-pz
			d := math.Sqrt(dx*dx + dy*dy + dz*dz)
			if d < ry.ancho {
				k := 1 - d/ry.ancho
				oscuro += ry.fuerza * k * k
			}
		}
		if oscuro > 0 {
			k := math.Max(0.4, 1-math.Min(0.75, oscuro))
			r, g, b = r*k, g*k, b*k
		}
	}
	if len(m.gastes) > 0 {
		gast := 0.0
		for _, gs := range m.gastes {
			dx, dy, dz := centro[0]-gs.c[0], centro[1]-gs.c[1], centro[2]-gs.c[2]
			d := math.Sqrt(dx*dx + dy*dy + dz*dz)
			if d < gs.radio {
				k := 1 - d/gs.radio
				gast += gs.fuerza * k * k
			}
		}
		if gast > 0 {
			k := math.Min(0.8, gast) * 0.6
			gris := (r + g + b) / 3
			sucio := 0.30 * (tresdRuido(centro[0]*9.3+5, centro[1]*9.3, centro[2]*9.3) - 0.5)
			r = r + (gris*0.95+0.22+sucio-r)*k
			g = g + (gris*0.93+0.21+sucio-g)*k
			b = b + (gris*0.90+0.19+sucio-b)*k
		}
	}
	if m.grano > 0 {
		es := m.granoEscala
		g1 := tresdRuido(centro[0]*es, centro[1]*es, centro[2]*es) - 0.5
		g2 := tresdRuido(centro[0]*es*0.55+7, centro[1]*es*2.1, centro[2]*es*0.55) - 0.5
		kg := 1 + (g1*0.7+g2*0.3)*m.grano*1.1
		r, g, b = r*kg, g*kg, b*kg
	}
	if m.tejido != nil && m.tejido.fuerza > 0 {
		tj := m.tejido
		desfase := tresdRuido(centro[0]*2.2, 0.5, centro[2]*2.2) * 0.7
		urdimbre := math.Sin((centro[0]+centro[2]*0.45)*tj.escala + desfase)
		trama := math.Sin(centro[1]*tj.escala*0.88 + 1.7 - desfase*0.6)
		cruce := urdimbre * trama
		k := 1 + (cruce*0.55+(urdimbre+trama)*0.16)*tj.fuerza
		r, g, b = r*k, g*k, b*k
	}
	if m.cuero != nil && m.cuero.fuerza > 0 {
		cu := m.cuero
		es := cu.escala
		celda := tresdRuido(centro[0]*es, centro[1]*es, centro[2]*es)
		borde := math.Abs(celda - 0.5)
		grieta := math.Max(0, 1-borde*3.2)
		poro := tresdRuido(centro[0]*es*3.4+5, centro[1]*es*3.4, centro[2]*es*3.4) - 0.5
		kc := 1 + (poro*0.34-grieta*0.62)*cu.fuerza
		r, g, b = r*kc, g*kc, b*kc
	}
	if m.rebote != nil && m.rebote.fuerza > 0 {
		rb := m.rebote
		abajo := math.Max(0, -n[1])
		k := rb.fuerza * (0.20 + 0.80*abajo)
		r += k * (0.10 + 0.26*rb.tono)
		g += k * (0.12 + 0.16*rb.tono)
		b += k * (0.17 + 0.02*rb.tono)
	}
	if m.perfil != nil && m.perfil.fuerza > 0 {
		pf := m.perfil
		fres := math.Pow(1-math.Max(0, n[0]*v[0]+n[1]*v[1]+n[2]*v[2]), 2.2)
		k := fres * pf.fuerza
		pc := tresdHexRgb(pf.color)
		r += k * pc[0] / 255 * 0.85
		g += k * pc[1] / 255 * 0.85
		b += k * pc[2] / 255 * 0.85
	}
	if m.arrugas != nil && m.arrugas.amplitud > 0 {
		fase := tresdRuido(centro[0]*3.1, 0.5, centro[2]*3.1) * 2.2
		onda := math.Sin(centro[1]*m.arrugas.veces*6.283 + fase)
		k := 1 - m.arrugas.amplitud*0.30*(0.5+0.5*onda)
		r, g, b = r*k, g*k, b*k
	}
	if len(m.pliegues) > 0 {
		pl := 0.0
		for _, pz := range m.pliegues {
			dx, dy, dz := centro[0]-pz.c[0], centro[1]-pz.c[1], centro[2]-pz.c[2]
			d := math.Sqrt(dx*dx + dy*dy + dz*dz)
			if d < pz.radio {
				k := 1 - d/pz.radio
				fase := tresdRuido(centro[0]*4.1, centro[1]*4.1, centro[2]*4.1) * 2.0
				onda := math.Sin((centro[1]+centro[0]*0.4)*pz.veces*6.283 + fase)
				pl += pz.amplitud * k * k * (0.5 + 0.5*onda)
			}
		}
		if pl > 0 {
			k := 1 - math.Min(0.5, pl)*0.42
			r, g, b = r*k, g*k, b*k
		}
	}
	if m.metal > 0 {
		fresM := math.Pow(1-math.Max(0, n[0]*v[0]+n[1]*v[1]+n[2]*v[2]), 2)
		cieloM := 0.55 + 0.45*math.Max(0, n[1])
		env := m.metal * (0.30 + 0.55*fresM) * (0.45 + 0.55*cieloM)
		k := 1 - 0.55*m.metal
		r = r*k + (base[0]*0.55+0.18)*env
		g = g*k + (base[1]*0.55+0.20)*env
		b = b*k + (base[2]*0.55+0.26)*env
	}
	if m.rayones != nil && m.rayones.fuerza > 0 {
		ry := m.rayones
		rn := tresdRuido(centro[0]*ry.escala*2.6, centro[1]*ry.escala*0.35, centro[2]*ry.escala*2.6) - 0.5
		kr := 1 + rn*ry.fuerza*1.5
		r, g, b = r*kr, g*kr, b*kr
	}
	if m.tono > 0 {
		t := 0.5 + 0.5*math.Max(0, luz)
		calido := m.tono * 0.13 * t
		frio := m.tono * 0.10 * (1 - t)
		r *= 1 + calido - frio*0.4
		g *= 1 + calido*0.55 - frio*0.1
		b *= 1 - calido*0.5 + frio*0.7
		grano := (tresdRuido(centro[0]*11.3+3, centro[1]*11.3, centro[2]*11.3) - 0.5) * 0.16 * m.tono
		r *= 1 + grano
		g *= 1 + grano
		b *= 1 + grano
	}
	if len(m.oclusores) > 0 {
		sombra := 0.0
		for _, o := range m.oclusores {
			dx, dy, dz := centro[0]-o.x, centro[1]-o.y, centro[2]-o.z
			d := math.Sqrt(dx*dx + dy*dy + dz*dz)
			alcance := o.r * 2.2
			if d < alcance {
				k := 1 - d/alcance
				sombra += o.fuerza * k * k
			}
		}
		if sombra > 0 {
			k := math.Max(0.35, 1-math.Min(0.9, sombra))
			r, g, b = r*k, g*k, b*k
		}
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
	fres := math.Pow(1-math.Max(0, n[0]*v[0]+n[1]*v[1]+n[2]*v[2]), 3) * m.contornoF
	cc := base
	if m.contornoC != nil {
		cc = *m.contornoC
	}
	r += cc[0] * fres
	g += cc[1] * fres
	b += cc[2] * fres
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
// tresdOscurecer: el mismo color, mas apagado. Para la tapeta del bolsillo.
func tresdOscurecer(color string, k float64) string {
	if len(color) != 7 || color[0] != '#' {
		return color
	}
	canal := func(i int) int {
		v, err := strconv.ParseInt(color[i:i+2], 16, 32)
		if err != nil {
			return 0
		}
		n := int(math.Round(float64(v) * k))
		if n < 0 {
			n = 0
		}
		if n > 255 {
			n = 255
		}
		return n
	}
	return fmt.Sprintf("#%02x%02x%02x", canal(1), canal(3), canal(5))
}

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
		if m.grabando != "" {
			// grabando un modelo: se guardan las caras ya colocadas, para
			// repetirlas después donde haga falta con pintar_modelo
			m.modelos[m.grabando] = append(m.modelos[m.grabando], caraTresd{p: pts, n: nrm, c: colorCara})
			continue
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
		// alcance: lo más lejano que eso no se pinta (escenas densas)
		if m.alcance > 0 {
			dx, dy, dzc := centroCara[0], centroCara[1], centroCara[2]
			if m.mira != nil {
				dx -= m.mira[0]
				dy -= m.mira[1]
				dzc -= m.mira[2]
			}
			if dx*dx+dy*dy+dzc*dzc > m.alcance*m.alcance {
				continue
			}
		}
		// fuera de pantalla: si la cara entera queda fuera del lienzo, no se pinta
		xmin, xmax := math.Inf(1), math.Inf(-1)
		ymin, ymax := math.Inf(1), math.Inf(-1)
		for i := 0; i < len(plano); i += 2 {
			if plano[i] < xmin {
				xmin = plano[i]
			}
			if plano[i] > xmax {
				xmax = plano[i]
			}
			if plano[i+1] < ymin {
				ymin = plano[i+1]
			}
			if plano[i+1] > ymax {
				ymax = plano[i+1]
			}
		}
		if xmax < -8 || xmin > float64(m.ancho)+8 || ymax < -8 || ymin > float64(m.alto)+8 {
			continue
		}
		salida = append(salida, caraPintada{plano: plano, prof: media,
			color: tresdColorCara(m, colorCara, nc, centroCara, media), suave: suave})
	}
	// de atrás hacia adelante: así lo de adelante tapa lo de atrás
	for i := 1; i < len(salida); i++ {
		for j := i; j > 0 && salida[j].prof > salida[j-1].prof; j-- {
			salida[j], salida[j-1] = salida[j-1], salida[j]
		}
	}
	if m.ordenar {
		// orden global: se guardan las caras y se pintan todas juntas al final
		m.pendientes = append(m.pendientes, salida...)
		return len(salida)
	}
	for _, cara := range salida {
		if !tresdEmitirCara(in, m, cara) {
			return 0
		}
	}
	return len(salida)
}

// tresdEmitirCara pinta una cara ya proyectada: el polígono relleno y, si
// toca, sus aristas. Devuelve false si la salida falló.
func tresdEmitirCara(in *interp, m *tresdEstado, cara caraPintada) bool {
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
		return false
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
	return true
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
	// anillos parejos: al apretarlos cerca del ecuador las caras quedaban mas
	// altas que anchas y los ojos se estiraban en barra vertical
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

func tresdCarasElipsoide(rx, ry, rz float64, segmentos int) []caraTresd {
	anillos := int(math.Max(3, math.Round(float64(segmentos)/2)))
	caras := make([]caraTresd, 0, anillos*segmentos)
	punto := func(t, p float64) [3]float64 {
		return [3]float64{rx * math.Sin(t) * math.Cos(p), ry * math.Cos(t), rz * math.Sin(t) * math.Sin(p)}
	}
	normal := func(t, p float64) [3]float64 {
		nx := math.Sin(t) * math.Cos(p) / rx
		ny := math.Cos(t) / ry
		nz := math.Sin(t) * math.Sin(p) / rz
		largo := math.Sqrt(nx*nx + ny*ny + nz*nz)
		if largo == 0 {
			largo = 1
		}
		return [3]float64{nx / largo, ny / largo, nz / largo}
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

// tresdCarasTubo: tubo de malla entre dos puntos, con radio que va de r0 a r1.
// Los anillos comparten vertices, asi que el tramo sale continuo.
func tresdCarasTubo(a, b [3]float64, r0, r1 float64, lados int, tela *tresdTela) []caraTresd {
	dx, dy, dz := b[0]-a[0], b[1]-a[1], b[2]-a[2]
	largo := math.Sqrt(dx*dx + dy*dy + dz*dz)
	if largo == 0 {
		largo = 1
	}
	u := [3]float64{dx / largo, dy / largo, dz / largo}
	aux := [3]float64{0, 1, 0}
	if math.Abs(u[1]) > 0.9 {
		aux = [3]float64{1, 0, 0}
	}
	v := [3]float64{u[1]*aux[2] - u[2]*aux[1], u[2]*aux[0] - u[0]*aux[2], u[0]*aux[1] - u[1]*aux[0]}
	lv := math.Sqrt(v[0]*v[0] + v[1]*v[1] + v[2]*v[2])
	if lv == 0 {
		lv = 1
	}
	v = [3]float64{v[0] / lv, v[1] / lv, v[2] / lv}
	w := [3]float64{u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]}
	pendiente := (r1 - r0) / largo
	punto := func(t, ang, radioFijo float64) [3]float64 {
		r := radioFijo
		if r < 0 {
			r = r0 + (r1-r0)*t
		}
		c, s := math.Cos(ang), math.Sin(ang)
		return [3]float64{
			a[0] + u[0]*largo*t + (v[0]*c+w[0]*s)*r,
			a[1] + u[1]*largo*t + (v[1]*c+w[1]*s)*r,
			a[2] + u[2]*largo*t + (v[2]*c+w[2]*s)*r,
		}
	}
	normal := func(ang float64) [3]float64 {
		c, s := math.Cos(ang), math.Sin(ang)
		nx := (v[0]*c + w[0]*s) - u[0]*pendiente
		ny := (v[1]*c + w[1]*s) - u[1]*pendiente
		nz := (v[2]*c + w[2]*s) - u[2]*pendiente
		l := math.Sqrt(nx*nx + ny*ny + nz*nz)
		if l == 0 {
			l = 1
		}
		return [3]float64{nx / l, ny / l, nz / l}
	}
	caras := make([]caraTresd, 0, lados*3)
	if tela != nil {
		/* tela: anillos a lo largo del tubo con olas de radio, pliegues de
		   verdad en vez de bandas planas; normales planas por cuadro */
		anillos := tela.anillos
		if anillos < 2 {
			anillos = 5
		}
		malla := make([][][3]float64, anillos+1)
		for i := 0; i <= anillos; i++ {
			t := float64(i) / float64(anillos)
			base := r0 + (r1-r0)*t
			caida := 1 + tela.caida*math.Sin(t*math.Pi)
			fila := make([][3]float64, lados)
			for j := 0; j < lados; j++ {
				ang := 2 * math.Pi * (float64(j) / float64(lados))
				remate := math.Min(1, math.Min(5*t, 5*(1-t)))
				ola := 1 + tela.amplitud*remate*math.Sin(float64(tela.pliegues)*ang+1.9*t)
				fila[j] = punto(t, ang, base*caida*ola)
			}
			malla[i] = fila
		}
		for i := 0; i < anillos; i++ {
			for j := 0; j < lados; j++ {
				j2 := (j + 1) % lados
				q := [][3]float64{malla[i][j], malla[i][j2], malla[i+1][j2], malla[i+1][j]}
				nf := tresdNormal(q)
				caras = append(caras, caraTresd{p: q, n: [][3]float64{nf, nf, nf, nf}})
			}
		}
	} else {
		for j := 0; j < lados; j++ {
			a0 := 2 * math.Pi * (float64(j) / float64(lados))
			a1 := 2 * math.Pi * (float64(j+1) / float64(lados))
			caras = append(caras, caraTresd{
				p: [][3]float64{punto(0, a0, -1), punto(0, a1, -1), punto(1, a1, -1), punto(1, a0, -1)},
				n: [][3]float64{normal(a0), normal(a1), normal(a1), normal(a0)},
			})
		}
	}
	for j := 0; j < lados; j++ {
		a0 := 2 * math.Pi * (float64(j) / float64(lados))
		a1 := 2 * math.Pi * (float64(j+1) / float64(lados))
		menos := [3]float64{-u[0], -u[1], -u[2]}
		caras = append(caras, caraTresd{p: [][3]float64{a, punto(0, a1, -1), punto(0, a0, -1)}, n: [][3]float64{menos, menos, menos}})
		caras = append(caras, caraTresd{p: [][3]float64{b, punto(1, a0, -1), punto(1, a1, -1)}, n: [][3]float64{u, u, u}})
	}
	return caras
}

// tresdCarasCaraPintada: esfera con la cara pintada por codigo (pelo, cejas,
// ojos con iris y brillo, parpado, nariz con aletas, boca en arco) y forma de
// craneo: achatada de frente y afinada en la mandibula.
// perfilCraneo: el ancho del craneo se angosta hacia el menton y hacia la
// coronilla con dos curvas suaves. Sin ramas, para que el binario y el motor
// web calculen exactamente el mismo numero.
func perfilCraneo(abajo, arriba float64) float64 {
	quijada := math.Max(0, abajo-0.52)
	ancho := (1 - 0.66*math.Pow(quijada, 1.55)) * (1 - 0.05*arriba*arriba)
	// el menton no se cierra en punta: piso de ancho para que quede cuadrado
	if ancho < 0.58 {
		return 0.58
	}
	return ancho
}

func tresdCarasCaraPintada(radio float64, segmentos int, piel, pelo, bocaColor string, alto float64) []caraTresd {
	// alto: estira el craneo en vertical sin tocar los rasgos (1 = redonda).
	al := alto
	if al <= 0 {
		al = 1
	}
	caras := tresdCarasEsfera(radio, segmentos)
	anillos := int(math.Max(3, math.Round(float64(segmentos)/2)))
	boca := bocaColor
	if boca == "" {
		boca = "#7a3a34"
	}
	cuenca := tresdSombrear(piel, 0.72)
	iris := "#4a331f"
	pupila := "#120c08"
	blanco := "#f4efe6"
	ceja := tresdSombrear(pelo, 0.75)
	labioSup := "#8f4239"
	labioInf := "#b96e60"
	lineaBoca := "#2a1210"
	sombraLabio := tresdSombrear(piel, 0.86)
	aleta := tresdSombrear(piel, 0.52)
	fosa := "#5c3a26"
	mejilla := tresdSombrear(piel, 0.95)
	brilloNariz := tresdSombrear(piel, 1.12)
	dentro := func(x, y, cx, cy, rx, ry float64) bool {
		dx := (x - cx) / rx
		dy := (y - cy) / ry
		return dx*dx+dy*dy <= 1
	}
	// ojo almendrado: los extremos se afilan como en la cara de VIGILIA
	enOjo := func(x, y, cx, cy, rx, ry float64) bool {
		dx := (x - cx) / rx
		dy := (y - cy) / ry
		return dx*dx+math.Abs(dy) <= 1
	}
	for i := range caras {
		pts := caras[i].p
		nrm := caras[i].n
		for k := range pts {
			x, y, z := pts[k][0], pts[k][1], pts[k][2]
			abajo := math.Max(0, -y/radio)
			arriba := math.Max(0, y/radio)
			anchoCraneo := perfilCraneo(abajo, arriba) * (1 - 0.03*(al-1))
			frente := 1.0
			if z > 0 {
				frente = 1 - 0.10*arriba - 0.10*math.Max(0, arriba-0.35)
			}
			menton := 1 + 0.12*math.Max(0, abajo-0.60)
			plano := 1.0
			if abajo > 0.84 {
				plano = 1 - 0.45*((abajo-0.84)/0.16)
			}
			pts[k] = [3]float64{x * anchoCraneo, y * 1.04 * al * plano, z * (1 - 0.10*arriba) * (1 + 0.06*abajo) * (1 - 0.03*(al-1)) * frente * menton}
			// la normal se estira al reves que la forma: alargar el craneo en y
			// tiene que acortar la normal en y, si no la luz parchea la cara
			nx, ny, nz := pts[k][0], (pts[k][1]/(1.04*al))*0.94, pts[k][2]*1.12
			largo := math.Sqrt(nx*nx + ny*ny + nz*nz)
			if largo == 0 {
				largo = 1
			}
			nrm[k] = [3]float64{nx / largo, ny / largo, nz / largo}
		}
	}
	k := 0
	for i := 0; i < anillos; i++ {
		t0 := math.Pi * (float64(i) / float64(anillos))
		t1 := math.Pi * (float64(i+1) / float64(anillos))
		for j := 0; j < segmentos; j++ {
			p0 := 2 * math.Pi * (float64(j) / float64(segmentos))
			p1 := 2 * math.Pi * (float64(j+1) / float64(segmentos))
			t := (t0 + t1) / 2
			pp := (p0 + p1) / 2
			fx := math.Sin(t) * math.Cos(pp)
			fy := math.Cos(t)
			adelante := math.Sin(t) * math.Sin(pp)
			color := piel
			nacimiento := 0.585 - 0.17*fx*fx
			if math.Abs(fx) < 0.09 {
				nacimiento += 0.035
			}
			arco := 0.262 + 0.02*math.Min(0.55, math.Abs(fx))
			switch {
			case adelante <= 0:
				color = piel
			case fy > nacimiento:
				color = pelo
			case math.Abs(fx) > 0.085 && math.Abs(fx) < 0.54 && fy > arco-0.015 && fy < arco+0.015:
				color = ceja
			case enOjo(fx, fy, 0.305, 0.170, 0.215, 0.098) || enOjo(fx, fy, -0.305, 0.170, 0.215, 0.098):
				color = blanco
				if dentro(fx, fy, 0.305, 0.166, 0.125, 0.100) || dentro(fx, fy, -0.305, 0.166, 0.125, 0.100) {
					color = iris
				}
				if dentro(fx, fy, 0.305, 0.164, 0.058, 0.054) || dentro(fx, fy, -0.305, 0.164, 0.058, 0.054) {
					color = pupila
				}
				if dentro(fx, fy, 0.275, 0.212, 0.026, 0.022) || dentro(fx, fy, -0.335, 0.212, 0.026, 0.022) {
					color = "#ffffff"
				}
			case math.Abs(math.Abs(fx)-0.305) < 0.16 && fy > 0.226 && fy < 0.246:
				color = cuenca
			case fy < 0.16 && fy > -0.27 && math.Abs(fx) < 0.030+0.30*math.Max(0, 0.02-fy):
				// nariz humana: caballete fino, punta redonda, alas y fosas
				anchoNariz := 0.030 + 0.30*math.Max(0, 0.02-fy)
				switch {
				case dentro(fx, fy, 0.056, -0.192, 0.032, 0.028) || dentro(fx, fy, -0.056, -0.192, 0.032, 0.028):
					color = aleta
				case dentro(fx, fy, 0.030, -0.212, 0.015, 0.010) || dentro(fx, fy, -0.030, -0.212, 0.015, 0.010):
					color = fosa
				case dentro(fx, fy, 0, -0.176, 0.060, 0.048):
					color = brilloNariz
				case math.Abs(fx) < anchoNariz*0.30:
					color = brilloNariz
				default:
					color = tresdSombrear(piel, 0.88)
				}
				if fy < -0.226 && fy > -0.264 && math.Abs(fx) < 0.050 {
					color = tresdSombrear(piel, 0.82)
				}
			case math.Abs(fx) < 0.190 && fy < -0.25 && fy > -0.50:
				// boca humana: arriba corto y oscuro, linea en medio, abajo ancho y claro
				ancho := 1 - (fx/0.190)*(fx/0.190)
				curva := -0.348 - 0.045*fx*fx
				switch {
				case fy <= curva && fy >= curva-0.058 && math.Abs(fx) < 0.190*math.Sqrt(1-(1-ancho)*0.35):
					color = labioInf
				case fy > curva && fy <= curva+0.026 && math.Abs(fx) < 0.172:
					color = lineaBoca
				case fy > curva+0.026 && fy < curva+0.058 && math.Abs(fx) < 0.150*math.Sqrt(1-(1-ancho)*0.55):
					color = labioSup
				case fy < curva-0.058 && fy > curva-0.086 && math.Abs(fx) < 0.150:
					color = sombraLabio
				}
			case fy < -0.30 && math.Abs(fx) > 0.245:
				color = mejilla
			case fy < -0.48 && fy > -0.92 && math.Abs(fx) > 0.50+0.30*(fy+0.48):
				// mandibula: la sombra del hueso, que le da quijada a la cara
				color = tresdSombrear(piel, 0.93)
			case fy < -0.80:
				// el menton va con la misma piel: sombrearlo entero se leia como barba
				color = tresdSombrear(piel, 0.90)
			}
			// suciedad: dos manchas de barro en la cara, solo sobre piel
			if color == piel && (dentro(fx, fy, 0.37, -0.10, 0.11, 0.14) || dentro(fx, fy, -0.13, 0.31, 0.075, 0.05)) {
				color = tresdSombrear(piel, 0.94)
			}
			caras[k].c = color
			k++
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
		{"raya", "crease", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("raya/crease", args, 7, 8, p); err != nil {
				return nil, err
			}
			n := make([]float64, 7)
			for k := 0; k < 7; k++ {
				v, err := needNum("raya", args[k], p)
				if err != nil {
					return nil, err
				}
				n[k] = v
			}
			fuerza := 0.6
			if len(args) > 7 {
				v, err := needNum("raya: la fuerza", args[7], p)
				if err != nil {
					return nil, err
				}
				fuerza = v
			}
			if n[6] <= 0 || n[6] > 5 {
				return nil, errAt(p, "raya: el ancho va de 0 a 5", "crease: width goes from 0 to 5")
			}
			if fuerza < 0 || fuerza > 1 {
				return nil, errAt(p, "raya: la fuerza va de 0 a 1", "crease: strength goes from 0 to 1")
			}
			m := tresdDeCtx(in)
			m.rayas = append(m.rayas, tresdRaya{a: [3]float64{n[0], n[1], n[2]}, b: [3]float64{n[3], n[4], n[5]}, ancho: n[6], fuerza: fuerza})
			if len(m.rayas) > 40 {
				m.rayas = m.rayas[1:]
			}
			return numResult(float64(len(m.rayas))), nil
		}},
		{"gaste", "wear", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("gaste/wear", args, 5, 5, p); err != nil {
				return nil, err
			}
			n := make([]float64, 5)
			for k := 0; k < 5; k++ {
				v, err := needNum("gaste", args[k], p)
				if err != nil {
					return nil, err
				}
				n[k] = v
			}
			if n[3] <= 0 || n[3] > 20 {
				return nil, errAt(p, "gaste: el radio va de 0 a 20", "wear: radius goes from 0 to 20")
			}
			if n[4] < 0 || n[4] > 1 {
				return nil, errAt(p, "gaste: la fuerza va de 0 a 1", "wear: strength goes from 0 to 1")
			}
			m := tresdDeCtx(in)
			m.gastes = append(m.gastes, tresdGaste{c: [3]float64{n[0], n[1], n[2]}, radio: n[3], fuerza: n[4]})
			if len(m.gastes) > 24 {
				m.gastes = m.gastes[1:]
			}
			return numResult(float64(len(m.gastes))), nil
		}},
		{"arruga", "wrinkle", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("arruga/wrinkle", args, 2, 2, p); err != nil {
				return nil, err
			}
			n := make([]float64, 2)
			for k := 0; k < 2; k++ {
				v, err := needNum("arruga", args[k], p)
				if err != nil {
					return nil, err
				}
				n[k] = v
			}
			if n[0] < 1 || n[0] > 24 {
				return nil, errAt(p, "arruga: las veces van de 1 a 24", "wrinkle: count goes from 1 to 24")
			}
			if n[1] < 0 || n[1] > 1 {
				return nil, errAt(p, "arruga: la amplitud va de 0 a 1", "wrinkle: amount goes from 0 to 1")
			}
			m := tresdDeCtx(in)
			m.arrugas = &tresdArruga{veces: n[0], amplitud: n[1]}
			return numResult(n[1]), nil
		}},
		{"grano", "grain", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("grano/grain", args, 2, 2, p); err != nil {
				return nil, err
			}
			n := make([]float64, 2)
			for k := 0; k < 2; k++ {
				v, err := needNum("grano", args[k], p)
				if err != nil {
					return nil, err
				}
				n[k] = v
			}
			if n[0] < 0 || n[0] > 1 {
				return nil, errAt(p, "grano: la fuerza va de 0 a 1", "grain: strength goes from 0 to 1")
			}
			if n[1] < 1 || n[1] > 60 {
				return nil, errAt(p, "grano: la escala va de 1 a 60", "grain: scale goes from 1 to 60")
			}
			m := tresdDeCtx(in)
			m.grano = n[0]
			m.granoEscala = n[1]
			return numResult(n[0]), nil
		}},
		{"tejido", "weave", func(in *interp, args []any, p pos) (any, error) {
			// tejido(fuerza, escala): trama y urdimbre de la tela.
			if err := needArgs("tejido/weave", args, 2, 2, p); err != nil {
				return nil, err
			}
			n := make([]float64, 2)
			for k := 0; k < 2; k++ {
				v, err := needNum("tejido", args[k], p)
				if err != nil {
					return nil, err
				}
				n[k] = v
			}
			if n[0] < 0 || n[0] > 1 {
				return nil, errAt(p, "tejido: la fuerza va de 0 a 1", "weave: strength goes from 0 to 1")
			}
			if n[1] < 2 || n[1] > 200 {
				return nil, errAt(p, "tejido: la escala va de 2 a 200", "weave: scale goes from 2 to 200")
			}
			m := tresdDeCtx(in)
			m.tejido = &tresdTejido{fuerza: n[0], escala: n[1]}
			return numResult(n[0]), nil
		}},
		{"cuero", "leather", func(in *interp, args []any, p pos) (any, error) {
			// cuero(fuerza, escala): celda, grieta y poro del cuero.
			if err := needArgs("cuero/leather", args, 2, 2, p); err != nil {
				return nil, err
			}
			n := make([]float64, 2)
			for k := 0; k < 2; k++ {
				v, err := needNum("cuero", args[k], p)
				if err != nil {
					return nil, err
				}
				n[k] = v
			}
			if n[0] < 0 || n[0] > 1 {
				return nil, errAt(p, "cuero: la fuerza va de 0 a 1", "leather: strength goes from 0 to 1")
			}
			if n[1] < 2 || n[1] > 120 {
				return nil, errAt(p, "cuero: la escala va de 2 a 120", "leather: scale goes from 2 to 120")
			}
			m := tresdDeCtx(in)
			m.cuero = &tresdCuero{fuerza: n[0], escala: n[1]}
			return numResult(n[0]), nil
		}},
		{"rebote", "bounce", func(in *interp, args []any, p pos) (any, error) {
			// rebote(fuerza, tono): la luz que vuelve del piso.
			if err := needArgs("rebote/bounce", args, 2, 2, p); err != nil {
				return nil, err
			}
			n := make([]float64, 2)
			for k := 0; k < 2; k++ {
				v, err := needNum("rebote", args[k], p)
				if err != nil {
					return nil, err
				}
				n[k] = v
			}
			if n[0] < 0 || n[0] > 1 {
				return nil, errAt(p, "rebote: la fuerza va de 0 a 1", "bounce: strength goes from 0 to 1")
			}
			if n[1] < 0 || n[1] > 1 {
				return nil, errAt(p, "rebote: el tono va de 0 a 1", "bounce: tone goes from 0 to 1")
			}
			m := tresdDeCtx(in)
			m.rebote = &tresdRebote{fuerza: n[0], tono: n[1]}
			return numResult(n[0]), nil
		}},
		{"perfil", "rim", func(in *interp, args []any, p pos) (any, error) {
			// perfil(fuerza, color): luz de contra que recorta la silueta.
			if err := needArgs("perfil/rim", args, 1, 2, p); err != nil {
				return nil, err
			}
			fuerza, err := needNum("perfil: la fuerza", args[0], p)
			if err != nil {
				return nil, err
			}
			if fuerza < 0 || fuerza > 1 {
				return nil, errAt(p, "perfil: la fuerza va de 0 a 1", "rim: strength goes from 0 to 1")
			}
			color := "#9dc4ff"
			if len(args) > 1 {
				c, err := lienzoColor("perfil/rim", args[1], p)
				if err != nil {
					return nil, err
				}
				color = c
			}
			m := tresdDeCtx(in)
			m.perfil = &tresdPerfil{fuerza: fuerza, color: color}
			return numResult(fuerza), nil
		}},
		{"cremallera", "zipper", func(in *interp, args []any, p pos) (any, error) {
			// cremallera(x1,y1,z1, x2,y2,z2, dientes, ancho, color)
			if err := needArgs("cremallera/zipper", args, 8, 9, p); err != nil {
				return nil, err
			}
			n := make([]float64, 8)
			for i := 0; i < 8; i++ {
				v, err := needNum("cremallera", args[i], p)
				if err != nil {
					return nil, err
				}
				n[i] = v
			}
			color := "#9aa6b4"
			if len(args) > 8 {
				c, err := lienzoColor("cremallera/zipper", args[8], p)
				if err != nil {
					return nil, err
				}
				color = c
			}
			if n[6] < 2 || n[6] > 40 {
				return nil, errAt(p, "cremallera: los dientes van de 2 a 40", "zipper: teeth go from 2 to 40")
			}
			if n[7] <= 0 || n[7] > 5 {
				return nil, errAt(p, "cremallera: el ancho va de 0 a 5", "zipper: width goes from 0 to 5")
			}
			a := [3]float64{n[0], n[1], n[2]}
			b := [3]float64{n[3], n[4], n[5]}
			dx, dy, dz := b[0]-a[0], b[1]-a[1], b[2]-a[2]
			largo := math.Sqrt(dx*dx + dy*dy + dz*dz)
			if largo == 0 {
				largo = 1
			}
			dir := [3]float64{dx / largo, dy / largo, dz / largo}
			arriba := [3]float64{0, 1, 0}
			if math.Abs(dir[1]) > 0.9 {
				arriba = [3]float64{0, 0, 1}
			}
			lado := [3]float64{
				dir[1]*arriba[2] - dir[2]*arriba[1],
				dir[2]*arriba[0] - dir[0]*arriba[2],
				dir[0]*arriba[1] - dir[1]*arriba[0],
			}
			ll := math.Sqrt(lado[0]*lado[0] + lado[1]*lado[1] + lado[2]*lado[2])
			if ll == 0 {
				ll = 1
			}
			lado = [3]float64{lado[0] / ll, lado[1] / ll, lado[2] / ll}
			total := tresdPintarCaras(in, tresdCarasTubo(a, b, n[7]*0.30, n[7]*0.30, 8, nil), color, [3]float64{}, [3]float64{})
			cant := int(math.Round(n[6]))
			for i := 0; i < cant; i++ {
				t := (float64(i) + 0.5) / float64(cant)
				px, py, pz := a[0]+dx*t, a[1]+dy*t, a[2]+dz*t
				s := 1.0
				if i%2 != 0 {
					s = -1
				}
				q := [3]float64{px + lado[0]*n[7]*0.52*s, py + lado[1]*n[7]*0.52*s, pz + lado[2]*n[7]*0.52*s}
				total += tresdPintarCaras(in, tresdCarasTubo([3]float64{px, py, pz}, q, n[7]*0.17, n[7]*0.15, 6, nil), color, [3]float64{}, [3]float64{})
			}
			return numResult(float64(total)), nil
		}},
		{"rayon", "scratch", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("rayon/scratch", args, 2, 2, p); err != nil {
				return nil, err
			}
			n := make([]float64, 2)
			for k := 0; k < 2; k++ {
				v, err := needNum("rayon", args[k], p)
				if err != nil {
					return nil, err
				}
				n[k] = v
			}
			if n[0] < 0 || n[0] > 1 {
				return nil, errAt(p, "rayon: la fuerza va de 0 a 1", "scratch: strength goes from 0 to 1")
			}
			if n[1] < 1 || n[1] > 60 {
				return nil, errAt(p, "rayon: la escala va de 1 a 60", "scratch: scale goes from 1 to 60")
			}
			m := tresdDeCtx(in)
			m.rayones = &tresdRayones{fuerza: n[0], escala: n[1]}
			return numResult(n[0]), nil
		}},
		{"metal", "metal", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("metal", args, 1, 1, p); err != nil {
				return nil, err
			}
			f, err := needNum("metal: la fuerza", args[0], p)
			if err != nil {
				return nil, err
			}
			if f < 0 || f > 1 {
				return nil, errAt(p, "metal: la fuerza va de 0 a 1", "metal: strength goes from 0 to 1")
			}
			tresdDeCtx(in).metal = f
			return numResult(f), nil
		}},
		{"detalle", "detail", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("detalle/detail", args, 1, 1, p); err != nil {
				return nil, err
			}
			f, err := needNum("detalle: la fuerza", args[0], p)
			if err != nil {
				return nil, err
			}
			if f < 0 || f > 1 {
				return nil, errAt(p, "detalle: la fuerza va de 0 a 1", "detail: strength goes from 0 to 1")
			}
			tresdDeCtx(in).detalle = f
			return numResult(f), nil
		}},
		{"tono", "tone", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("tono/tone", args, 1, 1, p); err != nil {
				return nil, err
			}
			f, err := needNum("tono: la fuerza", args[0], p)
			if err != nil {
				return nil, err
			}
			if f < 0 || f > 1 {
				return nil, errAt(p, "tono: la fuerza va de 0 a 1", "tone: strength goes from 0 to 1")
			}
			tresdDeCtx(in).tono = f
			return numResult(f), nil
		}},
		{"oclusor", "occluder", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("oclusor/occluder", args, 4, 5, p); err != nil {
				return nil, err
			}
			x, err := needNum("oclusor: la x", args[0], p)
			if err != nil {
				return nil, err
			}
			y, err := needNum("oclusor: la y", args[1], p)
			if err != nil {
				return nil, err
			}
			z, err := needNum("oclusor: la z", args[2], p)
			if err != nil {
				return nil, err
			}
			rad, err := needNum("oclusor: el radio", args[3], p)
			if err != nil {
				return nil, err
			}
			if rad <= 0 || rad > 20 {
				return nil, errAt(p, "oclusor: el radio va de 0 a 20", "occluder: radius goes from 0 to 20")
			}
			f := 1.0
			if len(args) > 4 {
				f, err = needNum("oclusor: la fuerza", args[4], p)
				if err != nil {
					return nil, err
				}
			}
			if f < 0 || f > 1 {
				return nil, errAt(p, "oclusor: la fuerza va de 0 a 1", "occluder: strength goes from 0 to 1")
			}
			m := tresdDeCtx(in)
			m.oclusores = append(m.oclusores, tresdOclusor{x: x, y: y, z: z, r: rad, fuerza: f})
			if len(m.oclusores) > 16 {
				m.oclusores = m.oclusores[1:]
			}
			return numResult(float64(len(m.oclusores))), nil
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
		{"contorno", "rim", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("contorno/rim", args, 1, 2, p); err != nil {
				return nil, err
			}
			f, err := needNum("contorno: la fuerza", args[0], p)
			if err != nil {
				return nil, err
			}
			if f < 0 || f > 1 {
				return nil, errAt(p, "contorno: la fuerza va de 0 a 1", "rim: strength goes from 0 to 1")
			}
			m := tresdDeCtx(in)
			m.contornoF = f
			m.contornoC = nil
			if len(args) > 1 {
				cc, cerr := lienzoColor("contorno/rim", args[1], p)
				if cerr != nil {
					return nil, cerr
				}
				c := tresdHexRgb(cc)
				m.contornoC = &c
			}
			return numResult(f), nil
		}},
		{"tela", "cloth", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("tela/cloth", args, 2, 4, p); err != nil {
				return nil, err
			}
			v, err := needNum("tela: los pliegues", args[0], p)
			if err != nil {
				return nil, err
			}
			pliegues := int(math.Round(v))
			amplitud, err := needNum("tela: la amplitud", args[1], p)
			if err != nil {
				return nil, err
			}
			if pliegues < 2 || pliegues > 24 {
				return nil, errAt(p, "tela: los pliegues van de 2 a 24", "cloth: folds go from 2 to 24")
			}
			if amplitud < 0 || amplitud > 0.5 {
				return nil, errAt(p, "tela: la amplitud va de 0 a 0.5", "cloth: amplitude goes from 0 to 0.5")
			}
			anillos := 5
			caida := 0.0
			if len(args) > 2 {
				f, err := needNum("tela: los anillos", args[2], p)
				if err != nil {
					return nil, err
				}
				anillos = int(math.Round(f))
				if anillos < 2 || anillos > 24 {
					return nil, errAt(p, "tela: los anillos van de 2 a 24", "cloth: rings go from 2 to 24")
				}
			}
			if len(args) > 3 {
				f, err := needNum("tela: la caída", args[3], p)
				if err != nil {
					return nil, err
				}
				caida = f
				if caida < -0.5 || caida > 0.5 {
					return nil, errAt(p, "tela: la caída va de -0.5 a 0.5", "cloth: drape goes from -0.5 to 0.5")
				}
			}
			tresdDeCtx(in).tela = &tresdTela{pliegues: pliegues, amplitud: amplitud, anillos: anillos, caida: caida}
			return nil, nil
		}},
		{"orbitar", "orbit", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("orbitar/orbit", args, 1, 1, p); err != nil {
				return nil, err
			}
			g, err := needNum("orbitar/orbit", args[0], p)
			if err != nil {
				return nil, err
			}
			if g < -180 || g > 180 {
				return nil, errAt(p, "orbitar: los grados van de -180 a 180", "orbit: degrees go from -180 to 180")
			}
			tresdDeCtx(in).orbitar = g
			return numResult(g), nil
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
		{"bolsillo", "pocket", func(in *interp, args []any, p pos) (any, error) {
			// bolsillo(x, y, z, ancho, alto, fondo, giro_y, color): bolsillo de
			// parche, con su tapeta, el boton y la costura que lo pega.
			if err := needArgs("bolsillo/pocket", args, 6, 8, p); err != nil {
				return nil, err
			}
			n := make([]float64, 6)
			for i := 0; i < 6; i++ {
				v, err := needNum("bolsillo", args[i], p)
				if err != nil {
					return nil, err
				}
				n[i] = v
			}
			color := "#3a5a86"
			if len(args) > 7 {
				c, err := lienzoColor("bolsillo/pocket", args[7], p)
				if err != nil {
					return nil, err
				}
				color = c
			}
			if n[3] <= 0 || n[3] > 20 {
				return nil, errAt(p, "bolsillo: el ancho va de 0 a 20", "pocket: width goes from 0 to 20")
			}
			if n[4] <= 0 || n[4] > 20 {
				return nil, errAt(p, "bolsillo: el alto va de 0 a 20", "pocket: height goes from 0 to 20")
			}
			if n[5] <= 0 || n[5] > 20 {
				return nil, errAt(p, "bolsillo: el fondo va de 0 a 20", "pocket: depth goes from 0 to 20")
			}
			x, y, z := n[0], n[1], n[2]
			ancho, alto, fondo := n[3], n[4], n[5]
			giroY := 0.0
			if len(args) > 6 {
				v, err := needNum("bolsillo: el giro", args[6], p)
				if err != nil {
					return nil, err
				}
				giroY = v
			}
			giro := [3]float64{0, giroY, 0}
			m := tresdDeCtx(in)
			total := tresdPintarCaras(in, tresdCarasCaja(ancho, alto, fondo), color, giro, [3]float64{x, y, z})
			total += tresdPintarCaras(in, tresdCarasCaja(ancho*1.08, alto*0.26, fondo*1.7), tresdOscurecer(color, 0.82), giro, [3]float64{x, y + alto*0.42, z + fondo*0.12})
			total += tresdPintarCaras(in, tresdCarasCaja(ancho*0.12, ancho*0.12, fondo*0.5), "#c9ccd4", giro, [3]float64{x, y + alto*0.30, z + fondo*0.55})
			cs := math.Cos(giro[1] * math.Pi / 180)
			sn := math.Sin(giro[1] * math.Pi / 180)
			for lado := -1.0; lado <= 1; lado += 2 {
				ox := lado * ancho * 0.46
				m.rayas = append(m.rayas, tresdRaya{
					a:      [3]float64{x + ox*cs, y - alto*0.5, z - ox*sn + fondo*0.5},
					b:      [3]float64{x + ox*cs, y + alto*0.5, z - ox*sn + fondo*0.5},
					ancho:  ancho * 0.10,
					fuerza: 0.7,
				})
				if len(m.rayas) > 40 {
					m.rayas = m.rayas[1:]
				}
			}
			return numResult(float64(total)), nil
		}},
		{"costura", "stitch", func(in *interp, args []any, p pos) (any, error) {
			// costura(x1,y1,z1, x2,y2,z2, puntadas, ancho, fuerza): puntadas
			// a lo largo de una recta, con su hueco entre una y otra.
			if err := needArgs("costura/stitch", args, 8, 9, p); err != nil {
				return nil, err
			}
			n := make([]float64, 8)
			for i := 0; i < 8; i++ {
				v, err := needNum("costura", args[i], p)
				if err != nil {
					return nil, err
				}
				n[i] = v
			}
			fuerza := 0.7
			if len(args) > 8 {
				v, err := needNum("costura: la fuerza", args[8], p)
				if err != nil {
					return nil, err
				}
				fuerza = v
			}
			if n[6] < 2 || n[6] > 24 {
				return nil, errAt(p, "costura: las puntadas van de 2 a 24", "stitch: stitches go from 2 to 24")
			}
			if n[7] < 0 || n[7] > 5 {
				return nil, errAt(p, "costura: el ancho va de 0 a 5", "stitch: width goes from 0 to 5")
			}
			if fuerza < 0 || fuerza > 1 {
				return nil, errAt(p, "costura: la fuerza va de 0 a 1", "stitch: strength goes from 0 to 1")
			}
			a := [3]float64{n[0], n[1], n[2]}
			b := [3]float64{n[3], n[4], n[5]}
			m := tresdDeCtx(in)
			cant := int(math.Round(n[6]))
			puestas := 0
			for i := 0; i < cant; i++ {
				t0 := (float64(i) + 0.14) / float64(cant)
				t1 := (float64(i) + 0.74) / float64(cant)
				m.rayas = append(m.rayas, tresdRaya{
					a:      [3]float64{a[0] + (b[0]-a[0])*t0, a[1] + (b[1]-a[1])*t0, a[2] + (b[2]-a[2])*t0},
					b:      [3]float64{a[0] + (b[0]-a[0])*t1, a[1] + (b[1]-a[1])*t1, a[2] + (b[2]-a[2])*t1},
					ancho:  n[7],
					fuerza: fuerza,
				})
				puestas++
				if len(m.rayas) > 40 {
					m.rayas = m.rayas[1:]
				}
			}
			return numResult(float64(puestas)), nil
		}},
		{"remaches", "rivets", func(in *interp, args []any, p pos) (any, error) {
			// remaches(x1,y1,z1, x2,y2,z2, cantidad, radio, color): remates de
			// metal a lo largo de una recta, media bola con su aro.
			if err := needArgs("remaches/rivets", args, 8, 9, p); err != nil {
				return nil, err
			}
			n := make([]float64, 8)
			for i := 0; i < 8; i++ {
				v, err := needNum("remaches", args[i], p)
				if err != nil {
					return nil, err
				}
				n[i] = v
			}
			color := "#c9ccd4"
			if len(args) > 8 {
				c, err := lienzoColor("remaches/rivets", args[8], p)
				if err != nil {
					return nil, err
				}
				color = c
			}
			if n[6] < 2 || n[6] > 40 {
				return nil, errAt(p, "remaches: la cantidad va de 2 a 40", "rivets: count goes from 2 to 40")
			}
			if n[7] <= 0 || n[7] > 2 {
				return nil, errAt(p, "remaches: el radio va de 0 a 2", "rivets: radius goes from 0 to 2")
			}
			a := [3]float64{n[0], n[1], n[2]}
			b := [3]float64{n[3], n[4], n[5]}
			cant := int(math.Round(n[6]))
			radio := n[7]
			total := 0
			for i := 0; i < cant; i++ {
				t := 0.0
				if cant > 1 {
					t = float64(i) / float64(cant-1)
				}
				px := a[0] + (b[0]-a[0])*t
				py := a[1] + (b[1]-a[1])*t
				pz := a[2] + (b[2]-a[2])*t
				total += tresdPintarCaras(in, tresdCarasEsfera(radio, 8), color, [3]float64{}, [3]float64{px, py, pz})
			}
			return numResult(float64(total)), nil
		}},
		{"boton", "button", func(in *interp, args []any, p pos) (any, error) {
			// boton(x, y, z, radio, color): boton con canto, hueco y cuatro agujeros.
			if err := needArgs("boton/button", args, 4, 5, p); err != nil {
				return nil, err
			}
			n := make([]float64, 4)
			for i := 0; i < 4; i++ {
				v, err := needNum("boton", args[i], p)
				if err != nil {
					return nil, err
				}
				n[i] = v
			}
			color := "#c9ccd4"
			if len(args) > 4 {
				c, err := lienzoColor("boton/button", args[4], p)
				if err != nil {
					return nil, err
				}
				color = c
			}
			if n[3] <= 0 || n[3] > 2 {
				return nil, errAt(p, "boton: el radio va de 0 a 2", "button: radius goes from 0 to 2")
			}
			x, y, z, r := n[0], n[1], n[2], n[3]
			m := tresdDeCtx(in)
			total := tresdPintarCaras(in, tresdCarasTubo(
				[3]float64{x, y, z - r*0.35}, [3]float64{x, y, z + r*0.35}, r, r*0.94, 12, nil), color, [3]float64{}, [3]float64{})
			total += tresdPintarCaras(in, tresdCarasTubo(
				[3]float64{x, y, z + r*0.30}, [3]float64{x, y, z + r*0.42}, r*0.72, r*0.68, 10, nil), tresdOscurecer(color, 0.86), [3]float64{}, [3]float64{})
			for i := 0; i < 4; i++ {
				ox := 1.0
				if i == 0 || i == 3 {
					ox = -1
				}
				oy := -1.0
				if i < 2 {
					oy = 1
				}
				hx, hy := x+ox*r*0.30, y+oy*r*0.30
				total += tresdPintarCaras(in, tresdCarasTubo(
					[3]float64{hx, hy, z + r*0.38}, [3]float64{hx, hy, z + r*0.50}, r*0.16, r*0.14, 6, nil), tresdOscurecer(color, 0.35), [3]float64{}, [3]float64{})
			}
			_ = m
			return numResult(float64(total)), nil
		}},
		{"ojal", "buttonhole", func(in *interp, args []any, p pos) (any, error) {
			// ojal(x, y, z, largo, ancho, giro_y, color): ranura con su borde.
			if err := needArgs("ojal/buttonhole", args, 5, 7, p); err != nil {
				return nil, err
			}
			n := make([]float64, 5)
			for i := 0; i < 5; i++ {
				v, err := needNum("ojal", args[i], p)
				if err != nil {
					return nil, err
				}
				n[i] = v
			}
			giroY := 0.0
			if len(args) > 5 {
				v, err := needNum("ojal: el giro", args[5], p)
				if err != nil {
					return nil, err
				}
				giroY = v
			}
			color := "#2b1d13"
			if len(args) > 6 {
				c, err := lienzoColor("ojal/buttonhole", args[6], p)
				if err != nil {
					return nil, err
				}
				color = c
			}
			if n[3] <= 0 || n[3] > 5 {
				return nil, errAt(p, "ojal: el largo va de 0 a 5", "buttonhole: length goes from 0 to 5")
			}
			if n[4] <= 0 || n[4] > 5 {
				return nil, errAt(p, "ojal: el ancho va de 0 a 5", "buttonhole: width goes from 0 to 5")
			}
			x, y, z, largo, ancho := n[0], n[1], n[2], n[3], n[4]
			cs := math.Cos(giroY * math.Pi / 180)
			sn := math.Sin(giroY * math.Pi / 180)
			total := tresdPintarCaras(in, tresdCarasTubo(
				[3]float64{x - sn*largo*0.5, y - largo*0.5, z + cs*largo*0.5},
				[3]float64{x + sn*largo*0.5, y + largo*0.5, z - cs*largo*0.5},
				ancho, ancho, 8, nil), tresdOscurecer(color, 1.25), [3]float64{}, [3]float64{})
			total += tresdPintarCaras(in, tresdCarasTubo(
				[3]float64{x - sn*largo*0.36, y - largo*0.36, z + cs*largo*0.36 + ancho*0.5},
				[3]float64{x + sn*largo*0.36, y + largo*0.36, z - cs*largo*0.36 + ancho*0.5},
				ancho*0.55, ancho*0.55, 6, nil), color, [3]float64{}, [3]float64{})
			return numResult(float64(total)), nil
		}},
		{"pliegues", "folds", func(in *interp, args []any, p pos) (any, error) {
			// pliegues(x, y, z, radio, veces, amplitud): arruga local.
			if err := needArgs("pliegues/folds", args, 5, 6, p); err != nil {
				return nil, err
			}
			n := make([]float64, 5)
			for i := 0; i < 5; i++ {
				v, err := needNum("pliegues", args[i], p)
				if err != nil {
					return nil, err
				}
				n[i] = v
			}
			amplitud := 0.45
			if len(args) > 5 {
				v, err := needNum("pliegues: la amplitud", args[5], p)
				if err != nil {
					return nil, err
				}
				amplitud = v
			}
			if n[3] <= 0 || n[3] > 20 {
				return nil, errAt(p, "pliegues: el radio va de 0 a 20", "folds: radius goes from 0 to 20")
			}
			if n[4] < 1 || n[4] > 24 {
				return nil, errAt(p, "pliegues: las veces van de 1 a 24", "folds: count goes from 1 to 24")
			}
			if amplitud < 0 || amplitud > 1 {
				return nil, errAt(p, "pliegues: la amplitud va de 0 a 1", "folds: amount goes from 0 to 1")
			}
			m := tresdDeCtx(in)
			m.pliegues = append(m.pliegues, tresdPliegue{c: [3]float64{n[0], n[1], n[2]}, radio: n[3], veces: n[4], amplitud: amplitud})
			if len(m.pliegues) > 24 {
				m.pliegues = m.pliegues[1:]
			}
			return numResult(float64(len(m.pliegues))), nil
		}},
		{"cubo", "cube", func(in *interp, args []any, p pos) (any, error) {
			return figuraConPosicion(in, "cubo/cube", args, p, func(t float64) []caraTresd {
				return tresdCarasCaja(t, t, t)
			})
		}},
		{"caja", "box", func(in *interp, args []any, p pos) (any, error) {
			// caja(x, y, z, ancho, alto, fondo, color): pared, barra, mesa
			if err := needArgs("caja/box", args, 7, 7, p); err != nil {
				return nil, err
			}
			x, err := needNum("caja", args[0], p)
			if err != nil {
				return nil, err
			}
			y, err := needNum("caja", args[1], p)
			if err != nil {
				return nil, err
			}
			z, err := needNum("caja", args[2], p)
			if err != nil {
				return nil, err
			}
			ancho, err := needNum("caja: el ancho", args[3], p)
			if err != nil {
				return nil, err
			}
			alto, err := needNum("caja: el alto", args[4], p)
			if err != nil {
				return nil, err
			}
			fondo, err := needNum("caja: el fondo", args[5], p)
			if err != nil {
				return nil, err
			}
			for _, v := range []float64{ancho, alto, fondo} {
				if v <= 0 || v > 40 {
					return nil, errAt(p, "caja: los lados van de 0 a 40", "box: sides go from 0 to 40")
				}
			}
			color, err := lienzoColor("caja/box", args[6], p)
			if err != nil {
				return nil, err
			}
			return pintar(in, tresdCarasCaja(ancho, alto, fondo), color, [3]float64{0, 0, 0}, [3]float64{x, y, z})
		}},
		{"piramide", "pyramid", func(in *interp, args []any, p pos) (any, error) {
			return figuraConPosicion(in, "piramide/pyramid", args, p, tresdCarasPiramide)
		}},
		{"esfera", "sphere", func(in *interp, args []any, p pos) (any, error) {
			return cuerpoRedondo(in, "esfera/sphere", args, p, 1, func(a []float64, seg int) []caraTresd {
				return tresdCarasEsfera(a[0], seg)
			})
		}},
		{"tubo", "tube", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("tubo/tube", args, 9, 16, p); err != nil {
				return nil, err
			}
			n := make([]float64, 8)
			for k := 0; k < 8; k++ {
				v, err := needNum("tubo", args[k], p)
				if err != nil {
					return nil, err
				}
				n[k] = v
			}
			color, err := lienzoColor("tubo/tube", args[8], p)
			if err != nil {
				return nil, err
			}
			if n[6] < 0 || n[6] > 20 || n[7] < 0 || n[7] > 20 {
				return nil, errAt(p, "tubo: los radios van de 0 a 20", "tube: radii go from 0 to 20")
			}
			lados := 10 * tresdDeCtx(in).calidad
			if len(args) > 9 {
				v, err := needNum("tubo: los lados", args[9], p)
				if err != nil {
					return nil, err
				}
				lados = int(math.Round(v))
				if lados < 4 || lados > 40 {
					return nil, errAt(p, "tubo: los lados van de 4 a 40", "tube: sides go from 4 to 40")
				}
			}
			giro := [3]float64{0, 0, 0}
			pivote := [3]float64{0, 0, 0}
			for k := 0; k < 3 && 10+k < len(args); k++ {
				v, err := needNum("tubo: el giro", args[10+k], p)
				if err != nil {
					return nil, err
				}
				giro[k] = v
			}
			for k := 0; k < 3 && 13+k < len(args); k++ {
				v, err := needNum("tubo: el pivote", args[13+k], p)
				if err != nil {
					return nil, err
				}
				pivote[k] = v
			}
			a := [3]float64{n[0], n[1], n[2]}
			b := [3]float64{n[3], n[4], n[5]}
			if giro[0] != 0 || giro[1] != 0 || giro[2] != 0 {
				r0 := tresdRotar([3]float64{a[0] - pivote[0], a[1] - pivote[1], a[2] - pivote[2]}, giro[0], giro[1], giro[2])
				r1 := tresdRotar([3]float64{b[0] - pivote[0], b[1] - pivote[1], b[2] - pivote[2]}, giro[0], giro[1], giro[2])
				a = [3]float64{pivote[0] + r0[0], pivote[1] + r0[1], pivote[2] + r0[2]}
				b = [3]float64{pivote[0] + r1[0], pivote[1] + r1[1], pivote[2] + r1[2]}
			}
			m := tresdDeCtx(in)
			tela := m.tela
			if m.detalle > 0 {
				cx, cy, cz := (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2
				dx, dy, dz := cx, cy, m.cz-cz
				d := math.Max(0.05, math.Sqrt(dx*dx+dy*dy+dz*dz))
				grosor := (n[6] + n[7]) / 2
				k := math.Min(2.2, math.Max(0.75, (grosor/d)/0.03))
				factor := 1 + m.detalle*(k-1)
				lados = int(math.Round(math.Min(40, math.Max(4, float64(lados)*factor))))
				if tela != nil {
					copia := *tela
					copia.anillos = int(math.Round(math.Min(24, math.Max(2, float64(tela.anillos)*factor))))
					tela = &copia
				}
			}
			return numResult(float64(tresdPintarCaras(in, tresdCarasTubo(a, b, n[6], n[7], lados, tela), color, [3]float64{0, 0, 0}, [3]float64{0, 0, 0}))), nil
		}},
		{"pelo", "hair", func(in *interp, args []any, p pos) (any, error) {
			// pelo(x, y, z, radio, mechones, largo, color, grosor, lados):
			// melena repartida por el contorno de la cabeza. Cada mechon baja
			// en tres tramos que se afilan y se abren hacia fuera.
			if err := needArgs("pelo/hair", args, 7, 9, p); err != nil {
				return nil, err
			}
			n := make([]float64, 6)
			for k := 0; k < 6; k++ {
				v, err := needNum("pelo", args[k], p)
				if err != nil {
					return nil, err
				}
				n[k] = v
			}
			color, err := lienzoColor("pelo/hair", args[6], p)
			if err != nil {
				return nil, err
			}
			if n[3] <= 0 || n[3] > 20 {
				return nil, errAt(p, "pelo: el radio va de 0 a 20", "hair: radius goes from 0 to 20")
			}
			if n[4] < 2 || n[4] > 40 {
				return nil, errAt(p, "pelo: los mechones van de 2 a 40", "hair: strands go from 2 to 40")
			}
			if n[5] <= 0 || n[5] > 20 {
				return nil, errAt(p, "pelo: el largo va de 0 a 20", "hair: length goes from 0 to 20")
			}
			grosor := n[3] * 0.16
			if len(args) > 7 {
				v, err := needNum("pelo: el grosor", args[7], p)
				if err != nil {
					return nil, err
				}
				grosor = v
			}
			if grosor <= 0 || grosor > 5 {
				return nil, errAt(p, "pelo: el grosor va de 0 a 5", "hair: thickness goes from 0 to 5")
			}
			m := tresdDeCtx(in)
			lados := 6 * m.calidad
			if lados < 4 {
				lados = 4
			}
			if len(args) > 8 {
				v, err := needNum("pelo: los lados", args[8], p)
				if err != nil {
					return nil, err
				}
				lados = int(math.Round(v))
				if lados < 4 || lados > 40 {
					return nil, errAt(p, "pelo: los lados van de 4 a 40", "hair: sides go from 4 to 40")
				}
			}
			cant := int(math.Round(n[4]))
			total := 0
			for i := 0; i < cant; i++ {
				t := 0.0
				if cant > 1 {
					t = float64(i) / float64(cant-1)
				}
				ang := 1 + t*4.28
				sx, cz := math.Sin(ang), math.Cos(ang)
				caida := n[5] * (0.78 + 0.32*math.Abs(sx))
				a := [3]float64{n[0] + sx*n[3], n[1], n[2] + cz*n[3]*0.95}
				r0 := grosor
				for s := 0; s < 3; s++ {
					f := float64(s+1) / 3
					b := [3]float64{
						n[0] + sx*(n[3]+grosor*(0.9+1.6*f)),
						n[1] - caida*f,
						n[2] + cz*(n[3]*0.95+grosor*(0.9+1.6*f)),
					}
					r1 := grosor * (1 - 0.72*f)
					total += tresdPintarCaras(in, tresdCarasTubo(a, b, r0, r1, lados, m.tela), color, [3]float64{}, [3]float64{})
					a = b
					r0 = r1
				}
			}
			return numResult(float64(total)), nil
		}},
		{"cara", "face", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("cara/face", args, 4, 8, p); err != nil {
				return nil, err
			}
			x, err := needNum("cara", args[0], p)
			if err != nil {
				return nil, err
			}
			y, err := needNum("cara", args[1], p)
			if err != nil {
				return nil, err
			}
			z, err := needNum("cara", args[2], p)
			if err != nil {
				return nil, err
			}
			r, err := needNum("cara: el radio", args[3], p)
			if err != nil {
				return nil, err
			}
			if r <= 0 || r > 20 {
				return nil, errAt(p, "cara: el radio va de 0 a 20", "face: radius goes from 0 to 20")
			}
			piel, pelo, boca := "#d9a06b", "#241a12", "#7a3a34"
			if len(args) > 4 {
				if piel, err = lienzoColor("cara/face", args[4], p); err != nil {
					return nil, err
				}
			}
			if len(args) > 5 {
				if pelo, err = lienzoColor("cara/face", args[5], p); err != nil {
					return nil, err
				}
			}
			if len(args) > 6 {
				if boca, err = lienzoColor("cara/face", args[6], p); err != nil {
					return nil, err
				}
			}
			seg := 24
			if len(args) > 7 {
				v, err := needNum("cara: los segmentos", args[7], p)
				if err != nil {
					return nil, err
				}
				seg = int(math.Round(v))
				if seg < 8 || seg > 176 {
					return nil, errAt(p, "cara: los segmentos van de 8 a 176", "face: segments go from 8 to 176")
				}
			}
			al := 1.0
			if len(args) > 8 {
				v, err := needNum("cara: el alto", args[8], p)
				if err != nil {
					return nil, err
				}
				if v < 0.6 || v > 1.8 {
					return nil, errAt(p, "cara: el alto va de 0.6 a 1.8", "face: height goes from 0.6 to 1.8")
				}
				al = v
			}
			return numResult(float64(tresdPintarCaras(in, tresdCarasCaraPintada(r, seg, piel, pelo, boca, al), piel, [3]float64{0, 0, 0}, [3]float64{x, y, z}))), nil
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
		{"alcance", "range", func(in *interp, args []any, p pos) (any, error) {
			// alcance(distancia): no se pintan las caras más lejos que eso,
			// medido desde el punto al que mira la cámara. 0 = sin límite.
			if err := needArgs("alcance/range", args, 1, 1, p); err != nil {
				return nil, err
			}
			m := tresdDeCtx(in)
			v, err := needNum("alcance", args[0], p)
			if err != nil {
				return nil, err
			}
			if v < 0 || v > 400 {
				return nil, errAt(p, "alcance: va de 0 a 400", "range: goes from 0 to 400")
			}
			m.alcance = v
			return numResult(v), nil
		}},
		{"mirar", "look_at", func(in *interp, args []any, p pos) (any, error) {
			// mirar(x, y, z): la cámara apunta a ese punto del mundo.
			if err := needArgs("mirar/look_at", args, 3, 3, p); err != nil {
				return nil, err
			}
			var mira [3]float64
			for i := 0; i < 3; i++ {
				v, err := needNum("mirar", args[i], p)
				if err != nil {
					return nil, err
				}
				mira[i] = v
			}
			tresdDeCtx(in).mira = &mira
			return nil, nil
		}},
		{"ordenar", "sort_faces", func(in *interp, args []any, p pos) (any, error) {
			// ordenar(verdadero): pinta las caras del cuadro ordenadas por
			// profundidad entre todos los objetos. Se cierra con volcar().
			if err := needArgs("ordenar/sort_faces", args, 0, 1, p); err != nil {
				return nil, err
			}
			m := tresdDeCtx(in)
			if len(args) == 1 {
				m.ordenar = truthy(args[0])
			}
			return m.ordenar, nil
		}},
		{"volcar", "flush", func(in *interp, args []any, p pos) (any, error) {
			// volcar(): pinta lo acumulado por ordenar(verdadero) y limpia.
			if err := needArgs("volcar/flush", args, 0, 0, p); err != nil {
				return nil, err
			}
			m := tresdDeCtx(in)
			pendientes := m.pendientes
			m.pendientes = nil
			for i := 1; i < len(pendientes); i++ {
				for j := i; j > 0 && pendientes[j].prof > pendientes[j-1].prof; j-- {
					pendientes[j], pendientes[j-1] = pendientes[j-1], pendientes[j]
				}
			}
			for _, cara := range pendientes {
				if !tresdEmitirCara(in, m, cara) {
					return numResult(0), nil
				}
			}
			return numResult(float64(len(pendientes))), nil
		}},
		{"modelo", "model", func(in *interp, args []any, p pos) (any, error) {
			// modelo("zombi"): empieza a grabar. Todo lo que se dibuje hasta
			// fin_modelo queda guardado y pintar_modelo lo repite donde quieras.
			if err := needArgs("modelo/model", args, 1, 1, p); err != nil {
				return nil, err
			}
			nombre, err := needStr("modelo", args[0], p)
			if err != nil {
				return nil, err
			}
			nombre = strings.TrimSpace(nombre)
			if nombre == "" {
				return nil, errAt(p, "modelo: el nombre no puede ir vacío", "model: name cannot be empty")
			}
			m := tresdDeCtx(in)
			if m.modelos == nil {
				m.modelos = map[string][]caraTresd{}
			}
			m.grabando = nombre
			m.modelos[nombre] = nil
			return nil, nil
		}},
		{"fin_modelo", "end_model", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("fin_modelo/end_model", args, 0, 0, p); err != nil {
				return nil, err
			}
			m := tresdDeCtx(in)
			if m.grabando == "" {
				return nil, errAt(p, "fin_modelo: no hay ningún modelo grabándose", "end_model: no model is being recorded")
			}
			piezas := len(m.modelos[m.grabando])
			m.grabando = ""
			return numResult(float64(piezas)), nil
		}},
		{"pintar_modelo", "draw_model", func(in *interp, args []any, p pos) (any, error) {
			// pintar_modelo("zombi", x, y, z, giro_x, giro_y, giro_z, escala)
			if err := needArgs("pintar_modelo/draw_model", args, 4, 8, p); err != nil {
				return nil, err
			}
			m := tresdDeCtx(in)
			nombre, err := needStr("pintar_modelo", args[0], p)
			if err != nil {
				return nil, err
			}
			nombre = strings.TrimSpace(nombre)
			piezas := m.modelos[nombre]
			if len(piezas) == 0 {
				return nil, errAt(p, "pintar_modelo: no existe el modelo \""+nombre+"\". Defínelo antes con modelo(\""+nombre+"\") ... fin_modelo()",
					"draw_model: there is no model \""+nombre+"\". Define it first with model(\""+nombre+"\") ... end_model()")
			}
			nums := make([]float64, 7)
			for i := 1; i < len(args); i++ {
				v, err := needNum("pintar_modelo", args[i], p)
				if err != nil {
					return nil, err
				}
				nums[i-1] = v
			}
			x, y, z := nums[0], nums[1], nums[2]
			giro := [3]float64{nums[3], nums[4], nums[5]}
			escala := 1.0
			if len(args) > 7 {
				escala = nums[6]
			}
			if escala <= 0 || escala > 20 {
				return nil, errAt(p, "pintar_modelo: la escala va de 0 a 20", "draw_model: scale goes from 0 to 20")
			}
			caras := make([]caraTresd, 0, len(piezas))
			for _, pieza := range piezas {
				pts := make([][3]float64, len(pieza.p))
				for i, pt := range pieza.p {
					q := tresdRotar([3]float64{pt[0] * escala, pt[1] * escala, pt[2] * escala}, giro[0], giro[1], giro[2])
					pts[i] = [3]float64{q[0] + x, q[1] + y, q[2] + z}
				}
				var nrm [][3]float64
				if len(pieza.n) > 0 {
					nrm = make([][3]float64, len(pieza.n))
					for i, nv := range pieza.n {
						nrm[i] = tresdRotar(nv, giro[0], giro[1], giro[2])
					}
				}
				caras = append(caras, caraTresd{p: pts, n: nrm, c: pieza.c})
			}
			color := "#ffffff"
			if len(caras) > 0 && caras[0].c != "" {
				color = caras[0].c
			}
			return numResult(float64(tresdPintarCaras(in, caras, color, [3]float64{}, [3]float64{}))), nil
		}},
		{"personaje", "character", func(in *interp, args []any, p pos) (any, error) {
			if err := needArgs("personaje/character", args, 5, 9, p); err != nil {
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
			pelo := ""
			if len(args) > 7 {
				c, err := lienzoColor("personaje/character", args[7], p)
				if err != nil {
					return nil, err
				}
				pelo = c
			}
			melena := 0.0
			if len(args) > 8 {
				v, err := needNum("personaje: el pelo largo", args[8], p)
				if err != nil {
					return nil, err
				}
				melena = v
			}
			if melena < 0 || melena > 1 {
				return nil, errAt(p, "personaje: el pelo largo va de 0 a 1", "character: hair length goes from 0 to 1")
			}
			return numResult(float64(tresdPersonaje(in, x, y, z, s, color, paso, piel, pelo, melena))), nil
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
