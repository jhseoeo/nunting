package main

import (
	"fmt"
	"strconv"
)

func main() {
	n, err := strconv.Atoi("20")
	fmt.Println(n, err)
	n, err = strconv.Atoi("twenty")
	fmt.Println(n, err)
}
