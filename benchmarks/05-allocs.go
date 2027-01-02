// Asignaciones: 400000 mapas pequenos de dos claves, sumando sus campos.
package main

import "fmt"

func main() {
	var total int64
	for i := int64(0); i < 400000; i++ {
		m := map[string]int64{"a": i, "b": i * 2}
		total += m["a"] + m["b"]
	}
	fmt.Printf("allocs total=%d\n", total)
}
