package main

import "fmt"

func main() {
	scores := []int{7, 2, 9, 4}
	high := scores[:0]
	for _, s := range scores {
		if s >= 5 {
			high = append(high, s)
		}
	}
	fmt.Println(high)
	fmt.Println(scores)
}
