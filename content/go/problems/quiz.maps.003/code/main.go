package main

import "fmt"

func uniqueTags(tags []string) []string {
	seen := map[string]bool{}
	var result []string
	for _, tag := range tags {
		if seen[tag] {
			continue
		}
		seen[tag] = true
		result = append(result, tag)
	}
	return result
}

func main() {
	tags := []string{"web", "go", "web", "db", "go"}
	fmt.Println(uniqueTags(tags))
}
