package main

import "testing"

func TestDueIn(t *testing.T) {
	tests := []struct {
		name  string
		sub   Sub
		month int
		want  bool
	}{
		{"monthly", Sub{}, 3, true},
		{"yearly in its month", Sub{Month: 3}, 3, true},
		{"yearly in another month", Sub{Month: 3}, 4, false},
		{"canceled", Sub{Canceled: true}, 3, false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := tt.sub.DueIn(tt.month); got != tt.want {
				t.Errorf("DueIn(%d) = %v, want %v", tt.month, got, tt.want)
			}
		})
	}
}

func TestTotal(t *testing.T) {
	if got := total([]Sub{{Price: 3300}, {Price: 10900}}); got != 14200 {
		t.Errorf("total = %d, want 14200", got)
	}
}

func TestReport(t *testing.T) {
	subs := []Sub{
		{Name: "music", Price: 10900, Day: 21},
		{Name: "cloud", Price: 3300, Day: 12},
	}
	want := "12: cloud 3300\n21: music 10900\ntotal: 14200"
	if got := report(subs, 3); got != want {
		t.Errorf("report = %q, want %q", got, want)
	}
}
