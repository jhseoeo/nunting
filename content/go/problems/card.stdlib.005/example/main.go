package main

import (
	"bufio"
	"fmt"
	"io"
	"strings"
)

func countErrors(r io.Reader) (int, error) {
	n := 0
	scanner := bufio.NewScanner(r)
	for scanner.Scan() {
		if strings.HasPrefix(scanner.Text(), "ERROR") {
			n++
		}
	}
	return n, scanner.Err()
}

func main() {
	text := "INFO start\nERROR disk full\nINFO retry\nERROR timeout\n"
	n, err := countErrors(strings.NewReader(text))
	fmt.Println(n, err)
}
