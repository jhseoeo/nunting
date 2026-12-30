package main

import (
	"strings"
	"testing"
)

func TestParseLine(t *testing.T) {
	tests := []struct {
		line    string
		path    string
		ms      int
		wantErr bool
	}{
		{"/cart 120", "/cart", 120, false},
		{"/cart", "", 0, true},
		{"/cart fast", "", 0, true},
		{"", "", 0, true},
	}
	for _, tt := range tests {
		t.Run(tt.line, func(t *testing.T) {
			path, ms, err := parseLine(tt.line)
			if path != tt.path || ms != tt.ms || (err != nil) != tt.wantErr {
				t.Errorf("parseLine = %q, %d, %v", path, ms, err)
			}
		})
	}
}

func TestSummarize(t *testing.T) {
	stats, skipped, err := summarize(strings.NewReader("/home 30\n/cart 120\n/cart 80\n"))
	if err != nil {
		t.Fatal(err)
	}
	if len(stats) != 2 || stats[0].Path != "/cart" || stats[0].Average() != 100 {
		t.Errorf("stats = %v, want /cart first with an average of 100", stats)
	}
	if skipped != 0 {
		t.Errorf("skipped = %d, want 0", skipped)
	}
}
