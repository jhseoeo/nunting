package main

import (
	"strings"
	"testing"
)

func TestSearchSkipsArchived(t *testing.T) {
	b := &Notebook{}
	b.Add("Milk, eggs")
	id := b.Add("Return the milk")
	b.Add("Call the bank")
	if err := b.Archive(id); err != nil {
		t.Fatal(err)
	}
	if got := b.Search("milk"); len(got) != 1 || got[0].Text != "Milk, eggs" {
		t.Errorf("Search = %v, want only the note that is not archived", got)
	}
	if got := b.Search("return"); len(got) != 0 {
		t.Errorf("Search = %v, want nothing", got)
	}
	if got := format("archive", b.List(true)); !strings.Contains(got, "Return the milk") {
		t.Errorf("the archive is %q, want the archived note in it", got)
	}
}
