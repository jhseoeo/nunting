package main

import "testing"

func TestTicketChild(t *testing.T) {
	got := TicketPrice(10)
	want := 9000
	if got != want {
		t.Errorf("TicketPrice(10) = %d, want %d", got, want)
	}
}

func TestTicketAdult(t *testing.T) {
	got := TicketPrice(30)
	want := 14000
	if got != want {
		t.Errorf("TicketPrice(30) = %d, want %d", got, want)
	}
}
