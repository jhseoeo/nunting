package main

import "testing"

func TestHalf(t *testing.T) {
	if got := half(8); got != 4 {
		t.Errorf("half(8) = %d, want 4", got)
	}
}
