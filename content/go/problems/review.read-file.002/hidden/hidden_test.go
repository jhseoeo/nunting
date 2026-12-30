package main

import (
	"encoding/json"
	"strings"
	"testing"
)

func TestReportTotal(t *testing.T) {
	var subs []Sub
	if err := json.Unmarshal([]byte(`[
		{"name": "music", "price": 10900, "day": 21},
		{"name": "domain", "price": 22000, "day": 8, "month": 3},
		{"name": "news", "price": 9000, "day": 2, "canceled": true},
		{"name": "backup", "price": 50000, "day": 5, "month": 7, "canceled": true},
		{"name": "cloud", "price": 3300, "day": 12}
	]`), &subs); err != nil {
		t.Fatal(err)
	}
	tests := []struct {
		month int
		want  string
	}{
		{3, "8: domain 22000\n12: cloud 3300\n21: music 10900\ntotal: 36200"},
		{4, "12: cloud 3300\n21: music 10900\ntotal: 14200"},
		{7, "12: cloud 3300\n21: music 10900\ntotal: 14200"},
	}
	for _, tt := range tests {
		if got := strings.TrimSpace(report(subs, tt.month)); got != tt.want {
			t.Errorf("report for month %d = %q, want %q", tt.month, got, tt.want)
		}
	}
}
