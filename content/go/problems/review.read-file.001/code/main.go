package main

import (
	"bufio"
	"fmt"
	"io"
	"sort"
	"strconv"
	"strings"
)

// Stat holds the numbers for one path.
type Stat struct {
	Path  string
	Count int
	Total int
}

func (s Stat) Average() int {
	return s.Total / s.Count
}

// parseLine reads a line such as "/cart 120".
func parseLine(line string) (string, int, error) {
	parts := strings.Fields(line)
	if len(parts) != 2 {
		return "", 0, fmt.Errorf("want a path and a time, got %s", line)
	}
	ms, err := strconv.Atoi(parts[1])
	if err != nil {
		return "", 0, err
	}
	return parts[0], ms, nil
}

// summarize returns one Stat per path and the number of skipped lines.
func summarize(r io.Reader) ([]Stat, int, error) {
	byPath := map[string]Stat{}
	skipped := 0
	scanner := bufio.NewScanner(r)
	for scanner.Scan() {
		path, ms, err := parseLine(scanner.Text())
		if err != nil {
			skipped++
			continue
		}
		s := byPath[path]
		s.Path = path
		s.Count++
		s.Total += ms
		byPath[path] = s
	}
	var stats []Stat
	for _, s := range byPath {
		stats = append(stats, s)
	}
	sort.Slice(stats, func(i, j int) bool {
		if stats[i].Count != stats[j].Count {
			return stats[i].Count > stats[j].Count
		}
		return stats[i].Path < stats[j].Path
	})
	return stats, skipped, scanner.Err()
}

func main() {
	log := "/home 30\n/cart 120\n/cart 85\ntimeout\n/pay 300\n/home 45\n"
	stats, skipped, err := summarize(strings.NewReader(log))
	if err != nil {
		fmt.Println("error:", err)
		return
	}
	for _, s := range stats {
		fmt.Printf("%s: %d calls, %d ms\n", s.Path, s.Count, s.Average())
	}
	fmt.Println("skipped:", skipped)
}
