package main

import "fmt"

func ticketPrice(age int, member bool) int {
	price := 14000
	if age < 19 || age >= 65 {
		price = 8000
	} else if member {
		price = 12000
	}
	return price
}

func main() {
	fmt.Println(ticketPrice(30, true))
	fmt.Println(ticketPrice(70, true))
	fmt.Println(ticketPrice(30, false))
}
