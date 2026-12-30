package main

import (
	"fmt"
	"strings"
)

// printLine prints a name and an amount with dots between them.
func printLine(name string, amount int) {
	dots := strings.Repeat(".", 12-len(name))
	fmt.Printf("%s%s%d\n", name, dots, amount)
}
