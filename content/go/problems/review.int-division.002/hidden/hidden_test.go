package main

import "testing"

func TestPaceKeepsSeconds(t *testing.T) {
	seconds, distance = 1530, 5
	main()
	if pace != 5.1 {
		t.Errorf("pace of 5 km in 1530 s = %v, want 5.1", pace)
	}
}
