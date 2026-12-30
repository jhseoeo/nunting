package main

import "testing"

func TestParkingFee(t *testing.T) {
	tests := []struct {
		name    string
		minutes int
		want    int
	}{
		{"20 minutes", 20, 0},
		{"30 minutes", 30, 0},
		{"35 minutes", 35, 1000},
		{"50 minutes", 50, 2000},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := ParkingFee(tt.minutes)
			if got != tt.want {
				t.Errorf("got %d, want %d", got, tt.want)
			}
		})
	}
}
