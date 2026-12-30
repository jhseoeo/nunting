package main

import "fmt"

func recentBig(amounts []int) []int {
	var big []int
	for _, amount := range amounts {
		if amount >= 10000 {
			big = append(big, amount)
		}
	}
	if len(big) > 3 {
		big = big[len(big)-3:]
	}
	return big
}

func main() {
	amounts := []int{4500, 12000, 38000, 3000, 15000, 27000}
	fmt.Println(recentBig(amounts))
}
