// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Etapa 3 — Varias cosas a la vez (poderes de JS y Go, hechos en Brakvo):
//
//	asincrono funcion bajar(url) { retorna esperar http.obtener(url) }
//	sea t = bajar("https://...")   // tarea: corre en paralelo de verdad
//	sea r = esperar t              // espera el resultado (o el error)
//	sea c = canal()                // canal sin búfer; canal(n) con búfer n
//	lanzar { enviar(c, 42) }       // bloque en otra tarea; devuelve la tarea
//	sea v = recibir(c)             // bloquea hasta que llegue (o cierren)
//	cerrar(c)                      // recibir de cerrado y vacío da nulo
//	dormir(100)                    // pausa esta tarea 100 ms
//
// EN: async fn, await, spawn, channel/send/receive/close, sleep.
// Sin puentes ni FFI: goroutines y canales de Go por debajo, sintaxis Brakvo.
//
// Seguridad: tope de tareas vivas, tope de búfer, espera máxima por
// operación (un bloqueo eterno es error claro, no cuelgue), presupuesto de
// pasos compartido entre todas las tareas y errores de tarea que nunca se
// pierden (al terminar el programa se espera a las tareas lanzadas).

import (
	"io"
	"sync"
	"sync/atomic"
	"time"
)

const (
	maxTareasVivas = 256
	maxBuferCanal  = 100_000
	esperaMaxima   = 30 * time.Second
	pasosPorLote   = 1024
)

// ---------- AST ----------

type awaitExpr struct {
	base
	x expr
}

type spawnExpr struct {
	base
	body   []stmt // lanzar { ... }
	call   expr   // lanzar f(args)  (nil si es bloque)
	hasLet bool
}

// ---------- Valores ----------

type tareaVal struct {
	done chan struct{}
	v    any
	err  error
	once sync.Once
}

func (t *tareaVal) completar(v any, err error) {
	t.once.Do(func() {
		t.v, t.err = v, err
		close(t.done)
	})
}

type canalVal struct {
	ch      chan any
	mu      sync.Mutex
	cerrado bool
}

func (c *canalVal) cerrar() {
	c.mu.Lock()
	defer c.mu.Unlock()
	if !c.cerrado {
		c.cerrado = true
		close(c.ch)
	}
}

func (c *canalVal) estaCerrado() bool {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.cerrado
}

// ---------- Estado compartido entre tareas ----------

type estadoCompartido struct {
	pasos      atomic.Int64 // presupuesto de pasos de TODAS las tareas
	vivas      atomic.Int64
	mu         sync.Mutex
	pendientes []*tareaVal // tareas lanzadas, pa' esperarlas al final
}

func (in *interp) compartido() *estadoCompartido {
	if in.shared == nil {
		in.shared = &estadoCompartido{}
		in.shared.pasos.Store(int64(in.steps))
		in.recalcularProximoLento()
	}
	return in.shared
}

// clonParaTarea: cada tarea corre con su propio intérprete (profundidad,
// retorna, buffers de argumentos propios) compartiendo programa, global,
// capacidades y salida. Los módulos ya importados se comparten; los que la
// tarea importe quedan en su copia de la caché.
func (in *interp) clonParaTarea() *interp {
	clon := *in
	clon.depth = 0
	clon.returning = false
	clon.retVal = nil
	clon.argFree = nil
	clon.steps = 0
	clon.recalcularProximoLento()
	if in.modCache != nil {
		copia := make(map[string]*moduleNS, len(in.modCache))
		for k, v := range in.modCache {
			copia[k] = v
		}
		clon.modCache = copia
	}
	clon.importStack = append([]string{}, in.importStack...)
	clon.importNames = append([]string{}, in.importNames...)
	return &clon
}

// marcarCompartido: los entornos que una tarea puede tocar junto al hilo
// principal pasan a protegerse con mutex. Solo esos pagan el candado; el
// código sin concurrencia no paga nada (solo lee un bool).
func marcarCompartido(e *env) {
	for cur := e; cur != nil; cur = cur.parent {
		// Solo se escribe la primera vez, antes de que la tarea que lo
		// va a tocar exista; si ya estaba compartido, no se toca.
		if !cur.shared {
			cur.mu = &sync.RWMutex{}
			cur.shared = true
		}
	}
}

type escritorSeguro struct {
	w  io.Writer
	mu *sync.Mutex
}

func (e *escritorSeguro) Write(p []byte) (int, error) {
	e.mu.Lock()
	defer e.mu.Unlock()
	return e.w.Write(p)
}

// lanzarTarea corre fn en una goroutine nueva y devuelve su tarea.
func (in *interp) lanzarTarea(p pos, fn func(clon *interp) (any, error)) (*tareaVal, error) {
	est := in.compartido()
	if est.vivas.Add(1) > maxTareasVivas {
		est.vivas.Add(-1)
		return nil, errAt(p, "demasiadas tareas vivas a la vez (límite 256); espera algunas con esperar", "too many live tasks at once (limit 256); await some first")
	}
	t := &tareaVal{done: make(chan struct{})}
	est.mu.Lock()
	est.pendientes = append(est.pendientes, t)
	est.mu.Unlock()
	clon := in.clonParaTarea()
	go func() {
		defer est.vivas.Add(-1)
		defer func() {
			if r := recover(); r != nil {
				switch sig := r.(type) {
				case error:
					t.completar(nil, sig)
				case breakSignal:
					t.completar(nil, errAt(p, "'romper' fuera de un bucle", "'break' outside a loop"))
				case continueSignal:
					t.completar(nil, errAt(p, "'continua' fuera de un bucle", "'continue' outside a loop"))
				default:
					t.completar(nil, errAt(p, "error interno en una tarea", "internal error in a task"))
				}
			}
		}()
		v, err := fn(clon)
		t.completar(v, err)
	}()
	return t, nil
}

