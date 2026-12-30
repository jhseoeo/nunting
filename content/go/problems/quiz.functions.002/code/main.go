package main

import (
	"fmt"
	"strings"
)

func emailName(email string) (string, bool) {
	name, _, found := strings.Cut(email, "@")
	return name, found
}

func main() {
	name, ok := emailName("mina@example.com")
	fmt.Println(name, ok)
	name, ok = emailName("mina")
	fmt.Println(name, ok)
}
