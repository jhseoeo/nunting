package main

import "testing"

func TestList(t *testing.T) {
	b := &Notebook{}
	b.Add("Buy milk")
	id := b.Add("Renew passport")
	if err := b.Archive(id); err != nil {
		t.Fatal(err)
	}
	if got := b.List(false); len(got) != 1 || got[0].Text != "Buy milk" {
		t.Errorf("List(false) = %v, want only Buy milk", got)
	}
	if got := b.List(true); len(got) != 1 || got[0].ID != id {
		t.Errorf("List(true) = %v, want only note %d", got, id)
	}
}

func TestArchiveUnknown(t *testing.T) {
	b := &Notebook{}
	if err := b.Archive(1); err == nil {
		t.Error("Archive(1) on an empty notebook: want an error")
	}
}

func TestSearch(t *testing.T) {
	b := &Notebook{}
	b.Add("Buy milk")
	b.Add("Call the bank")
	if got := b.Search("MILK"); len(got) != 1 || got[0].Text != "Buy milk" {
		t.Errorf("Search = %v, want only Buy milk", got)
	}
}
