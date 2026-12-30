package main

import (
	"fmt"
	"strings"
)

// List returns the archived notes, or the ones that are not archived.
func (b *Notebook) List(archived bool) []Note {
	var out []Note
	for _, n := range b.notes {
		if n.Archived == archived {
			out = append(out, n)
		}
	}
	return out
}

// format puts a title above the notes, one note on each line.
func format(title string, notes []Note) string {
	lines := []string{title}
	for _, n := range notes {
		lines = append(lines, fmt.Sprintf("  %d. %s", n.ID, n.Text))
	}
	return strings.Join(lines, "\n")
}
