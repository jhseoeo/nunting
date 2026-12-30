package main

import (
	"slices"
	"strings"
	"testing"
)

func TestSummarizeOrderAndSkipped(t *testing.T) {
	log := "/pay 300\n/home 31\n\n/cart 120\ntimeout\n/cart 85\n/home 45\n/cart 1 2\n/about x\n/about 7\n"
	want := []Stat{{"/cart", 2, 205}, {"/home", 2, 76}, {"/about", 1, 7}, {"/pay", 1, 300}}
	for range 20 {
		stats, skipped, err := summarize(strings.NewReader(log))
		if err != nil {
			t.Fatal(err)
		}
		if !slices.Equal(stats, want) || skipped != 4 {
			t.Fatalf("summarize = %v, %d, want %v, 4", stats, skipped, want)
		}
	}
	if got := want[0].Average(); got != 102 {
		t.Errorf("Average = %d, want 102", got)
	}
}

func TestSummarizeEmpty(t *testing.T) {
	stats, skipped, err := summarize(strings.NewReader(""))
	if err != nil || len(stats) != 0 || skipped != 0 {
		t.Errorf("summarize of an empty log = %v, %d, %v", stats, skipped, err)
	}
}

func TestSummarizeReadError(t *testing.T) {
	if _, _, err := summarize(strings.NewReader("/cart 1\n" + strings.Repeat("x", 100000))); err == nil {
		t.Error("summarize returned no error for a line it could not read")
	}
}
