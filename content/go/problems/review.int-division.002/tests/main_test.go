package main

import "testing"

func TestPace(t *testing.T) {
	seconds, distance = 1500, 5
	main()
	if pace != 5 {
		t.Errorf("pace of 5 km in 1500 s = %v, want 5", pace)
	}
}

func TestPaceLongRun(t *testing.T) {
	seconds, distance = 3600, 10
	main()
	if pace != 6 {
		t.Errorf("pace of 10 km in 3600 s = %v, want 6", pace)
	}
}
