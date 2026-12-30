package main

import "fmt"

func main() {
	sizes := []string{"S", "M", "L", "XL"}
	fmt.Println(sizes[0])
	fmt.Println(sizes[len(sizes)-1])
}
