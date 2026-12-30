package main

import (
	"slices"
	"testing"
)

func TestPicksBigAmounts(t *testing.T) {
	got := recentBig([]int{4500, 12000, 9900, 10000})
	want := []int{12000, 10000}
	if !slices.Equal(got, want) {
		t.Errorf("recentBig = %v, want %v", got, want)
	}
}

func TestAtMostThree(t *testing.T) {
	got := recentBig([]int{12000, 38000, 27000, 15000})
	if len(got) != 3 {
		t.Errorf("got %d amounts, want 3", len(got))
	}
}
