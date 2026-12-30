package main

// Fee returns the delivery fee. Orders of 30 or more ship free.
func Fee(total int) int {
	if total >= 30 {
		return 0
	}
	return 5
}
