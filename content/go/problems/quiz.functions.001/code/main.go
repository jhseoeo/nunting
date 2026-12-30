package main

import "fmt"

func subtotal(price, count int) int {
	return price * count
}

func applyDiscount(amount, percent int) int {
	return amount - amount*percent/100
}

func main() {
	shipping := 3000
	amount := subtotal(12000, 3)
	amount = applyDiscount(amount, 10)
	fmt.Printf("%d won\n", amount+shipping)
}
