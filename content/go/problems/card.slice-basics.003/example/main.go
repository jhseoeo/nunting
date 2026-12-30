package main

import "fmt"

func main() {
	var todo []string
	todo = append(todo, "laundry")
	todo = append(todo, "email", "gym")
	fmt.Println(len(todo), todo)
}
