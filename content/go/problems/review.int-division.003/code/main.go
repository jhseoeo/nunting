package main

import "fmt"

var done int = 8
var all int = 8
var percent int

func main() {
	percent = done / all * 100
	fmt.Println(percent)
}
