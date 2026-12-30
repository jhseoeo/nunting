package main

import "fmt"

func main() {
	prices := map[string]int{"latte": 4500, "mocha": 5000}
	prices["latte"] = 4800
	prices["tea"] = 4000
	fmt.Println(len(prices), prices["latte"])
}
