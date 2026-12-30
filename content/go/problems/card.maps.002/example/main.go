package main

import "fmt"

func main() {
	orders := []string{"latte", "tea", "latte"}
	counts := map[string]int{}
	for _, drink := range orders {
		counts[drink]++
	}
	fmt.Println(counts["latte"], counts["mocha"])
}
