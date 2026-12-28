package main

import "fmt"

var seconds int = 1500
var distance int = 5
var pace float64

func main() {
	minutes := float64(seconds) / 60
	pace = float64(minutes) / float64(distance)
	fmt.Println(pace)
}
