package main

import (
	"fmt"
	"strconv"
)

func parseCount(text string) (int, error) {
	n, err := strconv.Atoi(text)
	if err != nil {
		return 0, err
	}
	if n < 1 {
		return 0, fmt.Errorf("count must be at least 1, got %d", n)
	}
	return n, nil
}

func main() {
	for _, text := range []string{"3", "0"} {
		n, err := parseCount(text)
		if err != nil {
			fmt.Println("error:", err)
			continue
		}
		fmt.Println("count:", n)
	}
}
