package main

import "testing"

func TestFee(t *testing.T) {
	if got := fee(30); got != 5 {
		t.Errorf("fee(30) = %d, want 5", got)
	}
}
