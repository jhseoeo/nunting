package main

import (
	"slices"
	"testing"
)

func TestSplitBillFirstOrdersAgain(t *testing.T) {
	prices := map[string]int{"songpyeon": 8000, "injeolmi": 6000, "sikhye": 0}
	orders := []Order{
		{Name: "hana", Item: "songpyeon"},
		{Name: "joon", Item: "injeolmi"},
		{Name: "hana", Item: "injeolmi"},
		{Name: "sora", Item: "sikhye"},
		{Name: "minho", Item: "yakgwa"},
		{Name: "joon", Item: "songpyeon"},
		{Name: "sora", Item: "songpyeon"},
		{Name: "minho", Item: "injeolmi"},
		{Name: "hana", Item: "songpyeon"},
	}
	wantBills := []Bill{{Name: "hana", Won: 22000}, {Name: "joon", Won: 14000}, {Name: "sora", Won: 8000}, {Name: "minho", Won: 6000}}
	wantUnknown := []string{"yakgwa"}
	// Ranging over a map can give the right order by luck, so try many times.
	for range 50 {
		bills, unknown := splitBill(prices, orders)
		if !slices.Equal(bills, wantBills) {
			t.Fatalf("bills = %v, want %v", bills, wantBills)
		}
		if !slices.Equal(unknown, wantUnknown) {
			t.Fatalf("unknown = %q, want %q", unknown, wantUnknown)
		}
	}
}
