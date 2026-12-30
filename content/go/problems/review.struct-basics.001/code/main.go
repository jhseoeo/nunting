package main

import "fmt"

type Wallet struct {
	Balance int
	Spent   int
}

func (w *Wallet) Charge(amount int) {
	w.Balance += amount
}

func (w *Wallet) Pay(amount int) bool {
	w.Balance -= amount
	if w.Balance < 0 {
		return false
	}
	w.Spent += amount
	return true
}

func main() {
	var w Wallet
	w.Charge(10000)
	ok := w.Pay(7000)
	fmt.Println(ok, w.Balance, w.Spent)
	fmt.Println(w.Pay(5000))
}
