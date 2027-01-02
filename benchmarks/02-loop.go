// Bucle aritmetico: suma de (i*3)%7 en 1..=1_000_000.
package main

import "fmt"

func main() {
	var total int64
	for i := int64(1); i <= 1000000; i++ {
		total += (i * 3) % 7
	}
	fmt.Printf("loop=%d\n", total)
}
