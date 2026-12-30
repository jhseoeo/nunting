package main

import "testing"

func TestPay(t *testing.T) {
	var w Wallet
	w.Charge(10000)
	if !w.Pay(7000) {
		t.Error("Pay(7000) with 10000 = false, want true")
	}
	if w.Balance != 3000 || w.Spent != 7000 {
		t.Errorf("after Pay(7000): Balance = %d, Spent = %d, want 3000 and 7000", w.Balance, w.Spent)
	}
}

func TestPayTooMuch(t *testing.T) {
	var w Wallet
	w.Charge(3000)
	if w.Pay(5000) {
		t.Error("Pay(5000) with 3000 = true, want false")
	}
}
