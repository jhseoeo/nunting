package main

import "fmt"

func main() {
	legs := []int{1500, 1200, 2500}
	fmt.Println("distance:", routeLength(legs), "km")
	fmt.Println("fee:", deliveryFee(legs))
}
