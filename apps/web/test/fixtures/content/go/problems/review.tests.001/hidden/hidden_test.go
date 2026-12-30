package main

import "testing"

func TestHiddenFeeAtTheLimit(t *testing.T) {
	got := Fee(30)
	want := 0
	if got != want {
		t.Errorf("Fee(30) = %d, want %d", got, want)
	}
}
