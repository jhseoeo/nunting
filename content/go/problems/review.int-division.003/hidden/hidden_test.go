package main

import "testing"

func TestPartlyDone(t *testing.T) {
	done, all = 2, 8
	main()
	if percent != 25 {
		t.Errorf("percent of 2 out of 8 = %v, want 25", percent)
	}
}

func TestPercentDropsFraction(t *testing.T) {
	done, all = 1, 3
	main()
	if percent != 33 {
		t.Errorf("percent of 1 out of 3 = %v, want 33", percent)
	}
}
