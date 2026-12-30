package main

// Total returns the price of count drinks in the 2+1 event.
func Total(price, count int) int {
	if count >= 3 {
		count--
	}
	return price * count
}
