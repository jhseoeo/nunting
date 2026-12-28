package main

import "testing"

func TestAllDone(t *testing.T) {
	done, all = 8, 8
	main()
	if percent != 100 {
		t.Errorf("percent of 8 out of 8 = %v, want 100", percent)
	}
}

func TestNothingDone(t *testing.T) {
	done, all = 0, 8
	main()
	if percent != 0 {
		t.Errorf("percent of 0 out of 8 = %v, want 0", percent)
	}
}
