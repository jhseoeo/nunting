package main

import "fmt"

type Note struct {
	ID       int
	Text     string
	Archived bool
}

// Notebook keeps every note, archived or not.
type Notebook struct {
	notes []Note
}

// Add returns the ID of the new note.
func (b *Notebook) Add(text string) int {
	id := len(b.notes) + 1
	b.notes = append(b.notes, Note{ID: id, Text: text})
	return id
}

// Archive marks a note as archived without deleting it.
func (b *Notebook) Archive(id int) error {
	for i := range b.notes {
		if b.notes[i].ID == id {
			b.notes[i].Archived = true
			return nil
		}
	}
	return fmt.Errorf("no note with ID %d", id)
}
