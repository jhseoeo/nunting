package main

import (
	"slices"
	"testing"
)

func TestKeepsNewest(t *testing.T) {
	got := recentBig([]int{4500, 12000, 38000, 3000, 15000, 27000})
	want := []int{38000, 15000, 27000}
	if !slices.Equal(got, want) {
		t.Errorf("recentBig = %v, want the newest three in order %v", got, want)
	}
}

func TestSmallOnesDoNotCount(t *testing.T) {
	got := recentBig([]int{12000, 38000, 3000, 2000})
	want := []int{12000, 38000}
	if !slices.Equal(got, want) {
		t.Errorf("recentBig = %v, want %v", got, want)
	}
}
