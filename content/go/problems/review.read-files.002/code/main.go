package main

import "fmt"

func main() {
	menu := []string{"pizza", "ramen", "salad"}
	lines := []string{
		"mina: pizza",
		"joon: ramen",
		"sora: burger",
		"mina: ramen",
		"hana: pizza",
	}
	picks := readVotes(lines, menu)
	if len(picks) == 0 {
		fmt.Println("no votes yet")
		return
	}
	for _, r := range count(picks, menu) {
		fmt.Printf("%s: %d (%d%%)\n", r.Dish, r.Votes, r.Percent)
	}
}
