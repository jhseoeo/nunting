package main

import "testing"

func TestCanBorrow(t *testing.T) {
	tests := []struct {
		name    string
		books   int
		overdue bool
		want    bool
	}{
		{"no books", 0, false, true},
		{"one book", 1, false, true},
		{"two books", 2, false, true},
		{"three books", 3, false, true},
		{"four books", 4, false, true},
		{"five books", 5, false, false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := CanBorrow(tt.books, tt.overdue)
			if got != tt.want {
				t.Errorf("got %t, want %t", got, tt.want)
			}
		})
	}
}
