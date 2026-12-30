package main

import "fmt"

func shippingFee(total int, island bool) int {
	fee := 3000
	if total > 50000 {
		fee = 0
	}
	if island {
		fee += 3000
	}
	return fee
}

func main() {
	tests := []struct {
		name   string
		total  int
		island bool
		want   int
	}{
		{"small order", 20000, false, 3000},
		{"exactly 50000", 50000, false, 0},
		{"small, to an island", 20000, true, 6000},
		{"big, to an island", 80000, true, 3000},
	}
	for _, tt := range tests {
		got := shippingFee(tt.total, tt.island)
		if got != tt.want {
			fmt.Printf("%s: got %d, want %d\n", tt.name, got, tt.want)
		}
	}
}
