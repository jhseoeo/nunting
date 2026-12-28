package main

import "testing"

func TestAverage(t *testing.T) {
	total, count = 270, 3
	main()
	if average != 90 {
		t.Errorf("average of 270 over 3 = %v, want 90", average)
	}
}

func TestAverageOfTwo(t *testing.T) {
	total, count = 170, 2
	main()
	if average != 85 {
		t.Errorf("average of 170 over 2 = %v, want 85", average)
	}
}
