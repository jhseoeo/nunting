package main

import (
	"fmt"
	"slices"
	"strings"
)

func parseTags(input string) []string {
	var tags []string
	for _, part := range strings.Split(input, ",") {
		tag := strings.ToLower(strings.TrimSpace(part))
		if tag == "" || slices.Contains(tags, tag) {
			continue
		}
		tags = append(tags, tag)
	}
	return tags
}

func main() {
	fmt.Println(parseTags("Go, web , go,,DB"))
}
