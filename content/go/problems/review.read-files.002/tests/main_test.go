package main

import "testing"

func TestReadVotes(t *testing.T) {
	menu := []string{"pizza", "ramen"}
	picks := readVotes([]string{"mina: pizza", "joon: burger", "mina: ramen"}, menu)
	if len(picks) != 1 || picks["mina"] != "ramen" {
		t.Errorf("readVotes = %v, want only mina with ramen", picks)
	}
}

func TestCount(t *testing.T) {
	picks := map[string]string{"mina": "ramen", "joon": "ramen", "hana": "pizza"}
	got := count(picks, []string{"pizza", "ramen", "salad"})
	want := []Result{{"pizza", 1, 33}, {"ramen", 2, 66}, {"salad", 0, 0}}
	if len(got) != len(want) {
		t.Fatalf("count returned %d results, want %d", len(got), len(want))
	}
	for i := range want {
		if got[i] != want[i] {
			t.Errorf("result %d = %v, want %v", i, got[i], want[i])
		}
	}
}
