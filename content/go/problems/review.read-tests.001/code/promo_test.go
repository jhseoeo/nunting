package main

import "testing"

func TestTotal(t *testing.T) {
	tests := []struct {
		name  string
		count int
		want  int
	}{
		{"one drink", 1, 1500},
		{"two drinks", 2, 3000},
		{"three drinks", 3, 3000},
		{"four drinks", 4, 4500},
		{"six drinks", 6, 7500},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := Total(1500, tt.count)
			if got != tt.want {
				t.Errorf("got %d, want %d", got, tt.want)
			}
		})
	}
}
