package main

import (
	"encoding/json"
	"fmt"
	"os"
	"sort"
	"strings"
)

// Sub is a subscription. Month is 0 when it is paid every month.
type Sub struct {
	Name     string `json:"name"`
	Price    int    `json:"price"`
	Day      int    `json:"day"`
	Month    int    `json:"month"`
	Canceled bool   `json:"canceled"`
}

// DueIn reports whether the subscription is paid in the given month.
func (s Sub) DueIn(month int) bool {
	if s.Canceled {
		return false
	}
	return s.Month == 0 || s.Month == month
}

func dueSubs(subs []Sub, month int) []Sub {
	var due []Sub
	for _, s := range subs {
		if s.DueIn(month) {
			due = append(due, s)
		}
	}
	sort.Slice(due, func(i, j int) bool {
		return due[i].Day < due[j].Day
	})
	return due
}

func total(subs []Sub) int {
	sum := 0
	for _, s := range subs {
		sum += s.Price
	}
	return sum
}

func report(subs []Sub, month int) string {
	var lines []string
	due := dueSubs(subs, month)
	for _, s := range due {
		line := fmt.Sprintf("%d: %s %d", s.Day, s.Name, s.Price)
		lines = append(lines, line)
	}
	sum := total(due)
	lines = append(lines, fmt.Sprintf("total: %d", sum))
	return strings.Join(lines, "\n")
}

func main() {
	data := []byte(`[
		{"name": "music", "price": 10900, "day": 21},
		{"name": "domain", "price": 22000, "day": 8, "month": 3},
		{"name": "cloud", "price": 3300, "day": 12}
	]`)
	var subs []Sub
	if err := json.Unmarshal(data, &subs); err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}
	fmt.Println(report(subs, 3))
}
