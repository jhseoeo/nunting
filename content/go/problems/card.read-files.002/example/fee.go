package main

// deliveryFee is higher for routes longer than 3 km.
func deliveryFee(legs []int) int {
	if routeLength(legs) > 3000 {
		return 4500
	}
	return 3000
}
