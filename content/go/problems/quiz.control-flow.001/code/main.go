package main

import (
	"fmt"
	"strings"
)

func greeting(email string) string {
	if name, _, ok := strings.Cut(email, "@"); ok {
		return fmt.Sprintf("Hi, %s!", name)
	}
	return "Hi, there!"
}

func main() {
	fmt.Println(greeting("mina@example.com"))
	fmt.Println(greeting("mina"))
}
