package main

import "fmt"

func main() {
	queue := []string{"mina", "joon", "sora"}
	for i, name := range queue {
		fmt.Printf("%d. %s\n", i+1, name)
	}
}
