package main

import (
	"fmt"
	"strings"
)

func main() {
	typed := "  red   mug "
	words := strings.Fields(typed)
	fmt.Println(len(words), strings.Join(words, "+"))
}
