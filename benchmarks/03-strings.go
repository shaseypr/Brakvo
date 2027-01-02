// Concatenacion de texto: 20000 vueltas acumulando una linea interpolada.
package main

import (
	"fmt"
	"strconv"
)

func main() {
	s := ""
	for i := 0; i < 20000; i++ {
		s = s + "linea " + strconv.Itoa(i) + "\n"
	}
	fmt.Printf("strings largo=%d\n", len(s))
}
