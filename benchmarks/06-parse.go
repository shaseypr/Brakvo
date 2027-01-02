// Parseo: convertir 600000 enteros a texto y de vuelta a entero.
package main

import (
	"fmt"
	"strconv"
)

func main() {
	var total int64
	for i := int64(0); i < 600000; i++ {
		s := strconv.FormatInt((i*7919)%1000000, 10)
		n, _ := strconv.ParseInt(s, 10, 64)
		total += n
	}
	fmt.Printf("parse total=%d\n", total)
}
