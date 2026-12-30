package main

import "testing"

func TestFee(t *testing.T) {
	got := Fee(30)
	want := 5
	if got != want {
		t.Errorf("Fee(30) = %d, want %d", got, want)
	}
}
