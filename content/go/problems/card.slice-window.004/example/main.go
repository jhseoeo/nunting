package main

import (
	"fmt"
	"slices"
)

func main() {
	menu := []string{"mocha", "latte", "tea"}
	sorted := slices.Clone(menu)
	slices.Sort(sorted)
	fmt.Println(menu)
	fmt.Println(sorted)
}
