package main

// routeLength returns the length of a route in kilometers.
func routeLength(legs []int) float64 {
	sum := 0
	for _, leg := range legs {
		sum += leg
	}
	return float64(sum) / 1000
}
