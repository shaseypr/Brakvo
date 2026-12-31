// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
// Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados (ver ../LICENSE y ../NOTICE.md).
package main

// Librerías escritas en el propio Brakvo (tanda-02 en adelante): la
// fuente .brakvo vive en librerias/tanda-XX/*.brakvo y se embebe tal
// cual en el CLI, en el compilado y en el motor web. Sin puentes a
// otros lenguajes: son funciones Brakvo corriendo en el intérprete
// Brakvo, con la misma semántica en todos lados. Se cargan solo al
// importarlas (usar "conjuntos"), así que no pesan en el camino
// caliente de programas que no las usan.

import (
	"fmt"
	"sort"
	"strings"
)

// nombreIdentificador convierte el nombre de catálogo (con guiones,
// ej. "graficas-matematicas") en el nombre usable en código
// (graficas_matematicas). Importar acepta ambas formas.
func nombreIdentificador(nombre string) string {
	return strings.ReplaceAll(nombre, "-", "_")
}

// buildFuente ejecuta la fuente Brakvo de la librería en un entorno
// propio y devuelve su namespace (todo lo que no empieza con _).
func (in *interp) buildFuente(def *libDef, p pos) (*moduleNS, error) {
	prog, err := parseProgram(def.fuente)
	if err != nil {
		return nil, fmt.Errorf("%s: %w", def.es, err)
	}
	moduleEnv := newEnv(in.global)
	for name, sd := range prog.structs {
		if existing, ok := in.prog.structs[name]; ok {
			if !sameStructDecl(existing, sd) {
				return nil, errfAt(p, "la estructura %q de la librería %s ya está declarada con otros campos", "struct %q in library %s is already declared with different fields", name, def.es)
			}
		} else {
			in.prog.structs[name] = sd
		}
		moduleEnv.define(name, makeStructConstructor(name), true)
	}
	for name, fn := range prog.funcs {
		mod := ""
		if !strings.HasPrefix(name, "_") {
			mod = def.es + "." + name
		}
		moduleEnv.define(name, &closure{params: fn.params, body: fn.body, env: moduleEnv, name: name, retType: fn.retType, isAsync: fn.isAsync, modulo: mod}, false)
	}
	// Funciones nativas que acompañan a una librería escrita en Brakvo
	// (módulo sonido: el sonido de juego vive en sonido_juego.go). Se suman
	// al namespace con los mismos nombres ES/EN; las puras no se tocan.
	for _, f := range def.funcs {
		fn := envolverBuiltin(def.es+"."+f.es, f.fn)
		moduleEnv.define(f.es, fn, false)
		moduleEnv.define(f.en, fn, false)
	}
	savedReturning, savedRet := in.returning, in.retVal
	in.returning, in.retVal = false, nil
	execErr := in.execBlock(prog.top, moduleEnv)
	moduleReturned := in.returning
	in.returning, in.retVal = savedReturning, savedRet
	if execErr != nil {
		return nil, fmt.Errorf("%s: %w", def.es, execErr)
	}
	if moduleReturned {
		return nil, errfAt(p, "la librería %s usa retorna fuera de una función", "library %s uses return outside a function", def.es)
	}
	exported := map[string]bool{}
	var order []string
	for _, name := range envLocalNames(moduleEnv) {
		if strings.HasPrefix(name, "_") {
			continue
		}
		exported[name] = true
		order = append(order, name)
	}
	sort.Strings(order)
	return &moduleNS{es: def.es, en: def.en, env: moduleEnv, exported: exported, order: order}, nil
}
