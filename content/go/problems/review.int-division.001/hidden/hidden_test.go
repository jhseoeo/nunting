package main

import "testing"

func TestAverageKeepsFraction(t *testing.T) {
	total, count = 10, 4
	main()
	if average != 2.5 {
		t.Errorf("average of 10 over 4 = %v, want 2.5", average)
	}
}
