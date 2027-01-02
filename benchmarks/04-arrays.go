// Lista preasignada: llena 600000 celdas y luego las suma.
package main

import "fmt"

func main() {
	a := make([]int64, 600000)
	for i := 0; i < 600000; i++ {
		a[i] = (int64(i) * int64(i)) % 9973
	}
	var total int64
	for i := 0; i < 600000; i++ {
		total += a[i]
	}
	fmt.Printf("arrays total=%d\n", total)
}
