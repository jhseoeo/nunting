package main

import "fmt"

func main() {
	temps := []int{3, 5, 9, 12, 8}
	fmt.Println(temps[1:3])
	fmt.Println(temps[:2])
	fmt.Println(temps[len(temps)-2:])
}
