package main

import "fmt"

func hi() {
	fmt.Println("hi")
}

func main() {
	fmt.Println("start")
	hi()
	fmt.Println("end")
}
