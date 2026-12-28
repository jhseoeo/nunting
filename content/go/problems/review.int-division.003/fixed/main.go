package main

import "fmt"

var done int = 8
var all int = 8
var percent int

func main() {
	percent = done * 100 / all
	fmt.Println(percent)
}
