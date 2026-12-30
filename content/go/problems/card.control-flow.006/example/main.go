package main

import "fmt"

func main() {
	price := 100000
	days := 0
	for price > 50000 {
		price -= 20000
		days++
	}
	fmt.Println(days, price)
}
