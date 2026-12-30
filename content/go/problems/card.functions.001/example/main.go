package main

import "fmt"

func lineTotal(price int, count int) int {
	return price * count
}

func main() {
	total := lineTotal(4500, 2)
	fmt.Println(total)
}
