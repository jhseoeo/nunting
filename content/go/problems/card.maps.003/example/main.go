package main

import (
	"fmt"
	"slices"
)

func main() {
	prices := map[string]int{"tea": 4000, "mocha": 5000, "latte": 4500}
	var names []string
	for name := range prices {
		names = append(names, name)
	}
	slices.Sort(names)
	for _, name := range names {
		fmt.Println(name, prices[name])
	}
}
