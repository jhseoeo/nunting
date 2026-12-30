package main

import (
	"slices"
	"strings"
)

// readVotes returns the dish each person picked.
func readVotes(lines, menu []string) map[string]string {
	picks := map[string]string{}
	for _, line := range lines {
		name, dish, ok := strings.Cut(line, ": ")
		if !ok || !slices.Contains(menu, dish) {
			continue
		}
		picks[name] = dish
	}
	return picks
}
