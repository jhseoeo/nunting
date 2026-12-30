package main

import "testing"

func TestFailedPayChangesNothing(t *testing.T) {
	var w Wallet
	w.Charge(10000)
	w.Pay(4000)
	if w.Pay(8000) {
		t.Fatal("Pay(8000) with 6000 = true, want false")
	}
	if w.Balance != 6000 || w.Spent != 4000 {
		t.Errorf("after a failed Pay: Balance = %d, Spent = %d, want 6000 and 4000", w.Balance, w.Spent)
	}
	if !w.Pay(6000) {
		t.Error("Pay(6000) with exactly 6000 = false, want true")
	}
	if w.Balance != 0 || w.Spent != 10000 {
		t.Errorf("after paying everything: Balance = %d, Spent = %d, want 0 and 10000", w.Balance, w.Spent)
	}
}
