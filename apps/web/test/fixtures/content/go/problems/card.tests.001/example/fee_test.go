package main

import "testing"

func TestFee(t *testing.T) {
	got := Fee(40)
	want := 0
	if got != want {
		t.Errorf("Fee(40) = %d, want %d", got, want)
	}
}
