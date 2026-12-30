package main

import "strings"

// Search returns the notes that contain word, ignoring case.
func (b *Notebook) Search(word string) []Note {
	var found []Note
	word = strings.ToLower(word)
	for _, n := range b.List(false) {
		if strings.Contains(strings.ToLower(n.Text), word) {
			found = append(found, n)
		}
	}
	return found
}
