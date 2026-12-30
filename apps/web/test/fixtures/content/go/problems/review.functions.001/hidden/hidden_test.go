package main

import "testing"

func TestHalfOdd(t *testing.T) {
	if got := half(7); got != 3 {
		t.Errorf("half(7) = %d, want 3", got)
	}
}
