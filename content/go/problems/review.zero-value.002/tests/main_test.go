package main

import (
	"slices"
	"testing"
)

func TestSplitBill(t *testing.T) {
	prices := map[string]int{"songpyeon": 8000, "injeolmi": 6000, "sikhye": 0}
	bills, unknown := splitBill(prices, []Order{
		{Name: "hana", Item: "songpyeon"},
		{Name: "joon", Item: "injeolmi"},
		{Name: "joon", Item: "yakgwa"},
		{Name: "sora", Item: "sikhye"},
		{Name: "joon", Item: "songpyeon"},
		{Name: "minho", Item: "yakgwa"},
	})
	wantBills := []Bill{{Name: "hana", Won: 8000}, {Name: "joon", Won: 14000}, {Name: "sora", Won: 0}, {Name: "minho", Won: 0}}
	if !slices.Equal(bills, wantBills) {
		t.Errorf("bills = %v, want %v", bills, wantBills)
	}
	if want := []string{"yakgwa", "yakgwa"}; !slices.Equal(unknown, want) {
		t.Errorf("unknown = %q, want %q", unknown, want)
	}
}

func TestSplitBillNoOrders(t *testing.T) {
	bills, unknown := splitBill(map[string]int{"songpyeon": 8000}, nil)
	if len(bills) != 0 || len(unknown) != 0 {
		t.Errorf("splitBill with no orders = %v, %q, want nothing", bills, unknown)
	}
}
