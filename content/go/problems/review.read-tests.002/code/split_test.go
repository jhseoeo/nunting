package main

import "testing"

func TestSplit(t *testing.T) {
	tests := []struct {
		name   string
		total  int
		people int
		want   int
	}{
		{"divides evenly", 40000, 4, 10000},
		{"rounds up", 10000, 3, 3400},
		{"one won over", 40001, 4, 10100},
		{"one person", 12300, 1, 12300},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := Split(tt.total, tt.people)
			if err != nil {
				t.Fatal(err)
			}
			if got != tt.want {
				t.Errorf("got %d, want %d", got, tt.want)
			}
		})
	}
}

func TestSplitNoPeople(t *testing.T) {
	_, err := Split(40000, 0)
	if err == nil {
		t.Fatal("want an error for 0 people")
	}
}
