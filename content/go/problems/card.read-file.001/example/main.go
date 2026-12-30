package main

import (
	"errors"
	"fmt"
	"os"
	"strings"
)

// readNames splits a line such as "mina, joon" into names.
func readNames(line string) ([]string, error) {
	var names []string
	for _, part := range strings.Split(line, ",") {
		name := strings.TrimSpace(part)
		if name == "" {
			return nil, errors.New("empty name")
		}
		names = append(names, name)
	}
	return names, nil
}

// assign gives each chore to the next person in turn.
func assign(chores, names []string) map[string]string {
	who := map[string]string{}
	for i, chore := range chores {
		who[chore] = names[i%len(names)]
	}
	return who
}

func run() error {
	names, err := readNames("mina, joon")
	if err != nil {
		return err
	}
	chores := []string{"dishes", "laundry", "trash"}
	who := assign(chores, names)
	for _, chore := range chores {
		fmt.Println(chore, who[chore])
	}
	return nil
}

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, "error:", err)
		os.Exit(1)
	}
}
