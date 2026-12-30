package main

import (
	"fmt"
	"strconv"
	"strings"
)

func sumScores(lines []string) (int, error) {
	sum := 0
	for i, line := range lines {
		_, text, ok := strings.Cut(line, ",")
		if !ok {
			continue
		}
		score, err := strconv.Atoi(text)
		if err != nil {
			return 0, fmt.Errorf("line %d: %v", i+1, err)
		}
		sum += score
	}
	return sum, nil
}

func main() {
	fmt.Println(sumScores([]string{"mina,80", "", "joon,90"}))
	fmt.Println(sumScores([]string{"mina,80", "joon,A+", "sora,70"}))
}
