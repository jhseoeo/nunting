package main

func total(prices []int) int {
	sum := 0
	for _, p := range prices {
		sum += p
	}
	return withFee(sum)
}
