package main

import "testing"

func TestHiddenEveryThirdIsFree(t *testing.T) {
	for _, c := range []struct{ count, want int }{{6, 6000}, {7, 7500}, {9, 9000}, {30, 30000}} {
		if got := Total(1500, c.count); got != c.want {
			t.Errorf("Total(1500, %d) = %d, want %d", c.count, got, c.want)
		}
	}
}

func TestHiddenUpToFive(t *testing.T) {
	for _, c := range []struct{ count, want int }{{0, 0}, {1, 1500}, {2, 3000}, {3, 3000}, {4, 4500}, {5, 6000}} {
		if got := Total(1500, c.count); got != c.want {
			t.Errorf("Total(1500, %d) = %d, want %d", c.count, got, c.want)
		}
	}
}