// esperarTareasPendientes: al terminar el programa ninguna tarea lanzada se
// pierde en silencio; se espera a todas y el primer error se reporta.
func (in *interp) esperarTareasPendientes() error {
	if in.shared == nil {
		return nil
	}
	est := in.shared
	for {
		est.mu.Lock()
		pend := est.pendientes
		est.pendientes = nil
		est.mu.Unlock()
		if len(pend) == 0 {
			return nil
		}
		var primer error
		for _, t := range pend {
			<-t.done
			if primer == nil && t.err != nil {
				primer = t.err
			}
		}
		if primer != nil {
			// Sigue drenando las que esas tareas hayan lanzado, pero el
			// error que se reporta es el primero.
			_ = in.esperarTareasPendientes()
			return primer
		}
	}
}

func esperarValor(v any, p pos) (any, error) {
	t, ok := v.(*tareaVal)
	if !ok {
		return v, nil // esperar un valor normal da el mismo valor (como await)
	}
	select {
	case <-t.done:
		return t.v, t.err
	case <-time.After(esperaMaxima):
		return nil, errAt(p, "esperar tardó demasiado (30s): la tarea no terminó; revisa si quedó bloqueada en un canal", "await took too long (30s): the task did not finish; check if it is blocked on a channel")
	}
}

// ---------- Builtins ----------

func instalarConcurrencia(g *env) {
	poner := func(nombres []string, fn builtin) {
		for _, n := range nombres {
			g.vars[n] = fn
		}
	}
	poner([]string{"canal", "channel"}, func(in *interp, args []any, p pos) (any, error) {
		if len(args) > 1 {
			return nil, errAt(p, "canal() o canal(tamaño) recibe 0 o 1 argumentos", "channel() or channel(size) takes 0 or 1 arguments")
		}
		bufer := int64(0)
		if len(args) == 1 {
			n, ok := args[0].(int64)
			if !ok || n < 0 || n > maxBuferCanal {
				return nil, errAt(p, "el tamaño del canal debe ser un entero entre 0 y 100000", "channel size must be an integer between 0 and 100000")
			}
			bufer = n
		}
		return &canalVal{ch: make(chan any, bufer)}, nil
	})
	poner([]string{"enviar", "send"}, func(in *interp, args []any, p pos) (resultado any, err error) {
		if len(args) != 2 {
			return nil, errAt(p, "enviar(canal, valor) recibe 2 argumentos", "send(channel, value) takes 2 arguments")
		}
		c, ok := args[0].(*canalVal)
		if !ok {
			return nil, errAt(p, "enviar espera un canal primero, ej. enviar(c, 42)", "send expects a channel first, e.g. send(c, 42)")
		}
		if c.estaCerrado() {
			return nil, errAt(p, "no se puede enviar a un canal cerrado", "cannot send on a closed channel")
		}
		// Enviar a un canal que se cierra a mitad de espera: el panic de Go
		// se convierte en error Brakvo claro.
		defer func() {
			if recover() != nil {
				resultado, err = nil, errAt(p, "no se puede enviar a un canal cerrado", "cannot send on a closed channel")
			}
		}()
		select {
		case c.ch <- args[1]:
			return nil, nil
		case <-time.After(esperaMaxima):
			return nil, errAt(p, "enviar tardó demasiado (30s): nadie recibe del canal; ¿falta un recibir o un lanzar?", "send took too long (30s): nobody is receiving; is a receive or spawn missing?")
		}
	})
	poner([]string{"recibir", "receive", "recv"}, func(in *interp, args []any, p pos) (any, error) {
		if len(args) != 1 {
			return nil, errAt(p, "recibir(canal) recibe 1 argumento", "receive(channel) takes 1 argument")
		}
		c, ok := args[0].(*canalVal)
		if !ok {
			return nil, errAt(p, "recibir espera un canal, ej. recibir(c)", "receive expects a channel, e.g. receive(c)")
		}
		select {
		case v, abierto := <-c.ch:
			if !abierto {
				return nil, nil // cerrado y vacío: nulo
			}
			return v, nil
		case <-time.After(esperaMaxima):
			return nil, errAt(p, "recibir tardó demasiado (30s): nadie envía al canal; ¿falta un enviar o un lanzar?", "receive took too long (30s): nobody is sending; is a send or spawn missing?")
		}
	})
	poner([]string{"cerrar", "close"}, func(in *interp, args []any, p pos) (any, error) {
		if len(args) != 1 {
			return nil, errAt(p, "cerrar(canal) recibe 1 argumento", "close(channel) takes 1 argument")
		}
		c, ok := args[0].(*canalVal)
		if !ok {
			return nil, errAt(p, "cerrar espera un canal, ej. cerrar(c)", "close expects a channel, e.g. close(c)")
		}
		c.cerrar()
		return nil, nil
	})
	poner([]string{"dormir", "sleep"}, func(in *interp, args []any, p pos) (any, error) {
		if len(args) != 1 {
			return nil, errAt(p, "dormir(milisegundos) recibe 1 argumento", "sleep(milliseconds) takes 1 argument")
		}
		var ms float64
		switch n := args[0].(type) {
		case int64:
			ms = float64(n)
		case float64:
			ms = n
		default:
			return nil, errAt(p, "dormir espera milisegundos, ej. dormir(100)", "sleep expects milliseconds, e.g. sleep(100)")
		}
		if ms < 0 {
			ms = 0
		}
		if ms > 30_000 {
			ms = 30_000
		}
		time.Sleep(time.Duration(ms) * time.Millisecond)
		return nil, nil
	})
}
