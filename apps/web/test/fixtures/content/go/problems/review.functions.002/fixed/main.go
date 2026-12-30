package main

import "fmt"

func fee(total int) int {
	if total >= 100 {
		return 0
	}
	return 5
}

func main() {
	fmt.Println(fee(30))
}
