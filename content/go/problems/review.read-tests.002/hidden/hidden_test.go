package main

import "testing"

func TestHiddenSplit(t *testing.T) {
	for _, c := range []struct{ total, people, want int }{{0, 3, 0}, {1, 1, 100}, {99, 1, 100}, {100, 1, 100}, {101, 1, 200}, {50000, 7, 7200}, {30000, 3, 10000}} {
		got, err := Split(c.total, c.people)
		if err != nil || got != c.want {
			t.Errorf("Split(%d, %d) = %d, %v, want %d", c.total, c.people, got, err, c.want)
		}
	}
}

func TestHiddenNoPeople(t *testing.T) {
	if _, err := Split(1000, 0); err == nil {
		t.Error("want an error")
	}
}
