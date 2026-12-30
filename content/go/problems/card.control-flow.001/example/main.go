package main

import "fmt"

func shippingFee(total int) int {
	if total >= 50000 {
		return 0
	}
	return 3000
}

func main() {
	fmt.Println(shippingFee(62000))
	fmt.Println(shippingFee(18000))
}
