package main

import "testing"

func TestCanBook(t *testing.T) {
	tests := []struct {
		name    string
		minutes int
		want    bool
	}{
		{"1 hour", 60, true},
		{"exactly 2 hours", 120, false},
		{"3 hours", 180, false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := CanBook(tt.minutes)
			if got != tt.want {
				t.Errorf("got %t, want %t", got, tt.want)
			}
		})
	}
}
