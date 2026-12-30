package main

// Total returns the price of count drinks in the 2+1 event.
func Total(price, count int) int {
	return price * (count - count/3)
}
