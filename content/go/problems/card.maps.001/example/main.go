package main

import "fmt"

func main() {
	stock := map[string]int{"apple": 3}
	fmt.Println(stock["apple"], stock["grape"])
}
