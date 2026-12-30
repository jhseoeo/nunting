package main

import "fmt"

func main() {
	saved := 0
	for month := 1; month <= 3; month++ {
		saved += month * 10000
	}
	fmt.Println(saved)
}
