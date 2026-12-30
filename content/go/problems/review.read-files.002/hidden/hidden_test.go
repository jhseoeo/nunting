package main

import "testing"

func TestLastValidVoteCounts(t *testing.T) {
	menu := []string{"pizza", "ramen"}
	picks := readVotes([]string{"mina: pizza", "mina: ramen", "mina: burger", "", "joon"}, menu)
	if len(picks) != 1 || picks["mina"] != "ramen" {
		t.Errorf("readVotes = %v, want only mina with ramen", picks)
	}
	if got := readVotes([]string{"joon: burger"}, menu); len(got) != 0 {
		t.Errorf("readVotes = %v, want nobody", got)
	}
}
