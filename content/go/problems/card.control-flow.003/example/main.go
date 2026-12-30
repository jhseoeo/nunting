package main

import "fmt"

func printStatus(code int) {
	switch code {
	case 200, 201:
		fmt.Println("ok")
	case 404:
		fmt.Println("not found")
	default:
		fmt.Println("unknown")
	}
}

func main() {
	printStatus(201)
	printStatus(500)
}
