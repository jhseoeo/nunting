package main

import "fmt"

var total int = 270
var count int = 3
var average float64

func main() {
	average = float64(total) / float64(count)
	fmt.Println(average)
}
