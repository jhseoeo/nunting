package main

import "testing"

func TestFeeAtTheLimit(t *testing.T) {
	if got := fee(100); got != 0 {
		t.Errorf("fee(100) = %d, want 0", got)
	}
}
